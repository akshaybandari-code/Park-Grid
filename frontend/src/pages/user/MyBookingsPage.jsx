import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Clock, QrCode, X } from 'lucide-react';
import { UserShell } from '../../layouts/UserShell';
import { useSocket } from '../../context/SocketContext';
import { api, extractApiError } from '../../services/api';
import { SkeletonTable } from '../../components/ui/Skeleton';

function toLocalInput(dateStr) {
  const d = new Date(dateStr);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function MyBookingsPage() {
  const { socket } = useSocket();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('current');
  const [extendTarget, setExtendTarget] = useState(null);
  const [newExitTime, setNewExitTime] = useState('');
  const [extending, setExtending] = useState(false);

  const loadBookings = async () => {
    try {
      const { data } = await api.get('/bookings/my');
      if (data.success) setBookings(data.bookings);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBookings();
  }, []);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => void loadBookings();
    socket.on('booking:updated', refresh);
    socket.on('session:updated', refresh);
    return () => {
      socket.off('booking:updated', refresh);
      socket.off('session:updated', refresh);
    };
  }, [socket]);

  const handleCancel = async (id) => {
    try {
      await api.put(`/bookings/${id}/cancel`);
      toast.success('Booking cancelled');
      await loadBookings();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not cancel booking'));
    }
  };

  const handleExtend = async (e) => {
    e.preventDefault();
    if (!extendTarget) return;
    setExtending(true);
    try {
      await api.put(`/bookings/${extendTarget._id}/extend`, {
        newExpectedExitTime: new Date(newExitTime).toISOString(),
      });
      toast.success('Booking extended successfully');
      setExtendTarget(null);
      await loadBookings();
    } catch (err) {
      toast.error(extractApiError(err, 'Extension rejected due to schedule conflict'));
    } finally {
      setExtending(false);
    }
  };

  const filtered = bookings.filter((b) => {
    if (tab === 'current') return ['Active', 'Overdue'].includes(b.status);
    if (tab === 'upcoming') return b.status === 'Confirmed';
    return ['Completed', 'Cancelled', 'Rejected'].includes(b.status);
  });

  return (
    <UserShell pageTitle="My Bookings">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800">
            {[
              { key: 'current', label: 'Current Active' },
              { key: 'upcoming', label: 'Upcoming' },
              { key: 'history', label: 'Completed & Cancelled' },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  tab === t.key
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <Link
            to="/user/find-parking"
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-blue-600"
          >
            New Booking
          </Link>
        </div>

        {loading ? (
          <SkeletonTable rows={4} />
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            No bookings in this view.
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((b) => (
              <div
                key={b._id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-semibold text-slate-900 dark:text-white">
                      {b.bookingId}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span
                      className={`font-semibold ${
                        b.status === 'Overdue'
                          ? 'text-rose-600'
                          : b.status === 'Active'
                          ? 'text-emerald-600'
                          : b.status === 'Confirmed'
                          ? 'text-blue-600'
                          : 'text-slate-500'
                      }`}
                    >
                      {b.status}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-500 dark:text-slate-400">{b.bookingType}</span>
                  </div>

                  <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    Slot {b.slotId?.slotNumber} ({b.slotId?.floor}) · Vehicle{' '}
                    <span className="font-mono">{b.vehicleNumber}</span>
                  </div>

                  <div className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {new Date(b.startTime).toLocaleString()} →{' '}
                    {new Date(b.expectedExitTime).toLocaleString()}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="mr-2 font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                    ₹{b.payment?.totalAmount ?? b.estimatedAmount}
                  </span>

                  {['Confirmed', 'Active', 'Overdue'].includes(b.status) && (
                    <>
                      <Link
                        to={`/user/bookings/${b._id}/ticket`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 dark:bg-blue-600 whitespace-nowrap"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        QR Pass
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setExtendTarget(b);
                          const next = new Date(
                            Math.max(
                              Date.now(),
                              new Date(b.expectedExitTime).getTime()
                            ) + 3600000
                          );
                          setNewExitTime(toLocalInput(next.toISOString()));
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        <Clock className="h-3.5 w-3.5" />
                        Extend
                      </button>
                    </>
                  )}

                  {b.status === 'Confirmed' && (
                    <button
                      type="button"
                      onClick={() => void handleCancel(b._id)}
                      className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40 whitespace-nowrap"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Extend Modal */}
        {extendTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Extend Booking {extendTarget.bookingId}
                </h3>
                <button
                  type="button"
                  onClick={() => setExtendTarget(null)}
                  className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Extensions are validated against upcoming reservations on Slot{' '}
                {extendTarget.slotId?.slotNumber}.
              </p>

              <form onSubmit={handleExtend} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    New Expected Exit Time
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={newExitTime}
                    onChange={(e) => setNewExitTime(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setExtendTarget(null)}
                    className="flex-1 rounded-lg border border-slate-200 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={extending}
                    className="flex-1 rounded-lg bg-slate-900 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-blue-600"
                  >
                    {extending ? 'Checking Schedule...' : 'Confirm Extension'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </UserShell>
  );
}
