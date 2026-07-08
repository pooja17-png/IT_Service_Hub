import type { ID, ISODateString } from './common';

/**
 * Domain model — implements the content taxonomy in Blueprint §11.
 * These types describe the "knowledge units" the platform governs and the
 * actors that use it. Foundation sprint defines the shapes; features consume
 * them (mock data now, API later).
 */

/* ------------------------------- Identity -------------------------------- */

/** RBAC roles — Blueprint §9.1 (User/Admin, extensible). */
export type UserRole = 'user' | 'admin';

export interface UserProfile {
  readonly id: ID;
  readonly name: string;
  readonly email: string;
  readonly role: UserRole;
  readonly department: string;
  readonly jobTitle: string;
  readonly avatarUrl?: string;
}

/* ------------------------- Content governance ---------------------------- */

/** Lifecycle status — only `published` enters the AI corpus. Blueprint §11.2. */
export type ContentStatus = 'draft' | 'published' | 'archived';

/** Governance metadata attached to every knowledge unit. Blueprint §8.3. */
export interface Governance {
  readonly owner: string;
  readonly status: ContentStatus;
  readonly createdAt: ISODateString;
  readonly updatedAt: ISODateString;
  /** Freshness date surfaced as a trust cue in the UI. */
  readonly reviewedAt: ISODateString;
  readonly version: number;
}

/** The four content types share a "knowledge unit" discriminator. §11. */
export type KnowledgeUnitType = 'article' | 'video' | 'alert' | 'newsletter';

interface KnowledgeUnitBase {
  readonly id: ID;
  readonly type: KnowledgeUnitType;
  readonly title: string;
  readonly summary: string;
  readonly category: string;
  readonly tags: readonly string[];
  readonly governance: Governance;
}

/* ------------------------------ Articles --------------------------------- */

export interface KnowledgeArticle extends KnowledgeUnitBase {
  readonly type: 'article';
  readonly readingTimeMinutes: number;
  /** Display name of the author (may differ from governance owner). */
  readonly author: string;
  /** Cumulative view count — an engagement/trust signal in the KB. */
  readonly views: number;
  /** Count of readers who marked the article helpful. */
  readonly helpfulCount: number;
}

/* -------------------- Article body (detail view) ------------------------- */

/**
 * Rich body of a KB article, shown on the dedicated article page (Blueprint
 * §14.3 "readable article view with related content"). Kept separate from the
 * list-level `KnowledgeArticle` so browse/search stay lightweight; the detail
 * view loads the full content. Blocks are a small, typed content model so the
 * renderer stays reusable and free of ad-hoc markup.
 */

/** A single ordered step in a how-to / troubleshooting procedure. */
export interface ArticleStep {
  readonly title: string;
  readonly detail: string;
}

/** Typed content blocks that compose an article body. */
export type ArticleBlock =
  | { readonly kind: 'paragraph'; readonly text: string }
  | { readonly kind: 'heading'; readonly text: string }
  | { readonly kind: 'steps'; readonly steps: readonly ArticleStep[] }
  | { readonly kind: 'note'; readonly tone: 'info' | 'warning'; readonly text: string }
  | { readonly kind: 'code'; readonly language: string; readonly code: string }
  | { readonly kind: 'image'; readonly caption: string };

/** The full article content assembled for the detail page. */
export interface ArticleContent {
  readonly articleId: ID;
  readonly blocks: readonly ArticleBlock[];
  /** IDs of related knowledge units, resolved against the corpus. */
  readonly relatedArticleIds: readonly ID[];
  readonly relatedVideoIds: readonly ID[];
  readonly relatedAlertIds: readonly ID[];
}

/* -------------------- Video content (detail view) ------------------------ */

/**
 * Rich content for a training video's detail page — related units resolved
 * against the corpus so the Videos module cross-links into the KB and other
 * videos (one integrated ecosystem). Kept separate from the list-level
 * `TrainingVideo` so browse stays lightweight, mirroring `ArticleContent`.
 */
export interface VideoContent {
  readonly videoId: ID;
  readonly relatedArticleIds: readonly ID[];
  readonly relatedVideoIds: readonly ID[];
}

