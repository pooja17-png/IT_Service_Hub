import { Bell, BellOff, Bookmark } from 'lucide-react';
import { useMemo, useState } from 'react';

import { useAlerts, useArticles } from '@/api';
import { PageContainer } from '@/components/common';
import { EmptyState, ErrorState } from '@/components/feedback';
import { Drawer, DrawerContent, DrawerTitle } from '@/components/ui';
import { useBookmarks } from '@/hooks/useBookmarks';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { ContentHero } from '@/pages/app/_shared';
import { cn } from '@/lib/utils';
import { mockServiceStatuses } from '@/mocks';
import type { ITAlert, KnowledgeArticle } from '@/types';

import {
  AlertColumn,
  AlertFilterBar,
  AlertsSkeleton,
  ServiceStatusBoard,
} from './components';
import {
  applyAlertFilters,
  countActiveAlertFilters,
  defaultAlertFilters,
  type AlertFilterState,
} from './alert-filters';
import { alertKindMeta } from './alert-config';

/** Statuses that mean an incident is over — excluded from the Critical lane. */
const resolvedStatuses = new Set<ITAlert['status']>(['resolved', 'completed']);

/**
 * AlertsView — the IT Alerts & Maintenance notification center (Blueprint §13.2,
 * §27). A premium enterprise surface: a search hero wired to the query filter, a
 * signature Service Status board that's always visible, then either a filtered
 * results list (when a search/filter is active) or the default notification
 * layout with distinct priority-ordered lanes (Critical Alerts, Planned
 * Maintenance, Upcoming Changes, Recent Alerts). Every card resolves its related
 * troubleshooting KB articles — the key cross-module bridge from an alert to its
 * fix. Filtering runs over the mock corpus via the pure `alert-filters` helpers.
 */
