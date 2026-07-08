import type { ID, ISODateString } from './common';
import type { KnowledgeUnitType, UserRole } from './domain';

/**
 * Admin (Enterprise Control Center) domain model — the shapes that power the
 * management, monitoring, analytics, and configuration surfaces (Blueprint
 * §13.3 Admin Portal). These are UI/analytics projections over the governed
 * corpus and the user base; the foundation ships them as mock data, an API
 * replaces the source later. Kept separate from the content `domain.ts` so the
 * user-facing corpus model stays lean.
 */

/* ----------------------------- Managed users ----------------------------- */

/** Account lifecycle for a managed user (icon + label in UI, never color only). §27. */
export type AccountStatus = 'active' | 'invited' | 'suspended' | 'deactivated';

/**
 * A managed enterprise user as seen by administrators — a richer projection of
 * the corpus `UserProfile` with the organisational and lifecycle metadata the
 * admin needs (department, location, team, status, last activity).
 */
export interface ManagedUser {
  readonly id: ID;
  readonly name: string;
  readonly email: string;
  readonly role: UserRole;
  readonly department: string;
  readonly jobTitle: string;
  readonly location: string;
  readonly team: string;
  readonly status: AccountStatus;
  readonly avatarUrl?: string;
  readonly createdAt: ISODateString;
  readonly lastActiveAt: ISODateString;
  /** Rolling engagement score 0–100 — a "how much value are they getting" signal. */
  readonly engagementScore: number;
  /** Lifetime AI conversations initiated by this user. */
  readonly aiConversations: number;
  /** Lifetime articles opened. */
  readonly articlesViewed: number;
  /** Estimated support tickets this user avoided via self-service. */
  readonly ticketsAvoided: number;
  /** Flag surfaced in the "needs assistance" insight when a user asks a lot yet self-resolves little. */
  readonly needsAssistance: boolean;
}

/* --------------------------- Activity timeline ---------------------------- */

/** The kinds of events shown on a user's enterprise activity timeline (§3, admin). */
export type AdminActivityKind =
  | 'login'
  | 'search'
  | 'article'
  | 'video'
  | 'ai'
  | 'ai-solution'
  | 'alert'
  | 'resolved'
  | 'no-ticket';

/** One node on the enterprise activity timeline. */
export interface TimelineEvent {
  readonly id: ID;
  readonly kind: AdminActivityKind;
  /** Clock label, e.g. "09:03". */
  readonly time: string;
  readonly label: string;
  /** Optional supporting detail (query text, article title, confidence, …). */
  readonly detail?: string;
}

/** Device/browser/session facts shown on the profile page. */
export interface LoginSession {
  readonly id: ID;
  readonly device: string;
  readonly browser: string;
  readonly location: string;
  readonly ip: string;
  readonly at: ISODateString;
  readonly current: boolean;
}

/** A saved item (article/video) bookmarked by the user. */
export interface SavedItem {
  readonly id: ID;
  readonly title: string;
  readonly type: KnowledgeUnitType;
  readonly savedAt: ISODateString;
}

/** Rolled-up counters shown on the user profile & activity page. */
export interface UserActivitySummary {
  readonly aiConversations: number;
  readonly articlesViewed: number;
  readonly videosWatched: number;
  readonly alertsViewed: number;
  readonly searches: number;
  readonly sessionMinutes: number;
  readonly issuesResolved: number;
  readonly ticketsAvoided: number;
}

/** Everything the admin user profile page renders for one person. */
export interface UserActivityDetail {
  readonly userId: ID;
  readonly summary: UserActivitySummary;
  readonly timeline: readonly TimelineEvent[];
  readonly sessions: readonly LoginSession[];
  readonly searchHistory: readonly string[];
  readonly savedItems: readonly SavedItem[];
}

/* -------------------------------- KPIs ------------------------------------ */

/** Trend direction for a KPI/metric — paired with sign + label (never color alone). §27. */
export type MetricTrend = 'up' | 'down' | 'flat';

/**
 * A headline metric for the executive dashboard. `format` tells the KpiCard how
 * to render `value` (raw count, percentage, minutes, or a currency estimate).
 */
export interface KpiMetric {
  readonly id: ID;
  readonly label: string;
  readonly value: number;
  readonly format: 'number' | 'percent' | 'minutes' | 'money';
  /** Percent change vs the previous period (e.g. +12.4). */
  readonly change: number;
  readonly trend: MetricTrend;
  /** Whether a rising number is good — flips the trend color semantics. */
  readonly higherIsBetter: boolean;
  /** Icon token resolved to a lucide icon in the view layer. */
  readonly icon: KpiIcon;
  /** Tiny sparkline series (recent periods). */
  readonly spark: readonly number[];
  /** One-line supporting context, e.g. "vs. last 30 days". */
  readonly caption: string;
}