/* --------------------------- KB taxonomy --------------------------------- */

/**
 * A browsable knowledge category (Blueprint §11.1 taxonomy). Drives the left
 * sidebar of the Knowledge Base. `count` is a UI-only rollup of how many
 * published articles sit in the category.
 */
export interface KnowledgeCategory {
  readonly id: ID;
  readonly label: string;
  /** Matches `KnowledgeArticle.category` for filtering. */
  readonly value: string;
  readonly count: number;
}

/**
 * A "trending issue" surfaced in the AI-first discovery zone (Blueprint §17.2
 * gaps/demand signals). Represents a topic many colleagues are hitting right
 * now — the kind of thing IT wants front-and-centre. `trend` reinforces the
 * direction with an icon/label, never color alone (§27).
 */
export interface TrendingIssue {
  readonly id: ID;
  readonly label: string;
  /** Category tag for context. */
  readonly category: string;
  /** Relative demand signal shown as a subtle metric (e.g. "+38%"). */
  readonly changeLabel: string;
  readonly trend: 'up' | 'flat';
  /** The search query this issue seeds when clicked. */
  readonly query: string;
  /** Optional direct destination article id (skips search when known). */
  readonly articleId?: ID;
}

/* ------------------------------- Videos ---------------------------------- */

export interface TranscriptSegment {
  readonly startSeconds: number;
  readonly text: string;
}

/** Learning difficulty — always paired with a label in UI (never color alone). §27. */
export type VideoDifficulty = 'beginner' | 'intermediate' | 'advanced';

export interface TrainingVideo extends KnowledgeUnitBase {
  readonly type: 'video';
  readonly durationSeconds: number;
  /**
   * Thumbnail token that keys a branded gradient placeholder (no real assets
   * ship yet). Reused across the dashboard, the Videos portal, and detail pages.
   */
  readonly thumbnailUrl?: string;
  readonly transcript: readonly TranscriptSegment[];
  /** Difficulty level surfaced on cards and the detail page (Learning portal). */
  readonly difficulty: VideoDifficulty;
  /** Instructor / presenter shown as a trust cue. */
  readonly instructor: string;
  /** Cumulative watch count — an engagement signal ("Most watched"). */
  readonly views: number;
  /**
   * What the learner will be able to do after watching — the enterprise
   * "learning objectives" shown on the detail page. Optional so seed videos
   * can omit them and the UI degrades gracefully.
   */
  readonly learningObjectives?: readonly string[];
}

/**
 * Estimated learning time for a video = watch time rounded up to a friendly
 * minute figure plus a little practice overhead. Pure helper so cards and the
 * detail page agree. Kept in the domain layer because it's a product concept
 * ("Estimated learning time"), not view styling.
 */
export function estimatedLearningMinutes(video: TrainingVideo): number {
  const watchMinutes = Math.ceil(video.durationSeconds / 60);
  // Objectives imply hands-on practice; add ~2 min per objective (capped).
  const practice = Math.min((video.learningObjectives?.length ?? 0) * 2, 10);
  return watchMinutes + practice;
}

/* -------------------------------- Alerts --------------------------------- */

/** Severity — always paired with icon + label in UI (never color alone). §27. */
export type AlertSeverity = 'info' | 'warning' | 'critical';

/**
 * How the alert reads in the notification center. `incident` = something is
 * wrong now; `maintenance` = planned work; `change` = an upcoming change;
 * `announcement` = informational notice. Drives which column an alert lands in.
 */
export type AlertKind = 'incident' | 'maintenance' | 'change' | 'announcement';

/** Operational lifecycle of an alert — shown as a status pill (+ icon). §27. */
export type AlertStatus =
  | 'investigating'
  | 'identified'
  | 'monitoring'
  | 'resolved'
  | 'scheduled'
  | 'in-progress'
  | 'completed'
  | 'planned';

