import { motion } from 'framer-motion';
import { Mail, Newspaper, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';

import { useCategories, useNewsletters } from '@/api';
import { PageContainer } from '@/components/common';
import { EmptyState, ErrorState } from '@/components/feedback';
import { Drawer, DrawerContent, DrawerTitle } from '@/components/ui';
import { ContentHero, SectionHeader } from '@/pages/app/_shared';
import { useBookmarks } from '@/hooks/useBookmarks';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { cn } from '@/lib/utils';
import { staggerContainer } from '@/lib/motion';

import {
  FeaturedNewsletter,
  NewsletterCard,
  NewsletterCategorySidebar,
  NewsletterFilterBar,
  NewsletterGridSkeleton,
} from './components';
import {
  applyNewsletterFilters,
  countActiveNewsletterFilters,
  defaultNewsletterFilters,
  type NewsletterFilterState,
} from './newsletter-filters';

/**
 * NewslettersView — the IT Newsletters archive (Blueprint §13.2, §18.3). The
 * premium search hero leads; beneath it the default landing spotlights the
 * latest issue (FeaturedNewsletter), then rails of the most-recent issues and
 * the archive with a category chip row. Once a query or filter is active the
 * page switches to a browse view: a category sidebar + filter bar over a results
 * grid, mirroring the Knowledge Base browse pattern. Search is designed as if the
 * backend exists (§16); filtering runs over the mock corpus via pure helpers.
 */
export function NewslettersView() {
  const [filters, setFilters] = useState<NewsletterFilterState>(defaultNewsletterFilters);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const { data, isLoading, isError, refetch } = useNewsletters({ pageSize: 100 });
  const newsletters = useMemo(() => data?.items ?? [], [data]);
  const { data: newsletterCategories = [] } = useCategories();

  const { isBookmarked, toggle, count: bookmarkCount, bookmarkIds } = useBookmarks();
  const isDesktop = useMediaQuery('(min-width: 64rem)');

  const loading = isLoading;

  const patchFilters = (patch: Partial<NewsletterFilterState>) =>
    setFilters((prev) => ({ ...prev, ...patch }));

  const results = useMemo(
    () => applyNewsletterFilters({ newsletters, filters, bookmarkIds }),
    [newsletters, filters, bookmarkIds],
  );

  /**
   * Browse mode = the user has expressed intent (a query or any active filter).
   * Until then we stay in the editorial landing (featured + rails).
   */
  const browseMode =
    filters.query.trim().length > 0 || countActiveNewsletterFilters(filters) > 0;

  const resetFilters = () =>
    setFilters((prev) => ({ ...defaultNewsletterFilters, query: prev.query }));

  // The default landing is ordered newest-first for the featured + rails.
  const byNewest = useMemo(
    () =>
      [...newsletters].sort(
        (a, b) => new Date(b.publishDate).getTime() - new Date(a.publishDate).getTime(),
      ),
    [newsletters],
  );
  const featured = byNewest[0];
  const latest = byNewest.slice(1, 4);
  const archive = byNewest.slice(4);

  const activeCategoryLabel = newsletterCategories.find((c) => c.value === filters.category)?.label;

  const emptyDescription = filters.bookmarkedOnly
    ? 'You have not bookmarked any newsletters yet. Bookmark an issue to find it here.'
    : filters.query.trim()
      ? `No newsletters match “${filters.query.trim()}”. Try a different search or clear the filters.`
      : activeCategoryLabel
        ? `No newsletters in ${activeCategoryLabel} yet. Try another category or clear the filters.`
        : 'No newsletters match the current filters.';

  const sidebar = (
    <NewsletterCategorySidebar
      categories={newsletterCategories}
      activeCategory={filters.category}
      onCategoryChange={(category) => patchFilters({ category })}
      sort={filters.sort}
      onSortChange={(sort) => patchFilters({ sort })}
      bookmarkedOnly={filters.bookmarkedOnly}
      onBookmarkedOnlyChange={(bookmarkedOnly) => patchFilters({ bookmarkedOnly })}
      bookmarkCount={bookmarkCount}
    />
  );

  if (isError) {
    return (
      <PageContainer size="wide">
        <ErrorState
          title="Couldn’t load newsletters"
          description="We couldn’t reach the newsletter archive. Please try again."
          onRetry={() => void refetch()}
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer size="wide">
      <div className="flex flex-col gap-10">
        {/* Hero: the premium search-forward focus */}
        <ContentHero
          eyebrowIcon={Mail}
          eyebrow="IT Newsletters"
          title="Stay in the"
          accent="know"
          subtitle="Curated IT communications — security awareness, productivity playbooks, and product updates, all in one archive."
          query={filters.query}
          onQueryChange={(query) => patchFilters({ query })}
          placeholders={['Search newsletters…', 'security', 'productivity', 'product updates']}
          resultCount={results.length}
          resultNoun="issue"
        />

        {/* Editorial landing OR the browse results view */}
        {!browseMode ? (
          loading ? (
            <NewsletterGridSkeleton count={3} />
          ) : (
            <div className="flex flex-col gap-10">
              {/* Featured latest issue */}
              {featured && (
                <FeaturedNewsletter
                  newsletter={featured}
                  bookmarked={isBookmarked(featured.id)}
                  onToggleBookmark={() => toggle(featured.id)}
                />
              )}

              {/* Latest issues rail */}
              {latest.length > 0 && (
                <section>
                  <SectionHeader
                    icon={Sparkles}
                    title="Latest issues"
                    description="The most recent editions, hot off the press."
                  />
                  <motion.div
                    variants={staggerContainer}
                    initial="hidden"
                    animate="visible"
                    className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"
                  >
                    {latest.map((newsletter) => (
                      <NewsletterCard
                        key={newsletter.id}
                        newsletter={newsletter}
                        bookmarked={isBookmarked(newsletter.id)}
                        onToggleBookmark={() => toggle(newsletter.id)}
                      />
                    ))}
                  </motion.div>
                </section>
              )}

              {/* Archive */}
              {archive.length > 0 && (
                <section>
                  <SectionHeader
                    icon={Newspaper}
                    title="Archive"
                    description="Browse every past issue."
                  />
                  <motion.div
                    variants={staggerContainer}
                    initial="hidden"
                    animate="visible"
                    className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"
                  >
                    {archive.map((newsletter) => (
                      <NewsletterCard
                        key={newsletter.id}
                        newsletter={newsletter}
                        bookmarked={isBookmarked(newsletter.id)}
                        onToggleBookmark={() => toggle(newsletter.id)}
                      />
                    ))}
                  </motion.div>
                </section>
              )}

              {/* Category chip row */}
              <section>
                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-foreground-subtle">
                  Browse by category
                </p>
                <div className="flex flex-wrap gap-2">
                  {newsletterCategories.map((category) => (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => patchFilters({ category: category.value })}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1.5 text-sm font-medium text-foreground-muted transition-colors hover:border-brand-200 hover:text-brand-700 dark:hover:border-brand-800 dark:hover:text-brand-200"
                    >
                      {category.label}
                      <span className="tabular-nums text-foreground-subtle">{category.count}</span>
                    </button>
                  ))}
                </div>
              </section>
            </div>
          )
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[16rem_1fr]">
            {isDesktop && <aside className="sticky top-24 hidden h-fit lg:block">{sidebar}</aside>}

            <div className="flex min-w-0 flex-col gap-5">
              <NewsletterFilterBar
                filters={filters}
                categories={newsletterCategories}
                resultCount={results.length}
                onChange={patchFilters}
                onReset={resetFilters}
                onOpenMobileFilters={() => setMobileFiltersOpen(true)}
              />

              {loading ? (
                <NewsletterGridSkeleton count={6} />
              ) : results.length === 0 ? (
                <EmptyState
                  icon={Mail}
                  title="No newsletters found"
                  description={emptyDescription}
                />
              ) : (
                <motion.div
                  key={`${filters.category}-${filters.sort}-${filters.query}-${filters.date}`}
                  variants={staggerContainer}
                  initial="hidden"
                  animate="visible"
                  className={cn('grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3')}
                >
                  {results.map((newsletter) => (
                    <NewsletterCard
                      key={newsletter.id}
                      newsletter={newsletter}
                      bookmarked={isBookmarked(newsletter.id)}
                      onToggleBookmark={() => toggle(newsletter.id)}
                    />
                  ))}
                </motion.div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Mobile filters drawer (categories + quick views) */}
      <Drawer open={mobileFiltersOpen && !isDesktop} onOpenChange={setMobileFiltersOpen}>
        <DrawerContent className="max-w-xs">
          <div className="flex h-full flex-col">
            <div className="border-b border-border p-5 pr-14">
              <DrawerTitle>Filters</DrawerTitle>
              {countActiveNewsletterFilters(filters) > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setFilters((prev) => ({ ...defaultNewsletterFilters, query: prev.query }))
                  }
                  className="mt-1 text-xs font-medium text-brand-600 hover:text-brand-700 dark:text-brand-300"
                >
                  Reset all filters
                </button>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-5">{sidebar}</div>
          </div>
        </DrawerContent>
      </Drawer>
    </PageContainer>
  );
}
