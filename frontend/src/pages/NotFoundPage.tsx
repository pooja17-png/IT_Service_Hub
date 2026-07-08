import { Link } from 'react-router-dom';

import { Logo } from '@/components/common';
import { Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';

/**
 * NotFoundPage — the 404 route. A calm, branded dead-end recovery screen
 * (Blueprint §19.2 "never a dead end"): it always offers a way back.
 */
export function NotFoundPage() {
  return (
    <div className="bg-brand-mesh flex min-h-dvh flex-col items-center justify-center gap-6 bg-canvas px-6 text-center">
      <Logo />
      <div>
        <p className="text-6xl font-bold tracking-tight text-gradient-brand">404</p>
        <h1 className="mt-4 text-xl font-semibold text-foreground">Page not found</h1>
        <p className="mt-2 max-w-sm text-sm text-foreground-muted">
          The page you’re looking for doesn’t exist or may have moved.
        </p>
      </div>
      <Button asChild>
        <Link to={ROUTES.app.dashboard}>Back to dashboard</Link>
      </Button>
    </div>
  );
}
