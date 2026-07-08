import { Skeleton } from '@/components/feedback';

/** Skeleton mirroring a single NewsletterCard's layout (prevents layout shift). */
export function NewsletterCardSkeleton() {
  return (
    <div
      className="overflow-hidden rounded-xl border border-border bg-surface"
      role="status"
      aria-busy="true"
      aria-label="Loading newsletter"
    >
      <Skeleton className="h-24 w-full rounded-none" />
      <div className="p-5">
        <Skeleton className="h-5 w-24 rounded-full" />
        <Skeleton className="mt-3 h-4 w-11/12" />
        <Skeleton className="mt-2 h-4 w-2/3" />
        <div className="mt-4 flex gap-4">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-3 w-20" />
        </div>
        <div className="mt-4 flex items-center gap-2 border-t border-border pt-3.5">
          <Skeleton className="h-8 flex-1 rounded-lg" />
          <Skeleton className="size-8 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

/** A responsive grid of card skeletons — the Newsletters list loading state. */
export function NewsletterGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <NewsletterCardSkeleton key={i} />
      ))}
    </div>
  );
}
