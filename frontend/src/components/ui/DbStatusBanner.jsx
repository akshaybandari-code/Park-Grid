import { AlertTriangle, Database, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function DbStatusBanner() {
  const { dbStatus, refreshHealth } = useAuth();

  if (!dbStatus.checked) return null;

  if (!dbStatus.dbConnected) {
    return (
      <div className="border-b border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/60 dark:text-rose-200">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Database className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <span>
              MongoDB Atlas is not connected yet. Add{' '}
              <code className="font-mono text-xs font-semibold">MONGODB_URI</code> in your
              environment Secrets to enable live persistence.
              {dbStatus.dbError ? ` (${dbStatus.dbError})` : ''}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void refreshHealth()}
            className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-800 hover:bg-rose-50 dark:border-rose-800 dark:bg-rose-900 dark:text-rose-100 whitespace-nowrap shrink-0"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  if (dbStatus.needsAdminSetup) {
    return (
      <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-200">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" />
            <span>
              Initial facility setup: No Admin account exists yet. Claim the primary Admin
              credentials to manage slots, pricing, and staff.
            </span>
          </div>
          <Link
            to="/login?setup=admin"
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 dark:bg-amber-600 dark:hover:bg-amber-500 whitespace-nowrap shrink-0"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            Claim Admin Account
          </Link>
        </div>
      </div>
    );
  }

  return null;
}
