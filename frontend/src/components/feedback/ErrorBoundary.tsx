import { Component, type ErrorInfo, type ReactNode } from 'react';

import { env } from '@/config/env';

import { ErrorState } from './ErrorState';

interface ErrorBoundaryProps {
  children: ReactNode;
  /** Optional custom fallback; defaults to a recoverable ErrorState. */
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * ErrorBoundary — catches render-time crashes so a single broken subtree never
 * takes down the whole app (graceful degradation, Blueprint §10). In dev it
 * logs the error; in production this is where an observability hook (Sentry,
 * etc.) would report (Blueprint §10 observability) in a later sprint.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (env.isDevelopment) {
      console.error('ErrorBoundary caught an error:', error, info.componentStack);
    }
    // TODO(observability): report to monitoring service in a later sprint.
  }

  private readonly handleReset = (): void => {
    this.setState({ hasError: false });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div className="grid min-h-dvh place-items-center p-6">
            <ErrorState
              title="This page ran into a problem"
              description="An unexpected error occurred. You can try reloading this section."
              onRetry={this.handleReset}
            />
          </div>
        )
      );
    }
    return this.props.children;
  }
}
