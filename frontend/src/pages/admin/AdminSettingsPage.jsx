import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Bell } from 'lucide-react';
import { AdminShell } from '../../layouts/AdminShell';
import { useTheme } from '../../context/ThemeContext';
import { api, extractApiError } from '../../services/api';

export function AdminSettingsPage() {
  const { theme, setTheme } = useTheme();
  const [config, setConfig] = useState({
    firstHourRate: 30,
    additionalHourRate: 20,
    gracePeriodMinutes: 10,
    extraBlockMinutes: 30,
    extraBlockRate: 10,
    currency: 'INR',
    reminderMinutesBefore: 15,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/admin/pricing').then(({ data }) => {
      if (data.success && data.pricing) {
        setConfig({
          firstHourRate: data.pricing.firstHourRate,
          additionalHourRate: data.pricing.additionalHourRate,
          gracePeriodMinutes: data.pricing.gracePeriodMinutes,
          extraBlockMinutes: data.pricing.extraBlockMinutes,
          extraBlockRate: data.pricing.extraBlockRate,
          currency: data.pricing.currency || 'INR',
          reminderMinutesBefore: data.pricing.reminderMinutesBefore || 15,
        });
      }
    });
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/admin/pricing', {
        firstHourRate: Number(config.firstHourRate),
        additionalHourRate: Number(config.additionalHourRate),
        gracePeriodMinutes: Number(config.gracePeriodMinutes),
        extraBlockMinutes: Number(config.extraBlockMinutes),
        extraBlockRate: Number(config.extraBlockRate),
        currency: config.currency,
        reminderMinutesBefore: Number(config.reminderMinutesBefore),
      });
      toast.success('Pricing rules and expiry settings updated');
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to save pricing rules'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell pageTitle="Pricing & System Settings">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Configurable Pricing &amp; Overdue Rules
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Applied dynamically to all new bookings, live session charges, and exit calculations.
            </p>

            <form onSubmit={handleSave} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Default First Hour Rate (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={config.firstHourRate}
                  onChange={(e) =>
                    setConfig({ ...config, firstHourRate: Number(e.target.value) })
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Every Additional Hour (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={config.additionalHourRate}
                  onChange={(e) =>
                    setConfig({ ...config, additionalHourRate: Number(e.target.value) })
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Grace Period (minutes)
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={config.gracePeriodMinutes}
                  onChange={(e) =>
                    setConfig({ ...config, gracePeriodMinutes: Number(e.target.value) })
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Overdue Block Interval (minutes)
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={config.extraBlockMinutes}
                  onChange={(e) =>
                    setConfig({ ...config, extraBlockMinutes: Number(e.target.value) })
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Overdue Charge Per Block (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={config.extraBlockRate}
                  onChange={(e) =>
                    setConfig({ ...config, extraBlockRate: Number(e.target.value) })
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Expiry Reminder Lead Time (min)
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={config.reminderMinutesBefore}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      reminderMinutesBefore: Number(e.target.value),
                    })
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>

              <div className="sm:col-span-2 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-blue-600"
                >
                  {saving ? 'Saving Configuration...' : 'Save Pricing Configuration'}
                </button>
              </div>
            </form>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-blue-600" />
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  In-App Notifications
                </h2>
              </div>
              <span className="text-xs font-semibold text-emerald-600">
                Active
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Delivers real-time alerts over Socket.IO while users are connected and stores every
              notification in MongoDB for later viewing — covering registration, bookings,
              cancellations, entry/exit approvals, expiry reminders ({config.reminderMinutesBefore}{' '}
              min before), extensions, overdue charges, and payment status updates.
            </p>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              No external SMS or AI API keys are required.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Workspace Appearance
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Switch between crisp Light Mode and Deep Obsidian Dark Mode.
            </p>
            <div className="mt-4 flex gap-3">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`flex-1 rounded-lg border py-2.5 text-sm font-medium ${
                  theme === 'light'
                    ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/40'
                    : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                Light Mode
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`flex-1 rounded-lg border py-2.5 text-sm font-medium ${
                  theme === 'dark'
                    ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                    : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                Dark Mode
              </button>
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
