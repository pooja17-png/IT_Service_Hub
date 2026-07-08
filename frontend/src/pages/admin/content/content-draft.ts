import type { ContentManagementRow, ContentStatus, KnowledgeUnitType } from '@/types';

import { contentConfigs } from './content-config';

/**
 * The editable working model behind the unified content editor. It's a flat
 * superset covering every content type; per-type fields live in `extra`, keyed
 * by the field names declared in `content-config`. This lets one generic form
 * (`ContentEditorDrawer`) create/edit all four content types without bespoke
 * state per module (DRY). UI-only — persisted into the view's local working set.
 */
export interface ContentDraft {
  id: string;
  type: KnowledgeUnitType;
  title: string;
  summary: string;
  category: string;
  tags: string[];
  status: ContentStatus;
  /** Rich-text (KB/newsletter) or plain body (video description / alert message). */
  body: string;
  /** Hero image file name (featured / cover / thumbnail). '' when unset. */
  image: string;
  /** Type-specific field values keyed by EditorField.name. */
  extra: Record<string, string | string[]>;
}

/** Seed field values that make freshly-created content read realistically. */
function defaultExtra(type: KnowledgeUnitType): Record<string, string | string[]> {
  switch (type) {
    case 'article':
      return { author: '', readingTime: '4' };
    case 'video':
      return { instructor: '', difficulty: 'Beginner', duration: '300', videoUrl: '' };
    case 'newsletter':
      return { issueNumber: '', publishDate: '', readTime: '5' };
    case 'alert':
      return {
        priority: 'Warning',
        alertStatus: 'Investigating',
        startDate: '',
        endDate: '',
        audience: 'All employees',
        affectedSystems: [],
      };
  }
}

/** A blank draft for the Create flow. */
export function emptyDraft(type: KnowledgeUnitType): ContentDraft {
  return {
    id: '',
    type,
    title: '',
    summary: '',
    category: contentConfigs[type].categories[0] ?? '',
    tags: [],
    status: 'draft',
    body: '',
    image: '',
    extra: defaultExtra(type),
  };
}

/**
 * A draft seeded from an existing row (Edit / Duplicate). The list projection
 * only carries summary-level fields, so type-specific values fall back to
 * sensible defaults; the editor still round-trips everything the admin changes.
 */
export function draftFromRow(row: ContentManagementRow, opts: { duplicate?: boolean } = {}): ContentDraft {
  const base = emptyDraft(row.type);
  return {
    ...base,
    id: opts.duplicate ? '' : row.id,
    title: opts.duplicate ? `${row.title} (copy)` : row.title,
    category: row.category,
    status: opts.duplicate ? 'draft' : row.status,
  };
}
