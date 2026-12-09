// frontend/src/components/order/OrderTimeline.tsx
interface TimelineStep {
  key: string;
  label: string;
  timestamp: string | null;
}

interface OrderTimelineProps {
  status: string;
  timestamps: {
    created_at: string;
    confirmed_at: string | null;
    packed_at: string | null;
    out_for_delivery_at: string | null;
    delivered_at: string | null;
    completed_at: string | null;
  };
}

export default function OrderTimeline({ status, timestamps }: OrderTimelineProps) {
  const isCancelled = status === 'cancelled';
  const steps: TimelineStep[] = [
    { key: 'pending', label: 'Order placed', timestamp: timestamps.created_at },
    { key: 'confirmed', label: 'Confirmed', timestamp: timestamps.confirmed_at },
    { key: 'packed', label: 'Packed', timestamp: timestamps.packed_at },
    { key: 'out_for_delivery', label: 'Out for delivery', timestamp: timestamps.out_for_delivery_at },
    { key: 'delivered', label: 'Delivered', timestamp: timestamps.delivered_at },
    { key: 'completed', label: 'Cash received', timestamp: timestamps.completed_at },
  ];

  // Default to the final step when an unfamiliar status is returned.
  const currentIdx = steps.findIndex(s => s.key === status);
  const effectiveIdx = isCancelled ? 0 : (currentIdx === -1 ? steps.length : currentIdx);

  const formatTime = (ts: string) =>
    new Date(ts).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <div className="relative pt-4 pb-4">
      <div className="absolute left-5 top-6 bottom-6 w-0.5 bg-border-subtle" />
      
      {steps.map((step, idx) => {
        const done = !isCancelled && idx <= effectiveIdx;
        const current = !isCancelled && idx === effectiveIdx;

        return (
          <div
            key={step.key}
            className="relative flex gap-4 pb-8 last:pb-0 sm:gap-5"
            aria-current={current ? 'step' : undefined}
          >
            <div
              className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold transition-colors
                ${done ? 'bg-primary-700 text-white dark:bg-primary-400 dark:text-background' : 'border border-control-boundary bg-surface text-foreground-muted'}
                ${current ? 'ring-4 ring-primary-100 dark:ring-primary-900' : ''}
                ${isCancelled && idx === 0 ? 'border-red-700 bg-red-700 text-white dark:border-red-400 dark:bg-red-400 dark:text-background' : ''}
              `}
            >
              {idx + 1}
            </div>
            <div className="min-w-0 flex-1 pt-1">
              <p className={`font-semibold ${done || (isCancelled && idx === 0) ? 'text-foreground' : 'text-foreground-muted'}`}>
                {isCancelled && idx === 0 ? 'Order cancelled' : step.label}
              </p>
              {step.timestamp && (
                <p className={`mt-1 text-sm ${done ? 'text-foreground-secondary' : 'text-foreground-muted'}`}>{formatTime(step.timestamp)}</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
