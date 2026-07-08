import { Skeleton } from '@/components/feedback';

/** Skeleton mirroring a single KbArticleCard's layout (prevents layout shift). */
export function KbArticleCardSkeleton() {
  return (
    <div
      className="rounded-xl border border-border bg-surface p-5"
      role="status"
      aria-busy="true"
      aria-label="Loading article"
    >
      <div className="mb-3 flex items-center justify-between">
        <Skeleton className="h-5 w-24 rounded-full" />
        <Skeleton className="size-8 rounded-lg" />
      </div>
      <Skeleton className="h-4 w-11/12" />
      <Skeleton className="mt-2 h-4 w-2/3" />
      <div className="mt-4 space-y-2">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-4/5" />
      </div>
      <div className="mt-4 flex gap-4">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-3 w-16" />
      </div>
      <div className="mt-4 flex items-center gap-2.5 border-t border-border pt-3.5">
        <Skeleton className="size-6 rounded-full" />
        <div className="flex-1 space-y-1.5">
          <Skeleton className="h-2.5 w-24" />
          <Skeleton className="h-2.5 w-20" />
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <Skeleton className="h-8 flex-1 rounded-lg" />
        <Skeleton className="h-8 flex-1 rounded-lg" />
      </div>
    </div>
  );
}

/** A responsive grid of card skeletons — the KB list loading state. */
export function KbGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <KbArticleCardSkeleton key={i} />
      ))}
    </div>
  );
}

/** Skeleton for the article detail page body (loading an opened article). */
export function ArticleDetailSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading article" className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Skeleton className="h-3 w-64" />
        <Skeleton className="h-5 w-28 rounded-full" />
        <Skeleton className="h-9 w-3/4" />
        <Skeleton className="h-9 w-1/2" />
        <div className="mt-2 flex gap-4">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-24" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_18rem]">
        <div className="space-y-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-4" style={{ width: `${70 + ((i * 7) % 30)}%` }} />
          ))}
          <Skeleton className="h-40 w-full rounded-xl" />
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={`b-${i}`} className="h-4" style={{ width: `${60 + ((i * 11) % 35)}%` }} />
          ))}
        </div>
        <div className="space-y-4">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}
