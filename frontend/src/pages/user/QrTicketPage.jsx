import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { UserShell } from '../../layouts/UserShell';
import { api, extractApiError } from '../../services/api';
import { QrCodeCard } from '../../components/ui/QrCodeCard';
import { SkeletonCard } from '../../components/ui/Skeleton';

export function QrTicketPage() {
  const { id } = useParams();
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    api
      .get(`/bookings/${id}`)
      .then(({ data }) => {
        if (data.success) setBooking(data.booking);
      })
      .catch((err) => setError(extractApiError(err, 'Failed to load QR pass')))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <UserShell pageTitle="QR Gate Pass">
      <div className="space-y-6">
        <Link
          to="/user/bookings"
          className="no-print inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to My Bookings
        </Link>

        {loading ? (
          <SkeletonCard />
        ) : error || !booking || !booking.qrToken ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
            {error || 'QR verification token unavailable for this booking.'}
          </div>
        ) : (
          <QrCodeCard
            qrToken={booking.qrToken}
            bookingId={booking.bookingId}
            slotNumber={booking.slotId?.slotNumber}
            floor={booking.slotId?.floor}
            vehicleNumber={booking.vehicleNumber}
            startTime={booking.startTime}
            expectedExitTime={booking.expectedExitTime}
            status={booking.status}
          />
        )}
      </div>
    </UserShell>
  );
}
