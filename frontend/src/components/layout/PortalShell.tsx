import { motion } from 'framer-motion';
import { Outlet, useLocation } from 'react-router-dom';

import { fadeInUp } from '@/lib/motion';
import { useDisclosure } from '@/hooks/useDisclosure';
import type { NavSection, UserProfile } from '@/types';

import { MobileNavDrawer } from './MobileNavDrawer';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import type { PortalKind } from './portal';

interface PortalShellProps {
  portal: PortalKind;
  sections: readonly NavSection[];
  user: UserProfile;
}

/**
 * PortalShell — the reusable application shell for both User and Admin portals
 * (Blueprint §21.4 AppShell/AdminShell). Composes: collapsible desktop
 * Sidebar + mobile drawer + sticky TopBar + routed content via <Outlet>.
 * The shell is portal-agnostic; the portal-specific nav/user are injected,
 * so a single implementation serves both shells (DRY, §12.1 "same shell").
 *
 * Routed children animate on navigation (keyed by pathname) for the calm,
 * meaningful motion described in Blueprint §18.2.
 */
export function PortalShell({ portal, sections, user }: PortalShellProps) {
  const location = useLocation();
  const sidebarCollapse = useDisclosure(false);
  const mobileNav = useDisclosure(false);

  return (
    <div className="flex min-h-dvh bg-canvas">
      <Sidebar
        sections={sections}
        portal={portal}
        collapsed={sidebarCollapse.isOpen}
        onToggleCollapse={sidebarCollapse.toggle}
      />

      <MobileNavDrawer
        open={mobileNav.isOpen}
        onOpenChange={(open) => (open ? mobileNav.open() : mobileNav.close())}
        sections={sections}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar user={user} onOpenMobileNav={mobileNav.open} />
        <main id="main-content" className="flex-1">
          <motion.div
            key={location.pathname}
            variants={fadeInUp}
            initial="hidden"
            animate="visible"
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
}
