import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Search, X } from 'lucide-react';
import { AdminShell } from '../../layouts/AdminShell';
import { api, extractApiError } from '../../services/api';

export function UserManagementPage() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [historyUser, setHistoryUser] = useState(null);
  const [userBookings, setUserBookings] = useState([]);

  const loadUsers = async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'All') params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());
      const { data } = await api.get(`/admin/users?${params.toString()}`);
      if (data.success) setUsers(data.users);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadUsers();
  }, [statusFilter]);

  const toggleStatus = async (u) => {
    const id = u._id || u.id;
    const nextStatus = u.accountStatus === 'active' ? 'inactive' : 'active';
    try {
      await api.put(`/admin/users/${id}/status`, { accountStatus: nextStatus });
      toast.success(`${u.name} marked ${nextStatus}`);
      await loadUsers();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update status'));
    }
  };

  const openHistory = async (u) => {
    setHistoryUser(u);
    try {
      const { data } = await api.get(`/admin/users/${u._id || u.id}/bookings`);
      if (data.success) setUserBookings(data.bookings);
    } catch {
      setUserBookings([]);
    }
  };

  return (
    <AdminShell pageTitle="User Management">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void loadUsers()}
              placeholder="Search name, email, or phone..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="All">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <button
            type="button"
            onClick={() => void loadUsers()}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white dark:bg-blue-600"
          >
            Search
          </button>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Driver</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3 text-right">Bookings</th>
                <th className="px-4 py-3">Account</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    Loading users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No matching users found.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u._id || u.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                      {u.name}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{u.email}</td>
                    <td className="px-4 py-3 font-mono text-xs">{u.phone}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {u.bookingCount ?? 0}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`font-medium ${
                          u.accountStatus === 'active'
                            ? 'text-emerald-600'
                            : 'text-rose-600'
                        }`}
                      >
                        {u.accountStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => void openHistory(u)}
                        className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium hover:bg-slate-50 dark:border-slate-700"
                      >
                        History
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleStatus(u)}
                        className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium hover:bg-slate-50 dark:border-slate-700"
                      >
                        {u.accountStatus === 'active' ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {historyUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
            <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Booking History · {historyUser.name}
                </h3>
                <button
                  type="button"
                  onClick={() => setHistoryUser(null)}
                  className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-4 max-h-96 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800">
                {userBookings.length === 0 ? (
                  <p className="py-6 text-center text-sm text-slate-500">
                    No bookings for this user yet.
                  </p>
                ) : (
                  userBookings.map((b) => (
                    <div key={b._id} className="flex items-center justify-between py-3 text-xs">
                      <div>
                        <div className="font-mono font-semibold">{b.bookingId}</div>
                        <div className="text-slate-500">
                          {b.vehicleNumber} · Slot {b.slotId?.slotNumber}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold">{b.status}</div>
                        <div className="font-mono text-slate-500">₹{b.estimatedAmount}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
