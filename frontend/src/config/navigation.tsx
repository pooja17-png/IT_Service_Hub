import {
  Activity,
  BarChart3,
  Bell,
  Bot,
  BookOpen,
  LayoutDashboard,
  Mail,
  MessagesSquare,
  Search,
  Settings,
  Sparkles,
  UserCircle,
  Users,
  Video,
} from 'lucide-react';

import { ROUTES } from '@/constants/routes';
import type { NavSection } from '@/types';

/**
 * Declarative navigation for both portals — the sidebar renders from this.
 * Order and grouping follow the IA in Blueprint §11.3 / §12.2. The AI
 * Assistant is placed prominently (primary value; never buried, §12.3).
 */

export const userNavigation: readonly NavSection[] = [
  {
    items: [
      { label: 'Dashboard', path: ROUTES.app.dashboard, icon: LayoutDashboard },
      { label: 'AI Assistant', path: ROUTES.app.assistant, icon: Sparkles },
      { label: 'Search', path: ROUTES.app.search, icon: Search },
    ],
  },
  {
    heading: 'Knowledge',
    items: [
      { label: 'Knowledge Base', path: ROUTES.app.knowledge, icon: BookOpen },
      { label: 'Training Videos', path: ROUTES.app.videos, icon: Video },
      { label: 'Newsletters', path: ROUTES.app.newsletters, icon: Mail },
      { label: 'IT Alerts', path: ROUTES.app.alerts, icon: Bell },
    ],
  },
  {
    heading: 'Account',
    items: [
      { label: 'Profile', path: ROUTES.app.profile, icon: UserCircle },
      { label: 'Settings', path: ROUTES.app.settings, icon: Settings },
    ],
  },
];

export const adminNavigation: readonly NavSection[] = [
  {
    items: [{ label: 'Dashboard', path: ROUTES.admin.dashboard, icon: LayoutDashboard }],
  },
  {
    heading: 'People',
    items: [
      { label: 'User Management', path: ROUTES.admin.users, icon: Users },
      { label: 'User Activity', path: ROUTES.admin.activity, icon: Activity },
    ],
  },
  {
    heading: 'Content',
    items: [
      { label: 'Knowledge', path: ROUTES.admin.knowledge, icon: BookOpen },
      { label: 'Training Videos', path: ROUTES.admin.videos, icon: Video },
      { label: 'Newsletters', path: ROUTES.admin.newsletters, icon: Mail },
      { label: 'IT Alerts', path: ROUTES.admin.alerts, icon: Bell },
    ],
  },
  {
    heading: 'Intelligence',
    items: [
      { label: 'AI Management', path: ROUTES.admin.aiCenter, icon: Bot },
      { label: 'Enterprise Analytics', path: ROUTES.admin.analytics, icon: BarChart3 },
    ],
  },
  {
    heading: 'Platform',
    items: [{ label: 'Settings', path: ROUTES.admin.settings, icon: Settings }],
  },
];

/** Shared assistant entry used by the top bar (reachable from anywhere). */
export const assistantNavItem = {
  label: 'AI Assistant',
  path: ROUTES.app.assistant,
  icon: MessagesSquare,
} as const;
