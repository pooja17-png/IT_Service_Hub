import type {
  ArticleContent,
  Governance,
  ITAlert,
  KnowledgeArticle,
  KnowledgeCategory,
  KnowledgeUnit,
  Newsletter,
  NewsletterContent,
  ServiceStatus,
  TrainingVideo,
  TrendingIssue,
  VideoContent,
} from '@/types';

/**
 * Seed knowledge corpus — realistic, governed content used by every future
 * feature (KB, Videos, Alerts, Newsletters, Search, Assistant) until the API
 * exists. Shapes conform strictly to the domain model (Blueprint §11).
 * A well-seeded corpus also underpins the leadership demo (Blueprint §33.4).
 */

const gov = (owner: string, overrides: Partial<Governance> = {}): Governance => ({
  owner,
  status: 'published',
  createdAt: '2026-01-10T09:00:00Z',
  updatedAt: '2026-06-15T09:00:00Z',
  reviewedAt: '2026-06-15T09:00:00Z',
  version: 3,
  ...overrides,
});

export const mockArticles: readonly KnowledgeArticle[] = [
  {
    id: 'kb_001',
    type: 'article',
    title: 'How to reset your enterprise password',
    summary: 'Step-by-step guide to resetting your password via the self-service portal.',
    category: 'Access & Accounts',
    tags: ['password', 'sso', 'self-service'],
    readingTimeMinutes: 3,
    author: 'Maria Alvarez',
    views: 12480,
    helpfulCount: 964,
    governance: gov('Maria Alvarez'),
  },
  {
    id: 'kb_002',
    type: 'article',
    title: 'Connecting to the corporate VPN',
    summary: 'Configure the VPN client on Windows and macOS for secure remote access.',
    category: 'Network / VPN',
    tags: ['vpn', 'remote', 'network'],
    readingTimeMinutes: 6,
    author: 'Maria Alvarez',
    views: 9310,
    helpfulCount: 712,
    governance: gov('Maria Alvarez'),
  },
  {
    id: 'kb_003',
    type: 'article',
    title: 'Requesting new software access',
    summary: 'How to raise a software access request and what approvals are required.',
    category: 'Software',
    tags: ['software', 'access', 'approval'],
    readingTimeMinutes: 4,
    author: 'Maria Alvarez',
    views: 5120,
    helpfulCount: 388,
    governance: gov('Maria Alvarez', { status: 'draft' }),
  },
  {
    id: 'kb_004',
    type: 'article',
    title: 'Fixing Outlook when it won’t open',
    summary: 'Common fixes for Outlook startup issues, from safe mode to profile repair.',
    category: 'Email',
    tags: ['outlook', 'email', 'troubleshooting'],
    readingTimeMinutes: 5,
    author: 'Sam Okoro',
    views: 8845,
    helpfulCount: 631,
    governance: gov('Sam Okoro', { updatedAt: '2026-06-27T09:00:00Z', reviewedAt: '2026-06-27T09:00:00Z' }),
  },
  {
    id: 'kb_005',
    type: 'article',
    title: 'Setting up a network printer',
    summary: 'Add and configure an office printer on Windows and macOS in a few steps.',
    category: 'Hardware',
    tags: ['printer', 'devices', 'setup'],
    readingTimeMinutes: 4,
    author: 'Maria Alvarez',
    views: 6402,
    helpfulCount: 415,
    governance: gov('Maria Alvarez', { updatedAt: '2026-06-24T09:00:00Z', reviewedAt: '2026-06-24T09:00:00Z' }),
  },
  {
    id: 'kb_006',
    type: 'article',
    title: 'Setting up Microsoft Teams on desktop and mobile',
    summary: 'Install, sign in, and configure notifications for Teams across your devices.',
    category: 'Software',
    tags: ['teams', 'collaboration', 'setup'],
    readingTimeMinutes: 5,
    author: 'Sam Okoro',
    views: 7290,
    helpfulCount: 502,
    governance: gov('Sam Okoro', { updatedAt: '2026-06-29T09:00:00Z', reviewedAt: '2026-06-29T09:00:00Z' }),
  },
  {
    id: 'kb_007',
    type: 'article',
    title: 'Enabling multi-factor authentication (MFA)',
    summary: 'Protect your account by enabling MFA with an authenticator app.',
    category: 'Security',
    tags: ['mfa', 'security', 'account'],
    readingTimeMinutes: 4,
    author: 'Maria Alvarez',
    views: 10120,
    helpfulCount: 878,
    governance: gov('Maria Alvarez', { updatedAt: '2026-06-30T09:00:00Z', reviewedAt: '2026-06-30T09:00:00Z' }),
  },
  {
    id: 'kb_008',
    type: 'article',
    title: 'Troubleshooting a slow or unstable laptop',
    summary: 'Diagnose performance issues and reclaim speed with a guided checklist.',
    category: 'Hardware',
    tags: ['laptop', 'performance', 'troubleshooting'],
    readingTimeMinutes: 7,
    author: 'Sam Okoro',
    views: 8033,
    helpfulCount: 559,
    governance: gov('Sam Okoro', { updatedAt: '2026-06-26T09:00:00Z', reviewedAt: '2026-06-26T09:00:00Z' }),
  },
  {
    id: 'kb_009',
    type: 'article',
    title: 'Recognising and reporting phishing emails',
    summary: 'Spot the tell-tale signs of phishing and report suspicious messages safely.',
    category: 'Security',
    tags: ['phishing', 'security', 'email'],
    readingTimeMinutes: 5,
    author: 'Maria Alvarez',
    views: 9502,
    helpfulCount: 803,
    governance: gov('Maria Alvarez', { updatedAt: '2026-06-28T09:00:00Z', reviewedAt: '2026-06-28T09:00:00Z' }),
  },
  {
    id: 'kb_010',
    type: 'article',
    title: 'Configuring Outlook email signatures',
    summary: 'Create a compliant corporate signature and set it as your default.',
    category: 'Email',
    tags: ['outlook', 'email', 'signature'],
    readingTimeMinutes: 3,
    author: 'Sam Okoro',
    views: 4310,
    helpfulCount: 271,
    governance: gov('Sam Okoro', { version: 2 }),
  },
  {
    id: 'kb_011',
    type: 'article',
    title: 'Connecting to office Wi-Fi and guest networks',
    summary: 'Join the corporate wireless network and set up guest access for visitors.',
    category: 'Networking',
    tags: ['wifi', 'network', 'guest'],
    readingTimeMinutes: 4,
    author: 'Maria Alvarez',
    views: 5688,
    helpfulCount: 344,
    governance: gov('Maria Alvarez', { updatedAt: '2026-06-22T09:00:00Z', reviewedAt: '2026-06-22T09:00:00Z' }),
  },
  {
    id: 'kb_012',
    type: 'article',
    title: 'Installing approved software from the Software Center',
    summary: 'Find, request, and install company-approved applications self-service.',
    category: 'Software',
    tags: ['software', 'installation', 'self-service'],
    readingTimeMinutes: 4,
    author: 'Sam Okoro',
    views: 6120,
    helpfulCount: 402,
    governance: gov('Sam Okoro', { updatedAt: '2026-06-25T09:00:00Z', reviewedAt: '2026-06-25T09:00:00Z' }),
  },
];

