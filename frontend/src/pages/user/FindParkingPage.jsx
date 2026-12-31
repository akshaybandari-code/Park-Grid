import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import { Plus, X } from 'lucide-react';
import { UserShell } from '../../layouts/UserShell';
import { PublicLayout } from '../../layouts/PublicLayout';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { api, extractApiError } from '../../services/api';
import { SlotGridCard } from '../../components/ui/SlotGridCard';
import { QrCodeCard } from '../../components/ui/QrCodeCard';
import { SkeletonCard } from '../../components/ui/Skeleton';

function toLocalInputValue(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function FindParkingPage({ publicMode = false }) {
  const { user } = useAuth();
  const { socket } = useSocket();

  const [slots, setSlots] = useState([]);
  const [pricing, setPricing] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [floorFilter, setFloorFilter] = useState('All');
  const [maxPrice, setMaxPrice] = useState('');

  const [selectedSlot, setSelectedSlot] = useState(null);
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [startTimeInput, setStartTimeInput] = useState(() =>
    toLocalInputValue(new Date())
  );
  const [exitTimeInput, setExitTimeInput] = useState(() =>
    toLocalInputValue(new Date(Date.now() + 2 * 3600000))
  );
  const [submitting, setSubmitting] = useState(false);

  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [newVehicleNumber, setNewVehicleNumber] = useState('');
  const [newVehicleType, setNewVehicleType] = useState('Car');
  const [newVehicleModel, setNewVehicleModel] = useState('');
  const [newVehicleColor, setNewVehicleColor] = useState('');

  const [confirmedBooking, setConfirmedBooking] = useState(null);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const { data } = await api.get('/parking/slots');
        if (mounted && data.success) {
          setSlots(data.slots);
          setPricing(data.pricing);
        }
        if (user) {
          const vRes = await api.get('/vehicles');
          if (mounted && vRes.data.success) {
            setVehicles(vRes.data.vehicles);
            if (vRes.data.vehicles.length > 0) {
              setSelectedVehicleId(vRes.data.vehicles[0]._id);
            }
          }
        }
      } catch {
        // handled by banner
      } finally {
        if (mounted) setLoading(false);
      }
    };
    void load();
    return () => {
      mounted = false;
    };
  }, [user]);

  useEffect(() => {
    if (!socket) return;
    const onUpdated = (updated) => {
      setSlots((prev) =>
        prev.some((s) => s._id === updated._id)
          ? prev.map((s) => (s._id === updated._id ? updated : s))
          : [...prev, updated]
      );
    };
    const onCreated = (created) => {
      setSlots((prev) =>
        prev.some((s) => s._id === created._id) ? prev : [...prev, created]
      );
    };
    const onDeleted = ({ _id }) => {
      setSlots((prev) => prev.filter((s) => s._id !== _id));
    };

    socket.on('slot:updated', onUpdated);
    socket.on('slot:created', onCreated);
    socket.on('slot:deleted', onDeleted);
    return () => {
      socket.off('slot:updated', onUpdated);
      socket.off('slot:created', onCreated);
      socket.off('slot:deleted', onDeleted);
    };
  }, [socket]);

  const floors = useMemo(
    () => Array.from(new Set(slots.map((s) => s.floor))),
    [slots]
  );

  const filteredSlots = useMemo(() => {
    return slots.filter((s) => {
      if (statusFilter !== 'All' && s.status !== statusFilter) return false;
      if (typeFilter !== 'All' && s.parkingType !== typeFilter) return false;
      if (floorFilter !== 'All' && s.floor !== floorFilter) return false;
      if (maxPrice && !Number.isNaN(Number(maxPrice)) && s.hourlyRate > Number(maxPrice)) {
        return false;
      }
      return true;
    });
  }, [slots, statusFilter, typeFilter, floorFilter, maxPrice]);

  const estimatedCharge = useMemo(() => {
    if (!selectedSlot) return 0;
    const start = new Date(startTimeInput);
    const exit = new Date(exitTimeInput);
    if (Number.isNaN(start.getTime()) || Number.isNaN(exit.getTime()) || exit <= start) {
      return 0;
    }
    const hours = Math.max(1, Math.ceil((exit.getTime() - start.getTime()) / 3600000));
    const addRate = pricing?.additionalHourRate ?? 20;
    return selectedSlot.hourlyRate + Math.max(0, hours - 1) * addRate;
  }, [selectedSlot, startTimeInput, exitTimeInput, pricing]);

  const handleQuickAddVehicle = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/vehicles', {
        vehicleNumber: newVehicleNumber,
        vehicleType: newVehicleType,
        vehicleModel: newVehicleModel || 'Standard',
        vehicleColor: newVehicleColor || 'Silver',
      });
      setVehicles((prev) => [data.vehicle, ...prev]);
      setSelectedVehicleId(data.vehicle._id);
      setShowAddVehicle(false);
      setNewVehicleNumber('');
      setNewVehicleModel('');
      setNewVehicleColor('');
      toast.success('Vehicle added to your profile');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to add vehicle'));
    }
  };

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!selectedSlot || !selectedVehicleId) {
      toast.error('Please select a parking slot and vehicle');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post('/bookings', {
        slotId: selectedSlot._id,
        vehicleId: selectedVehicleId,
        startTime: new Date(startTimeInput).toISOString(),
        expectedExitTime: new Date(exitTimeInput).toISOString(),
      });
      toast.success(`Booking ${data.booking.bookingId} confirmed`);
      setConfirmedBooking({ booking: data.booking, qrToken: data.qrToken });
      setSelectedSlot(null);
    } catch (err) {
      toast.error(extractApiError(err, 'Could not complete booking'));
    } finally {
      setSubmitting(false);
    }
  };

  const content = (
    <div className="space-y-6">
      {confirmedBooking && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Booking Confirmed
            </h2>
            <button
              type="button"
              onClick={() => setConfirmedBooking(null)}
              className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              Book another slot
            </button>
          </div>
          <QrCodeCard
            qrToken={confirmedBooking.qrToken}
            bookingId={confirmedBooking.booking.bookingId}
            slotNumber={confirmedBooking.booking.slotId?.slotNumber}
            floor={confirmedBooking.booking.slotId?.floor}
            vehicleNumber={confirmedBooking.booking.vehicleNumber}
            startTime={confirmedBooking.booking.startTime}
            expectedExitTime={confirmedBooking.booking.expectedExitTime}
            status={confirmedBooking.booking.status}
          />
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            {['All', 'Available', 'Reserved', 'Occupied', 'Maintenance'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <option value="All">All Vehicle Types</option>
              <option value="Car">Car</option>
              <option value="SUV">SUV</option>
              <option value="Bike">Bike</option>
              <option value="EV">EV</option>
              <option value="General">General</option>
            </select>

            <select
              value={floorFilter}
              onChange={(e) => setFloorFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            >
              <option value="All">All Floors</option>
              {floors.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>

            <input
              type="number"
              min="0"
              placeholder="Max ₹/hr"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              className="w-28 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            />
          </div>
        </div>
      </div>

      {/* Slots Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : filteredSlots.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          No parking slots match your current filter criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {filteredSlots.map((slot) => (
            <SlotGridCard
              key={slot._id}
              slot={slot}
              currency={pricing?.currency}
              selected={selectedSlot?._id === slot._id}
              disabled={slot.status === 'Maintenance'}
              onSelect={(s) => {
                setSelectedSlot(s);
                setStartTimeInput(toLocalInputValue(new Date()));
                setExitTimeInput(toLocalInputValue(new Date(Date.now() + 2 * 3600000)));
              }}
            />
          ))}
        </div>
      )}

      {/* Booking Modal */}
      <AnimatePresence>
        {selectedSlot && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedSlot(null)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.16 }}
              className="relative z-10 w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                    {selectedSlot.floor} · {selectedSlot.parkingType} Bay
                  </p>
                  <h3 className="mt-0.5 font-display text-xl font-bold text-slate-900 dark:text-white">
                    Reserve Slot {selectedSlot.slotNumber}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSlot(null)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {!user ? (
                <div className="mt-6 space-y-4 border-t border-slate-200 pt-5 dark:border-slate-800">
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    Sign in or create a driver account to reserve Slot{' '}
                    <span className="font-mono font-semibold">{selectedSlot.slotNumber}</span>{' '}
                    and receive your digital QR gate pass.
                  </p>
                  <div className="flex gap-3">
                    <Link
                      to="/login"
                      className="flex-1 rounded-lg bg-slate-900 px-4 py-2.5 text-center text-sm font-medium text-white hover:bg-slate-800 dark:bg-blue-600"
                    >
                      Sign In
                    </Link>
                    <Link
                      to="/register"
                      className="flex-1 rounded-lg border border-slate-200 px-4 py-2.5 text-center text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                    >
                      Register
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleConfirmBooking} className="mt-5 space-y-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                        Select Vehicle
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowAddVehicle((v) => !v)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                      >
                        <Plus className="h-3 w-3" /> Add vehicle
                      </button>
                    </div>

                    {!showAddVehicle ? (
                      <select
                        required
                        value={selectedVehicleId}
                        onChange={(e) => setSelectedVehicleId(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      >
                        {vehicles.length === 0 && (
                          <option value="">No registered vehicles — add one above</option>
                        )}
                        {vehicles.map((v) => (
                          <option key={v._id} value={v._id}>
                            {v.vehicleNumber} · {v.vehicleType} ({v.vehicleModel})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <div className="mt-2 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            placeholder="Plate (e.g. KA01AB1234)"
                            value={newVehicleNumber}
                            onChange={(e) => setNewVehicleNumber(e.target.value)}
                            className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
                          />
                          <select
                            value={newVehicleType}
                            onChange={(e) => setNewVehicleType(e.target.value)}
                            className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                          >
                            <option value="Car">Car</option>
                            <option value="SUV">SUV</option>
                            <option value="Bike">Bike</option>
                            <option value="EV">EV</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            placeholder="Model (e.g. City)"
                            value={newVehicleModel}
                            onChange={(e) => setNewVehicleModel(e.target.value)}
                            className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                          />
                          <input
                            type="text"
                            placeholder="Color (e.g. White)"
                            value={newVehicleColor}
                            onChange={(e) => setNewVehicleColor(e.target.value)}
                            className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={handleQuickAddVehicle}
                          className="w-full rounded-md bg-blue-600 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                        >
                          Save Vehicle
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                        Expected Entry
                      </label>
                      <input
                        type="datetime-local"
                        required
                        value={startTimeInput}
                        onChange={(e) => setStartTimeInput(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                        Expected Exit
                      </label>
                      <input
                        type="datetime-local"
                        required
                        value={exitTimeInput}
                        onChange={(e) => setExitTimeInput(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-950">
                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Estimated Parking Charge
                      </div>
                      <div className="text-[11px] text-slate-500">
                        First hr ₹{selectedSlot.hourlyRate} · Addl hr ₹
                        {pricing?.additionalHourRate ?? 20}
                      </div>
                    </div>
                    <div className="font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                      ₹{estimatedCharge}
                    </div>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setSelectedSlot(null)}
                      className="flex-1 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting || !selectedVehicleId}
                      className="flex-1 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
                    >
                      {submitting ? 'Confirming...' : 'Confirm Booking'}
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );

  if (publicMode) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-7xl px-6 py-10">
          <div className="mb-6">
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Real-Time Parking Availability
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Click any open or scheduled bay to reserve your arrival window.
            </p>
          </div>
          {content}
        </div>
      </PublicLayout>
    );
  }

  return <UserShell pageTitle="Find Parking">{content}</UserShell>;
}
