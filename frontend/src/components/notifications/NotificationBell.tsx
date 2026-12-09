'use client';

import { Bell } from 'lucide-react';

export default function NotificationBell() {
  return (
    <button 
      className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-control-boundary bg-surface text-foreground-secondary shadow-sm transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
      aria-label="View notifications"
    >
      <Bell className="w-5 h-5" aria-hidden="true" />
    </button>
  );
}