export function AlertsView() {
  const [filters, setFilters] = useState<AlertFilterState>(defaultAlertFilters);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const { data, isLoading, isError, refetch } = useAlerts({ pageSize: 100 });
  const alerts = useMemo(() => data?.items ?? [], [data]);
  // Live KB corpus — used to resolve each alert's related troubleshooting articles.
  const { data: articlesData } = useArticles({ pageSize: 100 });

  const { bookmarkIds } = useBookmarks();
  const isDesktop = useMediaQuery('(min-width: 64rem)');

  const loading = isLoading;

  const patchFilters = (patch: Partial<AlertFilterState>) =>
    setFilters((prev) => ({ ...prev, ...patch }));

  const resetFilters = () => setFilters((prev) => ({ ...defaultAlertFilters, query: prev.query }));

  /** Only published KB articles are ever surfaced as troubleshooting links. §11.2. */
  const publishedArticles = useMemo<readonly KnowledgeArticle[]>(
    () => (articlesData?.items ?? []).filter((a) => a.governance.status === 'published'),
    [articlesData],
  );

  /** Distinct alert categories for the category filter (mobile / tablet). */
  const categories = useMemo(
    () => [...new Set(alerts.map((a) => a.category))].sort((a, b) => a.localeCompare(b)),
    [alerts],
  );

  const results = useMemo(
    () => applyAlertFilters({ alerts, filters, bookmarkIds }),
    [alerts, filters, bookmarkIds],
  );

  /**
   * Browse mode = the user has expressed intent (a query or any active filter).
   * Until then we stay in the priority-lane notification layout.
   */
  const browseMode =
    filters.query.trim().length > 0 || countActiveAlertFilters(filters) > 0;

  /* ------------------------- Default-layout lanes ------------------------- */

  const criticalAlerts = useMemo(
    () =>
      results.filter(
        (a) =>
          a.kind === 'incident' &&
          (a.severity === 'critical' || a.severity === 'warning') &&
          !resolvedStatuses.has(a.status),
      ),
    [results],
  );
  const maintenanceAlerts = useMemo(
    () => results.filter((a) => a.kind === 'maintenance'),
    [results],
  );
  const changeAlerts = useMemo(() => results.filter((a) => a.kind === 'change'), [results]);
  const recentAlerts = useMemo(() => results.slice(0, 5), [results]);

  const activeCount = countActiveAlertFilters(filters);

  const mobileSidebar = (
    <div className="flex flex-col gap-6">
      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-foreground-subtle">
          Category
        </h3>
        <div className="flex flex-col gap-1">
          <CategoryButton
            label="All categories"
            active={filters.category === null}
            onClick={() => patchFilters({ category: null })}
          />
          {categories.map((category) => (
            <CategoryButton
              key={category}
              label={category}
              active={filters.category === category}
              onClick={() => patchFilters({ category })}
            />
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-foreground-subtle">
          Quick views
        </h3>
        <CategoryButton
          icon={Bookmark}
          label="Bookmarked only"
          active={filters.bookmarkedOnly}
          onClick={() => patchFilters({ bookmarkedOnly: !filters.bookmarkedOnly })}
        />
      </div>
    </div>
  );

  if (isError) {
    return (
      <PageContainer size="wide">
        <ErrorState
          title="Couldn’t load alerts"
          description="We couldn’t reach the notification center. Please try again."
          onRetry={() => void refetch()}
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer size="wide">
      <div className="flex flex-col gap-8">
        <ContentHero
          eyebrowIcon={Bell}
          eyebrow="IT Alerts & Maintenance"
          title="Service"
          accent="notifications"
          subtitle="Stay ahead of incidents, planned maintenance, and upcoming changes — with troubleshooting one click away."
          query={filters.query}
          onQueryChange={(query) => patchFilters({ query })}
          placeholders={['Search alerts…', 'VPN', 'email', 'maintenance']}
          resultCount={results.length}
          resultNoun="alert"
        />

        {/* Service status is always visible — the operational overview */}
        {loading ? (
          <AlertsSkeleton />
        ) : (
          <>
            <ServiceStatusBoard services={mockServiceStatuses} />

            <AlertFilterBar
              filters={filters}
              categories={categories}
              resultCount={results.length}
              onChange={patchFilters}
              onReset={resetFilters}
              onOpenMobileFilters={() => setMobileFiltersOpen(true)}
            />

            {browseMode ? (
              results.length === 0 ? (
                <EmptyState
                  icon={BellOff}
                  title="No alerts match your filters"
                  description="Try a different search or clear the active filters to see all current alerts."
                />
              ) : (
                <AlertColumn
                  title="Results"
                  icon={Bell}
                  alerts={results}
                  articleSource={publishedArticles}
                  expandable
                />
              )
            ) : (
              <div className="flex flex-col gap-10">
                <AlertColumn
                  title="Critical alerts"
                  icon={alertKindMeta.incident.icon}
                  description="Active incidents that need your attention"
                  alerts={criticalAlerts}
                  articleSource={publishedArticles}
                  expandable
                />
                <AlertColumn
                  title="Planned maintenance"
                  icon={alertKindMeta.maintenance.icon}
                  description="Scheduled work and maintenance windows"
                  alerts={maintenanceAlerts}
                  articleSource={publishedArticles}
                />
                <AlertColumn
                  title="Upcoming changes"
                  icon={alertKindMeta.change.icon}
                  description="Rollouts and changes on the horizon"
                  alerts={changeAlerts}
                  articleSource={publishedArticles}
                />
                <AlertColumn
                  title="Recent alerts"
                  icon={Bell}
                  description="The latest notices across every category"
                  alerts={recentAlerts}
                  articleSource={publishedArticles}
                />
              </div>
            )}
          </>
        )}
      </div>

      {/* Mobile filters drawer (category + quick views) */}
      <Drawer open={mobileFiltersOpen && !isDesktop} onOpenChange={setMobileFiltersOpen}>
        <DrawerContent className="max-w-xs">
          <div className="flex h-full flex-col">
            <div className="border-b border-border p-5 pr-14">
              <DrawerTitle>Filters</DrawerTitle>
              {activeCount > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-1 text-xs font-medium text-brand-600 hover:text-brand-700 dark:text-brand-300"
                >
                  Reset all filters
                </button>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-5">{mobileSidebar}</div>
          </div>
        </DrawerContent>
      </Drawer>
    </PageContainer>
  );
}

interface CategoryButtonProps {
  label: string;
  active: boolean;
  onClick: () => void;
  icon?: typeof Bookmark;
}

/** Category / quick-view list button used inside the mobile filters drawer. */
function CategoryButton({ label, active, onClick, icon: Icon }: CategoryButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors',
        active
          ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/40 dark:text-brand-200'
          : 'text-foreground-muted hover:bg-surface-muted hover:text-foreground',
      )}
    >
      {Icon && <Icon className="size-4 shrink-0" aria-hidden />}
      {label}
    </button>
  );
}
