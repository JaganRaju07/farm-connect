import Link from 'next/link';
import { Search } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-8 font-sans">
      <div className="w-full max-w-md">
        <p className="mb-3 text-sm font-semibold text-foreground-secondary">404</p>
        <h1 className="mb-3 font-display text-3xl font-bold text-foreground">That page isn’t here.</h1>
        <p className="mb-8 max-w-sm leading-relaxed text-foreground-secondary">
          This address doesn’t match a Farm Connect page. Browse nearby produce instead.
        </p>
        <Link
          href="/marketplace"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-control-boundary bg-primary-700 px-5 font-semibold text-white transition-colors hover:bg-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:bg-primary-950 dark:text-white dark:hover:bg-primary-900"
        >
          <Search className="h-4 w-4" aria-hidden="true" /> Go to marketplace
        </Link>
      </div>
    </div>
  );
}
