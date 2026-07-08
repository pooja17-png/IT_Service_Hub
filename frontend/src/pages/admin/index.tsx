import { authUserToProfile, useAuth } from '@/auth';

import { AICenterView } from './ai';
import { AnalyticsView } from './analytics';
import { ContentManagementView } from './content';
import { DashboardView } from './dashboard';
import { SettingsView } from './settings';
import { ActivityOverviewView, UserProfileView, UsersView } from './users';

/**
 * Admin portal route entry points — the Enterprise Control Center (Blueprint
 * §13.3). Each thin wrapper renders a feature view onto the shared admin shell.
 * Export names are the contract consumed by the router (`@/pages/admin`).
 */

/** Reference "now" for the dashboard briefing. */
const TODAY_ISO = '2026-07-02T09:00:00Z';

export function AdminDashboardPage() {
  // The authenticated admin (this route is behind RoleRoute role="admin").
  const { user } = useAuth();
  return <DashboardView user={authUserToProfile(user!)} today={TODAY_ISO} />;
}

export function AdminUsersPage() {
  return <UsersView />;
}

export function AdminUserProfilePage() {
  return <UserProfileView />;
}

export function AdminActivityPage() {
  return <ActivityOverviewView />;
}

export function AdminKnowledgePage() {
  return <ContentManagementView type="article" />;
}

export function AdminVideosPage() {
  return <ContentManagementView type="video" />;
}

export function AdminNewslettersPage() {
  return <ContentManagementView type="newsletter" />;
}

export function AdminAlertsPage() {
  return <ContentManagementView type="alert" />;
}

export function AdminAICenterPage() {
  return <AICenterView />;
}

export function AdminAnalyticsPage() {
  return <AnalyticsView />;
}

export function AdminSettingsPage() {
  return <SettingsView />;
}
