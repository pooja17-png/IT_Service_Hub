import type {
  AdminInsight,
  AIOpsSnapshot,
  AIProvider,
  AIQuestionStat,
  AISourceUsage,
  CategoryDatum,
  CategorySetting,
  ContentManagementRow,
  KnowledgeGap,
  KpiMetric,
  LoginSession,
  ManagedUser,
  NamedSeries,
  RoleDefinition,
  SavedItem,
  SeriesPoint,
  TimelineEvent,
  UserActivityDetail,
} from '@/types';

/**
 * Enterprise Control Center seed data (Blueprint §13.3, §17). Realistic,
 * internally-consistent mock data so every admin surface — dashboard, user
 * management, activity, content centers, AI ops, analytics, settings — renders
 * like a live platform supporting thousands of employees. No API in this
 * sprint; shapes conform strictly to `@/types/admin`.
 */

/* ------------------------------------------------------------------ helpers */

const spark = (...v: number[]): readonly number[] => v;

const line = (values: readonly number[], labels: readonly string[]): readonly SeriesPoint[] =>
  values.map((value, i) => ({ label: labels[i] ?? String(i), value }));

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'] as const;

/* --------------------------------------------------------------- KPI metrics */

/** Twelve headline KPIs for the executive dashboard (Blueprint §13.3 / §31). */
export const kpiMetrics: readonly KpiMetric[] = [
  {
    id: 'kpi_users',
    label: 'Total Users',
    value: 8420,
    format: 'number',
    change: 3.2,
    trend: 'up',
    higherIsBetter: true,
    icon: 'users',
    spark: spark(7900, 8010, 8100, 8180, 8260, 8350, 8420),
    caption: 'Provisioned employees',
  },
  {
    id: 'kpi_active_today',
    label: 'Active Users Today',
    value: 3187,
    format: 'number',
    change: 8.6,
    trend: 'up',
    higherIsBetter: true,
    icon: 'user-check',
    spark: spark(2600, 2740, 2810, 2950, 3020, 3105, 3187),
    caption: 'vs. daily average',
  },
  {
    id: 'kpi_ai_convos',
    label: 'AI Conversations',
    value: 48210,
    format: 'number',
    change: 14.1,
    trend: 'up',
    higherIsBetter: true,
    icon: 'messages',
    spark: spark(38000, 40100, 41800, 43500, 45200, 46900, 48210),
    caption: 'Last 30 days',
  },
  {
    id: 'kpi_articles',
    label: 'Knowledge Articles',
    value: 642,
    format: 'number',
    change: 2.1,
    trend: 'up',
    higherIsBetter: true,
    icon: 'book',
    spark: spark(610, 618, 624, 629, 634, 638, 642),
    caption: 'Published corpus',
  },
  {
    id: 'kpi_videos',
    label: 'Training Videos',
    value: 214,
    format: 'number',
    change: 1.4,
    trend: 'up',
    higherIsBetter: true,
    icon: 'video',
    spark: spark(200, 203, 206, 208, 210, 212, 214),
    caption: 'Published library',
  },
  {
    id: 'kpi_newsletters',
    label: 'Published Newsletters',
    value: 38,
    format: 'number',
    change: 0,
    trend: 'flat',
    higherIsBetter: true,
    icon: 'mail',
    spark: spark(34, 35, 35, 36, 37, 38, 38),
    caption: 'Archived issues',
  },
  {
    id: 'kpi_alerts',
    label: 'Active Alerts',
    value: 5,
    format: 'number',
    change: -37.5,
    trend: 'down',
    higherIsBetter: false,
    icon: 'bell',
    spark: spark(11, 10, 9, 8, 7, 6, 5),
    caption: 'Currently live',
  },
  {
    id: 'kpi_resolution',
    label: 'Self-Service Resolution',
    value: 78.4,
    format: 'percent',
    change: 5.3,
    trend: 'up',
    higherIsBetter: true,
    icon: 'shield-check',
    spark: spark(69, 71, 72.5, 74, 75.8, 77.1, 78.4),
    caption: 'North-star metric',
  },
  {
    id: 'kpi_ai_sat',
    label: 'AI Satisfaction',
    value: 92.1,
    format: 'percent',
    change: 1.8,
    trend: 'up',
    higherIsBetter: true,
    icon: 'smile',
    spark: spark(88, 88.9, 89.6, 90.4, 91.2, 91.7, 92.1),
    caption: 'Positive feedback ratio',
  },
  {
    id: 'kpi_tickets_prevented',
    label: 'Tickets Prevented',
    value: 12960,
    format: 'number',
    change: 11.2,
    trend: 'up',
    higherIsBetter: true,
    icon: 'ticket',
    spark: spark(10200, 10800, 11300, 11800, 12200, 12600, 12960),
    caption: 'Estimated, last 30 days',
  },
  {
    id: 'kpi_resolution_time',
    label: 'Avg. Resolution Time',
    value: 2.4,
    format: 'minutes',
    change: -18.9,
    trend: 'down',
    higherIsBetter: false,
    icon: 'timer',
    spark: spark(3.6, 3.3, 3.1, 2.9, 2.7, 2.5, 2.4),
    caption: 'Time to self-resolve',
  },
  {
    id: 'kpi_engagement',
    label: 'Engagement Score',
    value: 74,
    format: 'number',
    change: 4.0,
    trend: 'up',
    higherIsBetter: true,
    icon: 'gauge',
    spark: spark(66, 68, 69, 70, 71, 73, 74),
    caption: 'Composite index / 100',
  },
];

