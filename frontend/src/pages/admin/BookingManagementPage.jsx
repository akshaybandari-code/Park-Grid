import { useEffect, useState } from 'react';
import { AdminShell } from '../../layouts/AdminShell';
import { api } from '../../services/api';
import { useSocket } from '../../context/SocketContext';

export function BookingManagementPage() {
  const { socket } = useSocket();
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  const loadBookings = async () => {
    try {
      const { data } = await api.get(
        `/admin/bookings?status=${statusFilter}&bookingType=${typeFilter}`
      );
      if (data.success) setBookings(data.bookings);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBookings();
  }, [statusFilter, typeFilter]);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => void loadBookings();
    socket.on('booking:updated', refresh);
    socket.on('dashboard:refresh', refresh);
    return () => {
      socket.off('booking:updated', refresh);
      socket.off('dashboard:refresh', refresh);
    };
  }, [socket, statusFilter, typeFilter]);

  return (
    <AdminShell pageTitle="Booking Management">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="All">All Statuses</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Active">Active</option>
            <option value="Overdue">Overdue</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="All">All Booking Types</option>
            <option value="Online">Online</option>
            <option value="Walk-in">Walk-in</option>
          </select>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Booking ID</th>
                <th className="px-4 py-3">Driver / Customer</th>
                <th className="px-4 py-3">Vehicle</th>
                <th className="px-4 py-3">Bay</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Window</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                    Loading bookings...
                  </td>
                </tr>
              ) : bookings.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                    No bookings match this filter.
                  </td>
                </tr>
              ) : (
                bookings.map((b) => {
                  const owner =
                    b.userId && typeof b.userId === 'object' ? b.userId : null;
                  return (
                    <tr key={b._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-mono font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                        {b.bookingId}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div>{owner?.name || b.customerName || '—'}</div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {owner?.phone || b.customerPhone || ''}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono whitespace-nowrap">
                        {b.vehicleNumber}
                      </td>
                      <td className="px-4 py-3 font-mono whitespace-nowrap">
                        {b.slotId?.slotNumber}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">{b.bookingType}</td>
                      <td className="px-4 py-3 font-mono text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
                        <div>{new Date(b.startTime).toLocaleString()}</div>
                        <div>→ {new Date(b.expectedExitTime).toLocaleString()}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-semibold">
                        <span
                          className={
                            b.status === 'Overdue'
                              ? 'text-rose-600'
                              : b.status === 'Active'
                              ? 'text-emerald-600'
                              : b.status === 'Confirmed'
                              ? 'text-blue-600'
                              : 'text-slate-500'
                          }
                        >
                          {b.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums whitespace-nowrap">
                        ₹{b.payment?.totalAmount ?? b.estimatedAmount}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
