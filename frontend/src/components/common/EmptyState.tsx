'use client';

import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Leaf } from "lucide-react";
import Link from "next/link";

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  actionText?: string;
  actionHref?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  actionText,
  actionHref,
  onAction,
  className
}: EmptyStateProps) {
  return (
    <div className={cn("card flex flex-col items-center justify-center bg-surface p-6 text-center sm:p-12 md:p-16", className)}>
      <div aria-hidden="true" className="mb-6 flex h-24 w-24 items-center justify-center rounded-2xl border border-border-subtle bg-surface-muted">
        {icon ? icon : <Leaf className="w-10 h-10 text-foreground-muted" />}
      </div>
      
      <h3 className="mb-3 font-display text-2xl font-bold tracking-tight text-foreground">
        {title}
      </h3>
      
      <p className="mb-6 max-w-sm text-base leading-relaxed text-foreground-secondary md:text-lg">
        {description}
      </p>
      
      {(actionText && actionHref) && (
        <Link
          href={actionHref}
          className="inline-flex min-h-11 items-center justify-center rounded-xl border border-control-boundary bg-primary-700 px-8 py-3 text-base font-semibold text-white transition-colors hover:bg-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:bg-primary-950 dark:text-white dark:hover:bg-primary-900"
        >
          {actionText}
        </Link>
      )}
      
      {(actionText && onAction && !actionHref) && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex min-h-11 items-center justify-center rounded-xl border border-control-boundary bg-primary-700 px-8 py-3 text-base font-semibold text-white transition-colors hover:bg-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:bg-primary-950 dark:text-white dark:hover:bg-primary-900"
        >
          {actionText}
        </button>
      )}
    </div>
  );
}
