/**
 * Seed-content barrel. The primary content (articles, videos, alerts, users, AI
 * answers) is served by the live backend; what remains here is the decorative
 * UI seed content — category chips, suggestion cards, quick actions, and the
 * admin charts' illustrative series — imported from '@/mocks' by the views that
 * dress the live data.
 */
export * from './users';
export * from './knowledge';
export * from './notifications';
export * from './dashboard';
export * from './assistant';
export * from './admin';
