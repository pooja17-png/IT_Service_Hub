import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  Archive,
  Copy,
  Eye,
  FileEdit,
  MoreHorizontal,
  Plus,
  Search,
  Send,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';

import { useAlerts, useArticles, useNewsletters, useVideos } from '@/api/hooks';
import { ContentStatusBadge, PageContainer, PageHeader } from '@/components/common';
import { EmptyState, ErrorState, Skeleton } from '@/components/feedback';
import {
  Button,
  Checkbox,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Input,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsList,
  TabsTrigger,
} from '@/components/ui';
import { formatCompactNumber, formatRelativeTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type {
  ContentManagementRow,
  ContentStatus,
  ITAlert,
  KnowledgeArticle,
  KnowledgeUnitType,
  Newsletter,
  TrainingVideo,
} from '@/types';

import {
  ConfirmDialog,
  FilterSelect,
  MetricTile,
  Pagination,
  SortableHead,
  compareBy,
  type SortState,
} from '../_shared';
import { contentConfigs } from './content-config';
import { draftFromRow, emptyDraft, type ContentDraft } from './content-draft';
import { ContentDetailDrawer } from './ContentDetailDrawer';
import { ContentEditorDrawer, type EditorResult } from './ContentEditorDrawer';

type StatusTab = 'all' | ContentStatus;
type ContentSortKey = 'title' | 'category' | 'status' | 'updatedAt' | 'views' | 'helpfulness';
type BulkAction = 'publish' | 'archive' | 'delete';

const PAGE_SIZE = 8;
const REFERENCE_NOW = '2026-07-02T09:00:00Z';

/** Project a governed domain object onto the management-row shape. */
function articleToRow(a: KnowledgeArticle): ContentManagementRow {
  const rated = a.views > 0 ? Math.round((a.helpfulCount / a.views) * 100) : 0;
  return {
    id: a.id,
    title: a.title,
    type: 'article',
    category: a.category,
    owner: a.governance.owner,
    status: a.governance.status,
    updatedAt: a.governance.updatedAt,
    version: a.governance.version,
    views: a.views,
    helpfulness: Math.min(100, rated),
  };
}

function videoToRow(v: TrainingVideo): ContentManagementRow {
  return {
    id: v.id,
    title: v.title,
    type: 'video',
    category: v.category,
    owner: v.governance.owner,
    status: v.governance.status,
    updatedAt: v.governance.updatedAt,
    version: v.governance.version,
    views: v.views,
    helpfulness: 0,
  };
}

function newsletterToRow(n: Newsletter): ContentManagementRow {
  return {
    id: n.id,
    title: n.title,
    type: 'newsletter',
    category: n.category,
    owner: n.governance.owner,
    status: n.governance.status,
    updatedAt: n.governance.updatedAt,
    version: n.governance.version,
    views: 0,
    helpfulness: 0,
  };
}

function alertToRow(a: ITAlert): ContentManagementRow {
  return {
    id: a.id,
    title: a.title,
    type: 'alert',
    category: a.category,
    owner: a.governance.owner,
    status: a.governance.status,
    updatedAt: a.governance.updatedAt,
    version: a.governance.version,
    views: 0,
    helpfulness: 0,
  };
}

/** Capitalise a singular noun for user-facing toast copy. */
const cap = (s: string) => `${s[0]!.toUpperCase()}${s.slice(1)}`;

/**
 * ContentManagementView — the unified, governed CMS for all four content types
 * (Blueprint §13.3 S14–S17). One implementation driven by `contentConfigs`,
 * shared by Knowledge Base, Training Videos, Newsletters, and IT Alerts so they
 * read as one enterprise system. Provides: search, status tabs, category filter,
 * sortable columns, pagination, bulk selection + bulk publish/archive/delete,
 * a full create/edit drawer, preview + version history, and confirmation-gated
 * publish/delete. All lifecycle transitions are optimistic on a local working
 * set (UI-only this sprint; an API replaces the source later).
 */
export function ContentManagementView({ type }: { type: KnowledgeUnitType }) {
  const config = contentConfigs[type];

  const articles = useArticles({ pageSize: 100 });
  const videos = useVideos({ pageSize: 100 });
  const newsletters = useNewsletters({ pageSize: 100 });
  const alerts = useAlerts({ pageSize: 100 });

  const sources = { article: articles, video: videos, newsletter: newsletters, alert: alerts } as const;
  const source = sources[type];

  const seed = useMemo<ContentManagementRow[]>(() => {
    switch (type) {
      case 'article':
        return (articles.data?.items ?? []).map(articleToRow);
      case 'video':
        return (videos.data?.items ?? []).map(videoToRow);
      case 'newsletter':
        return (newsletters.data?.items ?? []).map(newsletterToRow);
      case 'alert':
        return (alerts.data?.items ?? []).map(alertToRow);
    }
  }, [type, articles.data, videos.data, newsletters.data, alerts.data]);

  const [rows, setRows] = useState<readonly ContentManagementRow[]>(seed);
  // Re-seed the client-side working set whenever the live projection changes.
  useEffect(() => {
    setRows(seed);
  }, [seed]);

  const [tab, setTab] = useState<StatusTab>('all');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState<SortState<ContentSortKey>>({ key: 'updatedAt', direction: 'desc' });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());

  const [detail, setDetail] = useState<ContentManagementRow | undefined>();
  const [editing, setEditing] = useState<ContentDraft | undefined>();
  const [deleting, setDeleting] = useState<ContentManagementRow | undefined>();
  const [publishing, setPublishing] = useState<ContentManagementRow | undefined>();
  const [bulkConfirm, setBulkConfirm] = useState<BulkAction | undefined>();

  const categories = useMemo(() => [...new Set(seed.map((r) => r.category))].sort(), [seed]);

  const counts = useMemo(
    () => ({
      all: rows.length,
      published: rows.filter((r) => r.status === 'published').length,
      draft: rows.filter((r) => r.status === 'draft').length,
      archived: rows.filter((r) => r.status === 'archived').length,
    }),
    [rows],
  );

  const totalViews = useMemo(() => rows.reduce((s, r) => s + r.views, 0), [rows]);
  const avgHelpful = useMemo(() => {
    const scored = rows.filter((r) => r.helpfulness > 0);
    return scored.length ? Math.round(scored.reduce((s, r) => s + r.helpfulness, 0) / scored.length) : 0;
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = rows.filter((r) => {
      if (tab !== 'all' && r.status !== tab) return false;
      if (category && r.category !== category) return false;
      if (q && !r.title.toLowerCase().includes(q)) return false;
      return true;
    });
    const get = (r: ContentManagementRow): string | number => {
      switch (sort.key) {
        case 'title':
          return r.title;
        case 'category':
          return r.category;
        case 'status':
          return r.status;
        case 'views':
          return r.views;
        case 'helpfulness':
          return r.helpfulness;
        case 'updatedAt':
          return new Date(r.updatedAt).getTime();
      }
    };
    return [...list].sort((a, b) => compareBy(a, b, get, sort.direction));
  }, [rows, tab, category, query, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  // Keep the current page in range as filters shrink the result set.
  useEffect(() => {
    setPage((p) => Math.min(p, pageCount));
  }, [pageCount]);
  const visible = useMemo(
    () => filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filtered, page],
  );

  // Reset selection when the filtered set changes materially (tab/query/category).
  useEffect(() => {
    setSelected(new Set());
  }, [tab, category, query]);

  const toggleSort = (key: ContentSortKey) =>
    setSort((prev) => ({ key, direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc' }));

  const setStatus = (id: string, status: ContentStatus, verb: string) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    toast.success(`${cap(config.singular)} ${verb}.`);
  };

  const confirmDelete = () => {
    if (!deleting) return;
    setRows((prev) => prev.filter((r) => r.id !== deleting.id));
    toast.success(`${cap(config.singular)} deleted.`);
  };

  const confirmPublish = () => {
    if (!publishing) return;
    setStatus(publishing.id, 'published', 'published');
  };

  /** Persist a create/edit from the editor into the local working set. */
  const handleEditorSubmit = ({ draft, intent }: EditorResult) => {
    const status: ContentStatus = intent === 'publish' ? 'published' : intent === 'draft' ? 'draft' : draft.status;
    if (draft.id) {
      // Edit — merge summary-level fields back onto the row and bump the version.
      setRows((prev) =>
        prev.map((r) =>
          r.id === draft.id
            ? { ...r, title: draft.title, category: draft.category, status, updatedAt: REFERENCE_NOW, version: r.version + 1 }
            : r,
        ),
      );
      toast.success(intent === 'publish' ? `${cap(config.singular)} published.` : `${cap(config.singular)} saved.`);
    } else {
      // Create — prepend a fresh row.
      const row: ContentManagementRow = {
        id: `${type}-${filtered.length}-${draft.title.length}-${draft.category.length}`,
        title: draft.title,
        type,
        category: draft.category,
        owner: 'You',
        status,
        updatedAt: REFERENCE_NOW,
        version: 1,
        views: 0,
        helpfulness: 0,
      };
      setRows((prev) => [row, ...prev]);
      toast.success(intent === 'publish' ? `${cap(config.singular)} published.` : `${cap(config.singular)} draft created.`);
    }
  };

  const openCreate = () => setEditing(emptyDraft(type));
  const openEdit = (row: ContentManagementRow) => {
    setDetail(undefined);
    setEditing(draftFromRow(row));
  };
  const openDuplicate = (row: ContentManagementRow) => {
    setDetail(undefined);
    setEditing(draftFromRow(row, { duplicate: true }));
    toast.info(`Duplicated “${row.title}” — editing the copy.`);
  };

  /* --------------------------- Bulk selection ---------------------------- */
  const allVisibleSelected = visible.length > 0 && visible.every((r) => selected.has(r.id));
  const someVisibleSelected = visible.some((r) => selected.has(r.id));

  const toggleRow = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAllVisible = () =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) visible.forEach((r) => next.delete(r.id));
      else visible.forEach((r) => next.add(r.id));
      return next;
    });

  const runBulk = (action: BulkAction) => {
    const ids = selected;
    const n = ids.size;
    if (n === 0) return;
    if (action === 'delete') {
      setRows((prev) => prev.filter((r) => !ids.has(r.id)));
      toast.success(`${n} ${config.singular}${n > 1 ? 's' : ''} deleted.`);
    } else {
      const status: ContentStatus = action === 'publish' ? 'published' : 'archived';
      setRows((prev) => prev.map((r) => (ids.has(r.id) ? { ...r, status } : r)));
      toast.success(`${n} ${config.singular}${n > 1 ? 's' : ''} ${action === 'publish' ? 'published' : 'archived'}.`);
    }
    setSelected(new Set());
    setBulkConfirm(undefined);
  };

  const tabDefs: { value: StatusTab; label: string; count: number }[] = [
    { value: 'all', label: 'All', count: counts.all },
    { value: 'published', label: 'Published', count: counts.published },
    { value: 'draft', label: 'Drafts', count: counts.draft },
    { value: 'archived', label: 'Archived', count: counts.archived },
  ];

  const colSpan = config.hasHelpfulness ? 8 : 7;

  /* ------------------------------ Error state ---------------------------- */
  if (source.isError) {
    return (
      <PageContainer size="wide">
        <PageHeader title={config.title} description={config.description} />
        <ErrorState title={`Couldn’t load ${config.singular}s`} onRetry={() => void source.refetch()} />
      </PageContainer>
    );
  }

  const showEmptyLibrary = !source.isLoading && rows.length === 0;

  return (
    <PageContainer size="wide">
      <PageHeader
        title={config.title}
        description={config.description}
        actions={
          <Button size="md" leftIcon={<Plus />} onClick={openCreate}>
            {config.createLabel}
          </Button>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <MetricTile label="Total items" value={counts.all.toLocaleString()} icon={config.icon} />
        <MetricTile label="Published" value={counts.published.toLocaleString()} icon={Send} />
        <MetricTile label="Total views" value={formatCompactNumber(totalViews)} icon={Eye} />
        {config.hasHelpfulness ? (
          <MetricTile label="Avg. helpfulness" value={`${avgHelpful}%`} icon={ThumbsUp} />
        ) : (
          <MetricTile label="Drafts" value={counts.draft.toLocaleString()} icon={FileEdit} />
        )}
      </div>

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs value={tab} onValueChange={(v) => setTab(v as StatusTab)}>
          <TabsList>
            {tabDefs.map((t) => (
              <TabsTrigger key={t.value} value={t.value}>
                {t.label}
                <span className="ml-1.5 rounded-full bg-surface-muted px-1.5 text-2xs tabular-nums text-foreground-muted">
                  {t.count}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-foreground-subtle"
              aria-hidden
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${config.singular}s…`}
              className="pl-9 sm:w-64"
              aria-label={`Search ${config.singular}s`}
            />
          </div>
          <FilterSelect
            label="Category"
            value={category}
            options={categories}
            onChange={setCategory}
            className="sm:w-48"
          />
        </div>
      </div>

      {/* Bulk action bar — appears when rows are selected */}
      {selected.size > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-brand-200 bg-brand-50/70 px-4 py-2.5 dark:border-brand-900 dark:bg-brand-950/30">
          <span className="text-sm font-medium text-brand-800 dark:text-brand-100">
            {selected.size} selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" leftIcon={<Send />} onClick={() => setBulkConfirm('publish')}>
              Publish
            </Button>
            <Button variant="secondary" size="sm" leftIcon={<Archive />} onClick={() => setBulkConfirm('archive')}>
              Archive
            </Button>
            <Button variant="secondary" size="sm" leftIcon={<Trash2 />} onClick={() => setBulkConfirm('delete')}>
              Delete
            </Button>
          </div>
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<X />}
            className="ml-auto"
            onClick={() => setSelected(new Set())}
          >
            Clear
          </Button>
        </div>
      )}

      {showEmptyLibrary ? (
        <EmptyState
          icon={config.icon}
          title={`No ${config.singular}s yet`}
          description={`Create your first ${config.singular} to start building the ${config.title.toLowerCase()} library.`}
          action={
            <Button leftIcon={<Plus />} onClick={openCreate}>
              {config.createLabel}
            </Button>
          }
        />
      ) : (
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <Checkbox
                    checked={allVisibleSelected}
                    indeterminate={!allVisibleSelected && someVisibleSelected}
                    onChange={toggleAllVisible}
                    aria-label="Select all on this page"
                    disabled={visible.length === 0}
                  />
                </TableHead>
                <SortableHead sortKey="title" active={sort} onSort={toggleSort}>
                  Title
                </SortableHead>
                <SortableHead sortKey="category" active={sort} onSort={toggleSort} className="hidden md:table-cell">
                  Category
                </SortableHead>
                <SortableHead sortKey="status" active={sort} onSort={toggleSort}>
                  Status
                </SortableHead>
                <SortableHead sortKey="views" active={sort} onSort={toggleSort} className="hidden sm:table-cell">
                  Views
                </SortableHead>
                {config.hasHelpfulness && (
                  <SortableHead sortKey="helpfulness" active={sort} onSort={toggleSort} className="hidden lg:table-cell">
                    Helpful
                  </SortableHead>
                )}
                <SortableHead sortKey="updatedAt" active={sort} onSort={toggleSort} className="hidden lg:table-cell">
                  Updated
                </SortableHead>
                <TableHead className="w-12 text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {/* Loading skeleton rows */}
              {source.isLoading &&
                rows.length === 0 &&
                Array.from({ length: 6 }, (_, i) => (
                  <TableRow key={`sk-${i}`}>
                    <TableCell colSpan={colSpan}>
                      <Skeleton className="h-6 w-full" />
                    </TableCell>
                  </TableRow>
                ))}

              {!source.isLoading &&
                visible.map((r) => {
                  const isSelected = selected.has(r.id);
                  return (
                    <TableRow key={r.id} className={cn(isSelected && 'bg-brand-50/60 dark:bg-brand-950/20')}>
                      <TableCell>
                        <Checkbox
                          checked={isSelected}
                          onChange={() => toggleRow(r.id)}
                          aria-label={`Select ${r.title}`}
                        />
                      </TableCell>
                      <TableCell>
                        <button
                          type="button"
                          onClick={() => setDetail(r)}
                          className="block max-w-md truncate text-left font-medium text-foreground hover:text-brand-700 dark:hover:text-brand-300"
                        >
                          {r.title}
                        </button>
                        <span className="text-xs text-foreground-subtle">
                          v{r.version} · {r.owner}
                        </span>
                      </TableCell>
                      <TableCell className="hidden text-sm text-foreground-muted md:table-cell">{r.category}</TableCell>
                      <TableCell>
                        <ContentStatusBadge status={r.status} />
                      </TableCell>
                      <TableCell className="hidden text-sm tabular-nums text-foreground-muted sm:table-cell">
                        {r.views > 0 ? formatCompactNumber(r.views) : '—'}
                      </TableCell>
                      {config.hasHelpfulness && (
                        <TableCell className="hidden lg:table-cell">
                          {r.helpfulness > 0 ? (
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 w-14 overflow-hidden rounded-full bg-surface-muted">
                                <div
                                  className={
                                    r.helpfulness < 60
                                      ? 'h-full rounded-full bg-warning'
                                      : 'h-full rounded-full bg-success'
                                  }
                                  style={{ width: `${r.helpfulness}%` }}
                                />
                              </div>
                              <span className="text-xs tabular-nums text-foreground-muted">{r.helpfulness}%</span>
                            </div>
                          ) : (
                            <span className="text-sm text-foreground-subtle">—</span>
                          )}
                        </TableCell>
                      )}
                      <TableCell className="hidden text-sm text-foreground-muted lg:table-cell">
                        {formatRelativeTime(r.updatedAt, new Date(REFERENCE_NOW))}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8"
                              aria-label={`Actions for ${r.title}`}
                            >
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onSelect={() => setDetail(r)}>
                              <Eye /> Preview &amp; history
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => openEdit(r)}>
                              <FileEdit /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => openDuplicate(r)}>
                              <Copy /> Duplicate
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {r.status !== 'published' && (
                              <DropdownMenuItem onSelect={() => setPublishing(r)}>
                                <Send /> Publish
                              </DropdownMenuItem>
                            )}
                            {r.status !== 'draft' && (
                              <DropdownMenuItem onSelect={() => setStatus(r.id, 'draft', 'moved to draft')}>
                                <FileEdit /> Move to draft
                              </DropdownMenuItem>
                            )}
                            {r.status !== 'archived' && (
                              <DropdownMenuItem onSelect={() => setStatus(r.id, 'archived', 'archived')}>
                                <Archive /> Archive
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem destructive onSelect={() => setDeleting(r)}>
                              <Trash2 /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })}

              {!source.isLoading && visible.length === 0 && (
                <TableRow>
                  <TableCell colSpan={colSpan} className="py-12 text-center text-sm text-foreground-muted">
                    No {config.singular}s match your filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {!showEmptyLibrary && filtered.length > PAGE_SIZE && (
        <div className="mt-4">
          <Pagination
            page={page}
            pageCount={pageCount}
            total={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
            itemLabel={`${config.singular}s`}
          />
        </div>
      )}

      {/* Create / Edit / Duplicate editor */}
      <ContentEditorDrawer
        open={Boolean(editing)}
        onOpenChange={(open) => !open && setEditing(undefined)}
        draft={editing}
        onSubmit={handleEditorSubmit}
      />

      {/* Preview + version history */}
      <ContentDetailDrawer
        row={detail}
        open={Boolean(detail)}
        onOpenChange={(open) => !open && setDetail(undefined)}
        onEdit={openEdit}
        onDuplicate={openDuplicate}
        onPublish={(r) => {
          setDetail(undefined);
          setPublishing(r);
        }}
      />

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(undefined)}
        title={`Delete ${config.singular}`}
        description={
          <>
            This permanently removes <span className="font-medium text-foreground">{deleting?.title}</span>. If it’s
            published, it will also be removed from the AI corpus. This cannot be undone.
          </>
        }
        confirmLabel={`Delete ${config.singular}`}
        destructive
        onConfirm={confirmDelete}
      />

      {/* Publish confirmation */}
      <ConfirmDialog
        open={Boolean(publishing)}
        onOpenChange={(open) => !open && setPublishing(undefined)}
        title={`Publish ${config.singular}`}
        description={
          <>
            Publishing <span className="font-medium text-foreground">{publishing?.title}</span> makes it visible to all
            employees{config.type !== 'alert' && ' and adds it to the AI corpus'}.
          </>
        }
        confirmLabel="Publish"
        onConfirm={confirmPublish}
      />

      {/* Bulk action confirmation */}
      <ConfirmDialog
        open={Boolean(bulkConfirm)}
        onOpenChange={(open) => !open && setBulkConfirm(undefined)}
        title={
          bulkConfirm === 'delete'
            ? `Delete ${selected.size} ${config.singular}${selected.size > 1 ? 's' : ''}`
            : bulkConfirm === 'publish'
              ? `Publish ${selected.size} ${config.singular}${selected.size > 1 ? 's' : ''}`
              : `Archive ${selected.size} ${config.singular}${selected.size > 1 ? 's' : ''}`
        }
        description={
          bulkConfirm === 'delete'
            ? `This permanently removes ${selected.size} selected ${config.singular}${selected.size > 1 ? 's' : ''}. This cannot be undone.`
            : bulkConfirm === 'publish'
              ? `The selected ${config.singular}${selected.size > 1 ? 's' : ''} will be published and made visible to employees.`
              : `The selected ${config.singular}${selected.size > 1 ? 's' : ''} will be archived and hidden from employees.`
        }
        confirmLabel={
          bulkConfirm === 'delete' ? 'Delete' : bulkConfirm === 'publish' ? 'Publish' : 'Archive'
        }
        destructive={bulkConfirm === 'delete'}
        onConfirm={() => bulkConfirm && runBulk(bulkConfirm)}
      />
    </PageContainer>
  );
}
