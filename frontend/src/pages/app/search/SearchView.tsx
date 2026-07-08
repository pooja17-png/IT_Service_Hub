import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Bell,
  BookOpen,
  History,
  Mail,
  Search as SearchIcon,
  Sparkles,
  Video,
  type LucideIcon,
} from 'lucide-react';
import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { useSearch, useSearchHistory, type SearchScope } from '@/api/hooks';
import type { SearchResultItem } from '@/api/adapters';
import { PageContainer, PageHeader } from '@/components/common';
import { EmptyState, ErrorState, Skeleton } from '@/components/feedback';
import { Badge } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { staggerContainer, staggerItem } from '@/lib/motion';
import { cn } from '@/lib/utils';
import { popularSearches, suggestedSearches } from '@/mocks';

/**
 * SearchView — the unified search screen (Blueprint §13, §16). Reads the query
 * from the URL `?q=` param so the global search bar, dashboard hero and KB
 * "ask/search" hand-offs all land here with context; the page-local input keeps
 * the URL in sync so the query is shareable and back/forward works. Results are
 * type-tagged (article/video/newsletter/alert) and route into the matching
 * detail page. When the query is empty, a discovery landing offers suggestion,
 * popular and recent-search chips so the screen is never blank.
 */

/** Scope tabs — `undefined` value means "search across all content types". */
const SCOPES: readonly { label: string; value: SearchScope | undefined }[] = [
  { label: 'All', value: undefined },
  { label: 'Articles', value: 'article' },
  { label: 'Videos', value: 'video' },
  { label: 'Newsletters', value: 'newsletter' },
  { label: 'Alerts', value: 'alert' },
];

/** Icon + tint + human label per result type. */
const typeMeta: Record<
  SearchResultItem['type'],
  { icon: LucideIcon; label: string; className: string }
> = {
  article: { icon: BookOpen, label: 'Article', className: 'bg-info-subtle text-info' },
  video: { icon: Video, label: 'Video', className: 'bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-300' },
  newsletter: { icon: Mail, label: 'Newsletter', className: 'bg-success-subtle text-success' },
  alert: { icon: Bell, label: 'Alert', className: 'bg-warning-subtle text-warning-foreground' },
};

/** Map a result to its detail route. Alerts have no detail page → alerts list. */
function routeForResult(hit: SearchResultItem): string {
  switch (hit.type) {
    case 'article':
      return ROUTES.app.knowledgeArticle(hit.id);
    case 'video':
      return ROUTES.app.video(hit.id);
    case 'newsletter':
      return ROUTES.app.newsletter(hit.id);
    case 'alert':
      return ROUTES.app.alerts;
  }
}