export const mockVideos: readonly TrainingVideo[] = [
  {
    id: 'vid_001',
    type: 'video',
    title: 'Setting up multi-factor authentication',
    summary: 'A 5-minute walkthrough of enabling MFA on your enterprise account.',
    category: 'Security',
    tags: ['mfa', 'security', 'onboarding'],
    durationSeconds: 312,
    thumbnailUrl: 'security',
    difficulty: 'beginner',
    instructor: 'Maria Alvarez',
    views: 8420,
    learningObjectives: [
      'Enable MFA on your enterprise account from start to finish',
      'Register an authenticator app and set a backup method',
      'Recover access safely if you lose your device',
    ],
    governance: gov('Maria Alvarez'),
    transcript: [
      { startSeconds: 0, text: 'Welcome. In this video we set up multi-factor authentication.' },
      { startSeconds: 24, text: 'First, open the security settings from your profile menu.' },
      { startSeconds: 72, text: 'Choose your preferred authenticator app and scan the QR code.' },
      { startSeconds: 138, text: 'Add a backup method so you never get locked out.' },
      { startSeconds: 210, text: 'Finally, we test the prompt to confirm everything works.' },
    ],
  },
  {
    id: 'vid_002',
    type: 'video',
    title: 'Using the VPN on macOS',
    summary: 'Installing and connecting the VPN client on macOS for secure remote access.',
    category: 'Network / VPN',
    tags: ['vpn', 'macos', 'remote'],
    durationSeconds: 268,
    thumbnailUrl: 'network',
    difficulty: 'beginner',
    instructor: 'Maria Alvarez',
    views: 6135,
    learningObjectives: [
      'Install the approved VPN client from the Software Center',
      'Authenticate with single sign-on',
      'Verify a secure connection and pick the best gateway',
    ],
    governance: gov('Maria Alvarez'),
    transcript: [
      { startSeconds: 0, text: 'This guide covers VPN setup on macOS.' },
      { startSeconds: 40, text: 'Download the client from the software center.' },
      { startSeconds: 96, text: 'Sign in with your enterprise single sign-on.' },
      { startSeconds: 168, text: 'Choose the nearest gateway and connect.' },
    ],
  },
  {
    id: 'vid_003',
    type: 'video',
    title: 'Mastering Outlook: rules & focused inbox',
    summary: 'Tame your inbox with rules, categories, and the focused inbox.',
    category: 'Productivity',
    tags: ['outlook', 'email', 'productivity'],
    durationSeconds: 426,
    thumbnailUrl: 'productivity',
    difficulty: 'intermediate',
    instructor: 'Sam Okoro',
    views: 5290,
    learningObjectives: [
      'Enable and tune the Focused Inbox',
      'Build rules that file mail automatically',
      'Use categories and quick steps to stay organised',
    ],
    governance: gov('Sam Okoro'),
    transcript: [
      { startSeconds: 0, text: 'In this session we make Outlook work for you.' },
      { startSeconds: 30, text: 'Start by enabling the focused inbox.' },
      { startSeconds: 120, text: 'Now we create a rule to file newsletters automatically.' },
      { startSeconds: 260, text: 'Categories and quick steps keep everything tidy.' },
    ],
  },
  {
    id: 'vid_004',
    type: 'video',
    title: 'Resetting your enterprise password',
    summary: 'Reset or unlock your account in minutes using the self-service portal.',
    category: 'Access & Accounts',
    tags: ['password', 'self-service', 'onboarding'],
    durationSeconds: 184,
    thumbnailUrl: 'access',
    difficulty: 'beginner',
    instructor: 'Maria Alvarez',
    views: 11260,
    learningObjectives: [
      'Reset your password without raising a ticket',
      'Verify your identity with a recovery method',
      'Sign back in across every corporate app',
    ],
    governance: gov('Maria Alvarez', { updatedAt: '2026-06-29T09:00:00Z', reviewedAt: '2026-06-29T09:00:00Z' }),
    transcript: [
      { startSeconds: 0, text: 'Locked out? Let’s reset your password the fast way.' },
      { startSeconds: 34, text: 'Open the self-service portal and choose Forgot password.' },
      { startSeconds: 92, text: 'Approve the prompt in your authenticator app.' },
      { startSeconds: 140, text: 'Pick a strong new password and you’re back in.' },
    ],
  },
  {
    id: 'vid_005',
    type: 'video',
    title: 'Spotting phishing emails before you click',
    summary: 'Learn the tell-tale signs of phishing and how to report suspicious mail.',
    category: 'Security',
    tags: ['phishing', 'security', 'email'],
    durationSeconds: 358,
    thumbnailUrl: 'security',
    difficulty: 'intermediate',
    instructor: 'Sam Okoro',
    views: 7640,
    learningObjectives: [
      'Recognise the common signals of a phishing attempt',
      'Inspect links and senders safely',
      'Report suspicious messages the right way',
    ],
    governance: gov('Sam Okoro', { updatedAt: '2026-06-30T09:00:00Z', reviewedAt: '2026-06-30T09:00:00Z' }),
    transcript: [
      { startSeconds: 0, text: 'Phishing is the number-one way accounts get compromised.' },
      { startSeconds: 48, text: 'Check the sender address and hover over links first.' },
      { startSeconds: 150, text: 'Never enter credentials from an email link.' },
      { startSeconds: 250, text: 'Use the Report Phishing button to alert security.' },
    ],
  },
  {
    id: 'vid_006',
    type: 'video',
    title: 'Getting productive with Microsoft Teams',
    summary: 'Set up Teams across devices and collaborate with chat, calls, and channels.',
    category: 'Productivity',
    tags: ['teams', 'collaboration', 'setup'],
    durationSeconds: 512,
    thumbnailUrl: 'productivity',
    difficulty: 'beginner',
    instructor: 'Sam Okoro',
    views: 4980,
    learningObjectives: [
      'Install and sign in to Teams on desktop and mobile',
      'Organise work with channels and tabs',
      'Tune notifications so you stay focused',
    ],
    governance: gov('Sam Okoro', { updatedAt: '2026-06-21T09:00:00Z', reviewedAt: '2026-06-21T09:00:00Z' }),
    transcript: [
      { startSeconds: 0, text: 'Teams is your hub for chat, calls, and files.' },
      { startSeconds: 60, text: 'Install it on your phone so you’re reachable anywhere.' },
      { startSeconds: 220, text: 'Channels keep project conversations in one place.' },
      { startSeconds: 400, text: 'Fine-tune notifications to protect your focus time.' },
    ],
  },
  {
    id: 'vid_007',
    type: 'video',
    title: 'Speeding up a slow laptop',
    summary: 'A guided checklist to diagnose performance issues and reclaim speed.',
    category: 'Hardware',
    tags: ['laptop', 'performance', 'troubleshooting'],
    durationSeconds: 604,
    thumbnailUrl: 'hardware',
    difficulty: 'advanced',
    instructor: 'Sam Okoro',
    views: 6720,
    learningObjectives: [
      'Identify what’s slowing your device down',
      'Clear start-up bloat and free disk space',
      'Know when to escalate to hardware support',
    ],
    governance: gov('Sam Okoro', { updatedAt: '2026-06-18T09:00:00Z', reviewedAt: '2026-06-18T09:00:00Z' }),
    transcript: [
      { startSeconds: 0, text: 'A slow laptop usually has a fixable cause.' },
      { startSeconds: 70, text: 'Start with the built-in performance monitor.' },
      { startSeconds: 300, text: 'Trim start-up apps that you don’t need.' },
      { startSeconds: 520, text: 'If it’s still slow, it may be time for a hardware check.' },
    ],
  },
  {
    id: 'vid_008',
    type: 'video',
    title: 'Installing approved software the self-service way',
    summary: 'Find, request, and install company-approved apps from the Software Center.',
    category: 'Software',
    tags: ['software', 'installation', 'self-service'],
    durationSeconds: 226,
    thumbnailUrl: 'software',
    difficulty: 'beginner',
    instructor: 'Maria Alvarez',
    views: 3910,
    learningObjectives: [
      'Browse the approved software catalogue',
      'Request access where approval is required',
      'Install and update apps without IT',
    ],
    governance: gov('Maria Alvarez', { updatedAt: '2026-06-24T09:00:00Z', reviewedAt: '2026-06-24T09:00:00Z' }),
    transcript: [
      { startSeconds: 0, text: 'The Software Center is your self-service app store.' },
      { startSeconds: 40, text: 'Search the catalogue for the app you need.' },
      { startSeconds: 120, text: 'Some apps need a quick approval — request it here.' },
      { startSeconds: 180, text: 'Click Install and you’re done.' },
    ],
  },
];