/* --------------------------------------------------------------- Dashboard charts */

/** AI usage trend — conversations per day over two weeks. */
export const aiUsageTrend: readonly SeriesPoint[] = line(
  [1180, 1240, 1310, 1290, 1420, 640, 410, 1350, 1490, 1560, 1520, 1680, 720, 480],
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14'],
);

/** Active users — this week vs last week (multi-series line). */
export const activeUsersSeries: readonly NamedSeries[] = [
  { name: 'This week', points: line([2810, 3020, 3187, 3110, 3290, 1420, 980], WEEKDAYS) },
  { name: 'Last week', points: line([2540, 2760, 2880, 2810, 2990, 1310, 910], WEEKDAYS) },
];

/** Top searches — ranked demand. */
export const topSearches: readonly CategoryDatum[] = [
  { label: 'Reset password', value: 3120 },
  { label: 'VPN setup', value: 2740 },
  { label: 'Install software', value: 1980 },
  { label: 'Email not syncing', value: 1610 },
  { label: 'MFA device change', value: 1290 },
  { label: 'Printer offline', value: 940 },
];

/** Knowledge-gap trend — unanswered/low-confidence topics over time. */
export const knowledgeGapTrend: readonly NamedSeries[] = [
  { name: 'Low-confidence', points: line([210, 188, 172, 150, 141, 128, 119], WEEKDAYS) },
  { name: 'Zero-result', points: line([96, 88, 80, 74, 61, 55, 48], WEEKDAYS) },
];

/** Video completion — completion rate by category (%). */
export const videoCompletion: readonly CategoryDatum[] = [
  { label: 'Security', value: 82 },
  { label: 'Onboarding', value: 76 },
  { label: 'Networking', value: 64 },
  { label: 'Devices', value: 71 },
  { label: 'Software', value: 58 },
];

/** Daily platform usage — sessions across the day (area). */
export const dailyPlatformUsage: readonly SeriesPoint[] = line(
  [120, 90, 260, 720, 1180, 1460, 1320, 1510, 1390, 1120, 760, 340],
  ['12a', '2a', '4a', '6a', '8a', '10a', '12p', '2p', '4p', '6p', '8p', '10p'],
);

/** Department adoption — active-user penetration by department (%). */
export const departmentAdoption: readonly CategoryDatum[] = [
  { label: 'Engineering', value: 91, secondary: 1240 },
  { label: 'Sales', value: 84, secondary: 980 },
  { label: 'Finance', value: 79, secondary: 610 },
  { label: 'Marketing', value: 73, secondary: 540 },
  { label: 'Operations', value: 68, secondary: 720 },
  { label: 'HR', value: 61, secondary: 210 },
];

/* --------------------------------------------------------------- Insights */

/** Actionable, AI-surfaced recommendations — the "intelligent" layer (§17.3). */
export const dashboardInsights: readonly AdminInsight[] = [
  {
    id: 'ins_vpn',
    tone: 'attention',
    icon: 'trending-up',
    title: 'VPN questions are surging',
    detail: 'VPN-related questions increased 28% this week, concentrated in the Sales org after the new remote policy.',
    metric: '+28%',
    action: 'Review VPN content',
  },
  {
    id: 'ins_password',
    tone: 'opportunity',
    icon: 'alert-triangle',
    title: 'Password Reset article underperforming',
    detail: 'The "Password Reset" article has a low helpfulness score (54%) despite high traffic. Consider a rewrite.',
    metric: '54% helpful',
    action: 'Open article',
  },
  {
    id: 'ins_finance',
    tone: 'opportunity',
    icon: 'lightbulb',
    title: 'Finance needs software guidance',
    detail: 'Finance users are raising more software-installation questions than any other team — a candidate for a targeted guide.',
    metric: '+41% in Finance',
    action: 'Draft article',
  },
  {
    id: 'ins_new_article',
    tone: 'opportunity',
    icon: 'file-plus',
    title: 'AI suggests a new article',
    detail: '312 conversations about "Okta push not arriving" have no strong source. Publishing an article could deflect ~180 tickets/month.',
    metric: '312 chats',
    action: 'Create from AI',
  },
  {
    id: 'ins_adoption',
    tone: 'positive',
    icon: 'trending-up',
    title: 'Engineering adoption leads',
    detail: 'Engineering has the highest AI adoption at 91% weekly active — a strong internal reference for rollout to other teams.',
    metric: '91% WAU',
  },
  {
    id: 'ins_confidence',
    tone: 'positive',
    icon: 'sparkles',
    title: 'AI confidence trending up',
    detail: 'Average answer confidence rose to 0.88 as freshly-published content closed three top gaps last week.',
    metric: '0.88 avg',
  },
];

/* --------------------------------------------------------------- Managed users */

const AVATARS = [
  'https://i.pravatar.cc/120?img=12',
  'https://i.pravatar.cc/120?img=32',
  'https://i.pravatar.cc/120?img=5',
  'https://i.pravatar.cc/120?img=45',
  'https://i.pravatar.cc/120?img=15',
] as const;

