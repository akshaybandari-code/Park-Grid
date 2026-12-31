import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';
import { AdminShell } from '../../layouts/AdminShell';
import { api, extractApiError } from '../../services/api';
import { PasswordInput } from '../../components/ui/PasswordInput';

export function StaffManagementPage() {
  const [staff, setStaff] = useState([]);
  const [activities, setActivities] = useState([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [creating, setCreating] = useState(false);

  const loadData = async () => {
    const [sRes, aRes] = await Promise.all([
      api.get('/admin/staff'),
      api.get('/staff/activities'),
    ]);
    if (sRes.data.success) setStaff(sRes.data.staff);
    if (aRes.data.success) setActivities(aRes.data.activities);
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.post('/admin/staff', { name, email, phone, password });
      toast.success('Staff credentials created');
      setName('');
      setEmail('');
      setPhone('');
      setPassword('');
      await loadData();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not create staff account'));
    } finally {
      setCreating(false);
    }
  };

  const toggleStaffStatus = async (s) => {
    const nextStatus = s.accountStatus === 'active' ? 'inactive' : 'active';
    try {
      await api.put(`/admin/users/${s._id || s.id}/status`, {
        accountStatus: nextStatus,
      });
      toast.success(`${s.name} marked ${nextStatus}`);
      await loadData();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update staff status'));
    }
  };

  return (
    <AdminShell pageTitle="Staff Management">
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Create Staff Account
              </h2>
              <form onSubmit={handleCreateStaff} className="mt-4 space-y-3.5">
                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
                <input
                  type="email"
                  required
                  placeholder="Staff Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
                <input
                  type="tel"
                  required
                  placeholder="Phone Number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
                <PasswordInput
                  required
                  minLength={8}
                  placeholder="Password (min 8 chars)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
                <button
                  type="submit"
                  disabled={creating}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-blue-600"
                >
                  <Plus className="h-4 w-4" />
                  {creating ? 'Creating...' : 'Create Staff Credentials'}
                </button>
              </form>
            </div>
          </div>

          <div className="lg:col-span-8">
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Staff Name</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3 text-right">Verifications</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {staff.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                        No parking staff accounts created yet.
                      </td>
                    </tr>
                  ) : (
                    staff.map((s) => (
                      <tr key={s._id || s.id}>
                        <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                          {s.name}
                        </td>
                        <td className="px-4 py-3">{s.email}</td>
                        <td className="px-4 py-3 font-mono text-xs">{s.phone}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">
                          {s.activityCount ?? 0}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={
                              s.accountStatus === 'active'
                                ? 'font-medium text-emerald-600'
                                : 'font-medium text-rose-600'
                            }
                          >
                            {s.accountStatus}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => void toggleStaffStatus(s)}
                            className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium hover:bg-slate-50 dark:border-slate-700"
                          >
                            {s.accountStatus === 'active' ? 'Deactivate' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Staff Verification Audit Log */}
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Entry &amp; Exit Verification History
            </h2>
          </div>
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Staff</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Vehicle</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Decision</th>
                <th className="px-4 py-3">Reason / Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {activities.map((a) => {
                const st =
                  a.staffId && typeof a.staffId === 'object' ? a.staffId : null;
                return (
                  <tr key={a._id}>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {new Date(a.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{st?.name || 'Staff'}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{a.action}</td>
                    <td className="px-4 py-3 font-mono font-semibold whitespace-nowrap">
                      {a.vehicleNumber}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{a.verificationMethod}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={
                          a.decision === 'OK'
                            ? 'font-semibold text-emerald-600'
                            : 'font-semibold text-rose-600'
                        }
                      >
                        {a.decision}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {a.rejectionReason || '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
