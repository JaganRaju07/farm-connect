import { cn } from "@/lib/utils";

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn('animate-pulse rounded-lg bg-surface-muted', className)} />
  );
}

export function DashboardStatsSkeleton() {
  return (
    <div role="status" aria-label="Loading dashboard data" className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
      {[1, 2, 3, 4].map(i => (
        <div key={i} aria-hidden="true" className="card h-32 p-5">
          <Skeleton className="w-12 h-12 mb-4" />
          <Skeleton className="w-24 h-8 mb-2" />
          <Skeleton className="w-20 h-4" />
        </div>
      ))}
    </div>
  );
}
