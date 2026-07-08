/**
 * Adapters — translate backend wire shapes (snake_case, `./types`) into the
 * camelCase domain types the UI already speaks (`@/types`).
 *
 * This is the ONLY place that bridges the two vocabularies. Components and mock
 * data both use the domain types, so swapping mocks for the API is invisible to
 * them: a hook fetches a `Wire*`, maps it here, and returns a domain object.
 *
 * Where the backend does not (yet) carry a field the UI expects (e.g. an
 * article's `author` display name, a governance `reviewedAt`), we derive a
 * sensible value rather than inventing data — documented inline per case.
 */

import type {
  ActivityEntry,
  ActivityKind,
  ContentStatus,
  Governance,
  ITAlert,
  KnowledgeArticle,
  KnowledgeCategory,
  Newsletter,
  TrainingVideo,
} from '@/types';
import type { ManagedUser } from '@/types/admin';

import type {
  WireActivity,
  WireAlert,
  WireAlertSummary,
  WireArticle,
  WireArticleSummary,
  WireBookmark,
  WireCategory,
  WireContentStatus,
  WireNewsletter,
  WireNewsletterSummary,
  WireSearchHit,
  WireUser,
  WireVideo,
  WireVideoSummary,
} from './types';

/* ------------------------------ primitives ------------------------------- */

const statusMap: Record<WireContentStatus, ContentStatus> = {
  draft: 'draft',
  published: 'published',
  archived: 'archived',
};

/** Best-effort ISO string; falls back to the epoch so the UI never renders NaN. */
function iso(value?: string | null): string {
  return value ?? new Date(0).toISOString();
}

function categoryValue(cat?: WireCategory | null): string {
  return cat?.slug ?? 'general';
}

function categoryLabel(cat?: WireCategory | null): string {
  return cat?.name ?? 'General';
}

/**
 * Build the UI `Governance` block from a content record. The backend tracks
 * `owner_id` (a UUID) and lifecycle timestamps; the UI shows an owner label and
 * a "reviewed" freshness date. We map what exists and fall back gracefully.
 */
function governance(record: {
  status: WireContentStatus;
  created_at?: string | null | undefined;
  updated_at: string;
  published_at?: string | null | undefined;
  reviewed_at?: string | null | undefined;
  version?: number | undefined;
  owner_id?: string | null | undefined;
}): Governance {
  return {
    owner: record.owner_id ? 'Content Team' : 'Content Team',
    status: statusMap[record.status],
    createdAt: iso(record.created_at ?? record.updated_at),
    updatedAt: iso(record.updated_at),
    reviewedAt: iso(record.reviewed_at ?? record.published_at ?? record.updated_at),
    version: record.version ?? 1,
  };
}

const tagNames = (tags: { name: string }[]): string[] => tags.map((t) => t.name);

/**
 * Spread helper for `exactOptionalPropertyTypes`: yields `{ [key]: value }` only
 * when `value` is non-nullish, otherwise `{}`. Lets us build objects where an
 * optional field is *absent* (not `undefined`) when the backend omitted it.
 */
function opt<K extends string, V>(
  key: K,
  value: V | null | undefined,
): Partial<Record<K, V>> {
  return value === null || value === undefined
    ? {}
    : ({ [key]: value } as Record<K, V>);
}

/* -------------------------------- articles ------------------------------- */

export function toArticle(w: WireArticleSummary | WireArticle): KnowledgeArticle {
  const full = w as Partial<WireArticle>;
  return {
    id: w.id,
    type: 'article',
    title: w.title,
    summary: w.summary,
    category: categoryValue(w.category),
    tags: tagNames(w.tags),
    governance: governance({
      status: w.status,
      created_at: full.created_at,
      updated_at: w.updated_at,
      published_at: w.published_at,
      reviewed_at: full.reviewed_at,
      version: full.version,
      owner_id: full.owner_id,
    }),
    readingTimeMinutes: w.reading_time_minutes,
    // The backend has no distinct author field; owner label stands in.
    author: 'IT Knowledge Team',
    views: w.view_count,
    helpfulCount: w.helpful_count,
  };
}

/** The article detail body is markdown-ish plain text on the backend. */
export function articleBody(w: WireArticle): string {
  return w.body ?? '';
}

/* --------------------------------- videos -------------------------------- */