/** ~24 managed users spanning departments, roles, locations, and statuses. */
export const managedUsers: readonly ManagedUser[] = [
  {
    id: 'usr_001',
    name: 'Priya Sharma',
    email: 'priya.sharma@enterprise.example',
    role: 'user',
    department: 'Marketing',
    jobTitle: 'Campaign Manager',
    location: 'London, UK',
    team: 'Brand',
    status: 'active',
    avatarUrl: AVATARS[0],
    createdAt: '2025-11-02T09:00:00Z',
    lastActiveAt: '2026-07-02T08:12:00Z',
    engagementScore: 82,
    aiConversations: 64,
    articlesViewed: 128,
    ticketsAvoided: 22,
    needsAssistance: false,
  },
  {
    id: 'usr_admin_001',
    name: 'Maria Alvarez',
    email: 'maria.alvarez@enterprise.example',
    role: 'admin',
    department: 'IT Operations',
    jobTitle: 'Knowledge Lead',
    location: 'Madrid, ES',
    team: 'Knowledge',
    status: 'active',
    avatarUrl: AVATARS[4],
    createdAt: '2025-06-14T09:00:00Z',
    lastActiveAt: '2026-07-02T07:40:00Z',
    engagementScore: 96,
    aiConversations: 210,
    articlesViewed: 540,
    ticketsAvoided: 0,
    needsAssistance: false,
  },
  {
    id: 'usr_002',
    name: 'David Chen',
    email: 'david.chen@enterprise.example',
    role: 'user',
    department: 'Engineering',
    jobTitle: 'Staff Engineer',
    location: 'San Francisco, US',
    team: 'Platform',
    status: 'active',
    avatarUrl: AVATARS[2],
    createdAt: '2025-03-21T09:00:00Z',
    lastActiveAt: '2026-07-02T06:55:00Z',
    engagementScore: 88,
    aiConversations: 142,
    articlesViewed: 96,
    ticketsAvoided: 31,
    needsAssistance: false,
  },
  {
    id: 'usr_003',
    name: 'Sam Okoro',
    email: 'sam.okoro@enterprise.example',
    role: 'admin',
    department: 'IT Leadership',
    jobTitle: 'IT Manager',
    location: 'Lagos, NG',
    team: 'Leadership',
    status: 'active',
    createdAt: '2024-12-01T09:00:00Z',
    lastActiveAt: '2026-07-01T18:20:00Z',
    engagementScore: 79,
    aiConversations: 88,
    articlesViewed: 210,
    ticketsAvoided: 4,
    needsAssistance: false,
  },
  {
    id: 'usr_004',
    name: 'Elena Petrova',
    email: 'elena.petrova@enterprise.example',
    role: 'user',
    department: 'Finance',
    jobTitle: 'Financial Analyst',
    location: 'Berlin, DE',
    team: 'FP&A',
    status: 'active',
    avatarUrl: AVATARS[1],
    createdAt: '2026-01-18T09:00:00Z',
    lastActiveAt: '2026-07-02T05:02:00Z',
    engagementScore: 41,
    aiConversations: 96,
    articlesViewed: 34,
    ticketsAvoided: 3,
    needsAssistance: true,
  },
  {
    id: 'usr_005',
    name: 'James Wilson',
    email: 'james.wilson@enterprise.example',
    role: 'user',
    department: 'Sales',
    jobTitle: 'Account Executive',
    location: 'New York, US',
    team: 'Enterprise',
    status: 'active',
    createdAt: '2025-09-09T09:00:00Z',
    lastActiveAt: '2026-07-01T22:11:00Z',
    engagementScore: 67,
    aiConversations: 112,
    articlesViewed: 58,
    ticketsAvoided: 9,
    needsAssistance: true,
  },
  {
    id: 'usr_006',
    name: 'Aisha Khan',
    email: 'aisha.khan@enterprise.example',
    role: 'user',
    department: 'Operations',
    jobTitle: 'Ops Coordinator',
    location: 'Dubai, AE',
    team: 'Logistics',
    status: 'invited',
    createdAt: '2026-06-28T09:00:00Z',
    lastActiveAt: '2026-06-28T09:00:00Z',
    engagementScore: 0,
    aiConversations: 0,
    articlesViewed: 0,
    ticketsAvoided: 0,
    needsAssistance: false,
  },
  {
    id: 'usr_007',
    name: 'Liam Murphy',
    email: 'liam.murphy@enterprise.example',
    role: 'user',
    department: 'Engineering',
    jobTitle: 'Frontend Engineer',
    location: 'Dublin, IE',
    team: 'Web',
    status: 'active',
    avatarUrl: AVATARS[3],
    createdAt: '2025-07-30T09:00:00Z',
    lastActiveAt: '2026-07-02T04:48:00Z',
    engagementScore: 90,
    aiConversations: 156,
    articlesViewed: 74,
    ticketsAvoided: 27,
    needsAssistance: false,
  },
  {
    id: 'usr_008',
    name: 'Sofia Rossi',
    email: 'sofia.rossi@enterprise.example',
    role: 'user',
    department: 'HR',
    jobTitle: 'People Partner',
    location: 'Milan, IT',
    team: 'People Ops',
    status: 'suspended',
    createdAt: '2025-05-12T09:00:00Z',
    lastActiveAt: '2026-05-20T10:30:00Z',
    engagementScore: 24,
    aiConversations: 12,
    articlesViewed: 20,
    ticketsAvoided: 1,
    needsAssistance: false,
  },
  {
    id: 'usr_009',
    name: 'Noah Kim',
    email: 'noah.kim@enterprise.example',
    role: 'user',
    department: 'Sales',
    jobTitle: 'Sales Engineer',
    location: 'Seoul, KR',
    team: 'Pre-Sales',
    status: 'active',
    createdAt: '2025-10-03T09:00:00Z',
    lastActiveAt: '2026-07-02T02:15:00Z',
    engagementScore: 71,
    aiConversations: 98,
    articlesViewed: 61,
    ticketsAvoided: 13,
    needsAssistance: false,
  },
  {
    id: 'usr_010',
    name: 'Grace Adebayo',
    email: 'grace.adebayo@enterprise.example',
    role: 'user',
    department: 'Finance',
    jobTitle: 'Accountant',
    location: 'Lagos, NG',
    team: 'Controllership',
    status: 'active',
    createdAt: '2026-02-11T09:00:00Z',
    lastActiveAt: '2026-07-01T16:44:00Z',
    engagementScore: 38,
    aiConversations: 84,
    articlesViewed: 29,
    ticketsAvoided: 2,
    needsAssistance: true,
  },
  {
    id: 'usr_011',
    name: 'Tom Becker',
    email: 'tom.becker@enterprise.example',
    role: 'user',
    department: 'Operations',
    jobTitle: 'Facilities Lead',
    location: 'Berlin, DE',
    team: 'Facilities',
    status: 'deactivated',
    createdAt: '2024-08-19T09:00:00Z',
    lastActiveAt: '2026-03-02T12:00:00Z',
    engagementScore: 12,
    aiConversations: 6,
    articlesViewed: 9,
    ticketsAvoided: 0,
    needsAssistance: false,
  },
  {
    id: 'usr_012',
    name: 'Yuki Tanaka',
    email: 'yuki.tanaka@enterprise.example',
    role: 'user',
    department: 'Engineering',
    jobTitle: 'Data Engineer',
    location: 'Tokyo, JP',
    team: 'Data',
    status: 'active',
    createdAt: '2025-04-25T09:00:00Z',
    lastActiveAt: '2026-07-02T01:05:00Z',
    engagementScore: 85,
    aiConversations: 131,
    articlesViewed: 88,
    ticketsAvoided: 19,
    needsAssistance: false,
  },
  {
    id: 'usr_013',
    name: 'Isabella Santos',
    email: 'isabella.santos@enterprise.example',
    role: 'user',
    department: 'Marketing',
    jobTitle: 'Content Strategist',
    location: 'São Paulo, BR',
    team: 'Content',
    status: 'active',
    createdAt: '2025-12-07T09:00:00Z',
    lastActiveAt: '2026-07-01T20:33:00Z',
    engagementScore: 63,
    aiConversations: 47,
    articlesViewed: 52,
    ticketsAvoided: 6,
    needsAssistance: false,
  },
  {
    id: 'usr_014',
    name: 'Omar Haddad',
    email: 'omar.haddad@enterprise.example',
    role: 'user',
    department: 'Sales',
    jobTitle: 'Regional Manager',
    location: 'Cairo, EG',
    team: 'EMEA',
    status: 'active',
    createdAt: '2025-02-14T09:00:00Z',
    lastActiveAt: '2026-07-01T14:10:00Z',
    engagementScore: 58,
    aiConversations: 121,
    articlesViewed: 44,
    ticketsAvoided: 8,
    needsAssistance: true,
  },
  {
    id: 'usr_015',
    name: 'Hannah Schmidt',
    email: 'hannah.schmidt@enterprise.example',
    role: 'user',
    department: 'HR',
    jobTitle: 'Recruiter',
    location: 'Munich, DE',
    team: 'Talent',
    status: 'active',
    createdAt: '2026-03-30T09:00:00Z',
    lastActiveAt: '2026-07-01T11:02:00Z',
    engagementScore: 49,
    aiConversations: 33,
    articlesViewed: 27,
    ticketsAvoided: 4,
    needsAssistance: false,
  },
  {
    id: 'usr_016',
    name: 'Carlos Mendez',
    email: 'carlos.mendez@enterprise.example',
    role: 'user',
    department: 'Operations',
    jobTitle: 'Supply Analyst',
    location: 'Mexico City, MX',
    team: 'Supply Chain',
    status: 'active',
    createdAt: '2025-08-08T09:00:00Z',
    lastActiveAt: '2026-06-30T09:50:00Z',
    engagementScore: 55,
    aiConversations: 72,
    articlesViewed: 38,
    ticketsAvoided: 7,
    needsAssistance: false,
  },
  {
    id: 'usr_017',
    name: 'Fatima Al-Sayed',
    email: 'fatima.al-sayed@enterprise.example',
    role: 'admin',
    department: 'IT Operations',
    jobTitle: 'Security Admin',
    location: 'Riyadh, SA',
    team: 'Security',
    status: 'active',
    createdAt: '2025-01-19T09:00:00Z',
    lastActiveAt: '2026-07-02T03:31:00Z',
    engagementScore: 93,
    aiConversations: 64,
    articlesViewed: 180,
    ticketsAvoided: 2,
    needsAssistance: false,
  },
  {
    id: 'usr_018',
    name: 'Ethan Brooks',
    email: 'ethan.brooks@enterprise.example',
    role: 'user',
    department: 'Engineering',
    jobTitle: 'QA Engineer',
    location: 'Austin, US',
    team: 'Quality',
    status: 'invited',
    createdAt: '2026-06-25T09:00:00Z',
    lastActiveAt: '2026-06-25T09:00:00Z',
    engagementScore: 0,
    aiConversations: 0,
    articlesViewed: 0,
    ticketsAvoided: 0,
    needsAssistance: false,
  },
  {
    id: 'usr_019',
    name: 'Mei Lin',
    email: 'mei.lin@enterprise.example',
    role: 'user',
    department: 'Finance',
    jobTitle: 'Treasury Analyst',
    location: 'Singapore, SG',
    team: 'Treasury',
    status: 'active',
    createdAt: '2025-11-22T09:00:00Z',
    lastActiveAt: '2026-07-01T23:40:00Z',
    engagementScore: 60,
    aiConversations: 55,
    articlesViewed: 41,
    ticketsAvoided: 5,
    needsAssistance: false,
  },
  {
    id: 'usr_020',
    name: 'Lucas Silva',
    email: 'lucas.silva@enterprise.example',
    role: 'user',
    department: 'Sales',
    jobTitle: 'BDR',
    location: 'Lisbon, PT',
    team: 'Growth',
    status: 'active',
    createdAt: '2026-04-06T09:00:00Z',
    lastActiveAt: '2026-07-02T00:12:00Z',
    engagementScore: 44,
    aiConversations: 103,
    articlesViewed: 22,
    ticketsAvoided: 3,
    needsAssistance: true,
  },
  {
    id: 'usr_021',
    name: 'Anna Kowalski',
    email: 'anna.kowalski@enterprise.example',
    role: 'user',
    department: 'Marketing',
    jobTitle: 'Growth Marketer',
    location: 'Warsaw, PL',
    team: 'Demand Gen',
    status: 'active',
    createdAt: '2025-10-30T09:00:00Z',
    lastActiveAt: '2026-06-30T15:22:00Z',
    engagementScore: 69,
    aiConversations: 38,
    articlesViewed: 49,
    ticketsAvoided: 6,
    needsAssistance: false,
  },
  {
    id: 'usr_022',
    name: 'Raj Patel',
    email: 'raj.patel@enterprise.example',
    role: 'user',
    department: 'Engineering',
    jobTitle: 'DevOps Engineer',
    location: 'Bangalore, IN',
    team: 'Infrastructure',
    status: 'active',
    createdAt: '2025-06-02T09:00:00Z',
    lastActiveAt: '2026-07-02T07:05:00Z',
    engagementScore: 87,
    aiConversations: 149,
    articlesViewed: 92,
    ticketsAvoided: 24,
    needsAssistance: false,
  },
];

