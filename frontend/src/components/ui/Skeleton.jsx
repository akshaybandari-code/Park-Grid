function SkeletonLine({ className = 'h-4 w-full' }) {
  return (
    <div
      className={`animate-pulse rounded-md bg-slate-200 dark:bg-slate-800 ${className}`}
    />
  );
}

export function SkeletonCard() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="space-y-3">
        <SkeletonLine className="h-3.5 w-24" />
        <SkeletonLine className="h-8 w-20" />
        <SkeletonLine className="h-3 w-36" />
      </div>
    </div>
  );
}

export function SkeletonTable({ rows = 5 }) {
  return (
    <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <SkeletonLine className="h-5 w-48" />
      <div className="space-y-2 pt-2">
        {Array.from({ length: rows }).map((_, i) => (
          <SkeletonLine key={i} className="h-10 w-full" />
        ))}
      </div>
    </div>
  );
}
