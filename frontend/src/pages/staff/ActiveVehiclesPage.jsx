import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, XCircle } from 'lucide-react';
import { StaffShell } from '../../layouts/StaffShell';
import { useSocket } from '../../context/SocketContext';
import { api, extractApiError } from '../../services/api';

export function ActiveVehiclesPage({ exitFocus = false }) {
  const { socket } = useSocket();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSession, setSelectedSession] = useState(null);
  const [paymentStatus, setPaymentStatus] = useState('Paid');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [rejectionReason, setRejectionReason] = useState('');
  const [processing, setProcessing] = useState(false);

  const loadSessions = async () => {
    try {
      const { data } = await api.get('/staff/active-sessions');
      if (data.success) setSessions(data.sessions);
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSessions();
  }, []);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => void loadSessions();
    socket.on('session:updated', refresh);
    socket.on('dashboard:refresh', refresh);
    return () => {
      socket.off('session:updated', refresh);
      socket.off('dashboard:refresh', refresh);
    };
  }, [socket]);

  const handleExitDecision = async (decision) => {
    if (!selectedSession) return;
    if (decision === 'Rejected' && !rejectionReason.trim()) {
      toast.error('Please enter a rejection reason');
      return;
    }
    const booking = selectedSession.bookingId;
    setProcessing(true);
    try {
      await api.post('/staff/manual/exit', {
        bookingId: booking._id,
        decision,
        rejectionReason: decision === 'Rejected' ? rejectionReason : undefined,
        ...(decision === 'OK' ? { paymentStatus, paymentMethod } : {}),
      });
      toast.success(
        decision === 'OK'
          ? `Exit confirmed for ${selectedSession.vehicleNumber}`
          : 'Exit rejected — vehicle remains occupied'
      );
      setSelectedSession(null);
      setRejectionReason('');
      await loadSessions();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to process exit'));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <StaffShell pageTitle={exitFocus ? 'Exit Management' : 'Active Vehicles'}>
      <div className="space-y-6">
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Booking</th>
                <th className="px-4 py-3">Vehicle</th>
                <th className="px-4 py-3">Bay</th>
                <th className="px-4 py-3">Entry / Expected Exit</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Live Charge</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    Loading active sessions...
                  </td>
                </tr>
              ) : sessions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    No vehicles are currently occupying facility bays.
                  </td>
                </tr>
              ) : (
                sessions.map((s) => {
                  const b = s.bookingId;
                  const slot = s.slotId;
                  return (
                    <tr
                      key={s._id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-4 py-3 font-mono font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                        <div>{b?.bookingId}</div>
                        <div className="text-[11px] font-normal text-slate-500">
                          {b?.bookingType} · {s.entryMethod}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold whitespace-nowrap">
                        {s.vehicleNumber}
                      </td>
                      <td className="px-4 py-3 font-mono whitespace-nowrap">
                        {slot?.slotNumber}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        <div>In: {new Date(s.entryTime).toLocaleString()}</div>
                        <div>Exp: {new Date(s.expectedExitTime).toLocaleString()}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            s.status === 'Overdue' ? 'text-rose-600' : 'text-emerald-600'
                          }`}
                        >
                          {s.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums whitespace-nowrap">
                        ₹{s.liveCharges?.totalAmount ?? 0}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedSession(s)}
                          className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 dark:bg-blue-600"
                        >
                          Process Exit
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {selectedSession && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Confirm Exit · {selectedSession.vehicleNumber}
              </h3>

              {selectedSession.liveCharges && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>Duration: {selectedSession.liveCharges.durationMinutes} min</span>
                    <span>
                      Base ₹{selectedSession.liveCharges.baseAmount} + Extra ₹
                      {selectedSession.liveCharges.extraAmount}
                    </span>
                  </div>
                  <div className="mt-2 flex items-baseline justify-between">
                    <span className="text-sm font-medium">Total Due</span>
                    <span className="font-mono text-2xl font-bold tabular-nums">
                      ₹{selectedSession.liveCharges.totalAmount}
                    </span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                >
                  <option value="Paid">Paid</option>
                  <option value="Pending">Pending</option>
                  <option value="Partially Paid">Partially Paid</option>
                </select>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                </select>
              </div>

              <input
                type="text"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Rejection reason (only if rejecting exit)"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedSession(null)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium dark:border-slate-700"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={processing}
                  onClick={() => void handleExitDecision('Rejected')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 py-2 text-xs font-semibold text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
                >
                  <XCircle className="h-3.5 w-3.5" /> Rejected
                </button>
                <button
                  type="button"
                  disabled={processing}
                  onClick={() => void handleExitDecision('OK')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> OK — Exit
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </StaffShell>
  );
}