export const mockAlerts: readonly ITAlert[] = [
  {
    id: 'alt_001',
    type: 'alert',
    title: 'Scheduled VPN maintenance this weekend',
    summary: 'VPN access may be intermittent while we upgrade the gateway fleet.',
    category: 'Network / VPN',
    tags: ['vpn', 'maintenance'],
    severity: 'warning',
    kind: 'maintenance',
    status: 'scheduled',
    affectedSystems: ['Corporate VPN', 'Remote access'],
    maintenanceWindow: 'Sat 05 Jul, 02:00–04:00 UTC',
    audience: 'All employees',
    activeFrom: '2026-07-05T02:00:00Z',
    activeUntil: '2026-07-05T04:00:00Z',
    relatedArticleIds: ['kb_002', 'kb_011'],
    governance: gov('Sam Okoro', { version: 1, updatedAt: '2026-07-01T09:00:00Z' }),
  },
  {
    id: 'alt_002',
    type: 'alert',
    title: 'Active phishing campaign targeting employees',
    summary: 'Do not click links in emails claiming your account is suspended. Report them.',
    category: 'Security',
    tags: ['phishing', 'security'],
    severity: 'critical',
    kind: 'incident',
    status: 'monitoring',
    affectedSystems: ['Email', 'Identity'],
    audience: 'All employees',
    activeFrom: '2026-06-28T00:00:00Z',
    relatedArticleIds: ['kb_009', 'kb_007'],
    governance: gov('Sam Okoro', { version: 2, updatedAt: '2026-07-02T07:30:00Z' }),
  },
  {
    id: 'alt_003',
    type: 'alert',
    title: 'New self-service portal features available',
    summary: 'You can now track software requests directly from your dashboard.',
    category: 'Announcements',
    tags: ['portal', 'feature'],
    severity: 'info',
    kind: 'announcement',
    status: 'completed',
    affectedSystems: ['Self-service portal'],
    audience: 'All employees',
    activeFrom: '2026-06-20T00:00:00Z',
    relatedArticleIds: ['kb_012'],
    governance: gov('Maria Alvarez', { version: 1, updatedAt: '2026-06-20T09:00:00Z' }),
  },
  {
    id: 'alt_004',
    type: 'alert',
    title: 'Email delivery delays for external recipients',
    summary: 'Outbound mail to some external domains is delayed while a provider recovers.',
    category: 'Email',
    tags: ['email', 'outage'],
    severity: 'critical',
    kind: 'incident',
    status: 'investigating',
    affectedSystems: ['Email', 'Outbound relay'],
    audience: 'All employees',
    activeFrom: '2026-07-02T06:15:00Z',
    relatedArticleIds: ['kb_004', 'kb_010'],
    governance: gov('Sam Okoro', { version: 1, updatedAt: '2026-07-02T08:05:00Z' }),
  },
  {
    id: 'alt_005',
    type: 'alert',
    title: 'Planned identity provider upgrade',
    summary: 'Single sign-on will briefly re-prompt for login during a security upgrade.',
    category: 'Security',
    tags: ['sso', 'maintenance', 'identity'],
    severity: 'warning',
    kind: 'maintenance',
    status: 'scheduled',
    affectedSystems: ['Single sign-on', 'Identity'],
    maintenanceWindow: 'Wed 09 Jul, 22:00–23:00 UTC',
    audience: 'All employees',
    activeFrom: '2026-07-09T22:00:00Z',
    activeUntil: '2026-07-09T23:00:00Z',
    relatedArticleIds: ['kb_001', 'kb_007'],
    governance: gov('Maria Alvarez', { version: 1, updatedAt: '2026-06-30T09:00:00Z' }),
  },
  {
    id: 'alt_006',
    type: 'alert',
    title: 'Migrating file shares to the cloud',
    summary: 'Legacy network drives move to cloud storage over the next two weeks.',
    category: 'Software',
    tags: ['migration', 'storage', 'change'],
    severity: 'info',
    kind: 'change',
    status: 'planned',
    affectedSystems: ['Network drives', 'Cloud storage'],
    maintenanceWindow: 'Rolling, 14–25 Jul',
    audience: 'All employees',
    activeFrom: '2026-07-14T00:00:00Z',
    activeUntil: '2026-07-25T00:00:00Z',
    relatedArticleIds: ['kb_012'],
    governance: gov('Sam Okoro', { version: 1, updatedAt: '2026-06-28T09:00:00Z' }),
  },
  {
    id: 'alt_007',
    type: 'alert',
    title: 'Printing service degraded in the north wing',
    summary: 'Some office printers are offline while we replace a print server.',
    category: 'Hardware',
    tags: ['printer', 'hardware'],
    severity: 'warning',
    kind: 'incident',
    status: 'identified',
    affectedSystems: ['Print services'],
    audience: 'North wing',
    activeFrom: '2026-07-01T13:00:00Z',
    relatedArticleIds: ['kb_005'],
    governance: gov('Sam Okoro', { version: 1, updatedAt: '2026-07-02T06:40:00Z' }),
  },
  {
    id: 'alt_008',
    type: 'alert',
    title: 'Mandatory security-awareness training rollout',
    summary: 'A short annual security course is now assigned to every employee.',
    category: 'Security',
    tags: ['training', 'security', 'change'],
    severity: 'info',
    kind: 'change',
    status: 'in-progress',
    affectedSystems: ['Learning portal'],
    maintenanceWindow: 'Complete by 31 Jul',
    audience: 'All employees',
    activeFrom: '2026-06-25T00:00:00Z',
    activeUntil: '2026-07-31T00:00:00Z',
    relatedArticleIds: ['kb_009'],
    governance: gov('Maria Alvarez', { version: 1, updatedAt: '2026-06-25T09:00:00Z' }),
  },
];

