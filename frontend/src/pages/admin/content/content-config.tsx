import {
  Bell,
  BookOpen,
  FileText,
  Link2,
  ListChecks,
  Mail,
  Sparkles,
  Video,
  Wand2,
  type LucideIcon,
} from 'lucide-react';

import type { KnowledgeUnitType } from '@/types';

/**
 * Per-content-type configuration for the unified Content Management System. One
 * generic list view (`ContentManagementView`) and one generic editor
 * (`ContentEditorDrawer`) drive all four content types (Blueprint §13.3
 * S14–S17). This map is the single source of truth: it supplies labels, copy,
 * taxonomy, the editable field schema, and the (UI-only) AI assistant actions
 * so each surface reads bespoke while sharing one implementation (DRY).
 */

/** A UI-only AI assistant action shown in the editor's assist bar. */
export interface AiAction {
  readonly id: string;
  readonly label: string;
  readonly icon: LucideIcon;
  /** Toast copy shown when invoked (no real AI this sprint). */
  readonly pending: string;
}

/** A type-specific field appended to the shared editor form. */
export type EditorFieldKind = 'text' | 'number' | 'date' | 'select' | 'chips';

export interface EditorField {
  readonly name: string;
  readonly label: string;
  readonly kind: EditorFieldKind;
  readonly hint?: string;
  readonly placeholder?: string;
  /** For `select`. */
  readonly options?: readonly string[];
  /** For `number` — unit shown as a suffix hint. */
  readonly unit?: string;
  /** Layout: half-width fields pair up on wide screens. */
  readonly span?: 'full' | 'half';
}

export interface ContentTypeConfig {
  readonly type: KnowledgeUnitType;
  readonly icon: LucideIcon;
  readonly title: string;
  readonly description: string;
  readonly singular: string;
  /** Label for the primary create action, e.g. "Upload video". */
  readonly createLabel: string;
  /** Whether this type tracks a helpfulness score (alerts don't). */
  readonly hasHelpfulness: boolean;
  /** Whether the body uses the rich-text editor (alerts/videos use plain notes). */
  readonly hasRichBody: boolean;
  /** Label + kind of the hero image upload (featured / cover / thumbnail). */
  readonly image: { readonly label: string; readonly aspect: 'wide' | 'video' } | null;
  /** Curated category options offered in filters and the editor. */
  readonly categories: readonly string[];
  /** Type-specific editor fields rendered after the shared fields. */
  readonly fields: readonly EditorField[];
  /** UI-only AI assistant actions for this content type. */
  readonly aiActions: readonly AiAction[];
}

const ALERT_PRIORITIES = ['Info', 'Warning', 'Critical'] as const;
const ALERT_STATUSES = ['Investigating', 'Identified', 'Monitoring', 'Scheduled', 'In progress', 'Resolved'] as const;