/** Distinct filter option sources derived from the managed user set. */
export const userDepartments: readonly string[] = [
  ...new Set(managedUsers.map((u) => u.department)),
].sort();
export const userLocations: readonly string[] = [
  ...new Set(managedUsers.map((u) => u.location)),
].sort();
export const userTeams: readonly string[] = [...new Set(managedUsers.map((u) => u.team))].sort();

/* --------------------------------------------------------------- User activity */

const sessionsFor: readonly LoginSession[] = [
  {
    id: 'sess_1',
    device: 'MacBook Pro 16"',
    browser: 'Chrome 126',
    location: 'London, UK',
    ip: '81.2.—.204',
    at: '2026-07-02T08:12:00Z',
    current: true,
  },
  {
    id: 'sess_2',
    device: 'iPhone 15 Pro',
    browser: 'Safari 17',
    location: 'London, UK',
    ip: '81.2.—.118',
    at: '2026-07-01T19:40:00Z',
    current: false,
  },
  {
    id: 'sess_3',
    device: 'Windows Desktop',
    browser: 'Edge 126',
    location: 'London, UK',
    ip: '10.0.—.12',
    at: '2026-06-30T09:05:00Z',
    current: false,
  },
];

const savedItemsFor: readonly SavedItem[] = [
  { id: 'kb_002', title: 'Connecting to the corporate VPN', type: 'article', savedAt: '2026-06-20T10:00:00Z' },
  { id: 'kb_001', title: 'How to reset your enterprise password', type: 'article', savedAt: '2026-06-18T10:00:00Z' },
  { id: 'vid_001', title: 'Setting up MFA in 4 minutes', type: 'video', savedAt: '2026-06-12T10:00:00Z' },
];

