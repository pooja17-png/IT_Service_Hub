/**
 * Wire types — the raw JSON shapes the FastAPI backend returns.
 *
 * These mirror the backend Pydantic `*Read`/`*Summary` schemas exactly
 * (snake_case). They are NOT used directly by components; the adapters in
 * `./adapters.ts` translate them into the camelCase domain types from
 * `@/types` that the UI already speaks. Keeping the wire shapes isolated here
 * means a backend field rename ripples through one adapter, not the whole UI.
 */

/** Backend pagination page. */
export interface WirePage<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export interface WireCategory {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface WireTag {
  id: string;
  slug: string;
  name: string;
}

export type WireContentStatus = 'draft' | 'published' | 'archived';

/* --------------------------------- Users --------------------------------- */

export interface WireCurrentUser {
  id: string;
  email: string;
  full_name: string;
  status: 'active' | 'inactive' | 'suspended';
  is_superuser: boolean;
  roles: string[];
  permissions: string[];
}

export interface WirePermission {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  resource: string;
}

export interface WireRole {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  is_system: boolean;
  permissions: WirePermission[];
}

export interface WireUser {
  id: string;
  email: string;
  full_name: string;
  status: 'active' | 'inactive' | 'suspended';
  is_superuser: boolean;
  roles: WireRole[];
  created_at: string;
  updated_at: string;
}

/* -------------------------------- Articles ------------------------------- */

export interface WireArticleSummary {
  id: string;
  title: string;
  summary: string;
  reading_time_minutes: number;
  view_count: number;
  helpful_count: number;
  status: WireContentStatus;
  category?: WireCategory | null;
  tags: WireTag[];
  published_at?: string | null;
  updated_at: string;
}

export interface WireArticle extends WireArticleSummary {
  body: string;
  version: number;
  owner_id?: string | null;
  reviewed_at?: string | null;
  created_at: string;
}

/* --------------------------------- Videos -------------------------------- */

export type WireDifficulty = 'beginner' | 'intermediate' | 'advanced';

export interface WireTranscriptSegment {
  start_seconds: number;
  text: string;
}

export interface WireVideoSummary {
  id: string;
  title: string;
  summary: string;
  thumbnail_url?: string | null;
  duration_seconds: number;
  difficulty: WireDifficulty;
  instructor?: string | null;
  view_count: number;
  status: WireContentStatus;
  category?: WireCategory | null;
  tags: WireTag[];
  published_at?: string | null;
  updated_at: string;
}

export interface WireVideo extends WireVideoSummary {
  source_key?: string | null;
  source_url?: string | null;
  version: number;
  owner_id?: string | null;
  transcript: WireTranscriptSegment[];
  reviewed_at?: string | null;
  created_at: string;
}

/* ------------------------------ Newsletters ------------------------------ */

export interface WireNewsletterSummary {
  id: string;
  title: string;
  summary: string;
  issue_number?: number | null;
  topics?: string[] | null;
  read_time_minutes: number;
  cover_url?: string | null;
  status: WireContentStatus;
  category?: WireCategory | null;
  tags: WireTag[];
  publish_date?: string | null;
  updated_at: string;
}

export interface WireNewsletter extends WireNewsletterSummary {
  body: string;
  version: number;
  owner_id?: string | null;
  published_at?: string | null;
  reviewed_at?: string | null;
  created_at: string;
}

/* --------------------------------- Alerts -------------------------------- */

export type WireAlertSeverity = 'info' | 'warning' | 'critical';
export type WireAlertKind = 'incident' | 'maintenance' | 'change' | 'announcement';
export type WireAlertOpStatus =
  | 'investigating'
  | 'identified'
  | 'monitoring'
  | 'resolved'
  | 'scheduled'
  | 'in-progress';

export interface WireAlertSummary {
  id: string;
  title: string;
  summary: string;
  severity: WireAlertSeverity;
  kind: WireAlertKind;
  op_status: WireAlertOpStatus;
  audience?: string | null;
  status: WireContentStatus;
  category?: WireCategory | null;
  tags: WireTag[];
  active_from?: string | null;
  active_until?: string | null;
  published_at?: string | null;
  updated_at: string;
}

export interface WireAlert extends WireAlertSummary {
  body: string;
  affected_systems?: string[] | null;
  maintenance_window?: string | null;
  version: number;
  owner_id?: string | null;
  reviewed_at?: string | null;
  created_at: string;
}

/* --------------------------------- Search -------------------------------- */

export interface WireSearchHit {
  id: string;
  type: 'article' | 'video' | 'newsletter' | 'alert';
  title: string;
  summary: string;
  category?: string | null;
  score: number;
  highlight?: string | null;
  updated_at?: string | null;
}

export interface WireSearchResults {
  query: string;
  total: number;
  hits: WireSearchHit[];
  mode: string;
}

export interface WireSearchHistory {
  id: string;
  query: string;
  scope?: string | null;
  result_count: number;
  had_results: boolean;
  created_at: string;
}

/* ----------------------------------- AI ---------------------------------- */

export interface WireAiSource {
  ref: number;
  type: string;
  id: string;
  title: string;
  locator?: string | null;
  score: number;
  snippet: string;
}

export interface WireAiRelated {
  type: string;
  id: string;
  title: string;
  score: number;
}

export interface WireAiAnswer {
  conversation_id: string;
  message_id: string;
  question: string;
  answer: string;
  confidence: number;
  answered: boolean;
  low_confidence: boolean;
  sources: WireAiSource[];
  related_articles: WireAiRelated[];
  related_videos: WireAiRelated[];
  followups: string[];
  can_raise_ticket: boolean;
  guidance?: string | null;
  provider: string;
  response_ms: number;
}

export interface WireAiMessage {
  id: string;
  role: string;
  content: string;
  payload?: Record<string, unknown> | null;
  created_at: string;
}

export interface WireAiConversation {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
  messages: WireAiMessage[];
}

export interface WireQuestionCount {
  question: string;
  count: number;
}

export interface WireKnowledgeGap {
  question: string;
  avg_top_score: number;
  times_asked: number;
}

export interface WireAiAnalyticsOverview {
  total_questions: number;
  answered: number;
  refused: number;
  low_confidence: number;
  answer_rate: number;
  avg_response_ms: number;
  avg_confidence: number;
  vector_store_size: number;
  popular_questions: WireQuestionCount[];
  failed_questions: WireQuestionCount[];
  low_confidence_questions: WireQuestionCount[];
  knowledge_gaps: WireKnowledgeGap[];
}

export interface WireReindexResult {
  sources: number;
  chunks: number;
  store_size: number;
}

/* ----------------------------- Bookmarks etc. ---------------------------- */

export type WireContentType = 'article' | 'video' | 'newsletter' | 'alert';

export interface WireBookmark {
  id: string;
  content_type: WireContentType;
  content_id: string;
  title?: string | null;
  created_at: string;
}

export interface WireActivity {
  id: string;
  activity_type: string;
  target_type?: string | null;
  target_id?: string | null;
  label?: string | null;
  context?: Record<string, unknown> | null;
  created_at: string;
}

export interface WireAnalyticsCount {
  name: string;
  count: number;
}
