import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AdminShell } from '../../layouts/AdminShell';
import { useSocket } from '../../context/SocketContext';
import { api } from '../../services/api';
import { AnimatedCounter } from '../../components/ui/AnimatedCounter';
import { SkeletonCard } from '../../components/ui/Skeleton';

const OCCUPANCY_PALETTE = {
  Available: '#111111',
  Reserved: '#52525B',
  Occupied: '#A1A1AA',
  Maintenance: '#D4D4D8',
};

const CHART_TOOLTIP_STYLE = {
  backgroundColor: '#000000',
  border: '1px solid #3F3F46',
  borderRadius: '8px',
  color: '#FFFFFF',
  fontSize: '12px',
};

export function AdminOverviewPage() {
  const { socket } = useSocket();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    try {
      const res = await api.get('/admin/dashboard');
      if (res.data.success) setData(res.data);
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDashboard();
  }, []);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => void loadDashboard();
    socket.on('dashboard:refresh', refresh);
    socket.on('slot:updated', refresh);
    socket.on('payment:updated', refresh);
    return () => {
      socket.off('dashboard:refresh', refresh);
      socket.off('slot:updated', refresh);
      socket.off('payment:updated', refresh);
    };
  }, [socket]);

  const stats = data?.stats;

  const kpiCards = stats
    ? [
        { label: 'Total Parking Slots', value: stats.totalSlots, color: 'text-slate-900 dark:text-white' },
        { label: 'Available Slots', value: stats.availableSlots, color: 'text-emerald-600 dark:text-emerald-400' },
        { label: 'Reserved Slots', value: stats.reservedSlots, color: 'text-blue-600 dark:text-blue-400' },
        { label: 'Occupied Slots', value: stats.occupiedSlots, color: 'text-rose-600 dark:text-rose-400' },
        { label: 'Maintenance Slots', value: stats.maintenanceSlots, color: 'text-slate-500' },
        { label: 'Active Sessions', value: stats.activeSessions, color: 'text-slate-900 dark:text-white' },
        { label: 'Overdue Vehicles', value: stats.overdueVehicles, color: 'text-amber-600 dark:text-amber-400' },
        { label: 'Registered Users', value: stats.totalUsers, color: 'text-slate-900 dark:text-white' },
        {
          label: 'Total Revenue',
          value: stats.totalRevenue,
          prefix: '₹',
          color: 'text-emerald-600 dark:text-emerald-400',
        },
      ]
    : [];

  return (
    <AdminShell pageTitle="Admin Overview">
      <div className="space-y-6">
        {/* 9 Live KPI Cards */}
        {loading ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 9 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
            {kpiCards.map((k) => (
              <div
                key={k.label}
                className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="text-xs text-slate-500 dark:text-slate-400">{k.label}</div>
                <div className={`mt-2 font-mono text-2xl font-bold ${k.color}`}>
                  <AnimatedCounter value={k.value} prefix={k.prefix} />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Charts Row */}
        {data && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Parking Occupancy Breakdown
              </h2>
              <div className="mt-4 h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.charts.occupancy}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={80}
                      paddingAngle={3}
                    >
                      {data.charts.occupancy.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={OCCUPANCY_PALETTE[entry.name] || entry.color}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      itemStyle={{ color: '#FFFFFF' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                {data.charts.occupancy.map((o) => (
                  <div key={o.name} className="flex items-center justify-between">
                    <span className="text-slate-600 dark:text-slate-400">{o.name}</span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                      {o.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                7-Day Revenue (₹)
              </h2>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.charts.dailyTrends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#71717A" strokeOpacity={0.25} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#71717A' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#71717A' }} />
                    <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      itemStyle={{ color: '#FFFFFF' }}
                    />
                    <Bar dataKey="revenue" fill="#18181B" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Daily Bookings Trend
              </h2>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.charts.dailyTrends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#71717A" strokeOpacity={0.25} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#71717A' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#71717A' }} />
                    <Tooltip
                      contentStyle={CHART_TOOLTIP_STYLE}
                      itemStyle={{ color: '#FFFFFF' }}
                    />
                    <Area
                      type="monotone"
                      dataKey="bookings"
                      stroke="#18181B"
                      fill="#71717A"
                      fillOpacity={0.2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* Lists Row */}
        {data && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Overdue Vehicles */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Overdue Vehicles ({data.overdueVehicles.length})
              </h2>
              {data.overdueVehicles.length === 0 ? (
                <p className="mt-4 text-xs text-slate-500">No overdue vehicles right now.</p>
              ) : (
                <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
                  {data.overdueVehicles.map((s) => {
                    const slot = s.slotId;
                    return (
                      <div key={s._id} className="flex items-center justify-between py-3 text-xs">
                        <div>
                          <div className="font-mono font-semibold text-rose-600">
                            {s.vehicleNumber} · Bay {slot?.slotNumber}
                          </div>
                          <div className="text-slate-500 tabular-nums">
                            Exp: {new Date(s.expectedExitTime).toLocaleTimeString()}
                          </div>
                        </div>
                        <div className="font-mono font-bold text-slate-900 dark:text-white">
                          ₹{s.liveCharges?.totalAmount ?? 0}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Recent Activities */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Recent Staff Activities
              </h2>
              {data.recentActivities.length === 0 ? (
                <p className="mt-4 text-xs text-slate-500">No staff verification activity yet.</p>
              ) : (
                <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
                  {data.recentActivities.slice(0, 6).map((a) => (
                    <div key={a._id} className="py-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-slate-900 dark:text-white">
                          {a.action} · <span className="font-mono">{a.vehicleNumber}</span>
                        </span>
                        <span
                          className={
                            a.decision === 'OK' ? 'text-emerald-600 font-semibold' : 'text-rose-600 font-semibold'
                          }
                        >
                          {a.decision}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {a.verificationMethod} ·{' '}
                        {new Date(a.createdAt).toLocaleTimeString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recently Registered Users */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Recently Registered Users
              </h2>
              {data.recentUsers.length === 0 ? (
                <p className="mt-4 text-xs text-slate-500">No driver accounts registered yet.</p>
              ) : (
                <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
                  {data.recentUsers.map((u) => (
                    <div key={u._id || u.id} className="py-2.5 text-xs">
                      <div className="font-medium text-slate-900 dark:text-white">{u.name}</div>
                      <div className="text-slate-500">
                        {u.email} · <span className="font-mono">{u.phone}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
