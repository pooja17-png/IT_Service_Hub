import { authUserToProfile, useAuth } from '@/auth';

import { AlertsView } from './alerts';
import { AssistantView } from './assistant';
import { DashboardView } from './dashboard';
import { ArticleDetailView, KnowledgeBaseView } from './knowledge';
import { NewsletterDetailView, NewslettersView } from './newsletters';
import { ProfileView, UserSettingsView } from './profile';
import { SearchView } from './search';
import { VideoDetailView, VideosView } from './videos';

/**
 * User portal routes — every screen is fully implemented against the live API:
 * dashboard, AI assistant, search, knowledge base, videos, newsletters, alerts,
 * and the account profile + settings surfaces.
 */

export function DashboardPage() {
  // The authenticated user (this route is behind ProtectedRoute, so it exists).
  const { user } = useAuth();
  return <DashboardView user={authUserToProfile(user!)} />;
}

export function AssistantPage() {
  return <AssistantView />;
}

export function SearchPage() {
  return <SearchView />;
}

export function KnowledgeBasePage() {
  return <KnowledgeBaseView />;
}

export function ArticleDetailPage() {
  return <ArticleDetailView />;
}

export function VideosPage() {
  return <VideosView />;
}

export function VideoDetailPage() {
  return <VideoDetailView />;
}

export function NewslettersPage() {
  return <NewslettersView />;
}

export function NewsletterDetailPage() {
  return <NewsletterDetailView />;
}

export function AlertsPage() {
  return <AlertsView />;
}

export function ProfilePage() {
  return <ProfileView />;
}

export function SettingsPage() {
  return <UserSettingsView />;
}
