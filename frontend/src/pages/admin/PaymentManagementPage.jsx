import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { AdminShell } from '../../layouts/AdminShell';
import { api, extractApiError } from '../../services/api';

export function PaymentManagementPage() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadPayments = async () => {
    try {
      const { data } = await api.get('/admin/payments');
      if (data.success) setPayments(data.payments);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPayments();
  }, []);

  const updatePaymentStatus = async (paymentId, paymentStatus) => {
    try {
      await api.post('/staff/payments/record', {
        paymentId,
        paymentStatus,
        paymentMethod: 'Recorded',
      });
      toast.success(`Payment updated to ${paymentStatus}`);
      await loadPayments();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update payment'));
    }
  };

  return (
    <AdminShell pageTitle="Payment Management">
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Booking</th>
              <th className="px-4 py-3">Vehicle</th>
              <th className="px-4 py-3 text-right">Base</th>
              <th className="px-4 py-3 text-right">Extra</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3">Method</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {loading ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                  Loading payments...
                </td>
              </tr>
            ) : payments.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                  No payment records yet.
                </td>
              </tr>
            ) : (
              payments.map((p) => {
                const b = p.bookingId;
                return (
                  <tr key={p._id}>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {new Date(p.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold whitespace-nowrap">
                      {b?.bookingId}
                    </td>
                    <td className="px-4 py-3 font-mono whitespace-nowrap">
                      {b?.vehicleNumber}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      ₹{p.baseAmount}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-amber-600 tabular-nums">
                      ₹{p.extraAmount}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">
                      ₹{p.totalAmount}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">{p.paymentMethod}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <select
                        value={p.paymentStatus}
                        onChange={(e) => void updatePaymentStatus(p._id, e.target.value)}
                        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
                      >
                        <option value="Paid">Paid</option>
                        <option value="Pending">Pending</option>
                        <option value="Partially Paid">Partially Paid</option>
                        <option value="Refunded">Refunded</option>
                      </select>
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
