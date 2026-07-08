import { Skeleton } from '@/components/feedback';

/**
 * NewsletterDetailSkeleton — the reading-page loading placeholder (mirrors the
 * KB `ArticleDetailSkeleton`): a cover banner, action row, summary callout, and
 * the two-column body + sticky rail, so the layout never shifts when the issue
 * resolves.
 */
export function ArticleDetailSkeletonFallback() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading newsletter"
      className="flex flex-col gap-6"
    >
      <Skeleton className="h-3 w-64" />
      <Skeleton className="h-40 w-full rounded-2xl" />
      <div className="flex gap-2">
        <Skeleton className="h-9 w-44 rounded-lg" />
        <Skeleton className="h-9 w-28 rounded-lg" />
        <Skeleton className="h-9 w-24 rounded-lg" />
      </div>
      <Skeleton className="h-16 w-full rounded-2xl" />
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_18rem]">
        <div className="max-w-2xl space-y-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-4" style={{ width: `${70 + ((i * 7) % 30)}%` }} />
          ))}
        </div>
        <div className="space-y-4">
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
