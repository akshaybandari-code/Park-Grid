import { PublicLayout } from '../../layouts/PublicLayout';

export function AboutPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-5xl px-6 py-16 space-y-12">
        <div>
          <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
            About ParkGrid
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Reliable parking operations for modern urban facilities
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
            ParkGrid unifies online reservations, walk-in gate arrivals, QR and manual attendant
            verification, and live MongoDB Atlas telemetry into a single cohesive system.
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
          <img
            src="/src/assets/images/feature_facility_overview_1797402185074.jpg"
            alt="Modern multi-floor smart parking facility interior"
            className="h-80 w-full object-cover"
            referrerPolicy="no-referrer"
          />
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Atomic Bay Locking
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Time-window overlap checks and atomic database updates ensure two drivers can
              never reserve the same bay simultaneously.
            </p>
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Staff Accountability
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Every QR scan, manual lookup, walk-in entry, and exit confirmation records the
              verifying staff member, timestamp, and decision.
            </p>
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Physical-First Exit Rule
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Occupied bays never auto-release upon expiry. Vehicles remain marked occupied
              until staff verifies physical departure at the exit gate.
            </p>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