export const contentConfigs: Record<KnowledgeUnitType, ContentTypeConfig> = {
  article: {
    type: 'article',
    icon: BookOpen,
    title: 'Knowledge Management',
    description: 'Author, version, and publish the knowledge articles that ground the AI.',
    singular: 'article',
    createLabel: 'New article',
    hasHelpfulness: true,
    hasRichBody: true,
    image: { label: 'Featured image', aspect: 'wide' },
    categories: ['Account & Access', 'Hardware', 'Software', 'Network & VPN', 'Security', 'Email & Calendar', 'Getting Started'],
    fields: [
      { name: 'author', label: 'Author', kind: 'text', placeholder: 'Priya Sharma', span: 'half' },
      { name: 'readingTime', label: 'Reading time', kind: 'number', unit: 'min', span: 'half' },
    ],
    aiActions: [
      { id: 'summary', label: 'Generate summary', icon: FileText, pending: 'Generating an article summary…' },
      { id: 'improve', label: 'Improve writing', icon: Wand2, pending: 'Improving the writing…' },
      { id: 'tags', label: 'Suggest tags', icon: Sparkles, pending: 'Suggesting tags…' },
    ],
  },
  video: {
    type: 'video',
    icon: Video,
    title: 'Training Videos',
    description: 'Manage the training library, transcripts, categories, and thumbnails.',
    singular: 'video',
    createLabel: 'Upload video',
    hasHelpfulness: true,
    hasRichBody: false,
    image: { label: 'Thumbnail', aspect: 'video' },
    categories: ['Onboarding', 'Security', 'Productivity', 'Collaboration', 'Hardware', 'Software'],
    fields: [
      { name: 'instructor', label: 'Instructor', kind: 'text', placeholder: 'Marcus Reid', span: 'half' },
      {
        name: 'difficulty',
        label: 'Difficulty',
        kind: 'select',
        options: ['Beginner', 'Intermediate', 'Advanced'],
        span: 'half',
      },
      { name: 'duration', label: 'Duration', kind: 'number', unit: 'sec', hint: 'Total runtime in seconds.', span: 'half' },
      { name: 'videoUrl', label: 'Video source URL', kind: 'text', placeholder: 'https://…', span: 'half' },
    ],
    aiActions: [
      { id: 'transcript', label: 'Generate transcript', icon: FileText, pending: 'Generating a transcript…' },
      { id: 'summary', label: 'Generate summary', icon: Sparkles, pending: 'Generating a summary…' },
      { id: 'related', label: 'Suggest related articles', icon: Link2, pending: 'Finding related articles…' },
    ],
  },
  newsletter: {
    type: 'newsletter',
    icon: Mail,
    title: 'Newsletter Management',
    description: 'Compose, schedule, preview, and archive IT communications.',
    singular: 'newsletter',
    createLabel: 'Create newsletter',
    hasHelpfulness: true,
    hasRichBody: true,
    image: { label: 'Cover image', aspect: 'wide' },
    categories: ['Company', 'Security', 'Product', 'Culture', 'Operations'],
    fields: [
      { name: 'issueNumber', label: 'Issue number', kind: 'number', span: 'half' },
      { name: 'publishDate', label: 'Publish date', kind: 'date', span: 'half' },
      { name: 'readTime', label: 'Read time', kind: 'number', unit: 'min', span: 'half' },
    ],
    aiActions: [
      { id: 'summary', label: 'AI summary', icon: FileText, pending: 'Summarising the newsletter…' },
      { id: 'improve', label: 'Improve content', icon: Wand2, pending: 'Improving the content…' },
    ],
  },
  alert: {
    type: 'alert',
    icon: Bell,
    title: 'IT Alerts',
    description: 'Broadcast and govern operational alerts by priority, window, and audience.',
    singular: 'alert',
    createLabel: 'Create alert',
    hasHelpfulness: false,
    hasRichBody: false,
    image: null,
    categories: ['Incident', 'Maintenance', 'Change', 'Announcement'],
    fields: [
      { name: 'priority', label: 'Priority', kind: 'select', options: [...ALERT_PRIORITIES], span: 'half' },
      { name: 'alertStatus', label: 'Status', kind: 'select', options: [...ALERT_STATUSES], span: 'half' },
      { name: 'startDate', label: 'Start date', kind: 'date', span: 'half' },
      { name: 'endDate', label: 'End date', kind: 'date', hint: 'Optional — leave blank for open-ended.', span: 'half' },
      { name: 'audience', label: 'Audience', kind: 'text', placeholder: 'All employees', span: 'half' },
      {
        name: 'affectedSystems',
        label: 'Affected systems',
        kind: 'chips',
        hint: 'Press Enter to add each system.',
        placeholder: 'VPN, Email, Okta…',
        span: 'full',
      },
    ],
    aiActions: [
      { id: 'rewrite', label: 'Rewrite alert', icon: Wand2, pending: 'Rewriting the alert…' },
      { id: 'clarity', label: 'Improve clarity', icon: ListChecks, pending: 'Improving clarity…' },
      { id: 'related-kb', label: 'Suggest related KB', icon: Link2, pending: 'Finding related KB articles…' },
    ],
  },
};