export interface ITAlert extends KnowledgeUnitBase {
  readonly type: 'alert';
  readonly severity: AlertSeverity;
  readonly audience: string;
  readonly activeFrom: ISODateString;
  readonly activeUntil?: ISODateString;
  /** Which notification-center lane the alert belongs to. */
  readonly kind: AlertKind;
  /** Current operational status. */
  readonly status: AlertStatus;
  /** Systems/services this alert affects (chips in the UI). */
  readonly affectedSystems: readonly string[];
  /** Human-readable maintenance window, e.g. "Sat 02:00–04:00 UTC". */
  readonly maintenanceWindow?: string;
  /** IDs of KB articles that help users work around / understand this alert. */
  readonly relatedArticleIds?: readonly ID[];
}

/**
 * A monitored service and its current health — powers the "Service Status"
 * board in the notification center. `operational` | `degraded` | `outage` |
 * `maintenance`, each rendered with an icon + label (never color alone). §27.
 */
export type ServiceHealth = 'operational' | 'degraded' | 'outage' | 'maintenance';

export interface ServiceStatus {
  readonly id: ID;
  readonly name: string;
  readonly health: ServiceHealth;
  /** Short human note, e.g. "All systems normal" / "Elevated latency". */
  readonly detail: string;
  readonly updatedAt: ISODateString;
}

/* ----------------------------- Newsletters ------------------------------- */

export interface Newsletter extends KnowledgeUnitBase {
  readonly type: 'newsletter';
  readonly issueNumber: number;
  readonly topics: readonly string[];
  /** Estimated read time in minutes (shown on cards + detail). */
  readonly readTimeMinutes: number;
  /** Publish date surfaced on cards and the reading layout. */
  readonly publishDate: ISODateString;
  /** Cover token that keys a branded gradient placeholder (no real assets yet). */
  readonly coverTone?: string;
  /** Short highlight bullets teased on the featured card. */
  readonly highlights: readonly string[];
}

/** A single section within a newsletter's reading layout / table of contents. */
export interface NewsletterSection {
  readonly id: ID;
  readonly heading: string;
  readonly paragraphs: readonly string[];
}

/** Full newsletter content assembled for the reading page. */
export interface NewsletterContent {
  readonly newsletterId: ID;
  readonly sections: readonly NewsletterSection[];
  readonly relatedArticleIds: readonly ID[];
  readonly relatedVideoIds: readonly ID[];
}

/** Union of all knowledge units — the shape search & the assistant operate on. */
export type KnowledgeUnit = KnowledgeArticle | TrainingVideo | ITAlert | Newsletter;

/* ---------------------------- Notifications ------------------------------ */

export type NotificationLevel = 'info' | 'success' | 'warning' | 'critical';

export interface AppNotification {
  readonly id: ID;
  readonly level: NotificationLevel;
  readonly title: string;
  readonly message: string;
  readonly createdAt: ISODateString;
  readonly read: boolean;
}

/* ---------------------------- Dashboard ---------------------------------- */

/**
 * User-facing engagement signals surfaced on the dashboard (Blueprint §13.2).
 * These are personalized, per-user views over the governed corpus — not new
 * content types — so they reference knowledge units rather than redefining them.
 */

/** A single entry in the "Recent activity" timeline. */
export type ActivityKind = 'viewed' | 'searched' | 'bookmarked' | 'completed' | 'asked';

export interface ActivityEntry {
  readonly id: ID;
  readonly kind: ActivityKind;
  /** What the user acted on (article title, search query, prompt, …). */
  readonly label: string;
  /** Optional context, e.g. the category or destination. */
  readonly context?: string;
  readonly at: ISODateString;
}

/** Per-user progress against a training video (UI-only completion state). */
export interface VideoProgress {
  readonly videoId: ID;
  /** 0–100 percent watched. */
  readonly percent: number;
}

/** A recommended next resource — a lightweight pointer into the corpus. */
export interface RecommendedResource {
  readonly id: ID;
  readonly title: string;
  readonly reason: string;
  readonly unitType: KnowledgeUnitType;
}

/** A suggested prompt shown in the dashboard AI assistant widget. */
export interface SuggestedPrompt {
  readonly id: ID;
  readonly label: string;
  readonly prompt: string;
}