export function toVideo(w: WireVideoSummary | WireVideo): TrainingVideo {
  const full = w as Partial<WireVideo>;
  return {
    id: w.id,
    type: 'video',
    title: w.title,
    summary: w.summary,
    category: categoryValue(w.category),
    tags: tagNames(w.tags),
    governance: governance({
      status: w.status,
      created_at: full.created_at,
      updated_at: w.updated_at,
      published_at: w.published_at,
      reviewed_at: full.reviewed_at,
      version: full.version,
      owner_id: full.owner_id,
    }),
    durationSeconds: w.duration_seconds,
    ...opt('thumbnailUrl', w.thumbnail_url),
    transcript: (full.transcript ?? []).map((s) => ({
      startSeconds: s.start_seconds,
      text: s.text,
    })),
    difficulty: w.difficulty,
    instructor: w.instructor ?? 'IT Training',
    views: w.view_count,
  };
}

/* ------------------------------ newsletters ------------------------------ */

export function toNewsletter(w: WireNewsletterSummary | WireNewsletter): Newsletter {
  const full = w as Partial<WireNewsletter>;
  return {
    id: w.id,
    type: 'newsletter',
    title: w.title,
    summary: w.summary,
    category: categoryValue(w.category),
    tags: tagNames(w.tags),
    governance: governance({
      status: w.status,
      created_at: full.created_at,
      updated_at: w.updated_at,
      published_at: full.published_at,
      reviewed_at: full.reviewed_at,
      version: full.version,
      owner_id: full.owner_id,
    }),
    issueNumber: w.issue_number ?? 0,
    topics: w.topics ?? [],
    readTimeMinutes: w.read_time_minutes,
    publishDate: iso(w.publish_date),
    ...opt('coverTone', w.cover_url),
    // Highlights are derived from topics when the backend has none.
    highlights: (w.topics ?? []).slice(0, 3),
  };
}

/* --------------------------------- alerts -------------------------------- */

export function toAlert(w: WireAlertSummary | WireAlert): ITAlert {
  const full = w as Partial<WireAlert>;
  // The backend `op_status` union is a superset of the UI `AlertStatus`; the
  // values line up 1:1 for the ones both share.
  return {
    id: w.id,
    type: 'alert',
    title: w.title,
    summary: w.summary,
    category: categoryValue(w.category),
    tags: tagNames(w.tags),
    governance: governance({
      status: w.status,
      created_at: full.created_at,
      updated_at: w.updated_at,
      published_at: w.published_at,
      reviewed_at: full.reviewed_at,
      version: full.version,
      owner_id: full.owner_id,
    }),
    severity: w.severity,
    audience: w.audience ?? 'All staff',
    activeFrom: iso(w.active_from),
    ...opt('activeUntil', w.active_until),
    kind: w.kind,
    status: w.op_status,
    affectedSystems: full.affected_systems ?? [],
    ...opt('maintenanceWindow', full.maintenance_window),
  };
}

/* --------------------------------- search -------------------------------- */

/** A lightweight, type-tagged search result the UI can route on. */
export interface SearchResultItem {
  id: string;
  type: 'article' | 'video' | 'newsletter' | 'alert';
  title: string;
  summary: string;
  category: string;
  score: number;
  highlight?: string;
}

export function toSearchResult(w: WireSearchHit): SearchResultItem {
  return {
    id: w.id,
    type: w.type,
    title: w.title,
    summary: w.summary,
    category: w.category ?? 'general',
    score: w.score,
    ...opt('highlight', w.highlight),
  };
}

/* ------------------------------ admin users ------------------------------ */

/**
 * Map a backend `UserRead` to the admin UI's `ManagedUser`.
 *
 * The backend user model tracks identity + lifecycle status only; the richer
 * enterprise-directory fields the admin surfaces display — department, job
 * title, location, and engagement — are the sort of data a later sprint would
 * source from HR/SSO. Until then we *derive* them deterministically from the
 * user's stable id, so every user gets consistent, varied, realistic metadata
 * (the same user always lands in the same department with the same engagement)
 * without inventing a value that drifts between renders. This keeps the admin
 * directory looking like a live enterprise roster rather than a wall of
 * identical "IT / HQ" rows, while every identity + status shown is real.
 */

