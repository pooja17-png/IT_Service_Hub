import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';

import { Logo, ThemeToggle } from '@/components/common';
import { Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { duration, easeStandard } from '@/lib/motion';

/**
 * LandingNav — the minimal public top navigation (Blueprint §12.1
 * "Public zone: minimal top nav — logo, Learn More, Login"). Sticky, glassy,
 * and unobtrusive so the hero stays the focus. In-page anchors use smooth
 * scrolling (enabled globally on <html> in globals.css).
 */
const LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'Benefits', href: '#benefits' },
  { label: 'How it works', href: '#overview' },
] as const;

export function LandingNav() {
  return (
    <motion.header
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: duration.entrance, ease: easeStandard }}
      className="glass sticky top-0 z-40 border-b border-border/60"
    >
      <nav
        className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-6 lg:px-8"
        aria-label="Primary"
      >
        <Logo />

        {/* Desktop in-page links */}
        <ul className="hidden items-center gap-1 md:flex">
          {LINKS.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="rounded-md px-3 py-2 text-sm font-medium text-foreground-muted transition-colors hover:text-foreground"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          <Button asChild size="sm">
            <Link to={ROUTES.login}>Login</Link>
          </Button>
        </div>
      </nav>
    </motion.header>
  );
}
