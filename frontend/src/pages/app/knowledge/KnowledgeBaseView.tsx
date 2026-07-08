import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useArticles } from '@/api/hooks';
import { PageContainer } from '@/components/common';
import { ErrorState } from '@/components/feedback';
import { Drawer, DrawerContent, DrawerTitle } from '@/components/ui';
import { useBookmarks } from '@/hooks/useBookmarks';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useRecentlyViewed } from '@/hooks/useRecentlyViewed';
import { ROUTES } from '@/constants/routes';
import { staggerContainer } from '@/lib/motion';
import {
  knowledgeCategories,
  popularSearches,
  recentSearches,
  suggestedSearches,
  suggestedTopics,
  trendingIssues,
} from '@/mocks';
import type { KnowledgeArticle } from '@/types';

import {
  CategorySidebar,
  KbArticleCard,
  KbEmptyState,
  KbFilterBar,
  KbGridSkeleton,
  KnowledgeDiscovery,
  KnowledgeHero,
  QuickPreviewDrawer,
  SearchSuggestions,
  type KbEmptyKind,
} from './components';
import {
  applyKbFilters,
  countActiveFilters,
  defaultKbFilters,
  type KbFilterState,
} from './kb-filters';

/**
 * KnowledgeBaseView — the AI-first Knowledge Base screen (Blueprint §13.2 S6,
 * §12.3 "AI is one action away"). The oversized search bar is the primary focus;
 * beneath it a discovery zone (suggested searches, trending issues, recently
 * viewed, popular categories) nudges users to *ask* before they *browse*. The
 * results grid + category sidebar only take over once a search or filter is
 * active, so the default experience is search-first, not a documentation dump.
 * Search is designed as if the backend exists (§16); filtering runs over the
 * mock corpus via pure helpers in `kb-filters`.
 */
