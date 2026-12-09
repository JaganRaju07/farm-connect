import { CalendarDays } from 'lucide-react';
import { getRelativeHarvestDate } from '@/lib/utils';

interface FreshnessSnapshotProps {
  harvestDate?: string;
  distanceKm?: number;
  farmerName?: string;
  farmerCity?: string;
  isOrganic?: boolean;
}

export default function FreshnessSnapshot({ harvestDate }: FreshnessSnapshotProps) {
  const relativeDate = getRelativeHarvestDate(harvestDate);

  if (!relativeDate) return null;

  return (
    <div className="inline-flex items-center gap-2 rounded-lg border border-accent-500 bg-accent-300 px-3 py-2 text-sm font-semibold text-primary-600 dark:border-accent-500 dark:bg-accent-300 dark:text-background">
      <CalendarDays className="h-4 w-4" aria-hidden="true" />
      <span>{relativeDate}</span>
    </div>
  );
}