/** Monitored services for the "Service Status" board (Alerts module). UI-only. */
export const mockServiceStatuses: readonly ServiceStatus[] = [
  { id: 'svc_email', name: 'Email', health: 'outage', detail: 'Outbound delays to some external domains', updatedAt: '2026-07-02T08:05:00Z' },
  { id: 'svc_vpn', name: 'Corporate VPN', health: 'operational', detail: 'All systems normal', updatedAt: '2026-07-02T08:00:00Z' },
  { id: 'svc_sso', name: 'Single sign-on', health: 'operational', detail: 'All systems normal', updatedAt: '2026-07-02T08:00:00Z' },
  { id: 'svc_print', name: 'Print services', health: 'degraded', detail: 'North wing printers offline', updatedAt: '2026-07-02T06:40:00Z' },
  { id: 'svc_storage', name: 'Cloud storage', health: 'maintenance', detail: 'Migration in progress', updatedAt: '2026-07-01T09:00:00Z' },
  { id: 'svc_teams', name: 'Microsoft Teams', health: 'operational', detail: 'All systems normal', updatedAt: '2026-07-02T08:00:00Z' },
];

export const mockNewsletters: readonly Newsletter[] = [
  {
    id: 'nl_001',
    type: 'newsletter',
    title: 'IT Digest — June 2026',
    summary: 'Security awareness month, new self-service tooling, and the maintenance windows to watch.',
    category: 'Monthly Digest',
    tags: ['digest', 'monthly', 'security'],
    issueNumber: 18,
    topics: ['Security', 'Tooling', 'Maintenance'],
    readTimeMinutes: 6,
    publishDate: '2026-06-28T09:00:00Z',
    coverTone: 'security',
    highlights: [
      'Security Awareness Month: what to do this June',
      'Track software requests from your dashboard',
      'Weekend VPN maintenance — plan ahead',
    ],
    governance: gov('Maria Alvarez', { version: 1, updatedAt: '2026-06-28T09:00:00Z' }),
  },
  {
    id: 'nl_002',
    type: 'newsletter',
    title: 'Security Spotlight — Phishing on the Rise',
    summary: 'A deep dive into the phishing wave hitting inboxes and the habits that stop it.',
    category: 'Security',
    tags: ['security', 'phishing', 'awareness'],
    issueNumber: 17,
    topics: ['Phishing', 'Reporting', 'MFA'],
    readTimeMinutes: 5,
    publishDate: '2026-06-14T09:00:00Z',
    coverTone: 'security',
    highlights: [
      'How to spot a phishing email in five seconds',
      'Why MFA blocks most account takeovers',
      'One click to report suspicious mail',
    ],
    governance: gov('Sam Okoro', { version: 1, updatedAt: '2026-06-14T09:00:00Z' }),
  },
  {
    id: 'nl_003',
    type: 'newsletter',
    title: 'Productivity Playbook — Master Your Inbox',
    summary: 'Reclaim hours every week with Outlook rules, Teams etiquette, and focus time.',
    category: 'Productivity',
    tags: ['productivity', 'outlook', 'teams'],
    issueNumber: 16,
    topics: ['Outlook', 'Teams', 'Focus'],
    readTimeMinutes: 7,
    publishDate: '2026-05-30T09:00:00Z',
    coverTone: 'productivity',
    highlights: [
      'The rules that file mail for you',
      'Teams notification settings that protect focus',
      'A five-minute inbox-zero routine',
    ],
    governance: gov('Sam Okoro', { version: 1, updatedAt: '2026-05-30T09:00:00Z' }),
  },
  {
    id: 'nl_004',
    type: 'newsletter',
    title: 'What’s New in IT — Spring Releases',
    summary: 'The self-service features, tooling, and hardware refresh landing this quarter.',
    category: 'Product Updates',
    tags: ['product', 'features', 'tooling'],
    issueNumber: 15,
    topics: ['Self-service', 'Hardware', 'Roadmap'],
    readTimeMinutes: 4,
    publishDate: '2026-05-12T09:00:00Z',
    coverTone: 'network',
    highlights: [
      'Self-service software installs are here',
      'Faster laptops arriving in the refresh cycle',
      'A sneak peek at the AI Assistant',
    ],
    governance: gov('Maria Alvarez', { version: 1, updatedAt: '2026-05-12T09:00:00Z' }),
  },
];

