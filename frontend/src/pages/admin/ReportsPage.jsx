import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Database, Download, FileSpreadsheet } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AdminShell } from '../../layouts/AdminShell';
import { api, extractApiError } from '../../services/api';

const REPORT_TOOLTIP_STYLE = {
  backgroundColor: '#000000',
  border: '1px solid #3F3F46',
  borderRadius: '8px',
  color: '#FFFFFF',
  fontSize: '12px',
};

export function ReportsPage() {
  const [reports, setReports] = useState(null);
  const [files, setFiles] = useState([]);
  const [logSummary, setLogSummary] = useState(null);
  const [sqliteDemo, setSqliteDemo] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadFilesAndLogs = async () => {
    try {
      const { data } = await api.get('/admin/reports/files');
      if (data.success) {
        setFiles(data.files);
        setLogSummary(data.logSummary);
      }
    } catch {
      // handled
    }
  };

  useEffect(() => {
    Promise.all([
      api.get('/admin/reports').catch(() => null),
      api.get('/admin/reports/files').catch(() => null),
      api.get('/admin/sqlite-demo').catch(() => null),
    ])
      .then(([repRes, filesRes, sqlRes]) => {
        if (repRes?.data?.success) setReports(repRes.data.reports);
        if (filesRes?.data?.success) {
          setFiles(filesRes.data.files);
          setLogSummary(filesRes.data.logSummary);
        }
        if (sqlRes?.data?.success) setSqliteDemo(sqlRes.data.demo);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleGenerateCsv = async () => {
    setExporting(true);
    try {
      const { data } = await api.post('/admin/reports/generate-csv');
      toast.success(`Streamed ${data.rowCount} rows into ${data.filename}`);
      await loadFilesAndLogs();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to generate CSV report'));
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadReport = async (filename) => {
    try {
      const response = await api.get(
        `/admin/reports/download/${encodeURIComponent(filename)}`,
        { responseType: 'blob' }
      );
      const url = URL.createObjectURL(response.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to download report'));
    }
  };

  return (
    <AdminShell pageTitle="Reports & Analytics">
      <div className="space-y-6">
        {loading || !reports ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            Loading facility analytics...
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Floor Utilization
              </h2>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={reports.slotUtilization}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#71717A" strokeOpacity={0.25} />
                    <XAxis dataKey="_id" tick={{ fontSize: 12, fill: '#71717A' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#71717A' }} />
                    <Tooltip
                      contentStyle={REPORT_TOOLTIP_STYLE}
                      itemStyle={{ color: '#FFFFFF' }}
                    />
                    <Bar dataKey="available" fill="#18181B" name="Available" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="occupied" fill="#A1A1AA" name="Occupied" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Revenue by Payment Method
              </h2>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={reports.revenueByMethod}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#71717A" strokeOpacity={0.25} />
                    <XAxis dataKey="_id" tick={{ fontSize: 12, fill: '#71717A' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#71717A' }} />
                    <Tooltip
                      contentStyle={REPORT_TOOLTIP_STYLE}
                      itemStyle={{ color: '#FFFFFF' }}
                    />
                    <Bar dataKey="amount" fill="#18181B" name="Revenue (₹)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Bookings by Type &amp; Status
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                <div className="space-y-2">
                  <div className="text-xs font-medium text-slate-500">By Type</div>
                  {reports.bookingsByType.map((t) => (
                    <div key={t._id} className="flex justify-between">
                      <span>{t._id}</span>
                      <span className="font-mono font-semibold tabular-nums">{t.count}</span>
                    </div>
                  ))}
                </div>
                <div className="space-y-2">
                  <div className="text-xs font-medium text-slate-500">By Status</div>
                  {reports.bookingsByStatus.map((s) => (
                    <div key={s._id} className="flex justify-between">
                      <span>{s._id}</span>
                      <span className="font-mono font-semibold tabular-nums">{s.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Verification Outcomes
              </h2>
              <div className="mt-4 divide-y divide-slate-200 text-sm dark:divide-slate-800">
                {reports.verificationsByDecision.length === 0 ? (
                  <p className="text-xs text-slate-500">No verification records yet.</p>
                ) : (
                  reports.verificationsByDecision.map((v, i) => (
                    <div key={i} className="flex items-center justify-between py-2.5">
                      <span>
                        {v._id.method} ·{' '}
                        <span
                          className={
                            v._id.decision === 'OK'
                              ? 'font-semibold text-emerald-600'
                              : 'font-semibold text-rose-600'
                          }
                        >
                          {v._id.decision}
                        </span>
                      </span>
                      <span className="font-mono font-semibold tabular-nums">{v.count}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* File Handling & Stream CSV Exports (Modules 6 & 7) */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Stream CSV Report Exports
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Pipes MongoDB records through a Node.js Transform stream into server-side report files.
                </p>
              </div>
              <button
                type="button"
                disabled={exporting}
                onClick={() => void handleGenerateCsv()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-blue-600 whitespace-nowrap"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                {exporting ? 'Streaming CSV...' : 'Export Bookings CSV'}
              </button>
            </div>

            <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
              {files.length === 0 ? (
                <p className="py-4 text-xs text-slate-500">
                  No generated report files yet. Click Export Bookings CSV to create one.
                </p>
              ) : (
                files.slice(0, 8).map((f) => (
                  <div
                    key={f.filename}
                    className="flex items-center justify-between py-2.5 text-xs"
                  >
                    <div>
                      <div className="font-mono font-medium text-slate-900 dark:text-white">
                        {f.filename}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {f.sizeBytes} bytes · {new Date(f.updatedAt).toLocaleString()}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDownloadReport(f.filename)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium hover:bg-slate-50 dark:border-slate-700"
                    >
                      <Download className="h-3 w-3" />
                      Download
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Activity Log Stream Summary
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Parsed line-by-line from <code className="font-mono">activity.log</code> via
              fs.createReadStream + Transform.
            </p>
            {logSummary ? (
              <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                  <span className="text-slate-500">Entries Confirmed</span>
                  <div className="mt-1 font-mono text-lg font-bold text-emerald-600 tabular-nums">
                    {logSummary.entriesConfirmed}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                  <span className="text-slate-500">Exits Confirmed</span>
                  <div className="mt-1 font-mono text-lg font-bold text-blue-600 tabular-nums">
                    {logSummary.exitsConfirmed}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                  <span className="text-slate-500">Walk-ins</span>
                  <div className="mt-1 font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums">
                    {logSummary.walkIns}
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                  <span className="text-slate-500">Rejections</span>
                  <div className="mt-1 font-mono text-lg font-bold text-rose-600 tabular-nums">
                    {logSummary.rejections}
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-xs text-slate-500">No log entries streamed yet.</p>
            )}
          </div>
        </div>

        {/* SQLite Relational Demo Inspector (Module 2) */}
        {sqliteDemo && (
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-blue-600" />
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  SQLite Relational Database Demo (JOIN &amp; Aggregate Queries)
                </h2>
              </div>
              <div className="font-mono text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                Paid Rows: {String(sqliteDemo.revenueSummary?.paid_count ?? 0)} · SQL Revenue: ₹
                {String(sqliteDemo.revenueSummary?.total_revenue ?? 0)}
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                  <tr>
                    <th className="px-3 py-2">Booking Code</th>
                    <th className="px-3 py-2">Driver (INNER JOIN users)</th>
                    <th className="px-3 py-2">Vehicle (INNER JOIN vehicles)</th>
                    <th className="px-3 py-2">Slot (INNER JOIN slots)</th>
                    <th className="px-3 py-2">Session (LEFT JOIN)</th>
                    <th className="px-3 py-2 text-right">Payment (LEFT JOIN)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {sqliteDemo.bookingPaymentJoin.map((row, idx) => (
                    <tr key={idx}>
                      <td className="px-3 py-2 font-mono font-semibold">
                        {String(row.booking_code)}
                      </td>
                      <td className="px-3 py-2">{String(row.driver_name)}</td>
                      <td className="px-3 py-2 font-mono">{String(row.vehicle_number)}</td>
                      <td className="px-3 py-2 font-mono">{String(row.slot_number)}</td>
                      <td className="px-3 py-2">{String(row.session_status || '—')}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">
                        {row.total_amount !== null && row.total_amount !== undefined
                          ? `₹${String(row.total_amount)} (${String(row.payment_status)})`
                          : 'Pending'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