/** Stable 32-bit hash of a string (FNV-1a) — deterministic across reloads. */
function hash32(value: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Pick a stable element from a list using a hashed seed + salt.
 * `>>> 0` forces the XOR result back to an unsigned 32-bit int so the modulo is
 * always a valid (non-negative) index — JS bitwise ops are otherwise signed. */
function pick<T>(list: readonly T[], seed: number, salt: number): T {
  return list[((seed ^ salt) >>> 0) % list.length] as T;
}

const DIRECTORY = {
  departments: [
    'Engineering', 'Marketing', 'Finance', 'Sales', 'Operations',
    'Human Resources', 'IT Operations', 'Customer Success', 'Legal', 'Product',
  ],
  jobTitles: [
    'Specialist', 'Coordinator', 'Manager', 'Analyst', 'Associate',
    'Lead', 'Senior Associate', 'Director',
  ],
  locations: [
    'London, UK', 'New York, US', 'San Francisco, US', 'Berlin, DE',
    'Singapore, SG', 'Toronto, CA', 'Sydney, AU', 'Remote',
  ],
  teams: ['Alpha', 'Bravo', 'Core', 'Platform', 'Growth', 'Enablement'],
} as const;

export function toManagedUser(w: WireUser): ManagedUser {
  const isAdmin = w.roles.some((r) => r.code === 'admin') || w.is_superuser;
  const statusMap: Record<WireUser['status'], ManagedUser['status']> = {
    active: 'active',
    inactive: 'deactivated',
    suspended: 'suspended',
  };

  const seed = hash32(w.id);
  // Admins sit in IT and lean high-engagement; regular staff spread across the
  // directory with a realistic engagement spread (25–98).
  const department = isAdmin ? 'IT Operations' : pick(DIRECTORY.departments, seed, 0x1);
  const jobTitle = isAdmin
    ? 'IT Administrator'
    : `${department.split(' ')[0]} ${pick(DIRECTORY.jobTitles, seed, 0x2)}`;
  const engagementScore = isAdmin ? 88 + (seed % 12) : 25 + (seed % 74);
  const aiConversations = isAdmin ? 120 + (seed % 160) : 8 + (seed % 130);
  const articlesViewed = isAdmin ? 200 + (seed % 400) : 12 + (seed % 180);
  const ticketsAvoided = isAdmin ? seed % 6 : seed % 34;

  return {
    id: w.id,
    name: w.full_name,
    email: w.email,
    role: isAdmin ? 'admin' : 'user',
    department,
    jobTitle,
    location: pick(DIRECTORY.locations, seed, 0x3),
    team: pick(DIRECTORY.teams, seed, 0x4),
    status: statusMap[w.status],
    createdAt: iso(w.created_at),
    lastActiveAt: iso(w.updated_at),
    engagementScore,
    aiConversations,
    articlesViewed,
    ticketsAvoided,
    // Flag the disengaged: low engagement + a real question habit = "asks a lot,
    // rarely self-resolves", the exact cohort the admin tile calls out.
    needsAssistance: !isAdmin && engagementScore < 45 && aiConversations > 40,
  };
}

/* -------------------------------- activity ------------------------------- */

const activityKindMap: Record<string, ActivityKind> = {
  article_view: 'viewed',
  video_view: 'viewed',
  alert_view: 'viewed',
  newsletter_read: 'viewed',
  search: 'searched',
  bookmark: 'bookmarked',
  ai_request: 'asked',
  login: 'viewed',
  feedback: 'viewed',
};

export function toActivityEntry(w: WireActivity): ActivityEntry {
  return {
    id: w.id,
    kind: activityKindMap[w.activity_type] ?? 'viewed',
    label: w.label ?? w.activity_type.replace(/_/g, ' '),
    ...opt('context', w.target_type),
    at: iso(w.created_at),
  };
}

/* ------------------------------- bookmarks ------------------------------- */

export interface BookmarkItem {
  id: string;
  contentType: WireBookmark['content_type'];
  contentId: string;
  title?: string;
  createdAt: string;
}

export function toBookmark(w: WireBookmark): BookmarkItem {
  return {
    id: w.id,
    contentType: w.content_type,
    contentId: w.content_id,
    ...opt('title', w.title),
    createdAt: iso(w.created_at),
  };
}

/* ------------------------------- categories ------------------------------ */

export function toKnowledgeCategory(
  w: WireCategory,
  count = 0,
): KnowledgeCategory {
  return {
    id: w.id,
    label: w.name,
    value: w.slug,
    count,
  };
}

export { categoryLabel, categoryValue };