/** The unified corpus — what search and the assistant conceptually operate on. */
export const mockKnowledgeCorpus: readonly KnowledgeUnit[] = [
  ...mockArticles,
  ...mockVideos,
  ...mockAlerts,
  ...mockNewsletters,
];

/* ==========================================================================
   Knowledge Base — browse taxonomy, article bodies, and search signals.
   Feeds the KB module (Blueprint §13.2 S6 / §14.3). UI-only mock data.
   ========================================================================== */

/**
 * Browsable categories for the KB left sidebar. Counts are derived from the
 * PUBLISHED article corpus so the numbers stay honest as content changes.
 */
export const knowledgeCategories: readonly KnowledgeCategory[] = (() => {
  const labels = [
    'Troubleshooting',
    'How-To Guides',
    'Security',
    'Email',
    'Networking',
    'Hardware',
    'Software',
    'Access & Accounts',
  ] as const;

  // A category maps to article.category directly, except the two cross-cutting
  // buckets ("Troubleshooting", "How-To Guides") which group by tag/intent.
  const countFor = (label: string): number => {
    if (label === 'Troubleshooting') {
      return mockArticles.filter(
        (a) => a.governance.status === 'published' && a.tags.includes('troubleshooting'),
      ).length;
    }
    if (label === 'How-To Guides') {
      return mockArticles.filter(
        (a) =>
          a.governance.status === 'published' &&
          (a.tags.includes('setup') || a.tags.includes('installation') || a.tags.includes('self-service')),
      ).length;
    }
    return mockArticles.filter((a) => a.governance.status === 'published' && a.category === label)
      .length;
  };

  return labels.map((label) => ({
    id: `cat_${label.toLowerCase().replace(/[^a-z]+/g, '_')}`,
    label,
    value: label,
    count: countFor(label),
  }));
})();

