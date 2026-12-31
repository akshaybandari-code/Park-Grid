import { useEffect, useState } from 'react';
import { StaffShell } from '../../layouts/StaffShell';
import { api } from '../../services/api';

export function StaffHistoryPage() {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/staff/activities')
      .then(({ data }) => {
        if (data.success) setActivities(data.activities);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <StaffShell pageTitle="Verification History">
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Action</th>
              <th className="px-4 py-3">Booking</th>
              <th className="px-4 py-3">Vehicle</th>
              <th className="px-4 py-3">Method</th>
              <th className="px-4 py-3">Decision</th>
              <th className="px-4 py-3">Staff / Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  Loading verification logs...
                </td>
              </tr>
            ) : activities.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                  No verification activity recorded yet.
                </td>
              </tr>
            ) : (
              activities.map((a) => {
                const staff =
                  a.staffId && typeof a.staffId === 'object' ? a.staffId : null;
                return (
                  <tr key={a._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {new Date(a.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-white whitespace-nowrap">
                      {a.action}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">
                      {a.bookingCode || '—'}
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold whitespace-nowrap">
                      {a.vehicleNumber}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{a.verificationMethod}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          a.decision === 'OK' ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {a.decision}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                      {staff?.name || 'Staff'}
                      {a.rejectionReason ? ` · ${a.rejectionReason}` : ''}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </StaffShell>
  );
}
