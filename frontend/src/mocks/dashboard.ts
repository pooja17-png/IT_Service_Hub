import type { ActivityEntry, RecommendedResource, SuggestedPrompt, VideoProgress } from '@/types';

/**
 * Dashboard seed data — the personalized signals that make the home screen
 * feel alive for the leadership demo (Blueprint §13.2 / §33.4). All values are
 * UI-only mock state; they reference the governed corpus in `knowledge.ts`
 * rather than redefining content. Replaced by per-user API reads later.
 */

/** Example AI queries that rotate through the hero search placeholder. */
export const searchPlaceholders: readonly string[] = [
  'Ask about VPN…',
  'How do I reset my password?',
  'Outlook won’t open',
  'Find software installation guide',
  'Set up a network printer',
];

/** Suggested prompts for the dashboard AI Assistant widget. */
export const suggestedPrompts: readonly SuggestedPrompt[] = [
  { id: 'sp_reset', label: 'Reset Password', prompt: 'How do I reset my enterprise password?' },
  { id: 'sp_vpn', label: 'VPN', prompt: 'How do I connect to the corporate VPN?' },
  { id: 'sp_outlook', label: 'Outlook', prompt: 'Outlook won’t open — how do I fix it?' },
  { id: 'sp_printer', label: 'Printer', prompt: 'How do I set up a network printer?' },
  { id: 'sp_software', label: 'Software Request', prompt: 'How do I request new software access?' },
];

/** Per-user watch progress for training videos (0–100). */
export const videoProgress: readonly VideoProgress[] = [
  { videoId: 'vid_001', percent: 100 },
  { videoId: 'vid_002', percent: 45 },
  { videoId: 'vid_003', percent: 0 },
];

/** "Recommended for you" — lightweight pointers into the corpus. */
export const recommendedResources: readonly RecommendedResource[] = [
  {
    id: 'rec_001',
    title: 'Enable single sign-on for mobile',
    reason: 'Because you set up MFA',
    unitType: 'article',
  },
  {
    id: 'rec_002',
    title: 'Secure remote work checklist',
    reason: 'Popular in Marketing',
    unitType: 'newsletter',
  },
  {
    id: 'rec_003',
    title: 'Recognising phishing emails',
    reason: 'Based on a recent alert',
    unitType: 'video',
  },
];

/** Recent activity timeline for the current user. */
export const recentActivity: readonly ActivityEntry[] = [
  {
    id: 'act_001',
    kind: 'asked',
    label: 'How do I connect to the VPN off-site?',
    context: 'AI Assistant',
    at: '2026-07-02T08:40:00Z',
  },
  {
    id: 'act_002',
    kind: 'viewed',
    label: 'How to reset your enterprise password',
    context: 'Access & Accounts',
    at: '2026-07-01T16:12:00Z',
  },
  {
    id: 'act_003',
    kind: 'completed',
    label: 'Setting up multi-factor authentication',
    context: 'Training',
    at: '2026-07-01T11:05:00Z',
  },
  {
    id: 'act_004',
    kind: 'searched',
    label: 'outlook won’t open',
    context: '6 results',
    at: '2026-06-30T09:22:00Z',
  },
  {
    id: 'act_005',
    kind: 'bookmarked',
    label: 'Connecting to the corporate VPN',
    context: 'Network / VPN',
    at: '2026-06-29T14:48:00Z',
  },
];

/** Recent searches surfaced on the "My Recent Searches" quick action. */
export const recentSearches: readonly string[] = [
  'reset password',
  'vpn setup',
  'outlook won’t open',
  'request software',
];