/** The "golden path" timeline from the Blueprint demo narrative (§33.1). */
const goldenPathTimeline: readonly TimelineEvent[] = [
  { id: 't1', kind: 'login', time: '09:00', label: 'Signed in', detail: 'Chrome · London, UK' },
  { id: 't2', kind: 'search', time: '09:03', label: 'Searched "VPN"', detail: '4 results returned' },
  { id: 't3', kind: 'article', time: '09:05', label: 'Opened knowledge article', detail: 'Connecting to the corporate VPN' },
  { id: 't4', kind: 'video', time: '09:08', label: 'Watched VPN setup video', detail: '3m 20s · 100% complete' },
  { id: 't5', kind: 'ai', time: '09:12', label: 'Asked the AI Assistant', detail: '"VPN keeps disconnecting on Wi-Fi"' },
  { id: 't6', kind: 'ai-solution', time: '09:15', label: 'AI suggested a solution', detail: 'Confidence 0.91 · 2 citations' },
  { id: 't7', kind: 'resolved', time: '09:18', label: 'Issue resolved', detail: 'Marked answer helpful' },
  { id: 't8', kind: 'no-ticket', time: '09:18', label: 'No ticket raised', detail: 'Ticket avoided · est. $22 saved' },
];

/** Activity detail per user; falls back to a representative default. */
const activityByUser: Readonly<Record<string, UserActivityDetail>> = {
  usr_001: {
    userId: 'usr_001',
    summary: {
      aiConversations: 64,
      articlesViewed: 128,
      videosWatched: 22,
      alertsViewed: 41,
      searches: 96,
      sessionMinutes: 1840,
      issuesResolved: 58,
      ticketsAvoided: 22,
    },
    timeline: goldenPathTimeline,
    sessions: sessionsFor,
    searchHistory: ['VPN', 'password reset', 'Outlook offline', 'MFA app', 'expense tool access', 'printer setup'],
    savedItems: savedItemsFor,
  },
};

