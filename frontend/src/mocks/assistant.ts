import type { KnowledgeUnitType } from '@/types';

/**
 * AI Assistant seed content — the decorative scaffolding around the flagship
 * conversational surface (Blueprint §12.3 "AI is one action away", §15).
 *
 * The assistant's actual answers come from the live backend (`POST /ai/ask` via
 * `useAskAi`); what lives here is the surrounding UI seed content that makes the
 * screen feel complete before the first question: suggestion cards, quick
 * actions, recent/similar questions, and the shared `AssistantAnswer` shape the
 * live response is mapped into (see `pages/app/assistant/map-answer.ts`).
 *
 * IMPORTANT: this is static seed data — NOT conversation history.
 */

/* -------------------------------------------------------------------------- */
/*  Confidence                                                                */
/* -------------------------------------------------------------------------- */

/** How sure the (mock) assistant is — always shown with label + meter, §27. */
export type AssistantConfidence = 'high' | 'medium' | 'low';

/* -------------------------------------------------------------------------- */
/*  Suggestion cards (empty state)                                            */
/* -------------------------------------------------------------------------- */

/**
 * A suggestion card shown on the empty state. `icon` is a lucide icon name
 * resolved by the card component so this stays a plain data module.
 */
export interface AssistantSuggestion {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  /** lucide-react icon name (mapped in the card component). */
  readonly icon:
    | 'KeyRound'
    | 'ShieldCheck'
    | 'Wifi'
    | 'Mail'
    | 'Printer'
    | 'PackagePlus'
    | 'Lock'
    | 'Laptop';
  /** The full question sent to the assistant when the card is chosen. */
  readonly prompt: string;
  /** Short category tag rendered on the card. */
  readonly category: string;
}

export const assistantSuggestions: readonly AssistantSuggestion[] = [
  {
    id: 'sg_reset',
    title: 'Reset Password',
    description: 'Regain access via the self-service portal in minutes.',
    icon: 'KeyRound',
    prompt: 'How do I reset my enterprise password?',
    category: 'Access',
  },
  {
    id: 'sg_vpn',
    title: 'VPN Setup',
    description: 'Connect securely to internal systems from anywhere.',
    icon: 'Wifi',
    prompt: 'How do I set up and connect to the corporate VPN?',
    category: 'Network',
  },
  {
    id: 'sg_outlook',
    title: 'Outlook Issues',
    description: 'Fix startup crashes, sync errors, and profile problems.',
    icon: 'Mail',
    prompt: 'Outlook crashes on startup — how do I fix it?',
    category: 'Email',
  },
  {
    id: 'sg_printer',
    title: 'Printer Problems',
    description: 'Add a network printer or clear a stuck print queue.',
    icon: 'Printer',
    prompt: 'How do I set up a network printer?',
    category: 'Hardware',
  },
  {
    id: 'sg_software',
    title: 'Software Installation',
    description: 'Request and install company-approved applications.',
    icon: 'PackagePlus',
    prompt: 'How do I install approved software from the Software Center?',
    category: 'Software',
  },
  {
    id: 'sg_security',
    title: 'Security Best Practices',
    description: 'Enable MFA and keep your account protected.',
    icon: 'ShieldCheck',
    prompt: 'What are the security best practices for my account?',
    category: 'Security',
  },
  {
    id: 'sg_email',
    title: 'Email Configuration',
    description: 'Signatures, rules, and mobile mail setup made easy.',
    icon: 'Lock',
    prompt: 'How do I configure my Outlook email signature?',
    category: 'Email',
  },
  {
    id: 'sg_laptop',
    title: 'Laptop Troubleshooting',
    description: 'Diagnose slow performance and common device faults.',
    icon: 'Laptop',
    prompt: 'My laptop is running slow — how do I troubleshoot it?',
    category: 'Hardware',
  },
];

/* -------------------------------------------------------------------------- */
/*  Quick actions & recent searches (empty state)                            */
/* -------------------------------------------------------------------------- */

/** A quick action pill on the empty state — a fast route into common flows. */
export interface AssistantQuickAction {
  readonly id: string;
  readonly label: string;
  readonly icon: 'BookOpen' | 'PlayCircle' | 'Bell' | 'LifeBuoy';
  /** Destination route (from ROUTES) resolved by the component. */
  readonly to: 'knowledge' | 'videos' | 'alerts' | 'ticket';
}

export const assistantQuickActions: readonly AssistantQuickAction[] = [
  { id: 'qa_kb', label: 'Browse Knowledge Base', icon: 'BookOpen', to: 'knowledge' },
  { id: 'qa_videos', label: 'Watch training videos', icon: 'PlayCircle', to: 'videos' },
  { id: 'qa_alerts', label: 'View active IT alerts', icon: 'Bell', to: 'alerts' },
  { id: 'qa_ticket', label: 'Raise a support ticket', icon: 'LifeBuoy', to: 'ticket' },
];

/** Recent question history surfaced in the empty state (UI-only). */
export const assistantRecentSearches: readonly string[] = [
  'How do I connect to the VPN off-site?',
  'Enable MFA on a new phone',
  'Outlook won’t open after the update',
  'Request Adobe Creative Cloud',
];

/* -------------------------------------------------------------------------- */
/*  Scripted answers — the (mock) knowledge the assistant "retrieves".        */
/* -------------------------------------------------------------------------- */

/** A citation chip inside an AI answer — a governed source that was used. */
export interface AssistantSource {
  readonly id: string;
  readonly label: string;
  readonly unitType: KnowledgeUnitType;
  /** Optional KB article id to deep-link into the reader. */
  readonly articleId?: string;
}

/** A related resource recommendation attached to an answer. */
export interface AssistantRelated {
  readonly articleIds: readonly string[];
  readonly videoIds: readonly string[];
  readonly alertIds: readonly string[];
}

/**
 * A fully-formed AI answer. `paragraphs` and `steps` compose the answer body;
 * `confidence`, `sources`, and `related` power the trust + integration UI.
 */
export interface AssistantAnswer {
  readonly summary: string;
  readonly paragraphs: readonly string[];
  readonly steps?: readonly string[];
  readonly confidence: AssistantConfidence;
  readonly sources: readonly AssistantSource[];
  readonly related: AssistantRelated;
  /** Suggested follow-up questions shown beneath the answer. */
  readonly followUps: readonly string[];
}



/** A "simpler" restatement used by the Explain Simpler action (UI-only). */
export function simplifyAnswer(answer: AssistantAnswer): string {
  return `In short: ${answer.summary} Follow the numbered steps and you should be sorted — if not, the sources below have the full detail.`;
}

/* -------------------------------------------------------------------------- */
/*  Contextual panel — "similar questions" seed                              */
/* -------------------------------------------------------------------------- */

/** Questions colleagues asked recently, shown in the contextual side panel. */
export const assistantSimilarQuestions: readonly string[] = [
  'How do I reset my password?',
  'Why does the VPN keep dropping?',
  'How do I enable MFA?',
  'Outlook is stuck loading my profile',
  'How do I request new software?',
  'How do I connect to a network printer?',
];
