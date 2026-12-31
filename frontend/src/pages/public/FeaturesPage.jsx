import { Link } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Car,
  Clock,
  CreditCard,
  QrCode,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';

const FEATURES = [
  {
    icon: Activity,
    title: 'Socket.IO Live Slot Grid',
    desc: 'Every reservation, gate entry, maintenance toggle, and exit broadcasts immediately across connected dashboards.',
  },
  {
    icon: QrCode,
    title: 'Opaque QR Gate Passes',
    desc: 'Bookings issue high-entropy tokens hashed with SHA-256 on the server—no personal data is encoded in the QR code.',
  },
  {
    icon: Search,
    title: 'Optional Manual Verification',
    desc: 'Attendants can verify arrivals via plate number, booking ID, or customer phone when a QR pass is unavailable.',
  },
  {
    icon: Car,
    title: 'Walk-In Gate Dispatch',
    desc: 'Register unbooked arrivals in seconds, assign open non-conflicting bays, and issue an optional printable receipt.',
  },
  {
    icon: Clock,
    title: 'Expiry & Overdue Safeguards',
    desc: 'Occupied bays stay locked until physical exit confirmation. Extension requests validate against upcoming schedules.',
  },
  {
    icon: CreditCard,
    title: 'Configurable Pricing Rules',
    desc: 'Admins configure first-hour rates, additional hourly rates, grace periods, and overdue block charges cleanly.',
  },
  {
    icon: ShieldCheck,
    title: 'Role-Based Access Control',
    desc: 'Dedicated workspaces for Drivers, Parking Staff, and Facility Admins backed by JWT and server-side validation.',
  },
  {
    icon: BarChart3,
    title: 'MongoDB Analytics & Reports',
    desc: 'Live revenue trends, occupancy breakdowns, verification decision audits, and floor utilization metrics.',
  },
];

export function FeaturesPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-6 py-16">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
            Platform Capabilities
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Complete facility control from gate entry to revenue reconciliation
          </h1>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
            Designed around real parking operations—preventing conflicting reservations,
            enforcing physical exit confirmation, and syncing all roles in real time.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
              >
                <Icon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                <h2 className="mt-4 font-display text-base font-semibold text-slate-900 dark:text-white">
                  {f.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {f.desc}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-12 flex flex-wrap items-center gap-4 border-t border-slate-200 pt-8 dark:border-slate-800">
          <Link
            to="/parking"
            className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            Check Live Availability
          </Link>
          <Link
            to="/register"
            className="rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            Create Driver Account
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}