/**
 * Resolve a user's activity detail. Every user gets a coherent view — known
 * users use their curated data; others get a scaled default derived from their
 * managed-user counters so the profile page is never empty.
 */
export function getUserActivity(userId: string): UserActivityDetail {
  const existing = activityByUser[userId];
  if (existing) return existing;

  const user = managedUsers.find((u) => u.id === userId);
  const base = user?.aiConversations ?? 20;
  return {
    userId,
    summary: {
      aiConversations: base,
      articlesViewed: user?.articlesViewed ?? 40,
      videosWatched: Math.round(base * 0.3),
      alertsViewed: Math.round(base * 0.5),
      searches: Math.round(base * 1.4),
      sessionMinutes: base * 18,
      issuesResolved: Math.round(base * 0.7),
      ticketsAvoided: user?.ticketsAvoided ?? 5,
    },
    timeline: goldenPathTimeline,
    sessions: sessionsFor,
    searchHistory: ['software install', 'access request', 'reset password', 'VPN', 'email rules'],
    savedItems: savedItemsFor.slice(0, 2),
  };
}

/* --------------------------------------------------------------- AI operations */

export const aiOpsSnapshot: AIOpsSnapshot = {
  totalConversations: 48210,
  positiveRate: 92.1,
  negativeRate: 7.9,
  avgResponseMs: 1180,
  avgConfidence: 0.88,
  citationCoverage: 98.4,
};

export const aiConversationTrend: readonly SeriesPoint[] = line(
  [1180, 1240, 1310, 1420, 1350, 1490, 1560, 1520, 1680, 1610, 1740, 1690, 1820, 1880],
  Array.from({ length: 14 }, (_, i) => String(i + 1)),
);

export const popularQuestions: readonly AIQuestionStat[] = [
  { id: 'q1', question: 'How do I reset my password?', count: 3120, confidence: 0.96, category: 'Access & Accounts' },
  { id: 'q2', question: 'How do I connect to the VPN?', count: 2740, confidence: 0.94, category: 'Network / VPN' },
  { id: 'q3', question: 'How do I request new software?', count: 1980, confidence: 0.9, category: 'Software' },
  { id: 'q4', question: 'Why is my email not syncing?', count: 1610, confidence: 0.87, category: 'Email' },
  { id: 'q5', question: 'How do I change my MFA device?', count: 1290, confidence: 0.82, category: 'Security' },
];

export const failedQuestions: readonly AIQuestionStat[] = [
  { id: 'f1', question: 'Okta push notification not arriving', count: 312, confidence: 0.34, category: 'Security' },
  { id: 'f2', question: 'Connect personal Mac to enterprise Wi-Fi', count: 208, confidence: 0.41, category: 'Network / VPN' },
  { id: 'f3', question: 'Expense tool SSO error 403', count: 174, confidence: 0.38, category: 'Software' },
  { id: 'f4', question: 'Reactivate archived Teams channel', count: 121, confidence: 0.45, category: 'Collaboration' },
];

export const aiKnowledgeGaps: readonly KnowledgeGap[] = [
  { id: 'gap1', topic: 'Okta push delivery issues', demand: 312, coverage: 0.18, suggestedAction: 'Publish a troubleshooting article' },
  { id: 'gap2', topic: 'BYOD Wi-Fi onboarding', demand: 208, coverage: 0.32, suggestedAction: 'Add a step-by-step video' },
  { id: 'gap3', topic: 'Expense SSO errors', demand: 174, coverage: 0.29, suggestedAction: 'Update the software-access article' },
  { id: 'gap4', topic: 'Teams channel administration', demand: 121, coverage: 0.4, suggestedAction: 'Cross-link existing docs' },
];

export const aiSourceUsage: readonly AISourceUsage[] = [
  { type: 'article', citations: 31200 },
  { type: 'video', citations: 9800 },
  { type: 'alert', citations: 4100 },
  { type: 'newsletter', citations: 2300 },
];

export const aiRatingTrend: readonly NamedSeries[] = [
  { name: 'Positive', points: line([880, 910, 940, 980, 1020, 1080, 1140], WEEKDAYS) },
  { name: 'Negative', points: line([110, 104, 98, 92, 88, 82, 79], WEEKDAYS) },
];

