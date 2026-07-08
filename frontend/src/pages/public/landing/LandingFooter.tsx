import { Link } from 'react-router-dom';

import { Logo } from '@/components/common';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/constants/routes';

/**
 * LandingFooter — the professional enterprise footer (Blueprint §S1).
 * Grouped link columns, brand blurb, and a confidential/internal-use note.
 * Links point to the canonical ROUTES; sections not yet built resolve to the
 * public entry points, so nothing dead-ends.
 */
const COLUMNS: { heading: string; links: { label: string; href: string; external?: boolean }[] }[] =
  [
    {
      heading: 'Product',
      links: [
        { label: 'Features', href: '#features' },
        { label: 'Benefits', href: '#benefits' },
        { label: 'How it works', href: '#overview' },
      ],
    },
    {
      heading: 'Resources',
      links: [
        { label: 'Knowledge Base', href: ROUTES.login },
        { label: 'Training Videos', href: ROUTES.login },
        { label: 'IT Alerts', href: ROUTES.login },
      ],
    },
    {
      heading: 'Company',
      links: [
        { label: 'IT Service Desk', href: '#' },
        { label: 'Security & Compliance', href: '#' },
        { label: 'Accessibility', href: '#' },
      ],
    },
  ];

export function LandingFooter() {
  const year = new Date(appConfig.foundedISO ?? '2026-01-01').getFullYear();

  return (
    <footer className="border-t border-border bg-surface px-6 py-14 lg:px-8">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-10 sm:grid-cols-3 lg:grid-cols-5">
        {/* Brand + blurb */}
        <div className="col-span-2">
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-foreground-muted">
            {appConfig.description}. Grounded, cited AI and a governed knowledge experience for
            the modern enterprise.
          </p>
        </div>

        {COLUMNS.map((col) => (
          <nav key={col.heading} aria-label={col.heading}>
            <h3 className="text-sm font-semibold text-foreground">{col.heading}</h3>
            <ul className="mt-4 space-y-3">
              {col.links.map((link) => (
                <li key={link.label}>
                  {link.href.startsWith('#') || link.href === '#' ? (
                    <a
                      href={link.href}
                      className="text-sm text-foreground-muted transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </a>
                  ) : (
                    <Link
                      to={link.href}
                      className="text-sm text-foreground-muted transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="mx-auto mt-12 flex max-w-7xl flex-col items-start justify-between gap-3 border-t border-border pt-8 text-sm text-foreground-subtle sm:flex-row sm:items-center">
        <p>
          &copy; {year} {appConfig.name}. Internal — Enterprise Confidential.
        </p>
        <p>Built for a premium, accessible enterprise experience.</p>
      </div>
    </footer>
  );
}
