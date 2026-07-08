/**
 * Canonical route table — the single source of truth for all navigation paths.
 * Mirrors Blueprint §12.2 exactly. Never hardcode a path string in a component;
 * always reference `ROUTES` so route changes ripple from one place.
 */
export const ROUTES = {
  // Public zone
  landing: '/',
  login: '/login',

  // User portal (shell prefix: /app)
  app: {
    root: '/app',
    dashboard: '/app/dashboard',
    assistant: '/app/assistant',
    search: '/app/search',
    knowledge: '/app/knowledge',
    /** KB article detail — pass an article id. Route pattern below uses `:articleId`. */
    knowledgeArticle: (articleId: string) => `/app/knowledge/${articleId}`,
    /** Route-definition pattern for the KB article detail page. */
    knowledgeArticlePattern: '/app/knowledge/:articleId',
    videos: '/app/videos',
    /** Video detail — pass a video id. Route pattern below uses `:videoId`. */
    video: (videoId: string) => `/app/videos/${videoId}`,
    /** Route-definition pattern for the video detail page. */
    videoPattern: '/app/videos/:videoId',
    newsletters: '/app/newsletters',
    /** Newsletter detail — pass a newsletter id. Pattern uses `:newsletterId`. */
    newsletter: (newsletterId: string) => `/app/newsletters/${newsletterId}`,
    /** Route-definition pattern for the newsletter detail page. */
    newsletterPattern: '/app/newsletters/:newsletterId',
    alerts: '/app/alerts',
    profile: '/app/profile',
    settings: '/app/settings',
  },

  // Admin portal (shell prefix: /admin) — the Enterprise Control Center
  admin: {
    root: '/admin',
    dashboard: '/admin/dashboard',
    users: '/admin/users',
    /** User profile & activity detail — pass a user id. Pattern uses `:userId`. */
    user: (userId: string) => `/admin/users/${userId}`,
    /** Route-definition pattern for the admin user profile page. */
    userPattern: '/admin/users/:userId',
    activity: '/admin/activity',
    knowledge: '/admin/knowledge',
    videos: '/admin/videos',
    newsletters: '/admin/newsletters',
    alerts: '/admin/alerts',
    aiCenter: '/admin/ai',
    analytics: '/admin/analytics',
    settings: '/admin/settings',
  },

  // System
  notFound: '*',
} as const;