export const mostUsedArticles: readonly CategoryDatum[] = [
  { label: 'Reset enterprise password', value: 12480, secondary: 91 },
  { label: 'Connecting to the VPN', value: 9310, secondary: 88 },
  { label: 'Requesting software access', value: 5120, secondary: 76 },
  { label: 'Fixing Outlook startup', value: 4260, secondary: 82 },
];

export const mostRecommendedVideos: readonly CategoryDatum[] = [
  { label: 'Setting up MFA', value: 4210 },
  { label: 'VPN client walkthrough', value: 3180 },
  { label: 'Secure remote work', value: 2440 },
  { label: 'New-hire IT onboarding', value: 1990 },
];

/** Future provider configuration (UI only — no switching). Blueprint §5. */
export const aiProviders: readonly AIProvider[] = [
  {
    id: 'prov_claude',
    name: 'Anthropic Claude',
    description: 'Best-in-class grounded reasoning and citation discipline.',
    state: 'active',
    models: ['claude-opus-4-8', 'claude-sonnet-5', 'claude-haiku-4-5'],
  },
  {
    id: 'prov_gemini',
    name: 'Google Gemini',
    description: 'Multimodal models with long context windows.',
    state: 'planned',
    models: ['gemini-2.0-pro', 'gemini-2.0-flash'],
  },
  {
    id: 'prov_openai',
    name: 'OpenAI',
    description: 'General-purpose reasoning and tool use.',
    state: 'planned',
    models: ['gpt-4.1', 'gpt-4.1-mini'],
  },
  {
    id: 'prov_azure',
    name: 'Azure OpenAI',
    description: 'Enterprise-governed OpenAI models in your tenant.',
    state: 'planned',
    models: ['gpt-4.1 (Azure)', 'gpt-4o (Azure)'],
  },
  {
    id: 'prov_ollama',
    name: 'Ollama',
    description: 'Self-hosted open models for air-gapped deployments.',
    state: 'planned',
    models: ['llama-3.3-70b', 'mistral-large'],
  },
];

/* --------------------------------------------------------------- Content rows */

export const contentRows: readonly ContentManagementRow[] = [
  { id: 'kb_001', title: 'How to reset your enterprise password', type: 'article', category: 'Access & Accounts', owner: 'Maria Alvarez', status: 'published', updatedAt: '2026-06-15T09:00:00Z', version: 3, views: 12480, helpfulness: 54 },
  { id: 'kb_002', title: 'Connecting to the corporate VPN', type: 'article', category: 'Network / VPN', owner: 'Maria Alvarez', status: 'published', updatedAt: '2026-06-15T09:00:00Z', version: 3, views: 9310, helpfulness: 88 },
  { id: 'kb_003', title: 'Requesting new software access', type: 'article', category: 'Software', owner: 'Maria Alvarez', status: 'draft', updatedAt: '2026-06-28T09:00:00Z', version: 1, views: 0, helpfulness: 0 },
  { id: 'kb_004', title: 'Fixing Outlook when it won’t open', type: 'article', category: 'Email', owner: 'Sam Okoro', status: 'published', updatedAt: '2026-05-30T09:00:00Z', version: 2, views: 4260, helpfulness: 82 },
  { id: 'kb_005', title: 'Legacy intranet VPN guide', type: 'article', category: 'Network / VPN', owner: 'Maria Alvarez', status: 'archived', updatedAt: '2025-11-02T09:00:00Z', version: 5, views: 2100, helpfulness: 61 },
  { id: 'vid_001', title: 'Setting up MFA in 4 minutes', type: 'video', category: 'Security', owner: 'Fatima Al-Sayed', status: 'published', updatedAt: '2026-06-01T09:00:00Z', version: 2, views: 4210, helpfulness: 90 },
  { id: 'vid_002', title: 'VPN client walkthrough', type: 'video', category: 'Network / VPN', owner: 'Maria Alvarez', status: 'published', updatedAt: '2026-05-18T09:00:00Z', version: 1, views: 3180, helpfulness: 85 },
  { id: 'vid_003', title: 'New-hire IT onboarding', type: 'video', category: 'Onboarding', owner: 'Sam Okoro', status: 'draft', updatedAt: '2026-06-27T09:00:00Z', version: 1, views: 0, helpfulness: 0 },
  { id: 'nl_001', title: 'IT Digest — June 2026', type: 'newsletter', category: 'Monthly Digest', owner: 'Maria Alvarez', status: 'published', updatedAt: '2026-06-30T09:00:00Z', version: 1, views: 6100, helpfulness: 79 },
  { id: 'nl_002', title: 'Security Awareness Special', type: 'newsletter', category: 'Security', owner: 'Fatima Al-Sayed', status: 'draft', updatedAt: '2026-06-29T09:00:00Z', version: 1, views: 0, helpfulness: 0 },
  { id: 'al_001', title: 'Scheduled VPN maintenance', type: 'alert', category: 'Maintenance', owner: 'Sam Okoro', status: 'published', updatedAt: '2026-07-01T09:00:00Z', version: 1, views: 2400, helpfulness: 0 },
  { id: 'al_002', title: 'Email delivery delays (resolved)', type: 'alert', category: 'Incident', owner: 'Sam Okoro', status: 'archived', updatedAt: '2026-06-22T09:00:00Z', version: 2, views: 3800, helpfulness: 0 },
];

