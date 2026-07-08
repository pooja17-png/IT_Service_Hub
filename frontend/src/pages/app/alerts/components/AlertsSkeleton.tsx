import { Skeleton } from '@/components/feedback';

interface AlertsSkeletonProps {
  /** Number of placeholder alert cards. */
  count?: number;
}

/** A single alert-card placeholder mirroring the real card's shape. */
function AlertCardSkeleton() {
  return (
    <div
      className="rounded-xl border border-l-4 border-border bg-surface p-5"
      role="status"
      aria-busy="true"
      aria-label="Loading alert"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Skeleton className="h-5 w-20 rounded-full" />
          <Skeleton className="h-4 w-24" />
        </div>
        <Skeleton className="h-3 w-16" />
      </div>
      <Skeleton className="mt-3 h-4 w-3/4" />
      <div className="mt-2 space-y-1.5">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-5/6" />
      </div>
      <div className="mt-3 flex gap-1.5">
        <Skeleton className="h-5 w-24 rounded-full" />
        <Skeleton className="h-5 w-20 rounded-full" />
      </div>
      <div className="mt-4 flex gap-2">
        <Skeleton className="h-8 w-36 rounded-lg" />
        <Skeleton className="h-8 w-36 rounded-lg" />
      </div>
    </div>
  );
}

/**
 * AlertsSkeleton — the notification-center loading placeholder (Blueprint
 * §19.2). Leads with a service-status board skeleton, then a stack of alert-card
 * skeletons so the layout doesn't shift when data resolves.
 */
export function AlertsSkeleton({ count = 4 }: AlertsSkeletonProps) {
  return (
    <div className="flex flex-col gap-8">
      {/* Service status board placeholder */}
      <div className="rounded-xl border border-border bg-surface" role="status" aria-busy="true">
        <div className="flex items-center gap-3 border-b border-border p-5">
          <Skeleton className="size-10 rounded-xl" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-28" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="space-y-2">
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-20" />
              </div>
              <Skeleton className="h-3 w-4/5" />
            </div>
          ))}
        </div>
      </div>

      {/* Alert cards placeholder */}
      <div className="flex flex-col gap-4">
        {Array.from({ length: count }, (_, i) => (
          <AlertCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
