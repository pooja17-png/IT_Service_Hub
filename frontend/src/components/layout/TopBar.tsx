import { Menu, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

import {
  GlobalSearch,
  NotificationCenter,
  ThemeToggle,
  UserMenu,
} from '@/components/common';
import { Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import type { UserProfile } from '@/types';

interface TopBarProps {
  user: UserProfile;
  /** Opens the mobile navigation drawer (< lg). */
  onOpenMobileNav: () => void;
}

/**
 * TopBar — persistent header across portal screens (Blueprint §12.1):
 * mobile nav trigger, global search, a always-present "Ask AI" entry
 * (Blueprint §12.3 — AI one action away), notifications, theme, account.
 */
export function TopBar({ user, onOpenMobileNav }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-surface/80 px-4 backdrop-blur-md sm:px-6">
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={onOpenMobileNav}
        aria-label="Open navigation"
      >
        <Menu />
      </Button>

      <div className="flex flex-1 items-center">
        <GlobalSearch />
      </div>

      <div className="flex items-center gap-1 sm:gap-2">
        {/* Ask AI — the flagship action, reachable from anywhere. */}
        <Button asChild variant="tertiary" size="sm" className="hidden sm:inline-flex">
          <Link to={ROUTES.app.assistant}>
            <Sparkles className="size-4" />
            Ask AI
          </Link>
        </Button>

        <NotificationCenter />
        <ThemeToggle />
        <div className="mx-1 hidden h-6 w-px bg-border sm:block" aria-hidden />
        <UserMenu user={user} />
      </div>
    </header>
  );
}