/* --------------------------------------------------------------- Analytics */

export const platformAdoptionTrend: readonly NamedSeries[] = [
  { name: 'Weekly active', points: line([4100, 4460, 4880, 5210, 5620, 6040, 6480], MONTHS.slice(0, 7)) },
  { name: 'Monthly active', points: line([5600, 6100, 6700, 7200, 7700, 8100, 8420], MONTHS.slice(0, 7)) },
];

export const monthlyUsage: readonly SeriesPoint[] = line(
  [22000, 26800, 31200, 35900, 40100, 44600, 48210],
  MONTHS.slice(0, 7),
);

export const weeklyGrowth: readonly SeriesPoint[] = line([3.1, 4.2, 5.0, 4.6, 6.1, 6.8, 8.6], WEEKDAYS);

export const searchTrends: readonly NamedSeries[] = [
  { name: 'Total searches', points: line([9800, 10400, 11200, 12100, 12900, 13600, 14300], MONTHS.slice(0, 7)) },
  { name: 'Zero-result', points: line([980, 880, 760, 610, 520, 470, 410], MONTHS.slice(0, 7)) },
];

export const leastHelpfulArticles: readonly CategoryDatum[] = [
  { label: 'Reset enterprise password', value: 54 },
  { label: 'Legacy intranet VPN guide', value: 61 },
  { label: 'Shared drive permissions', value: 63 },
  { label: 'Requesting software access', value: 66 },
];

export const newsletterEngagement: readonly CategoryDatum[] = [
  { label: 'Jun 2026', value: 62, secondary: 41 },
  { label: 'May 2026', value: 58, secondary: 38 },
  { label: 'Apr 2026', value: 55, secondary: 34 },
  { label: 'Mar 2026', value: 51, secondary: 30 },
];

export const alertReach: readonly CategoryDatum[] = [
  { label: 'Scheduled VPN maintenance', value: 8420 },
  { label: 'Email delivery delays', value: 6100 },
  { label: 'MFA enforcement rollout', value: 4900 },
];

export const ticketReductionTrend: readonly NamedSeries[] = [
  { name: 'Tickets prevented', points: line([6200, 7400, 8600, 9800, 10900, 11900, 12960], MONTHS.slice(0, 7)) },
  { name: 'Tickets raised', points: line([9800, 9100, 8300, 7600, 7000, 6500, 6100], MONTHS.slice(0, 7)) },
];

/** Department usage breakdown for the analytics grid. */
export const departmentUsage: readonly CategoryDatum[] = departmentAdoption;

/* --------------------------------------------------------------- Settings */

export const knowledgeCategorySettings: readonly CategorySetting[] = [
  { id: 'cat_kb_1', label: 'Access & Accounts', count: 84 },
  { id: 'cat_kb_2', label: 'Network / VPN', count: 62 },
  { id: 'cat_kb_3', label: 'Software', count: 91 },
  { id: 'cat_kb_4', label: 'Email', count: 47 },
  { id: 'cat_kb_5', label: 'Security', count: 58 },
  { id: 'cat_kb_6', label: 'Devices', count: 39 },
];

export const videoCategorySettings: readonly CategorySetting[] = [
  { id: 'cat_v_1', label: 'Onboarding', count: 22 },
  { id: 'cat_v_2', label: 'Security', count: 31 },
  { id: 'cat_v_3', label: 'Networking', count: 18 },
  { id: 'cat_v_4', label: 'Devices', count: 14 },
];

export const newsletterCategorySettings: readonly CategorySetting[] = [
  { id: 'cat_n_1', label: 'Monthly Digest', count: 12 },
  { id: 'cat_n_2', label: 'Security', count: 8 },
  { id: 'cat_n_3', label: 'Product Updates', count: 6 },
];

export const alertCategorySettings: readonly CategorySetting[] = [
  { id: 'cat_a_1', label: 'Incident', count: 24 },
  { id: 'cat_a_2', label: 'Maintenance', count: 31 },
  { id: 'cat_a_3', label: 'Change', count: 18 },
  { id: 'cat_a_4', label: 'Announcement', count: 22 },
];

export const roleDefinitions: readonly RoleDefinition[] = [
  {
    id: 'role_admin',
    name: 'Administrator',
    description: 'Full access to the Enterprise Control Center, content, and settings.',
    members: 6,
    permissions: ['Manage users', 'Manage content', 'View analytics', 'Configure platform', 'Manage roles'],
    system: true,
  },
  {
    id: 'role_editor',
    name: 'Knowledge Editor',
    description: 'Create, edit, and publish knowledge content; no user or platform settings.',
    members: 18,
    permissions: ['Manage content', 'View analytics'],
    system: false,
  },
  {
    id: 'role_analyst',
    name: 'Analyst',
    description: 'Read-only access to analytics and AI operations dashboards.',
    members: 9,
    permissions: ['View analytics', 'View AI operations'],
    system: false,
  },
  {
    id: 'role_user',
    name: 'Employee',
    description: 'Standard self-service access to the User Portal.',
    members: 8387,
    permissions: ['Use assistant', 'Search', 'Read content'],
    system: true,
  },
];
