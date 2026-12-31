import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft } from 'lucide-react';
import { AdminShell } from '../../layouts/AdminShell';
import { StaffShell } from '../../layouts/StaffShell';
import { useAuth } from '../../context/AuthContext';
import { api, extractApiError } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { QrCodeCard } from '../../components/ui/QrCodeCard';

function defaultExitInput() {
  const d = new Date(Date.now() + 2 * 3600000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function WalkInParkingPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const Shell = isAdmin ? AdminShell : StaffShell;
  const backTo = isAdmin ? '/admin' : '/staff';
  const backLabel = isAdmin ? 'Back to Admin' : 'Back to Overview';

  const { socket } = useSocket();
  const [availableSlots, setAvailableSlots] = useState([]);
  const [activeWalkIns, setActiveWalkIns] = useState([]);

  const [vehicleNumber, setVehicleNumber] = useState('');
  const [vehicleType, setVehicleType] = useState('Car');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [slotId, setSlotId] = useState('');
  const [expectedExitTime, setExpectedExitTime] = useState(defaultExitInput);
  const [submitting, setSubmitting] = useState(false);

  const [createdPass, setCreatedPass] = useState(null);

  const loadData = async () => {
    try {
      const [slotsRes, walkRes] = await Promise.all([
        api.get('/parking/slots?status=Available'),
        api.get('/staff/walk-in/active'),
      ]);
      if (slotsRes.data.success) {
        setAvailableSlots(slotsRes.data.slots);
        if (!slotId && slotsRes.data.slots.length > 0) {
          setSlotId(slotsRes.data.slots[0]._id);
        }
      }
      if (walkRes.data.success) setActiveWalkIns(walkRes.data.walkIns);
    } catch {
      // handled
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => void loadData();
    socket.on('slot:updated', refresh);
    socket.on('session:updated', refresh);
    return () => {
      socket.off('slot:updated', refresh);
      socket.off('session:updated', refresh);
    };
  }, [socket]);

  const selectedSlot = availableSlots.find((s) => s._id === slotId);

  const handleConfirmWalkIn = async (e) => {
    e.preventDefault();
    if (!slotId) {
      toast.error('No available slot selected');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post('/staff/walk-in', {
        vehicleNumber,
        vehicleType,
        customerName,
        customerPhone,
        slotId,
        expectedExitTime: new Date(expectedExitTime).toISOString(),
      });
      toast.success(`Walk-in entry confirmed for ${data.booking.vehicleNumber}`);
      setCreatedPass({ booking: data.booking, qrToken: data.qrToken });
      setVehicleNumber('');
      setCustomerName('');
      setCustomerPhone('');
      setSlotId('');
      await loadData();
    } catch (err) {
      toast.error(extractApiError(err, 'Walk-in entry failed'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleWalkInExit = async (bookingId) => {
    try {
      await api.post('/staff/manual/exit', {
        bookingId,
        decision: 'OK',
        paymentStatus: 'Paid',
        paymentMethod: 'Cash',
      });
      toast.success('Walk-in exit processed and slot released');
      await loadData();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not process walk-in exit'));
    }
  };

  return (
    <Shell pageTitle="Walk-in Parking">
      <div className="mb-5">
        <Link
          to={backTo}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{backLabel}</span>
        </Link>
      </div>
      <div className="space-y-6">
        {createdPass && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Walk-in Gate Ticket Issued
              </h2>
              <button
                type="button"
                onClick={() => setCreatedPass(null)}
                className="text-xs font-medium text-blue-600 hover:underline"
              >
                Dismiss ticket
              </button>
            </div>
            <QrCodeCard
              qrToken={createdPass.qrToken}
              bookingId={createdPass.booking.bookingId}
              slotNumber={createdPass.booking.slotId?.slotNumber}
              floor={createdPass.booking.slotId?.floor}
              vehicleNumber={createdPass.booking.vehicleNumber}
              startTime={createdPass.booking.startTime}
              expectedExitTime={createdPass.booking.expectedExitTime}
              status={createdPass.booking.status}
            />
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Register Walk-in Arrival
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Assign an available non-conflicting bay to an unbooked vehicle.
              </p>

              <form onSubmit={handleConfirmWalkIn} className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Vehicle Number
                    </label>
                    <input
                      type="text"
                      required
                      value={vehicleNumber}
                      onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                      placeholder="KA05MN4455"
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Vehicle Type
                    </label>
                    <select
                      value={vehicleType}
                      onChange={(e) => setVehicleType(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                    >
                      <option value="Car">Car</option>
                      <option value="SUV">SUV</option>
                      <option value="Bike">Bike</option>
                      <option value="EV">EV</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Customer Name
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Driver Name"
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+91 98..."
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Assign Available Slot
                  </label>
                  <select
                    required
                    value={slotId}
                    onChange={(e) => setSlotId(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  >
                    {availableSlots.length === 0 && (
                      <option value="">No available slots right now</option>
                    )}
                    {availableSlots.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.slotNumber} ({s.floor} · {s.parkingType} · ₹{s.hourlyRate}/hr)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Expected Exit Time
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={expectedExitTime}
                    onChange={(e) => setExpectedExitTime(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>

                {selectedSlot && (
                  <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-950">
                    <span className="text-slate-500">First-hour rate</span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-white">
                      ₹{selectedSlot.hourlyRate}
                    </span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || availableSlots.length === 0}
                  className="w-full rounded-lg bg-slate-900 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  {submitting ? 'Assigning Bay...' : 'Confirm Entry & Issue Pass'}
                </button>
              </form>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Active Walk-in Vehicles ({activeWalkIns.length})
                </h2>
              </div>
              {activeWalkIns.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  No active walk-in sessions at this moment.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {activeWalkIns.map((s) => {
                    const b = s.bookingId;
                    const slot = s.slotId;
                    return (
                      <div
                        key={s._id}
                        className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                      >
                        <div>
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-mono font-semibold text-slate-900 dark:text-white">
                              {b?.bookingId}
                            </span>
                            <span>·</span>
                            <span
                              className={
                                s.status === 'Overdue'
                                  ? 'font-semibold text-rose-600'
                                  : 'font-semibold text-emerald-600'
                              }
                            >
                              {s.status}
                            </span>
                          </div>
                          <div className="mt-1 font-mono text-sm font-bold text-slate-900 dark:text-white">
                            {s.vehicleNumber} · Bay {slot?.slotNumber}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {b?.customerName} ({b?.customerPhone}) · Live fee ₹
                            {s.liveCharges?.totalAmount ?? 0}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleWalkInExit(b._id)}
                          className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap"
                        >
                          Confirm Exit (Paid)
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Shell>
  );
}
