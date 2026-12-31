import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Car, PlusCircle, QrCode, Search } from 'lucide-react';
import { StaffShell } from '../../layouts/StaffShell';
import { useSocket } from '../../context/SocketContext';
import { api } from '../../services/api';
import { AnimatedCounter } from '../../components/ui/AnimatedCounter';
import { SlotGridCard } from '../../components/ui/SlotGridCard';

export function StaffOverviewPage() {
  const { socket } = useSocket();
  const [slots, setSlots] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [slotsRes, sessRes] = await Promise.all([
        api.get('/parking/slots'),
        api.get('/staff/active-sessions'),
      ]);
      if (slotsRes.data.success) setSlots(slotsRes.data.slots);
      if (sessRes.data.success) setSessions(sessRes.data.sessions);
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  useEffect(() => {
    if (!socket) return;
    const onSlot = (updated) => {
      setSlots((prev) =>
        prev.some((s) => s._id === updated._id)
          ? prev.map((s) => (s._id === updated._id ? updated : s))
          : [...prev, updated]
      );
    };
    const onRefresh = () => void loadData();
    socket.on('slot:updated', onSlot);
    socket.on('dashboard:refresh', onRefresh);
    socket.on('session:updated', onRefresh);
    return () => {
      socket.off('slot:updated', onSlot);
      socket.off('dashboard:refresh', onRefresh);
      socket.off('session:updated', onRefresh);
    };
  }, [socket]);

  const available = slots.filter((s) => s.status === 'Available').length;
  const reserved = slots.filter((s) => s.status === 'Reserved').length;
  const occupied = slots.filter((s) => s.status === 'Occupied').length;
  const overdue = sessions.filter((s) => s.status === 'Overdue').length;

  return (
    <StaffShell pageTitle="Staff Overview">
      <div className="space-y-6">
        {/* Quick Operations Strip */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            to="/staff/qr-scanner"
            className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-blue-500 dark:border-slate-800 dark:bg-slate-900"
          >
            <QrCode className="h-5 w-5 text-blue-600" />
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                QR Gate Scanner
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Scan booking entry or exit pass
              </div>
            </div>
          </Link>
          <Link
            to="/staff/manual-verification"
            className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-blue-500 dark:border-slate-800 dark:bg-slate-900"
          >
            <Search className="h-5 w-5 text-slate-700 dark:text-slate-300" />
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                Manual Verification
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Lookup plate, booking ID, or phone
              </div>
            </div>
          </Link>
          <Link
            to="/staff/walk-in"
            className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-blue-500 dark:border-slate-800 dark:bg-slate-900"
          >
            <PlusCircle className="h-5 w-5 text-emerald-600" />
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                Walk-in Arrival
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Assign open bay to unbooked car
              </div>
            </div>
          </Link>
        </div>

        {/* Live Counters */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-500 dark:text-slate-400">Available Bays</div>
            <div className="mt-1 font-mono text-3xl font-bold text-emerald-600 dark:text-emerald-400">
              <AnimatedCounter value={available} />
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-500 dark:text-slate-400">Reserved Bays</div>
            <div className="mt-1 font-mono text-3xl font-bold text-blue-600 dark:text-blue-400">
              <AnimatedCounter value={reserved} />
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Occupied Bays</span>
              <Car className="h-4 w-4 text-rose-600" />
            </div>
            <div className="mt-1 font-mono text-3xl font-bold text-rose-600 dark:text-rose-400">
              <AnimatedCounter value={occupied} />
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Overdue Vehicles</span>
              <AlertTriangle className="h-4 w-4 text-amber-600" />
            </div>
            <div className="mt-1 font-mono text-3xl font-bold text-amber-600 dark:text-amber-400">
              <AnimatedCounter value={overdue} />
            </div>
          </div>
        </div>

        {/* Live Bay Grid */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Live Facility Grid
            </h2>
            <Link
              to="/staff/active-vehicles"
              className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              View {sessions.length} active vehicles
            </Link>
          </div>
          {loading ? (
            <div className="text-sm text-slate-500">Loading facility bays...</div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {slots.map((slot) => (
                <SlotGridCard key={slot._id} slot={slot} />
              ))}
            </div>
          )}
        </div>
      </div>
    </StaffShell>
  );
}
