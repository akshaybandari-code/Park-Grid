import { useState } from 'react';
import { toast } from 'sonner';
import { CheckCircle2, Search, XCircle } from 'lucide-react';
import { StaffShell } from '../../layouts/StaffShell';
import { api, extractApiError } from '../../services/api';

export function ManualVerificationPage() {
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState([]);
  const [selected, setSelected] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('Paid');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [submitting, setSubmitting] = useState(false);

  const runSearch = async (e) => {
    e?.preventDefault();
    if (query.trim().length < 2) {
      toast.error('Enter at least 2 characters (plate, booking ID, or phone)');
      return;
    }
    setSearching(true);
    try {
      const { data } = await api.post('/staff/manual/search', { query: query.trim() });
      setResults(data.results);
      setSelected(data.results[0] || null);
      if (data.results.length === 0) {
        toast.info('No matching bookings found');
      }
    } catch (err) {
      toast.error(extractApiError(err, 'Search failed'));
    } finally {
      setSearching(false);
    }
  };

  const handleAction = async (actionType, decision) => {
    if (!selected) return;
    if (decision === 'Rejected' && !rejectionReason.trim()) {
      toast.error('Enter a rejection reason');
      return;
    }
    setSubmitting(true);
    try {
      const endpoint =
        actionType === 'entry' ? '/staff/manual/entry' : '/staff/manual/exit';
      await api.post(endpoint, {
        bookingId: selected.booking._id,
        decision,
        rejectionReason: decision === 'Rejected' ? rejectionReason : undefined,
        ...(actionType === 'exit' && decision === 'OK'
          ? { paymentStatus, paymentMethod }
          : {}),
      });
      toast.success(
        decision === 'OK'
          ? actionType === 'entry'
            ? 'Manual entry verified — bay marked Occupied'
            : 'Manual exit confirmed — session closed'
          : 'Verification rejected and recorded'
      );
      setRejectionReason('');
      await runSearch();
    } catch (err) {
      toast.error(extractApiError(err, 'Verification failed'));
    } finally {
      setSubmitting(false);
    }
  };

  const owner =
    selected?.booking.userId && typeof selected.booking.userId === 'object'
      ? selected.booking.userId
      : null;

  return (
    <StaffShell pageTitle="Manual Verification">
      <div className="space-y-6">
        <form
          onSubmit={runSearch}
          className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by Vehicle Plate (KA01AB1234), Booking ID (PKG-...), or Phone"
              className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap"
          >
            {searching ? 'Searching...' : 'Search Booking'}
          </button>
        </form>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5">
            {results.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                Search results will appear here.
              </div>
            ) : (
              results.map((item) => (
                <button
                  key={item.booking._id}
                  type="button"
                  onClick={() => setSelected(item)}
                  className={`w-full rounded-xl border p-4 text-left transition-colors ${
                    selected?.booking._id === item.booking._id
                      ? 'border-blue-600 bg-blue-50/50 dark:border-blue-500 dark:bg-blue-950/30'
                      : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-slate-900 dark:text-white">
                      {item.booking.bookingId}
                    </span>
                    <span className="font-semibold text-blue-600 dark:text-blue-400">
                      {item.booking.status}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-sm font-bold text-slate-900 dark:text-white">
                    {item.booking.vehicleNumber}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Slot {item.booking.slotId?.slotNumber} · {item.booking.bookingType}
                  </div>
                </button>
              ))
            )}
          </div>

          <div className="lg:col-span-7">
            {!selected ? (
              <div className="flex min-h-[260px] items-center justify-center rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                Select a booking record to verify vehicle entry or exit manually.
              </div>
            ) : (
              <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-start justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
                  <div>
                    <div className="font-mono text-xs text-blue-600 dark:text-blue-400">
                      {selected.booking.bookingId} · {selected.booking.status}
                    </div>
                    <h2 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
                      {selected.booking.vehicleNumber} ({selected.booking.vehicleType})
                    </h2>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-500">Slot</span>
                    <div className="font-mono text-lg font-bold text-slate-900 dark:text-white">
                      {selected.booking.slotId?.slotNumber}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="block text-slate-500">Customer</span>
                    <span className="font-medium text-slate-900 dark:text-white">
                      {owner?.name || selected.booking.customerName || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500">Phone</span>
                    <span className="font-mono text-slate-900 dark:text-white">
                      {owner?.phone || selected.booking.customerPhone || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500">Scheduled Start</span>
                    <span className="font-mono tabular-nums">
                      {new Date(selected.booking.startTime).toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500">Expected Exit</span>
                    <span className="font-mono tabular-nums">
                      {new Date(selected.booking.expectedExitTime).toLocaleString()}
                    </span>
                  </div>
                </div>

                {selected.charges && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                    <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                      <span>Duration: {selected.charges.durationMinutes} min</span>
                      <span>
                        Base ₹{selected.charges.baseAmount} + Extra ₹
                        {selected.charges.extraAmount}
                      </span>
                    </div>
                    <div className="mt-2 flex items-baseline justify-between">
                      <span className="text-sm font-medium">Total Payable</span>
                      <span className="font-mono text-2xl font-bold tabular-nums">
                        ₹{selected.charges.totalAmount}
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <select
                        value={paymentStatus}
                        onChange={(e) => setPaymentStatus(e.target.value)}
                        className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                      >
                        <option value="Paid">Paid</option>
                        <option value="Pending">Pending</option>
                        <option value="Partially Paid">Partially Paid</option>
                      </select>
                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                      >
                        <option value="Cash">Cash</option>
                        <option value="UPI">UPI</option>
                        <option value="Card">Card</option>
                      </select>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Rejection Reason (required if rejecting)
                  </label>
                  <input
                    type="text"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Reason for denying entry or holding exit"
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>

                {selected.booking.status === 'Confirmed' && (
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleAction('entry', 'Rejected')}
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
                    >
                      <XCircle className="h-4 w-4" />
                      Rejected — Deny Entry
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleAction('entry', 'OK')}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      OK — Allow Entry
                    </button>
                  </div>
                )}

                {['Active', 'Overdue'].includes(selected.booking.status) && (
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleAction('exit', 'Rejected')}
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
                    >
                      <XCircle className="h-4 w-4" />
                      Rejected — Keep Active
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleAction('exit', 'OK')}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      OK — Confirm Exit
                    </button>
                  </div>
                )}

                {['Completed', 'Cancelled', 'Rejected'].includes(
                  selected.booking.status
                ) && (
                  <p className="text-xs text-slate-500">
                    This booking is {selected.booking.status.toLowerCase()} and requires no
                    further gate verification.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </StaffShell>
  );
}