/** Popular search terms — surfaced under the hero and in the empty-search state. */
export const popularSearches: readonly string[] = [
  'reset password',
  'vpn setup',
  'outlook not opening',
  'install software',
  'enable mfa',
  'network printer',
];

/** Curated "suggested topics" chips shown when the search box is empty. */
export const suggestedTopics: readonly string[] = [
  'Getting started',
  'Remote work',
  'Account security',
  'Device setup',
  'Email & calendar',
  'Collaboration tools',
];

/**
 * Suggested searches — natural-language questions that nudge users to ask
 * rather than browse (AI-first discovery). Phrased as full questions so they
 * read like something you'd ask the assistant.
 */
export const suggestedSearches: readonly string[] = [
  'How do I reset my password?',
  'Set up the VPN on my laptop',
  'Why won’t Outlook open?',
  'Install approved software',
  'Enable multi-factor authentication',
  'Connect to a network printer',
];

/**
 * Trending issues — what colleagues are hitting most right now. These are the
 * demand signals IT wants surfaced first (Blueprint §17.2). UI-only mock.
 */
export const trendingIssues: readonly TrendingIssue[] = [
  {
    id: 'trend_vpn',
    label: 'VPN disconnecting frequently',
    category: 'Networking',
    changeLabel: '+38%',
    trend: 'up',
    query: 'vpn disconnecting',
    articleId: 'kb_002',
  },
  {
    id: 'trend_outlook',
    label: 'Outlook won’t open after update',
    category: 'Email',
    changeLabel: '+24%',
    trend: 'up',
    query: 'outlook not opening',
    articleId: 'kb_004',
  },
  {
    id: 'trend_mfa',
    label: 'Setting up MFA on a new phone',
    category: 'Security',
    changeLabel: '+19%',
    trend: 'up',
    query: 'enable mfa',
    articleId: 'kb_007',
  },
  {
    id: 'trend_password',
    label: 'Password reset not working',
    category: 'Access & Accounts',
    changeLabel: 'Steady',
    trend: 'flat',
    query: 'reset password',
    articleId: 'kb_001',
  },
];

/**
 * Full article bodies keyed by article id. Only a representative subset carries
 * rich content; the detail view falls back to a generated body for the rest so
 * every article still opens (Blueprint §19.2 "never a dead end").
 */
export const articleContent: Readonly<Record<string, ArticleContent>> = {
  kb_001: {
    articleId: 'kb_001',
    blocks: [
      {
        kind: 'paragraph',
        text: 'If you have forgotten your enterprise password or it has expired, you can reset it yourself through the self-service portal — no ticket required. The process takes about two minutes.',
      },
      { kind: 'heading', text: 'Before you begin' },
      {
        kind: 'note',
        tone: 'info',
        text: 'You will need access to your registered recovery method (authenticator app or backup email). If you have neither, contact the IT Service Desk to verify your identity.',
      },
      { kind: 'heading', text: 'Reset your password' },
      {
        kind: 'steps',
        steps: [
          {
            title: 'Open the self-service portal',
            detail: 'Navigate to the password portal and choose “Forgot password”.',
          },
          {
            title: 'Verify your identity',
            detail: 'Approve the prompt in your authenticator app or enter the code sent to your backup email.',
          },
          {
            title: 'Choose a new password',
            detail: 'Pick a strong password that meets the policy shown on screen. Avoid reusing recent passwords.',
          },
          {
            title: 'Sign in everywhere',
            detail: 'Your new password syncs across all corporate apps within a few minutes.',
          },
        ],
      },
      { kind: 'image', caption: 'The self-service portal password reset screen.' },
      {
        kind: 'note',
        tone: 'warning',
        text: 'Never share your password or approve an MFA prompt you did not initiate. IT will never ask for your password.',
      },
    ],
    relatedArticleIds: ['kb_007', 'kb_009'],
    relatedVideoIds: ['vid_001'],
    relatedAlertIds: ['alt_002'],
  },
  kb_002: {
    articleId: 'kb_002',
    blocks: [
      {
        kind: 'paragraph',
        text: 'The corporate VPN gives you secure access to internal systems when you are working remotely. Follow the steps below for your operating system.',
      },
      { kind: 'heading', text: 'Install the VPN client' },
      {
        kind: 'steps',
        steps: [
          {
            title: 'Open the Software Center',
            detail: 'Search for “Corporate VPN” and click Install. The client is pre-approved.',
          },
          {
            title: 'Sign in with SSO',
            detail: 'Launch the client and authenticate with your enterprise single sign-on.',
          },
          {
            title: 'Connect',
            detail: 'Select the nearest gateway and click Connect. A lock icon confirms you are protected.',
          },
        ],
      },
      { kind: 'heading', text: 'Connection profile (advanced)' },
      {
        kind: 'code',
        language: 'ini',
        code: '[vpn]\ngateway = vpn.corp.example.com\nauth = sso\nsplit_tunnel = false',
      },
      {
        kind: 'note',
        tone: 'info',
        text: 'If the VPN disconnects frequently, switch to a wired connection or move closer to your Wi-Fi access point.',
      },
    ],
    relatedArticleIds: ['kb_011', 'kb_007'],
    relatedVideoIds: ['vid_002'],
    relatedAlertIds: ['alt_001'],
  },
  kb_004: {
    articleId: 'kb_004',
    blocks: [
      {
        kind: 'paragraph',
        text: 'When Outlook fails to open, the cause is usually a corrupted profile or an add-in conflict. Work through these fixes in order — most issues resolve at step two.',
      },
      {
        kind: 'steps',
        steps: [
          {
            title: 'Start Outlook in safe mode',
            detail: 'Hold Ctrl while launching Outlook to disable add-ins temporarily.',
          },
          {
            title: 'Disable faulty add-ins',
            detail: 'Go to File → Options → Add-ins and disable any recently added items.',
          },
          {
            title: 'Repair your Office installation',
            detail: 'Use “Programs and Features → Microsoft Office → Repair” for a quick online repair.',
          },
          {
            title: 'Recreate your mail profile',
            detail: 'If the issue persists, create a fresh Outlook profile from the Mail control panel.',
          },
        ],
      },
      {
        kind: 'note',
        tone: 'warning',
        text: 'Recreating a profile does not delete your mail (it lives on the server) but will reset local settings.',
      },
    ],
    relatedArticleIds: ['kb_010', 'kb_006'],
    relatedVideoIds: ['vid_003'],
    relatedAlertIds: [],
  },
};

