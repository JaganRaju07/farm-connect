'use client';

import { useEffect } from 'react';
import { AlertTriangle, RefreshCcw } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log the error to an error reporting service
    console.error('Global application error:', error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-8">
      <div role="alert" className="card w-full max-w-lg p-5 sm:p-8">
        <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-full bg-surface-muted text-red-700 dark:text-red-300">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="mb-2 font-display text-2xl font-bold text-foreground">We couldn’t load this page.</h1>
        <p className="mb-6 text-foreground-secondary">
          Try again. If it still doesn’t load, check your connection and reload the page.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-control-boundary bg-primary-700 px-5 font-semibold text-white transition-colors hover:bg-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:bg-primary-950 dark:text-white dark:hover:bg-primary-900"
        >
          <RefreshCcw className="h-4 w-4" aria-hidden="true" /> Try again
        </button>
      </div>
    </div>
  );
}
