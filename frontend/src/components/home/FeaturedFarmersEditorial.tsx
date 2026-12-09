import Link from 'next/link';
import { MapPin } from 'lucide-react';

interface Farmer {
  id: string | number;
  name: string;
  city: string;
  distance_km?: number;
  rating?: number;
  reviews_count?: number;
  bio?: string;
  farming_type?: string;
}

interface FeaturedFarmersProps {
  farmers: Farmer[];
  isLoading?: boolean;
}

export default function FeaturedFarmersEditorial({ farmers, isLoading }: FeaturedFarmersProps) {
  const displayFarmers = farmers.slice(0, 3);

  return (
    <section className="bg-surface-muted py-12 sm:py-16">
      <div className="mx-auto max-w-7xl space-y-5 px-4 sm:px-6 lg:px-8">
        <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Nearby farmers
        </h2>

        {isLoading ? (
          <div className="space-y-3" role="status" aria-label="Loading nearby farmers">
            {[0, 1, 2].map((item) => (
              <div key={item} className="h-16 rounded-lg border border-border-subtle bg-surface" />
            ))}
          </div>
        ) : displayFarmers.length > 0 ? (
          <ul className="divide-y divide-border-subtle rounded-xl border border-border-subtle bg-surface">
            {displayFarmers.map((farmer) => (
              <li key={farmer.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h3 className="break-words font-semibold text-foreground">{farmer.name}</h3>
                  <p className="mt-1 flex min-w-0 items-center gap-1.5 text-sm text-foreground-secondary">
                    <MapPin className="h-4 w-4 shrink-0 text-foreground-muted" aria-hidden="true" />
                    <span className="break-words">{farmer.city}</span>
                    {typeof farmer.distance_km === 'number' && Number.isFinite(farmer.distance_km) && (
                      <span className="shrink-0">{farmer.distance_km.toFixed(1)} km away</span>
                    )}
                  </p>
                </div>
                <Link
                  href={`/farmers/${farmer.id}`}
                  className="inline-flex min-h-11 shrink-0 items-center rounded-lg px-3 font-semibold text-primary-700 hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-primary-400"
                >
                  View farmer
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-start gap-3 rounded-xl border border-border-subtle bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-foreground-secondary">Nearby farmer details aren’t available right now.</p>
            <Link
              href="/marketplace"
              className="inline-flex min-h-11 items-center rounded-lg border border-control-boundary bg-surface px-4 font-semibold text-foreground hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              Browse produce
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
