import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Download } from 'lucide-react';
import { UserShell } from '../../layouts/UserShell';
import { api, extractApiError } from '../../services/api';
import { SkeletonTable } from '../../components/ui/Skeleton';

export function ParkingHistoryPaymentsPage() {
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get('/bookings/my'), api.get('/payments/my')])
      .then(([bRes, pRes]) => {
        if (bRes.data.success) setBookings(bRes.data.bookings);
        if (pRes.data.success) setPayments(pRes.data.payments);
      })
      .finally(() => setLoading(false));
  }, []);

  const totalSpent = payments
    .filter((p) => ['Paid', 'Partially Paid'].includes(p.paymentStatus))
    .reduce((acc, p) => acc + p.totalAmount, 0);

  const handleDownloadReceipt = async (bookingMongoId, bookingCode) => {
    try {
      const response = await api.get(`/bookings/${bookingMongoId}/receipt`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(response.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `receipt-${bookingCode}.txt`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Receipt downloaded');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to download receipt'));
    }
  };

  return (
    <UserShell pageTitle="Parking History & Payments">
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-500 dark:text-slate-400">Total Bookings</div>
            <div className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
              {bookings.length}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-500 dark:text-slate-400">Completed Sessions</div>
            <div className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
              {bookings.filter((b) => b.status === 'Completed').length}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-500 dark:text-slate-400">Total Settled</div>
            <div className="mt-1 font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              ₹{totalSpent.toLocaleString()}
            </div>
          </div>
        </div>

        {loading ? (
          <SkeletonTable rows={6} />
        ) : bookings.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            No parking history or payment records found yet.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Booking ID</th>
                  <th className="px-4 py-3">Vehicle</th>
                  <th className="px-4 py-3">Slot</th>
                  <th className="px-4 py-3">Entry / Expected</th>
                  <th className="px-4 py-3">Actual Exit</th>
                  <th className="px-4 py-3 text-right">Base</th>
                  <th className="px-4 py-3 text-right">Extra</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {bookings.map((b) => {
                  const s = b.session;
                  const p = b.payment;
                  const entry = s?.entryTime ? new Date(s.entryTime) : new Date(b.startTime);
                  const exit = s?.actualExitTime ? new Date(s.actualExitTime) : null;
                  const durationMins = exit
                    ? Math.max(1, Math.round((exit.getTime() - entry.getTime()) / 60000))
                    : null;

                  return (
                    <tr
                      key={b._id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-4 py-3 font-mono font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                        {b.bookingId}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {b.vehicleNumber}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-700 dark:text-slate-300">
                        {b.slotId?.slotNumber}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                        <div>In: {entry.toLocaleString()}</div>
                        <div>Exp: {new Date(b.expectedExitTime).toLocaleString()}</div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                        {exit ? (
                          <div>
                            <div>{exit.toLocaleString()}</div>
                            <div className="text-[11px] text-slate-400">
                              {durationMins} min
                            </div>
                          </div>
                        ) : (
                          b.status
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        ₹{p?.baseAmount ?? b.estimatedAmount}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-amber-600 tabular-nums">
                        ₹{p?.extraAmount ?? 0}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                        ₹{p?.totalAmount ?? b.estimatedAmount}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-xs font-medium">
                        {p?.paymentStatus || (b.status === 'Cancelled' ? 'Cancelled' : 'Pending')}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => void handleDownloadReceipt(b._id, b.bookingId)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                        >
                          <Download className="h-3 w-3" />
                          Receipt
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </UserShell>
  );
}
