import { lazy, Suspense, type ComponentType } from 'react';
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom';

/** A module namespace that may contain multiple named component exports. */
type ComponentModule = Record<string, ComponentType>;

import { ProtectedRoute, RoleRoute } from '@/auth';
import { LoadingScreen } from '@/components/feedback';
import { ROUTES } from '@/constants/routes';

/**
 * Application router (Blueprint §12.2). Route groups are code-split via
 * React.lazy so each portal loads on demand (Blueprint §26 performance).
 * Layouts wrap their route children; a Suspense boundary provides the
 * branded loading fallback during chunk loads.
 *
 * Auth (Blueprint §9): the user portal sits behind `ProtectedRoute` (any
 * authenticated user) and the admin portal behind `RoleRoute` (the `admin`
 * role). The guards read the live session from `AuthProvider`, so an
 * unauthenticated visitor is bounced to /login and a non-admin cannot reach
 * /admin/*.
 */

// Small helper: wrap a lazily-loaded named export in Suspense.
function lazyRoute(loader: () => Promise<ComponentModule>, exportName: string) {
  const Component = lazy(async () => {
    const module = await loader();
    const Resolved = module[exportName];
    if (!Resolved) throw new Error(`Route export "${exportName}" not found.`);
    return { default: Resolved };
  });
  return (
    <Suspense fallback={<LoadingScreen />}>
      <Component />
    </Suspense>
  );
}

const publicRoutes: RouteObject[] = [
  { path: ROUTES.landing, element: lazyRoute(() => import('@/pages/public/LandingPage'), 'LandingPage') },
  {
    element: lazyRoute(() => import('@/components/layout/AuthLayout'), 'AuthLayout'),
    children: [
      { path: ROUTES.login, element: lazyRoute(() => import('@/pages/public/LoginPage'), 'LoginPage') },
    ],
  },
];

const userRoutes: RouteObject = {
  element: <ProtectedRoute />,
  children: [
    {
      path: ROUTES.app.root,
      element: lazyRoute(() => import('@/components/layout/UserPortalLayout'), 'UserPortalLayout'),
      children: [
    { index: true, element: <Navigate to={ROUTES.app.dashboard} replace /> },
    { path: ROUTES.app.dashboard, element: lazyRoute(() => import('@/pages/app'), 'DashboardPage') },
    { path: ROUTES.app.assistant, element: lazyRoute(() => import('@/pages/app'), 'AssistantPage') },
    { path: ROUTES.app.search, element: lazyRoute(() => import('@/pages/app'), 'SearchPage') },
    { path: ROUTES.app.knowledge, element: lazyRoute(() => import('@/pages/app'), 'KnowledgeBasePage') },
    { path: ROUTES.app.knowledgeArticlePattern, element: lazyRoute(() => import('@/pages/app'), 'ArticleDetailPage') },
    { path: ROUTES.app.videos, element: lazyRoute(() => import('@/pages/app'), 'VideosPage') },
    { path: ROUTES.app.videoPattern, element: lazyRoute(() => import('@/pages/app'), 'VideoDetailPage') },
    { path: ROUTES.app.newsletters, element: lazyRoute(() => import('@/pages/app'), 'NewslettersPage') },
    { path: ROUTES.app.newsletterPattern, element: lazyRoute(() => import('@/pages/app'), 'NewsletterDetailPage') },
    { path: ROUTES.app.alerts, element: lazyRoute(() => import('@/pages/app'), 'AlertsPage') },
    { path: ROUTES.app.profile, element: lazyRoute(() => import('@/pages/app'), 'ProfilePage') },
    { path: ROUTES.app.settings, element: lazyRoute(() => import('@/pages/app'), 'SettingsPage') },
      ],
    },
  ],
};

const adminRoutes: RouteObject = {
  element: <RoleRoute role="admin" />,
  children: [
    {
      path: ROUTES.admin.root,
      element: lazyRoute(() => import('@/components/layout/AdminPortalLayout'), 'AdminPortalLayout'),
      children: [
    { index: true, element: <Navigate to={ROUTES.admin.dashboard} replace /> },
    { path: ROUTES.admin.dashboard, element: lazyRoute(() => import('@/pages/admin'), 'AdminDashboardPage') },
    { path: ROUTES.admin.users, element: lazyRoute(() => import('@/pages/admin'), 'AdminUsersPage') },
    { path: ROUTES.admin.userPattern, element: lazyRoute(() => import('@/pages/admin'), 'AdminUserProfilePage') },
    { path: ROUTES.admin.activity, element: lazyRoute(() => import('@/pages/admin'), 'AdminActivityPage') },
    { path: ROUTES.admin.knowledge, element: lazyRoute(() => import('@/pages/admin'), 'AdminKnowledgePage') },
    { path: ROUTES.admin.videos, element: lazyRoute(() => import('@/pages/admin'), 'AdminVideosPage') },
    { path: ROUTES.admin.newsletters, element: lazyRoute(() => import('@/pages/admin'), 'AdminNewslettersPage') },
    { path: ROUTES.admin.alerts, element: lazyRoute(() => import('@/pages/admin'), 'AdminAlertsPage') },
    { path: ROUTES.admin.aiCenter, element: lazyRoute(() => import('@/pages/admin'), 'AdminAICenterPage') },
    { path: ROUTES.admin.analytics, element: lazyRoute(() => import('@/pages/admin'), 'AdminAnalyticsPage') },
    { path: ROUTES.admin.settings, element: lazyRoute(() => import('@/pages/admin'), 'AdminSettingsPage') },
      ],
    },
  ],
};

export const router = createBrowserRouter([
  ...publicRoutes,
  userRoutes,
  adminRoutes,
  { path: ROUTES.notFound, element: lazyRoute(() => import('@/pages/NotFoundPage'), 'NotFoundPage') },
]);
