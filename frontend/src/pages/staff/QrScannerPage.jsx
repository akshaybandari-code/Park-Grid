import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, CheckCircle2, XCircle } from 'lucide-react';
import { AdminShell } from '../../layouts/AdminShell';
import { StaffShell } from '../../layouts/StaffShell';
import { useAuth } from '../../context/AuthContext';
import { QrCameraScanner } from '../../components/ui/QrCameraScanner';
import { api, extractApiError } from '../../services/api';

export function QrScannerPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const Shell = isAdmin ? AdminShell : StaffShell;
  const backTo = isAdmin ? '/admin' : '/staff';
  const backLabel = isAdmin ? 'Back to Admin' : 'Back to Overview';

  const [mode, setMode] = useState('entry');
  const [scanning, setScanning] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [scanResult, setScanResult] = useState(null);

  const [rejectionReason, setRejectionReason] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('Paid');
  const [paymentMethod, setPaymentMethod] = useState('Cash');

  const handleTokenDetected = async (qrToken) => {
    setScanning(true);
    setScanResult(null);
    try {
      const endpoint = mode === 'entry' ? '/staff/scan/entry' : '/staff/scan/exit';
      const { data } = await api.post(endpoint, { qrToken });
      setScanResult({
        booking: data.booking,
        session: data.session || data.existingSession || null,
        charges: data.charges || null,
        currency: data.currency || 'INR',
        matchedBy: data.matchedBy || 'QR_TOKEN',
      });
      toast.success(`Booking ${data.booking.bookingId} retrieved`);
    } catch (err) {
      toast.error(extractApiError(err, 'QR verification failed'));
    } finally {
      setScanning(false);
    }
  };

  const handleDecision = async (decision) => {
    if (!scanResult) return;
    if (decision === 'Rejected' && !rejectionReason.trim()) {
      toast.error('Please specify a rejection reason');
      return;
    }

    setSubmitting(true);
    try {
      const endpoint =
        mode === 'entry'
          ? `/staff/confirm-entry/${scanResult.booking._id}`
          : `/staff/confirm-exit/${scanResult.booking._id}`;

      await api.post(endpoint, {
        decision,
        rejectionReason: decision === 'Rejected' ? rejectionReason : undefined,
        verificationMethod: scanResult.matchedBy === 'BOOKING_ID' ? 'Manual' : 'QR',
        ...(mode === 'exit' && decision === 'OK'
          ? { paymentStatus, paymentMethod }
          : {}),
      });

      toast.success(
        decision === 'OK'
          ? mode === 'entry'
            ? 'Vehicle entry confirmed — slot marked Occupied'
            : 'Vehicle exit confirmed — session closed'
          : `${mode === 'entry' ? 'Entry' : 'Exit'} rejected and logged`
      );
      setScanResult(null);
      setRejectionReason('');
    } catch (err) {
      toast.error(extractApiError(err, 'Action could not be completed'));
    } finally {
      setSubmitting(false);
    }
  };

  const owner =
    scanResult?.booking.userId && typeof scanResult.booking.userId === 'object'
      ? scanResult.booking.userId
      : null;

  return (
    <Shell pageTitle={isAdmin ? 'Entry & Exit' : 'QR Scanner'}>
      <div className="mb-5">
        <Link
          to={backTo}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{backLabel}</span>
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-6">
          <div className="flex rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => {
                setMode('entry');
                setScanResult(null);
              }}
              className={`flex-1 rounded-md py-2 text-xs font-medium transition-colors ${
                mode === 'entry'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Gate Entrance Verification
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('exit');
                setScanResult(null);
              }}
              className={`flex-1 rounded-md py-2 text-xs font-medium transition-colors ${
                mode === 'exit'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Gate Exit Verification
            </button>
          </div>

          <QrCameraScanner onDetected={handleTokenDetected} loading={scanning} />
        </div>

        <div className="lg:col-span-6">
          {!scanResult ? (
            <div className="flex h-full min-h-[280px] items-center justify-center rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              Scan a booking QR pass or enter a PKG token / Booking ID (PKG-...) to inspect
              vehicle details and confirm {mode === 'entry' ? 'entrance' : 'exit'}.
            </div>
          ) : (
            <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-start justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
                <div>
                  <div className="font-mono text-xs text-blue-600 dark:text-blue-400">
                    {scanResult.booking.bookingId} · {scanResult.booking.bookingType}
                    {scanResult.matchedBy === 'BOOKING_ID' ? ' · Verified via Booking ID' : ''}
                  </div>
                  <h2 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
                    {scanResult.booking.vehicleNumber}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {scanResult.booking.vehicleType} · Status: {scanResult.booking.status}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500 dark:text-slate-400">Assigned Bay</div>
                  <div className="font-mono text-lg font-bold text-slate-900 dark:text-white">
                    {scanResult.booking.slotId?.slotNumber}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="block text-slate-500 dark:text-slate-400">Driver</span>
                  <span className="font-medium text-slate-900 dark:text-white">
                    {owner?.name || scanResult.booking.customerName || 'Registered Driver'}
                  </span>
                </div>
                <div>
                  <span className="block text-slate-500 dark:text-slate-400">Phone</span>
                  <span className="font-mono text-slate-900 dark:text-white">
                    {owner?.phone || scanResult.booking.customerPhone || '—'}
                  </span>
                </div>
                <div>
                  <span className="block text-slate-500 dark:text-slate-400">Expected Exit</span>
                  <span className="font-mono text-slate-900 dark:text-white tabular-nums">
                    {new Date(scanResult.booking.expectedExitTime).toLocaleString()}
                  </span>
                </div>
                {scanResult.session && (
                  <div>
                    <span className="block text-slate-500 dark:text-slate-400">Actual Entry</span>
                    <span className="font-mono text-slate-900 dark:text-white tabular-nums">
                      {new Date(scanResult.session.entryTime).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>

              {mode === 'exit' && scanResult.charges && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                    <span>Duration: {scanResult.charges.durationMinutes} min</span>
                    <span>
                      Base ₹{scanResult.charges.baseAmount} + Extra ₹
                      {scanResult.charges.extraAmount}
                    </span>
                  </div>
                  <div className="mt-2 flex items-baseline justify-between">
                    <span className="text-sm font-medium text-slate-900 dark:text-white">
                      Final Payable Amount
                    </span>
                    <span className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                      ₹{scanResult.charges.totalAmount}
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
                  Rejection Reason (required only if rejecting)
                </label>
                <input
                  type="text"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="e.g. Plate mismatch or unauthorized vehicle"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleDecision('Rejected')}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300"
                >
                  <XCircle className="h-4 w-4" />
                  Rejected
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleDecision('OK')}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {mode === 'entry' ? 'OK — Allow Entry' : 'OK — Confirm Exit'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
}