export function KnowledgeBaseView() {
  const [searchFocused, setSearchFocused] = useState(false);
  const [filters, setFilters] = useState<KbFilterState>(defaultKbFilters);
  const [previewArticle, setPreviewArticle] = useState<KnowledgeArticle | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const navigate = useNavigate();
  const { isBookmarked, toggle, count: bookmarkCount, bookmarkIds } = useBookmarks();
  const { recentIds } = useRecentlyViewed();
  const isDesktop = useMediaQuery('(min-width: 64rem)');

  // Real data: all published articles (filtering/sorting happen client-side over
  // the returned set via the existing pure `kb-filters` helpers).
  const { data, isLoading: loading, isError, refetch } = useArticles({ pageSize: 100 });
  const articles = useMemo(() => data?.items ?? [], [data]);

  const patchFilters = (patch: Partial<KbFilterState>) =>
    setFilters((prev) => ({ ...prev, ...patch }));

  const results = useMemo(
    () => applyKbFilters({ articles, filters, bookmarkIds }),
    [articles, filters, bookmarkIds],
  );

  /**
   * Browse mode = the user has expressed intent (a query or any active filter).
   * Until then we stay in the AI-first discovery landing. Sort alone doesn't
   * trigger it, so the sidebar quick-views (Most popular / Recently updated)
   * intentionally do — they set a query-less filter path via `bookmarkedOnly`
   * or category; a bare sort keeps discovery visible.
   */
  const browseMode =
    filters.query.trim().length > 0 || countActiveFilters(filters) > 0;

  const openPreview = (article: KnowledgeArticle) => {
    setPreviewArticle(article);
    setPreviewOpen(true);
  };

  const resetFilters = () => setFilters((prev) => ({ ...defaultKbFilters, query: prev.query }));

  const recentlyViewedArticles = useMemo(
    () =>
      recentIds
        .map((id) => articles.find((a) => a.id === id && a.governance.status === 'published'))
        .filter((a): a is KnowledgeArticle => Boolean(a)),
    [recentIds, articles],
  );

  const emptyKind = useMemo<KbEmptyKind>(() => {
    const publishedCount = articles.filter((a) => a.governance.status === 'published').length;
    if (publishedCount === 0) return 'no-articles';
    if (filters.bookmarkedOnly && bookmarkCount === 0) return 'no-bookmarks';
    if (filters.query.trim()) return 'no-results';
    if (filters.category) return 'no-category';
    return 'no-results';
  }, [articles, filters.bookmarkedOnly, filters.query, filters.category, bookmarkCount]);

  const activeCategoryLabel = knowledgeCategories.find((c) => c.value === filters.category)?.label;

  // Suggestions surface only when focused with an empty query.
  const showSuggestions = searchFocused && filters.query.trim().length === 0;

  /** Route into the AI Assistant carrying the current query as context (UI-only). */
  const askAi = (query: string) => {
    const trimmed = query.trim();
    const target = trimmed
      ? `${ROUTES.app.assistant}?q=${encodeURIComponent(trimmed)}`
      : ROUTES.app.assistant;
    void navigate(target);
  };

  const sidebar = (
    <CategorySidebar
      categories={knowledgeCategories}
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
          title="Couldn’t load the knowledge base"
          description="We hit a problem reaching the content service. Please try again."
          onRetry={() => void refetch()}
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer size="wide">
      <div className="flex flex-col gap-10">
        {/* Hero: the primary visual focus + focused search suggestions */}
        <div className="relative">
          <KnowledgeHero
            query={filters.query}
            onQueryChange={(query) => patchFilters({ query })}
            onFocusChange={setSearchFocused}
            onAskAi={askAi}
            resultCount={results.length}
          />
          <AnimatePresence>
            {showSuggestions && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="relative z-20 mx-auto -mt-2 w-full max-w-3xl rounded-2xl border border-border bg-surface p-5 shadow-lg"
              >
                <SearchSuggestions
                  recent={recentSearches}
                  popular={popularSearches}
                  topics={suggestedTopics}
                  onPick={(value) => patchFilters({ query: value })}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Discovery landing (search-first) OR the browse results view */}
        {!browseMode ? (
          loading ? (
            <KbGridSkeleton count={4} />
          ) : (
            <KnowledgeDiscovery
              suggestedSearches={suggestedSearches}
              trending={trendingIssues}
              categories={knowledgeCategories}
              recentlyViewed={recentlyViewedArticles}
              onSearch={(query) => patchFilters({ query })}
              onSelectCategory={(category) => patchFilters({ category })}
            />
          )
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[16rem_1fr]">
            {isDesktop && <aside className="sticky top-24 hidden h-fit lg:block">{sidebar}</aside>}

            <div className="flex min-w-0 flex-col gap-5">
              <KbFilterBar
                filters={filters}
                categories={knowledgeCategories}
                resultCount={results.length}
                onChange={patchFilters}
                onReset={resetFilters}
                onOpenMobileFilters={() => setMobileFiltersOpen(true)}
              />

              {loading ? (
                <KbGridSkeleton count={6} />
              ) : results.length === 0 ? (
                <KbEmptyState
                  kind={emptyKind}
                  query={filters.query}
                  categoryLabel={activeCategoryLabel}
                  onClearFilters={() => setFilters(defaultKbFilters)}
                />
              ) : (
                <motion.div
                  key={`${filters.category}-${filters.sort}-${filters.query}`}
                  variants={staggerContainer}
                  initial="hidden"
                  animate="visible"
                  className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
                >
                  {results.map((article) => (
                    <KbArticleCard
                      key={article.id}
                      article={article}
                      bookmarked={isBookmarked(article.id)}
                      onToggleBookmark={() => toggle(article.id)}
                      onPreview={openPreview}
                    />
                  ))}
                </motion.div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Quick preview drawer */}
      <QuickPreviewDrawer
        article={previewArticle}
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        isBookmarked={isBookmarked}
        onToggleBookmark={toggle}
      />

      {/* Mobile filters drawer (categories + quick views) */}
      <Drawer open={mobileFiltersOpen && !isDesktop} onOpenChange={setMobileFiltersOpen}>
        <DrawerContent className="max-w-xs">
          <div className="flex h-full flex-col">
            <div className="border-b border-border p-5 pr-14">
              <DrawerTitle>Filters</DrawerTitle>
              {countActiveFilters(filters) > 0 && (
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...defaultKbFilters, query: prev.query }))}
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
