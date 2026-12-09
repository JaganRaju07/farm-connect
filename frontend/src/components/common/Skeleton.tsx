export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div className={`animate-pulse bg-surface-muted rounded-xl ${className}`} />
  );
}

export function DashboardStatsSkeleton() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
      {[1, 2, 3, 4].map(i => (
        <div key={i} className="bg-surface rounded-xl p-5 shadow-sm border border-border-subtle h-32">
          <Skeleton className="w-12 h-12 mb-4" />
          <Skeleton className="w-24 h-8 mb-2" />
          <Skeleton className="w-20 h-4" />
        </div>
      ))}
    </div>
  );
}
