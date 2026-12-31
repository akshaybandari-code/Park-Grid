import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, QrCode, ShieldCheck, Clock, Car } from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { api } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { SlotGridCard } from '../../components/ui/SlotGridCard';
import { AnimatedCounter } from '../../components/ui/AnimatedCounter';

export function LandingPage() {
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(true);
  const { socket } = useSocket();

  useEffect(() => {
    let mounted = true;
    api
      .get('/parking/slots')
      .then(({ data }) => {
        if (mounted && data.success) setSlots(data.slots);
      })
      .catch(() => {
        // graceful fallback if DB not configured yet
      })
      .finally(() => {
        if (mounted) setLoadingSlots(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!socket) return;
    const onUpdated = (updated) => {
      setSlots((prev) =>
        prev.some((s) => s._id === updated._id)
          ? prev.map((s) => (s._id === updated._id ? updated : s))
          : [...prev, updated]
      );
    };
    const onCreated = (created) => {
      setSlots((prev) =>
        prev.some((s) => s._id === created._id) ? prev : [...prev, created]
      );
    };
    const onDeleted = ({ _id }) => {
      setSlots((prev) => prev.filter((s) => s._id !== _id));
    };

    socket.on('slot:updated', onUpdated);
    socket.on('slot:created', onCreated);
    socket.on('slot:deleted', onDeleted);
    return () => {
      socket.off('slot:updated', onUpdated);
      socket.off('slot:created', onCreated);
      socket.off('slot:deleted', onDeleted);
    };
  }, [socket]);

  const availableCount = slots.filter((s) => s.status === 'Available').length;
  const reservedCount = slots.filter((s) => s.status === 'Reserved').length;
  const occupiedCount = slots.filter((s) => s.status === 'Occupied').length;

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-10 px-6 py-16 lg:grid-cols-12 lg:py-20">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-xs font-medium tracking-wide text-blue-600 dark:text-blue-400">
              Real-Time Facility Operations · Live Bay Availability
            </p>
            <h1
              className="mt-3 font-display font-bold tracking-tight text-slate-900 dark:text-white text-balance"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)', lineHeight: 1.08 }}
            >
              Smart Parking. Simple Arrivals.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
              Reserve open bays online with instant Socket.IO slot updates, verify arrivals
              through QR passes or manual license plate lookup, and manage walk-in vehicles
              from one unified operations platform.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/parking"
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap shrink-0"
              >
                Find Parking
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/features"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                Explore Features
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-72 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 lg:h-full lg:min-h-[380px] dark:border-slate-800">
              <img
                src="/src/assets/images/hero_smart_parking_1797402182619.jpg"
                alt="Modern multi-level smart parking structure with overhead bay status indicators"
                className="h-full w-full object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-4 text-white">
                <div>
                  <p className="text-xs text-slate-300">Live Facility Telemetry</p>
                  <p className="mt-0.5 font-display text-lg font-semibold">
                    Synchronized Bay Grid
                  </p>
                </div>
                <div className="flex items-center gap-5 text-xs">
                  <div>
                    <span className="block text-slate-300">Available</span>
                    <span className="font-mono text-base font-semibold text-emerald-400">
                      <AnimatedCounter value={availableCount} />
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-300">Reserved</span>
                    <span className="font-mono text-base font-semibold text-blue-400">
                      <AnimatedCounter value={reservedCount} />
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-300">Occupied</span>
                    <span className="font-mono text-base font-semibold text-rose-400">
                      <AnimatedCounter value={occupiedCount} />
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-column summary strip below hero */}
        <div className="border-t border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/40">
          <div className="mx-auto grid max-w-7xl grid-cols-2 divide-y divide-slate-200 sm:grid-cols-4 sm:divide-x sm:divide-y-0 dark:divide-slate-800">
            <div className="px-6 py-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Total Facility Bays</div>
              <div className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white">
                <AnimatedCounter value={slots.length} />
              </div>
            </div>
            <div className="px-6 py-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Open Right Now</div>
              <div className="mt-1 font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                <AnimatedCounter value={availableCount} />
              </div>
            </div>
            <div className="px-6 py-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Verification Modes</div>
              <div className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-white">
                QR Pass &amp; Manual
              </div>
            </div>
            <div className="px-6 py-5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Walk-In Dispatch</div>
              <div className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-white">
                Instant Bay Assignment
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Parking Grid Preview */}
      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Live Parking Availability
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Real-time bay status synced directly from the facility database.
            </p>
          </div>
          <Link
            to="/parking"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
          >
            View all {slots.length} bays
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {loadingSlots ? (
            Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              />
            ))
          ) : slots.length > 0 ? (
            slots.slice(0, 8).map((slot) => <SlotGridCard key={slot._id} slot={slot} />)
          ) : (
            <div className="col-span-full rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              Connect your MongoDB Atlas cluster to view live bay availability.
            </div>
          )}
        </div>
      </section>

      {/* How It Works */}
      <section className="border-y border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-900/40">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              How It Works
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Built for both pre-booked commuters and unexpected walk-in arrivals.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                num: '01.',
                title: 'Inspect Live Bays',
                desc: 'Filter open bays by floor, vehicle category, and hourly pricing with zero page reloads.',
              },
              {
                num: '02.',
                title: 'Confirm & Get QR',
                desc: 'Atomic reservation prevents double-booking and issues an opaque, printable QR gate pass.',
              },
              {
                num: '03.',
                title: 'QR or Manual Check',
                desc: 'Attendants scan your QR pass or verify your vehicle plate manually with OK or Rejected logging.',
              },
              {
                num: '04.',
                title: 'Transparent Billing',
                desc: 'Actual timestamps calculate base hours, grace period, and overdue blocks accurately at exit.',
              },
            ].map((step, idx) => (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.05, duration: 0.25 }}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-6 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                  {step.num}
                </div>
                <h3 className="mt-2 font-display text-base font-semibold text-slate-900 dark:text-white">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {step.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Bento Capabilities & Verification Section */}
      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
            <div className="grid h-full grid-cols-1 md:grid-cols-2">
              <div className="flex flex-col justify-between p-6">
                <div>
                  <div className="inline-flex items-center gap-2 text-xs font-medium text-blue-600 dark:text-blue-400">
                    <QrCode className="h-4 w-4" />
                    Dual Verification
                  </div>
                  <h3 className="mt-3 font-display text-xl font-bold text-slate-900 dark:text-white">
                    QR Gate Scanning &amp; Manual Plate Lookup
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    QR scanning is optional, never mandatory. Staff can scan opaque booking
                    tokens via device camera or search by registration plate, booking ID, or
                    phone number with identical backend validation.
                  </p>
                </div>
                <div className="mt-6 space-y-2 border-t border-slate-200 pt-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    <span>OK / Rejected decision audit log</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
                    <span>Zero PII stored inside QR code tokens</span>
                  </div>
                </div>
              </div>
              <div className="h-64 md:h-auto">
                <img
                  src="/src/assets/images/feature_qr_entry_1797402184734.jpg"
                  alt="Driver presenting smartphone QR pass at smart parking gate terminal"
                  className="h-full w-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="h-48 w-full overflow-hidden">
              <img
                src="/src/assets/images/feature_facility_overview_1797402185074.jpg"
                alt="Clean indoor smart parking deck with numbered bays"
                className="h-full w-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="p-6">
              <div className="flex items-center gap-4 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5 text-slate-900 dark:text-white">
                  <Car className="h-3.5 w-3.5 text-blue-600" /> Walk-in Dispatch
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1.5 text-slate-900 dark:text-white">
                  <Clock className="h-3.5 w-3.5 text-amber-600" /> Overdue Protection
                </span>
              </div>
              <h3 className="mt-2 font-display text-lg font-bold text-slate-900 dark:text-white">
                Overdue Vehicles Stay Marked Occupied
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Slots are never released automatically when an expected exit timestamp passes.
                Overdue sessions alert drivers, compute configurable block fees, and await
                verified staff exit confirmation.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Conversion Banner */}
      <section className="border-t border-slate-200 bg-black py-14 text-white dark:border-slate-800">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-6 md:flex-row md:items-center">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">
              Ready to reserve your next arrival?
            </h2>
            <p className="mt-1 text-sm text-neutral-300">
              Create a driver account in seconds or sign in to access your role dashboard.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/register"
              className="rounded-lg bg-white px-5 py-2.5 text-sm font-medium text-black transition-colors hover:bg-neutral-200 whitespace-nowrap shrink-0"
            >
              Create Account
            </Link>
            <Link
              to="/login"
              className="rounded-lg border border-neutral-600 bg-transparent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-neutral-900 whitespace-nowrap shrink-0"
            >
              Sign In
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
