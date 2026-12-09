'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCcw } from 'lucide-react';

interface Props {
  children?: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div role="alert" className="card m-4 flex min-h-[400px] items-center justify-center p-6">
          <div className="text-center max-w-md">
            <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-surface-muted">
              <AlertTriangle className="h-5 w-5 text-red-700 dark:text-red-300" aria-hidden="true" />
            </div>
            <h2 className="mb-2 text-xl font-bold text-foreground">We couldn’t load this part of the page.</h2>
            <p className="mb-6 text-sm text-foreground-secondary">
              Try again. If it still doesn’t load, reload the page.
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, error: null })}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-control-boundary bg-primary-700 px-5 font-semibold text-white transition-colors hover:bg-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:bg-primary-950 dark:hover:bg-primary-900"
            >
              <RefreshCcw className="h-4 w-4" aria-hidden="true" /> Try again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