/**
 * Fallback content generator — guarantees every article opens with a coherent
 * body even when no hand-authored content exists. Keeps the detail route from
 * ever hitting a dead end (Blueprint §19.2).
 */
export function getArticleContent(article: KnowledgeArticle): ArticleContent {
  const existing = articleContent[article.id];
  if (existing) return existing;

  const related = mockArticles
    .filter((a) => a.id !== article.id && a.category === article.category && a.governance.status === 'published')
    .slice(0, 2)
    .map((a) => a.id);

  return {
    articleId: article.id,
    blocks: [
      { kind: 'paragraph', text: article.summary },
      { kind: 'heading', text: 'Overview' },
      {
        kind: 'paragraph',
        text: `This guide walks you through ${article.title.toLowerCase()}. Follow the steps below; each is quick and requires no special permissions.`,
      },
      {
        kind: 'steps',
        steps: [
          { title: 'Prepare', detail: 'Make sure you are signed in to your enterprise account.' },
          { title: 'Follow the procedure', detail: 'Complete each step in order for a reliable result.' },
          { title: 'Verify', detail: 'Confirm the change took effect before closing this guide.' },
        ],
      },
      {
        kind: 'note',
        tone: 'info',
        text: 'Still stuck? Ask the AI Assistant or open a ticket — we are here to help.',
      },
    ],
    relatedArticleIds: related,
    relatedVideoIds: mockVideos
      .filter((v) => v.category === article.category)
      .slice(0, 1)
      .map((v) => v.id),
    relatedAlertIds: mockAlerts
      .filter((al) => al.category === article.category)
      .slice(0, 1)
      .map((al) => al.id),
  };
}

/* ==========================================================================
   Training Videos — learning-portal taxonomy, related content, and signals.
   Feeds the Videos module. UI-only mock data. Cross-links into the KB so the
   platform reads as one integrated ecosystem (§15.1 recommendations).
   ========================================================================== */

/** Browsable categories for the Videos learning portal. Counts derive from the corpus. */
export const videoCategories: readonly KnowledgeCategory[] = (() => {
  const labels = [
    'Security',
    'Access & Accounts',
    'Network / VPN',
    'Productivity',
    'Software',
    'Hardware',
  ] as const;
  return labels.map((label) => ({
    id: `vcat_${label.toLowerCase().replace(/[^a-z]+/g, '_')}`,
    label,
    value: label,
    count: mockVideos.filter((v) => v.category === label).length,
  }));
})();

/** Curated related-content links per video (falls back to same-category matches). */
const videoContent: Readonly<Record<string, VideoContent>> = {
  vid_001: { videoId: 'vid_001', relatedArticleIds: ['kb_007', 'kb_001'], relatedVideoIds: ['vid_004', 'vid_005'] },
  vid_002: { videoId: 'vid_002', relatedArticleIds: ['kb_002', 'kb_011'], relatedVideoIds: ['vid_004'] },
  vid_003: { videoId: 'vid_003', relatedArticleIds: ['kb_004', 'kb_010'], relatedVideoIds: ['vid_006'] },
  vid_004: { videoId: 'vid_004', relatedArticleIds: ['kb_001', 'kb_007'], relatedVideoIds: ['vid_001'] },
  vid_005: { videoId: 'vid_005', relatedArticleIds: ['kb_009', 'kb_007'], relatedVideoIds: ['vid_001'] },
  vid_006: { videoId: 'vid_006', relatedArticleIds: ['kb_006', 'kb_004'], relatedVideoIds: ['vid_003'] },
  vid_007: { videoId: 'vid_007', relatedArticleIds: ['kb_008', 'kb_005'], relatedVideoIds: ['vid_008'] },
  vid_008: { videoId: 'vid_008', relatedArticleIds: ['kb_012', 'kb_003'], relatedVideoIds: ['vid_006'] },
};

/** Resolve a video's related content, generating same-category fallbacks. */
export function getVideoContent(video: TrainingVideo): VideoContent {
  const existing = videoContent[video.id];
  if (existing) return existing;
  return {
    videoId: video.id,
    relatedArticleIds: mockArticles
      .filter((a) => a.category === video.category && a.governance.status === 'published')
      .slice(0, 3)
      .map((a) => a.id),
    relatedVideoIds: mockVideos
      .filter((v) => v.id !== video.id && v.category === video.category)
      .slice(0, 3)
      .map((v) => v.id),
  };
}

/* ==========================================================================
   Newsletters — categories, reading content, and cross-module relations.
   Feeds the Newsletters module. UI-only mock data.
   ========================================================================== */

