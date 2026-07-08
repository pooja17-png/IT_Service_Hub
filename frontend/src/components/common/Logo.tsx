import { Link } from 'react-router-dom';

import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/lib/utils';

interface LogoProps {
  /** Hide the wordmark, showing only the mark (e.g. collapsed sidebar). */
  markOnly?: boolean;
  className?: string;
  /** Where the logo links to (defaults to landing). */
  to?: string;
}

/**
 * Logo — the brand mark + wordmark. Original mark (rounded gradient tile),
 * inspired by a next-gen enterprise identity without copying any proprietary
 * branding (per Sprint-1 UI requirements).
 */
export function Logo({ markOnly = false, className, to = ROUTES.landing }: LogoProps) {
  return (
    <Link
      to={to}
      className={cn('inline-flex items-center gap-2.5 font-semibold tracking-tight', className)}
      aria-label={appConfig.name}
    >
      <span
        className="bg-brand-gradient flex size-8 items-center justify-center rounded-lg text-sm font-bold text-white shadow-sm ring-1 ring-inset ring-white/15"
        aria-hidden
      >
        {appConfig.shortName.charAt(0)}
      </span>
      {!markOnly && <span className="text-base text-foreground">{appConfig.name}</span>}
    </Link>
  );
}