export type KpiIcon =
  | 'users'
  | 'user-check'
  | 'messages'
  | 'book'
  | 'video'
  | 'mail'
  | 'bell'
  | 'shield-check'
  | 'smile'
  | 'ticket'
  | 'timer'
  | 'gauge';

/* ------------------------------- Charts ----------------------------------- */

/** A single point on a time series. `label` is the x-axis tick (e.g. "Mon"). */
export interface SeriesPoint {
  readonly label: string;
  readonly value: number;
}

/** A named series for multi-line/area charts. */
export interface NamedSeries {
  readonly name: string;
  readonly points: readonly SeriesPoint[];
}

/** A categorical datum for bar/ranking/donut charts. */
export interface CategoryDatum {
  readonly label: string;
  readonly value: number;
  /** Optional secondary metric for compound bars (e.g. helpfulness). */
  readonly secondary?: number;
}

/* --------------------------- Actionable insights -------------------------- */

/** Tone of an actionable insight card — drives accent + icon. */
export type InsightTone = 'positive' | 'attention' | 'opportunity' | 'neutral';

/**
 * An AI-surfaced, actionable recommendation for administrators — the feature
 * that makes the Control Center feel intelligent rather than administrative
 * (Blueprint §3 closed loop, §17.3 "analytics generates action"). e.g.
 * "VPN-related questions increased by 28% this week."
 */
export interface AdminInsight {
  readonly id: ID;
  readonly tone: InsightTone;
  /** Icon token resolved in the view. */
  readonly icon: InsightIcon;
  readonly title: string;
  readonly detail: string;
  /** Optional metric chip, e.g. "+28%". */
  readonly metric?: string;
  /** Call-to-action label, e.g. "Create article". */
  readonly action?: string;
}

export type InsightIcon =
  | 'trending-up'
  | 'trending-down'
  | 'lightbulb'
  | 'alert-triangle'
  | 'sparkles'
  | 'users'
  | 'file-plus'
  | 'target';

/* --------------------------- AI operations -------------------------------- */

/** A frequently-asked question tracked by the AI ops dashboard. */
export interface AIQuestionStat {
  readonly id: ID;
  readonly question: string;
  readonly count: number;
  /** Mean answer confidence 0–1. */
  readonly confidence: number;
  readonly category: string;
}

/** A detected knowledge gap — a topic the corpus answers poorly. */
export interface KnowledgeGap {
  readonly id: ID;
  readonly topic: string;
  /** Zero-result / low-confidence query volume driving the gap. */
  readonly demand: number;
  /** Best current coverage 0–1 (low = bigger gap). */
  readonly coverage: number;
  readonly suggestedAction: string;
}

/** Where the assistant sourced its grounding — a source-usage breakdown. */
export interface AISourceUsage {
  readonly type: KnowledgeUnitType;
  readonly citations: number;
}

/** A future AI provider shown in the (non-functional) provider config UI. */
export interface AIProvider {
  readonly id: ID;
  readonly name: string;
  /** Short model family / positioning line. */
  readonly description: string;
  /** Configuration state — all "planned" in the foundation (no switching). */
  readonly state: 'active' | 'available' | 'planned';
  readonly models: readonly string[];
}

/** Snapshot metrics for the AI operations header. */
export interface AIOpsSnapshot {
  readonly totalConversations: number;
  readonly positiveRate: number;
  readonly negativeRate: number;
  readonly avgResponseMs: number;
  readonly avgConfidence: number;
  readonly citationCoverage: number;
}

/* ----------------------------- Content rows ------------------------------- */

/** A generic content row for the management centers (list + status + metrics). */
export interface ContentManagementRow {
  readonly id: ID;
  readonly title: string;
  readonly type: KnowledgeUnitType;
  readonly category: string;
  readonly owner: string;
  readonly status: 'draft' | 'published' | 'archived';
  readonly updatedAt: ISODateString;
  readonly version: number;
  readonly views: number;
  /** Helpfulness score 0–100 — powers "least helpful" insights. */
  readonly helpfulness: number;
}

/* ------------------------------- Settings --------------------------------- */

/** A configurable content category managed under Settings. */
export interface CategorySetting {
  readonly id: ID;
  readonly label: string;
  readonly count: number;
}

/** A role definition shown in role management. */
export interface RoleDefinition {
  readonly id: ID;
  readonly name: string;
  readonly description: string;
  readonly members: number;
  readonly permissions: readonly string[];
  /** System roles cannot be deleted. */
  readonly system: boolean;
}
