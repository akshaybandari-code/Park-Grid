import { motion } from 'framer-motion';
import { CheckCircle2, Clock, Car, Wrench } from 'lucide-react';

const STATUS_META = {
  Available: {
    border: 'border-emerald-200 dark:border-emerald-900/70',
    bg: 'bg-emerald-50/60 dark:bg-emerald-950/30',
    labelColor: 'text-emerald-700 dark:text-emerald-400',
    icon: CheckCircle2,
  },
  Reserved: {
    border: 'border-blue-200 dark:border-blue-900/70',
    bg: 'bg-blue-50/60 dark:bg-blue-950/30',
    labelColor: 'text-blue-700 dark:text-blue-400',
    icon: Clock,
  },
  Occupied: {
    border: 'border-rose-200 dark:border-rose-900/70',
    bg: 'bg-rose-50/60 dark:bg-rose-950/30',
    labelColor: 'text-rose-700 dark:text-rose-400',
    icon: Car,
  },
  Maintenance: {
    border: 'border-slate-200 dark:border-slate-800',
    bg: 'bg-slate-100/80 dark:bg-slate-900/80',
    labelColor: 'text-slate-600 dark:text-slate-400',
    icon: Wrench,
  },
};

export function SlotGridCard({
  slot,
  currency = 'INR',
  selected = false,
  onSelect,
  disabled = false,
}) {
  const meta = STATUS_META[slot.status];
  const Icon = meta.icon;
  const clickable = Boolean(onSelect) && !disabled;

  return (
    <motion.button
      type="button"
      layout
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={clickable ? { y: -2 } : undefined}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      disabled={!clickable}
      onClick={() => clickable && onSelect?.(slot)}
      className={`group w-full rounded-xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
        selected
          ? 'border-blue-600 bg-blue-50/80 ring-1 ring-blue-600 dark:border-blue-500 dark:bg-blue-950/40'
          : `${meta.border} ${meta.bg}`
      } ${clickable ? 'cursor-pointer hover:border-blue-400 dark:hover:border-blue-600' : 'cursor-default'}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="font-mono text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
            {slot.slotNumber}
          </div>
          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {slot.floor} · {slot.parkingType}
          </div>
        </div>
        <div className={`flex items-center gap-1.5 text-xs font-medium ${meta.labelColor}`}>
          <Icon className="h-3.5 w-3.5 shrink-0" />
          <span className="whitespace-nowrap">{slot.status}</span>
        </div>
      </div>

      <div className="mt-4 flex items-baseline justify-between border-t border-slate-200/70 pt-3 dark:border-slate-800/80">
        <span className="text-xs text-slate-500 dark:text-slate-400">First hour</span>
        <span className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
          {currency === 'INR' ? '₹' : `${currency} `}
          {slot.hourlyRate}
        </span>
      </div>
    </motion.button>
  );
}