export function SearchView() {
  const [searchParams, setSearchParams] = useSearchParams();

  const query = searchParams.get('q') ?? '';
  const scopeParam = searchParams.get('scope');
  const scope: SearchScope | undefined = SCOPES.find((s) => s.value === scopeParam)?.value;

  const { data, isLoading, isError, isFetching, refetch } = useSearch(query, scope);
  const { data: history } = useSearchHistory({ pageSize: 8 });

  const hasQuery = query.trim().length > 0;
  const hits = data?.hits ?? [];
  const total = data?.total ?? 0;

  /** Update the `?q=` param (preserving scope) — the single source of truth. */
  const setQuery = (next: string) => {
    setSearchParams((prev) => {
      const params = new URLSearchParams(prev);
      if (next.trim()) params.set('q', next);
      else params.delete('q');
      return params;
    });
  };

  /** Update the `?scope=` param (preserving the query). */
  const setScope = (next: SearchScope | undefined) => {
    setSearchParams((prev) => {
      const params = new URLSearchParams(prev);
      if (next) params.set('scope', next);
      else params.delete('scope');
      return params;
    });
  };

  // De-duplicated recent-search chips from the user's history.
  const recentChips = useMemo(() => {
    const seen = new Set<string>();
    const chips: string[] = [];
    for (const entry of history ?? []) {
      const q = entry.query.trim();
      if (!q || seen.has(q.toLowerCase())) continue;
      seen.add(q.toLowerCase());
      chips.push(q);
      if (chips.length >= 8) break;
    }
    return chips;
  }, [history]);

  return (
    <PageContainer size="wide">
      <PageHeader
        title="Search"
        description="Unified search across knowledge, videos, alerts, and newsletters."
        breadcrumbs={[{ label: 'Search' }]}
        homePath={ROUTES.app.dashboard}
      />

      <div className="flex flex-col gap-6">
        {/* Search field */}
        <form role="search" onSubmit={(event) => event.preventDefault()}>
          <div className="group border-border-strong bg-surface focus-within:border-ring focus-within:ring-ring/15 flex items-center gap-3 rounded-2xl border px-4 py-3 shadow-sm transition-[border-color,box-shadow] focus-within:ring-4 sm:px-5 sm:py-4">
            <SearchIcon className="text-brand-500 size-5 shrink-0 sm:size-6" aria-hidden />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              type="search"
              role="searchbox"
              aria-label="Search the knowledge base"
              placeholder="Search knowledge, videos, alerts…"
              autoFocus
              className="text-foreground placeholder:text-foreground-subtle min-w-0 flex-1 bg-transparent text-base outline-none sm:text-lg"
            />
            {isFetching && hasQuery && (
              <span
                className="border-brand-500/40 border-t-brand-500 size-5 shrink-0 animate-spin rounded-full border-2"
                aria-label="Searching"
                role="status"
              />
            )}
          </div>
        </form>

        {/* Scope filter */}
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter by type">
          {SCOPES.map((option) => {
            const active = option.value === scope;
            return (
              <button
                key={option.label}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setScope(option.value)}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors',
                  active
                    ? 'border-transparent bg-primary text-primary-foreground shadow-sm'
                    : 'border-border bg-surface text-foreground-muted hover:border-brand-300 hover:text-brand-700 dark:hover:text-brand-200',
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        {!hasQuery ? (
          <SearchLanding
            recent={recentChips}
            onPick={setQuery}
          />
        ) : isError ? (
          <ErrorState
            title="Couldn’t run your search"
            description="We hit a problem reaching the search service. Please try again."
            onRetry={() => void refetch()}
          />
        ) : isLoading ? (
          <SearchResultsSkeleton />
        ) : total === 0 ? (
          <EmptyState
            icon={SearchIcon}
            title={`No results for “${query.trim()}”`}
            description="Try different keywords, broaden the type filter, or ask the AI Assistant for help."
          />
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-foreground-subtle text-sm" aria-live="polite">
              {total} {total === 1 ? 'result' : 'results'} for{' '}
              <span className="text-foreground font-medium">“{query.trim()}”</span>
            </p>
            <motion.ul
              key={`${query}-${scope ?? 'all'}`}
              variants={staggerContainer}
              initial="hidden"
              animate="visible"
              className="flex flex-col gap-3"
            >
              {hits.map((hit) => (
                <motion.li key={`${hit.type}-${hit.id}`} variants={staggerItem}>
                  <SearchResultCard hit={hit} />
                </motion.li>
              ))}
            </motion.ul>
          </div>
        )}
      </div>
    </PageContainer>
  );
}

/** A single result row — type-tinted marker, title/summary, and category. */
function SearchResultCard({ hit }: { hit: SearchResultItem }) {
  const { icon: Icon, label, className } = typeMeta[hit.type];
  return (
    <Link
      to={routeForResult(hit)}
      className="group border-border bg-surface hover:border-brand-200 dark:hover:border-brand-800 flex items-start gap-4 rounded-xl border p-4 shadow-sm transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:shadow-md"
    >
      <span
        className={cn(
          'flex size-11 shrink-0 items-center justify-center rounded-lg',
          className,
        )}
      >
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <Badge variant="neutral" className="text-2xs">
            {label}
          </Badge>
          <span className="text-2xs text-foreground-subtle truncate">{hit.category}</span>
        </div>
        <h3 className="text-foreground mt-1.5 text-sm font-semibold">{hit.title}</h3>
        {(hit.highlight ?? hit.summary) && (
          <p className="text-foreground-muted mt-0.5 line-clamp-2 text-sm">
            {hit.highlight ?? hit.summary}
          </p>
        )}
      </div>
      <ArrowUpRight
        className="text-foreground-subtle group-hover:text-brand-600 dark:group-hover:text-brand-300 size-4 shrink-0 transition-[color,transform] group-hover:-translate-y-0.5"
        aria-hidden
      />
    </Link>
  );
}

/** Loading placeholder mirroring the result rows. */
function SearchResultsSkeleton() {
  return (
    <div className="flex flex-col gap-3" role="status" aria-busy="true" aria-label="Searching">
      {Array.from({ length: 5 }, (_, index) => (
        <div key={index} className="border-border bg-surface flex items-start gap-4 rounded-xl border p-4">
          <Skeleton className="size-11 shrink-0 rounded-lg" />
          <div className="min-w-0 flex-1">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="mt-2 h-4 w-2/3" />
            <Skeleton className="mt-2 h-3 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

interface SearchLandingProps {
  recent: readonly string[];
  onPick: (query: string) => void;
}

/** Initial (empty-query) discovery: suggestion, popular and recent-search chips. */
function SearchLanding({ recent, onPick }: SearchLandingProps) {
  return (
    <div className="flex flex-col gap-8">
      <ChipGroup
        icon={Sparkles}
        title="Suggested searches"
        chips={suggestedSearches}
        onPick={onPick}
      />
      <ChipGroup
        icon={SearchIcon}
        title="Popular right now"
        chips={popularSearches}
        onPick={onPick}
      />
      {recent.length > 0 && (
        <ChipGroup icon={History} title="Recent searches" chips={recent} onPick={onPick} />
      )}
    </div>
  );
}

interface ChipGroupProps {
  icon: LucideIcon;
  title: string;
  chips: readonly string[];
  onPick: (query: string) => void;
}

function ChipGroup({ icon: Icon, title, chips, onPick }: ChipGroupProps) {
  if (chips.length === 0) return null;
  return (
    <section>
      <h2 className="text-foreground flex items-center gap-2 text-sm font-semibold">
        <Icon className="text-brand-500 size-4" aria-hidden />
        {title}
      </h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {chips.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => onPick(chip)}
            className="border-border bg-surface text-foreground-muted hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700 dark:hover:bg-brand-950/40 dark:hover:text-brand-200 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors"
          >
            {chip}
          </button>
        ))}
      </div>
    </section>
  );
}
