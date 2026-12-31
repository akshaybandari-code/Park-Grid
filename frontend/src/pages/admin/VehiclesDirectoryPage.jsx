import { useEffect, useState } from 'react';
import { AdminShell } from '../../layouts/AdminShell';
import { api } from '../../services/api';

export function VehiclesDirectoryPage() {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/vehicles')
      .then(({ data }) => {
        if (data.success) setVehicles(data.vehicles);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <AdminShell pageTitle="Registered Vehicles">
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3">Registration</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Model</th>
              <th className="px-4 py-3">Color</th>
              <th className="px-4 py-3">Owner</th>
              <th className="px-4 py-3">Registered</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Loading vehicles...
                </td>
              </tr>
            ) : vehicles.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  No registered vehicles yet.
                </td>
              </tr>
            ) : (
              vehicles.map((v) => {
                const owner =
                  v.userId && typeof v.userId === 'object' ? v.userId : null;
                return (
                  <tr key={v._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-mono font-semibold text-slate-900 dark:text-white">
                      {v.vehicleNumber}
                    </td>
                    <td className="px-4 py-3">{v.vehicleType}</td>
                    <td className="px-4 py-3">{v.vehicleModel}</td>
                    <td className="px-4 py-3">{v.vehicleColor}</td>
                    <td className="px-4 py-3">
                      {owner ? `${owner.name} (${owner.phone})` : '—'}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums">
                      {new Date(v.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