/** Browsable categories for the Newsletters archive filter. */
export const newsletterCategories: readonly KnowledgeCategory[] = (() => {
  const labels = ['Monthly Digest', 'Security', 'Productivity', 'Product Updates'] as const;
  return labels.map((label) => ({
    id: `ncat_${label.toLowerCase().replace(/[^a-z]+/g, '_')}`,
    label,
    value: label,
    count: mockNewsletters.filter((n) => n.category === label).length,
  }));
})();

/** Full reading content per newsletter (sections power the reader + TOC). */
const newsletterContent: Readonly<Record<string, NewsletterContent>> = {
  nl_001: {
    newsletterId: 'nl_001',
    sections: [
      {
        id: 'sec_security_month',
        heading: 'Security Awareness Month',
        paragraphs: [
          'This June we’re putting security front and centre. Phishing remains the number-one way accounts get compromised, so we’re asking everyone to take five minutes to review the warning signs.',
          'Enable multi-factor authentication if you haven’t already — it blocks the vast majority of account-takeover attempts, even when a password leaks.',
        ],
      },
      {
        id: 'sec_self_service',
        heading: 'Track requests from your dashboard',
        paragraphs: [
          'You can now follow the status of software access requests directly from the self-service portal — no more chasing tickets. The status updates in real time as approvals move through.',
        ],
      },
      {
        id: 'sec_maintenance',
        heading: 'Maintenance windows to watch',
        paragraphs: [
          'VPN access will be intermittent this weekend while we upgrade the gateway fleet. Plan any remote work around the published window, and save your progress before it begins.',
        ],
      },
    ],
    relatedArticleIds: ['kb_007', 'kb_009', 'kb_012'],
    relatedVideoIds: ['vid_001', 'vid_005'],
  },
  nl_002: {
    newsletterId: 'nl_002',
    sections: [
      {
        id: 'sec_phishing_rise',
        heading: 'Phishing is on the rise',
        paragraphs: [
          'Attackers are getting better at impersonating trusted brands and colleagues. A convincing email can look almost identical to the real thing — the difference is in the details.',
          'Check the sender’s full address, hover over links before clicking, and be sceptical of urgency. Genuine IT requests never ask for your password.',
        ],
      },
      {
        id: 'sec_mfa_wall',
        heading: 'Why MFA matters',
        paragraphs: [
          'Even if an attacker steals your password, multi-factor authentication stops them at the door. It’s the single most effective control you can turn on today.',
        ],
      },
      {
        id: 'sec_report',
        heading: 'Reporting made easy',
        paragraphs: [
          'See something suspicious? Use the Report Phishing button in your mail client. Every report helps the security team shut down campaigns faster.',
        ],
      },
    ],
    relatedArticleIds: ['kb_009', 'kb_007'],
    relatedVideoIds: ['vid_005', 'vid_001'],
  },
  nl_003: {
    newsletterId: 'nl_003',
    sections: [
      {
        id: 'sec_inbox',
        heading: 'Tame your inbox',
        paragraphs: [
          'Rules do the filing for you. Set up a handful of rules to route newsletters, notifications, and project mail into folders automatically, and your inbox becomes a to-do list again.',
        ],
      },
      {
        id: 'sec_focus',
        heading: 'Protect your focus time',
        paragraphs: [
          'Teams notifications are helpful — until they aren’t. Tune them so only the conversations that matter interrupt you, and block focus time on your calendar.',
        ],
      },
    ],
    relatedArticleIds: ['kb_004', 'kb_010', 'kb_006'],
    relatedVideoIds: ['vid_003', 'vid_006'],
  },
  nl_004: {
    newsletterId: 'nl_004',
    sections: [
      {
        id: 'sec_self_service_new',
        heading: 'Self-service software installs',
        paragraphs: [
          'You can now install company-approved apps yourself from the Software Center — no ticket, no waiting. Apps that need approval show a quick request flow instead.',
        ],
      },
      {
        id: 'sec_hardware',
        heading: 'Faster laptops incoming',
        paragraphs: [
          'The hardware refresh cycle brings quicker machines with longer battery life. Watch your inbox for your eligibility window.',
        ],
      },
    ],
    relatedArticleIds: ['kb_012', 'kb_003', 'kb_008'],
    relatedVideoIds: ['vid_008', 'vid_007'],
  },
};

/** Resolve a newsletter's reading content, generating a graceful fallback. */
export function getNewsletterContent(newsletter: Newsletter): NewsletterContent {
  const existing = newsletterContent[newsletter.id];
  if (existing) return existing;
  return {
    newsletterId: newsletter.id,
    sections: [
      { id: 'sec_intro', heading: 'In this issue', paragraphs: [newsletter.summary] },
      ...newsletter.highlights.map((h, i) => ({
        id: `sec_${i}`,
        heading: h,
        paragraphs: ['More on this inside — read on for the full details and next steps.'],
      })),
    ],
    relatedArticleIds: mockArticles
      .filter((a) => a.governance.status === 'published')
      .slice(0, 3)
      .map((a) => a.id),
    relatedVideoIds: mockVideos.slice(0, 2).map((v) => v.id),
  };
}

/**
 * Resolve an array of ids against a source list, dropping misses. Shared by the
 * Videos/Newsletters detail pages to hydrate related content (mirrors the KB).
 */
export function resolveById<T extends { id: string }>(
  source: readonly T[],
  ids: readonly string[],
): T[] {
  return ids
    .map((id) => source.find((item) => item.id === id))
    .filter((v): v is T => Boolean(v));
}
