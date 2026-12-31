import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, CalendarClock, Car, MapPin, QrCode } from 'lucide-react';
import { UserShell } from '../../layouts/UserShell';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { api } from '../../services/api';
import { AnimatedCounter } from '../../components/ui/AnimatedCounter';
import { SkeletonCard } from '../../components/ui/Skeleton';

export function UserOverviewPage() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [slots, setSlots] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [slotsRes, bookingsRes, vehiclesRes, notifRes] = await Promise.all([
        api.get('/parking/slots'),
        api.get('/bookings/my'),
        api.get('/vehicles'),
        api.get('/notifications/my'),
      ]);
      if (slotsRes.data.success) setSlots(slotsRes.data.slots);
      if (bookingsRes.data.success) setBookings(bookingsRes.data.bookings);
      if (vehiclesRes.data.success) setVehicles(vehiclesRes.data.vehicles);
      if (notifRes.data.success) setNotifications(notifRes.data.notifications);
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  useEffect(() => {
    if (!socket) return;
    const onSlotUpdated = (updated) => {
      setSlots((prev) =>
        prev.some((s) => s._id === updated._id)
          ? prev.map((s) => (s._id === updated._id ? updated : s))
          : [...prev, updated]
      );
    };
    const onRefresh = () => void loadData();
    const onNotif = (n) => {
      setNotifications((prev) => [n, ...prev]);
    };

    socket.on('slot:updated', onSlotUpdated);
    socket.on('booking:updated', onRefresh);
    socket.on('session:updated', onRefresh);
    socket.on('notification:new', onNotif);
    return () => {
      socket.off('slot:updated', onSlotUpdated);
      socket.off('booking:updated', onRefresh);
      socket.off('session:updated', onRefresh);
      socket.off('notification:new', onNotif);
    };
  }, [socket]);

  const availableCount = slots.filter((s) => s.status === 'Available').length;
  const activeBooking = bookings.find((b) => ['Active', 'Overdue'].includes(b.status));
  const upcomingBooking = bookings.find((b) => b.status === 'Confirmed');
  const unreadNotifs = notifications.filter((n) => !n.isRead).length;
  const recentHistory = bookings.filter((b) => b.status === 'Completed').slice(0, 5);

  return (
    <UserShell pageTitle="Overview">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Welcome back, {user?.name}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Monitor live facility availability, active QR passes, and vehicle reservations.
            </p>
          </div>
          <Link
            to="/user/find-parking"
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap shrink-0"
          >
            <MapPin className="h-4 w-4" />
            Reserve a Slot
          </Link>
        </div>

        {/* KPI Cards */}
        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Available Slots</span>
                <MapPin className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="mt-2 font-mono text-3xl font-bold text-emerald-600 dark:text-emerald-400">
                <AnimatedCounter value={availableCount} />
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Out of {slots.length} total facility bays
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Active / Upcoming</span>
                <CalendarClock className="h-4 w-4 text-blue-600" />
              </div>
              <div className="mt-2 font-mono text-3xl font-bold text-slate-900 dark:text-white">
                <AnimatedCounter
                  value={bookings.filter((b) => ['Confirmed', 'Active', 'Overdue'].includes(b.status)).length}
                />
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {activeBooking ? `Currently parked in ${activeBooking.slotId?.slotNumber}` : 'No active gate session'}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Registered Vehicles</span>
                <Car className="h-4 w-4 text-slate-600 dark:text-slate-300" />
              </div>
              <div className="mt-2 font-mono text-3xl font-bold text-slate-900 dark:text-white">
                <AnimatedCounter value={vehicles.length} />
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Saved for fast booking
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Unread Notifications</span>
                <Bell className="h-4 w-4 text-amber-600" />
              </div>
              <div className="mt-2 font-mono text-3xl font-bold text-slate-900 dark:text-white">
                <AnimatedCounter value={unreadNotifs} />
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Expiry reminders &amp; gate updates
              </p>
            </div>
          </div>
        )}

        {/* Active / Upcoming & Notifications Split */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  {activeBooking ? 'Current Active Session' : 'Upcoming Reservation'}
                </h3>
                <Link
                  to="/user/bookings"
                  className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                >
                  Manage bookings
                </Link>
              </div>

              {activeBooking || upcomingBooking ? (
                (() => {
                  const target = activeBooking || upcomingBooking;
                  return (
                    <div className="mt-4 flex flex-col justify-between gap-4 border-t border-slate-200 pt-4 sm:flex-row sm:items-center dark:border-slate-800">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono font-semibold text-slate-900 dark:text-white">
                            {target.bookingId}
                          </span>
                          <span>·</span>
                          <span
                            className={
                              target.status === 'Overdue'
                                ? 'font-semibold text-rose-600'
                                : target.status === 'Active'
                                ? 'font-semibold text-emerald-600'
                                : 'font-semibold text-blue-600'
                            }
                          >
                            {target.status}
                          </span>
                        </div>
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          Slot {target.slotId?.slotNumber} ({target.slotId?.floor}) ·{' '}
                          <span className="font-mono">{target.vehicleNumber}</span>
                        </div>
                        <div className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {new Date(target.startTime).toLocaleString()} →{' '}
                          {new Date(target.expectedExitTime).toLocaleString()}
                        </div>
                      </div>
                      <Link
                        to={`/user/bookings/${target._id}/ticket`}
                        className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap shrink-0"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        View QR Pass
                      </Link>
                    </div>
                  );
                })()
              ) : (
                <div className="mt-4 border-t border-slate-200 pt-6 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  You have no active or upcoming reservations right now.{' '}
                  <Link
                    to="/user/find-parking"
                    className="font-medium text-blue-600 hover:underline dark:text-blue-400"
                  >
                    Browse open slots
                  </Link>
                  .
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Recent Completed Parking
                </h3>
                <Link
                  to="/user/payments"
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                >
                  Full history <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              {recentHistory.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                  Completed parking sessions and payment receipts will appear here.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
                  {recentHistory.map((b) => (
                    <div
                      key={b._id}
                      className="flex items-center justify-between py-3 text-sm"
                    >
                      <div>
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          Slot {b.slotId?.slotNumber} ·{' '}
                          <span className="font-mono text-xs">{b.vehicleNumber}</span>
                        </div>
                        <div className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {new Date(b.createdAt).toLocaleDateString()} · {b.bookingId}
                        </div>
                      </div>
                      <div className="text-right font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                        ₹{b.payment?.totalAmount ?? b.estimatedAmount}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Recent Notifications
                </h3>
                <Link
                  to="/user/notifications"
                  className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                >
                  View all
                </Link>
              </div>
              {notifications.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
                  No notifications yet. Reminders and gate alerts appear here in real time.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
                  {notifications.slice(0, 6).map((n) => (
                    <div key={n._id} className="py-3">
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {n.notificationType}
                        </span>
                        <span className="font-mono tabular-nums">
                          {new Date(n.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {n.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </UserShell>
  );
}
