'use client';

import Image from 'next/image';
import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import axios from 'axios';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, MapPin, Package, Sprout, Tractor } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/common/Skeleton';
import FreshnessSnapshot from '@/components/product/FreshnessSnapshot';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

export default function PublicFarmerProfilePage() {
  const params = useParams();
  const id = params.id as string;

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    setLoading(true);
    setLoadError(false);
    axios.get(`${API}/farmer/${id}`)
      .then(res => setData(res.data.data))
      .catch(error => {
        console.error(error);
        setLoadError(true);
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <div className="min-h-screen bg-background px-4 py-8">
      <div className="mx-auto max-w-6xl">
        <div role="status" aria-label="Loading farmer storefront" className="space-y-6">
          <Skeleton className="h-20 w-full" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map(index => <Skeleton key={index} className="h-72 w-full" />)}
          </div>
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    </div>
  );

  if (loadError) return (
    <main className="min-h-screen bg-background px-4 py-8">
      <div className="mx-auto max-w-2xl">
        <EmptyState
          icon={<AlertCircle className="h-10 w-10 text-red-700 dark:text-red-300" aria-hidden="true" />}
          title="We couldn’t load this storefront"
          description="Check your connection, then open the storefront again. You can also browse nearby produce."
          actionText="Browse nearby produce"
          actionHref="/marketplace"
        />
      </div>
    </main>
  );

  if (!data?.farmer) return (
    <main className="min-h-screen bg-background px-4 py-8">
      <div className="mx-auto max-w-2xl">
        <EmptyState
          icon={<Tractor className="h-10 w-10 text-foreground-muted" aria-hidden="true" />}
          title="Farmer not found"
          description="No farmer details were returned for this page. Browse the farmer directory to find another storefront."
          actionText="Browse farmers"
          actionHref="/farmers"
        />
      </div>
    </main>
  );

  const { farmer, products } = data;
  const formatPrice = (price: string | number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(parseFloat(price as string));

  return (
    <div className="min-h-screen bg-background pb-16 font-sans">
      <nav className="sticky top-0 z-40 border-b border-border-subtle bg-surface">
        <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-2 px-4">
          <Link href="/marketplace" className="inline-flex min-h-11 items-center gap-2 font-medium text-foreground-secondary transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to marketplace
          </Link>
          <Link href="/farmers" className="inline-flex min-h-11 items-center font-semibold text-primary-700 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-primary-400">
            Farmers directory
          </Link>
        </div>
      </nav>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
        <header className="mb-8 flex min-w-0 items-center gap-4">
          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border border-border-subtle bg-surface-muted">
            {farmer.profile_photo_url ? (
              <Image src={farmer.profile_photo_url} alt={farmer.name} fill sizes="64px" className="object-cover" />
            ) : (
              <Tractor className="absolute inset-0 m-auto h-8 w-8 text-foreground-muted" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0">
            <h1 className="break-words font-display text-2xl font-bold text-foreground sm:text-3xl">{farmer.name}</h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-foreground-secondary">
              <MapPin className="h-4 w-4 shrink-0 text-foreground-muted" aria-hidden="true" />
              <span>{farmer.city || 'Location not specified'}</span>
            </p>
          </div>
        </header>

        <section aria-labelledby="farmer-produce-heading">
          <h2 id="farmer-produce-heading" className="mb-4 font-display text-2xl font-bold text-foreground sm:text-3xl">
            Produce from {farmer.name}
          </h2>

          {(!products || products.length === 0) ? (
            <EmptyState
              icon={<Package className="h-10 w-10 text-foreground-muted" aria-hidden="true" />}
              title="No produce listed"
              description="There are no listings to show from this farmer right now."
              actionText="Browse nearby produce"
              actionHref="/marketplace"
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((p: any) => (
                <Link
                  key={p.id}
                  href={`/product/${p.id}`}
                  className="card group flex h-full min-w-0 flex-col overflow-hidden transition-colors hover:border-primary-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                >
                  <div className="relative aspect-[4/3] w-full bg-surface-muted">
                    {p.primary_image_url ? (
                      <Image src={p.primary_image_url} alt={p.name} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="object-cover" />
                    ) : (
                      <Sprout className="absolute inset-0 m-auto h-8 w-8 text-foreground-muted" aria-hidden="true" />
                    )}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
                    <div className="min-w-0">
                      <h3 className="line-clamp-2 font-semibold text-foreground group-hover:text-primary-700 dark:group-hover:text-primary-400">
                        {p.name}
                      </h3>
                      <p className="mt-1 break-words text-xl font-bold text-primary-700 dark:text-primary-400">
                        {formatPrice(p.price)}
                        <span className="ml-1 text-sm font-medium text-foreground-secondary">/ {p.unit}</span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                      <span className={`text-sm font-medium ${p.stock_available > 0 ? 'text-foreground-secondary' : 'text-red-700 dark:text-red-300'}`}>
                        {p.stock_available > 0 ? `${p.stock_available} ${p.unit} available` : 'Out of stock'}
                      </span>
                      {typeof p.distance_km === 'number' && Number.isFinite(p.distance_km) && (
                        <span className="inline-flex items-center gap-1 text-sm text-foreground-secondary">
                          <MapPin className="h-4 w-4 text-foreground-muted" aria-hidden="true" />
                          {p.distance_km.toFixed(1)} km away
                        </span>
                      )}
                    </div>

                    <FreshnessSnapshot harvestDate={p.harvestDate ?? p.harvest_date} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {(farmer.bio || farmer.farming_type || farmer.farm_size_acres || farmer.years_of_farming) && (
          <section aria-labelledby="farmer-about-heading" className="card mt-8 p-5 sm:p-6">
            <h2 id="farmer-about-heading" className="mb-4 font-display text-xl font-bold text-foreground">
              About {farmer.name}
            </h2>
            {farmer.bio && <p className="mb-5 max-w-3xl leading-relaxed text-foreground-secondary">{farmer.bio}</p>}
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {farmer.farming_type && (
                <div>
                  <dt className="text-sm text-foreground-muted">Farming type</dt>
                  <dd className="mt-1 font-semibold capitalize text-foreground">{farmer.farming_type}</dd>
                </div>
              )}
              {farmer.farm_size_acres && (
                <div>
                  <dt className="text-sm text-foreground-muted">Farm size</dt>
                  <dd className="mt-1 font-semibold text-foreground">{farmer.farm_size_acres} acres</dd>
                </div>
              )}
              {farmer.years_of_farming && (
                <div>
                  <dt className="text-sm text-foreground-muted">Farming experience</dt>
                  <dd className="mt-1 font-semibold text-foreground">{farmer.years_of_farming} years</dd>
                </div>
              )}
            </dl>
          </section>
        )}
      </main>
    </div>
  );
}
