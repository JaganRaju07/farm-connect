import Link from 'next/link';
import { getButtonClasses } from '@/components/ui/button';

interface HeroNarrativeProps {
  userTaluk?: string;
  closestDistance?: number | null;
}

export default function HeroNarrative({ userTaluk, closestDistance }: HeroNarrativeProps) {
  return (
    <section className="border-b border-border-default bg-background">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="max-w-3xl space-y-7">
          <h1 className="font-display text-4xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Find produce from farmers near you.
          </h1>

          <p className="max-w-2xl text-base leading-relaxed text-foreground-secondary sm:text-lg">
            Browse available produce and place a Cash on Delivery order through the marketplace.
          </p>

          {userTaluk && typeof closestDistance === 'number' && Number.isFinite(closestDistance) && (
            <p className="text-sm text-foreground-secondary">
              A nearby farmer in {userTaluk} is {closestDistance.toFixed(1)} km away.
            </p>
          )}

          <div className="flex flex-col gap-3 pt-1 sm:flex-row">
            <Link
              href="/marketplace"
              className={getButtonClasses(
                'primary',
                'md',
                false,
                'min-h-11 w-full px-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 sm:w-auto'
              )}
            >
              Explore produce
            </Link>
            <Link
              href="/farmer/register"
              className={getButtonClasses(
                'secondary',
                'md',
                false,
                'min-h-11 w-full border-control-boundary px-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 sm:w-auto'
              )}
            >
              Register a farm
            </Link>
          </div>

          <p className="pt-2 text-sm text-foreground-secondary">
            Farmer?{' '}
            <Link
              href="/farmer/login"
              className="inline-flex min-h-11 items-center rounded font-semibold text-primary-700 underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-primary-400"
            >
              Sign in to your farm account
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
