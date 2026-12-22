export default function Skeleton({ className = '', rounded = 'rounded-lg' }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse bg-slate-200 dark:bg-slate-800 ${rounded} ${className}`}
    />
  );
}

export function SkeletonText({ lines = 3, className = '' }) {
  return (
    <div className={`space-y-2 ${className}`} aria-hidden="true">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          className={`h-4 ${i === lines - 1 ? 'w-2/3' : 'w-full'}`}
          rounded="rounded"
        />
      ))}
    </div>
  );
}

export function SkeletonCard({ className = '' }) {
  return (
    <div
      className={`rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 ${className}`}
      aria-hidden="true"
    >
      <Skeleton className="h-4 w-24" rounded="rounded" />
      <Skeleton className="mt-3 h-8 w-32" />
      <Skeleton className="mt-3 h-3 w-40" rounded="rounded" />
    </div>
  );
}

export function SkeletonCards({ count = 4, className = '' }) {
  return (
    <div className={`grid gap-4 sm:grid-cols-2 xl:grid-cols-4 ${className}`}>
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 6, cols = 5, className = '' }) {
  return (
    <div className={`space-y-3 ${className}`} aria-hidden="true">
      <Skeleton className="h-8 w-full" />
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex gap-4">
          {Array.from({ length: cols }).map((__, c) => (
            <Skeleton key={c} className="h-5 flex-1" rounded="rounded" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function SkeletonChart({ className = '' }) {
  return (
    <div className={`space-y-4 ${className}`} aria-hidden="true">
      <Skeleton className="h-5 w-48" rounded="rounded" />
      <Skeleton className="h-56 w-full" />
      <div className="flex gap-3">
        <Skeleton className="h-4 w-16" rounded="rounded" />
        <Skeleton className="h-4 w-16" rounded="rounded" />
        <Skeleton className="h-4 w-16" rounded="rounded" />
      </div>
    </div>
  );
}
