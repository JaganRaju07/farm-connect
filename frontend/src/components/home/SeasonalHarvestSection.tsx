'use client';

import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Leaf, MapPin, Sprout } from 'lucide-react';
import { useLocation } from '@/context/LocationContext';
import { Product } from '@/types';
import { getRelativeHarvestDate } from '@/lib/utils';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

function getHarvestTimestamp(product: Product): number {
  if (!product.harvestDate) return 0;
  const timestamp = Date.parse(product.harvestDate);
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function isFreshHarvest(product: Product): boolean {
  const timestamp = getHarvestTimestamp(product);
  if (!timestamp) return false;

  const daysSinceHarvest = (Date.now() - timestamp) / (1000 * 60 * 60 * 24);
  return daysSinceHarvest >= 0 && daysSinceHarvest <= 7;
}

function HarvestProductCard({ product }: { product: Product }) {
  const [imageSrc, setImageSrc] = useState(
    product.imageUrl || '/images/placeholder-product.jpg'
  );

  const harvestLabel = getRelativeHarvestDate(product.harvestDate);
  const price = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(product.price);

  return (
    <Link
      href={`/product/${product.id}`}
      className="group overflow-hidden rounded-3xl border border-[#e3e1d7] bg-white/75 transition-all hover:-translate-y-1 hover:border-[#a9b79a] hover:shadow-lg dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-[#758d65]"
    >
      <div className="relative aspect-[1.35/1] overflow-hidden bg-[#e9e7dd] dark:bg-white/10">
        <Image
          src={imageSrc}
          alt={product.name}
          fill
          sizes="(max-width: 768px) 100vw, 33vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          onError={() => setImageSrc('/images/placeholder-product.jpg')}
        />
        {harvestLabel && (
          <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-[#f7f6f1]/95 px-3 py-1.5 text-xs font-semibold text-[#36553b] shadow-sm dark:bg-[#17231b]/95 dark:text-[#d4e3bf]">
            <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
            {harvestLabel}
          </span>
        )}
      </div>
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate font-display text-xl font-semibold tracking-tight">{product.name}</h3>
            <p className="mt-1 truncate text-sm text-[#687267] dark:text-[#bdc8bc]">
              From {product.farmerName || 'a local grower'}
            </p>
          </div>
          <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-[#708b50] transition-transform group-hover:translate-x-1 dark:text-[#b5ce8b]" aria-hidden="true" />
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#e9e7dd] pt-4 dark:border-white/10">
          <span className="font-semibold text-[#1f4933] dark:text-[#c8dda7]">
            {price}<span className="ml-1 text-sm font-normal text-[#687267] dark:text-[#bdc8bc]">/ {product.unit}</span>
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-[#687267] dark:text-[#bdc8bc]">
            {typeof product.distance_km === 'number' && Number.isFinite(product.distance_km) ? (
              <>
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {product.distance_km.toFixed(1)} km away
              </>
            ) : (
              `${product.stockAvailable} ${product.unit} available`
            )}
          </span>
        </div>
      </div>
    </Link>
  );
}

export default function SeasonalHarvestSection() {
  const { latitude, longitude, loading: locationLoading, refreshLocation } = useLocation();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (locationLoading) return;

    const controller = new AbortController();
    const fetchProducts = async () => {
      setLoading(true);
      setLoadError(false);

      try {
        const response = await axios.get(`${API}/products`, {
          signal: controller.signal,
          params: {
            ...(latitude != null && longitude != null
              ? { lat: latitude, lon: longitude, radius: 25 }
              : {}),
          },
        });
        const data = response.data?.data;
        const productList = Array.isArray(data) ? data : data?.products;

        if (!Array.isArray(productList)) {
          throw new Error('The products response did not contain a product list.');
        }

        setProducts(productList);
      } catch (error) {
        if (axios.isCancel(error)) return;
        console.error('Failed to load nearby harvests:', error);
        setProducts([]);
        setLoadError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    void fetchProducts();
    return () => controller.abort();
  }, [latitude, longitude, locationLoading, retryCount]);

  const availableProducts = useMemo(() => {
    const inStock = products.filter(product => product.stockAvailable > 0);
    const recentlyHarvested = inStock.filter(isFreshHarvest);
    const seasonalSelection = recentlyHarvested.length > 0 ? recentlyHarvested : inStock;

    return seasonalSelection
      .sort((first, second) => {
        const firstHarvest = getHarvestTimestamp(first);
        const secondHarvest = getHarvestTimestamp(second);
        if (firstHarvest !== secondHarvest) return secondHarvest - firstHarvest;

        const firstDistance = first.distance_km ?? Number.POSITIVE_INFINITY;
        const secondDistance = second.distance_km ?? Number.POSITIVE_INFINITY;
        return firstDistance - secondDistance;
      })
      .slice(0, 3);
  }, [products]);

  return (
    <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24" aria-labelledby="seasonal-harvest-title">
      <div className="mb-8 flex flex-col gap-4 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#718a51] dark:text-[#b5ce8b]">
            <Sprout className="h-4 w-4" aria-hidden="true" />
            {latitude != null && longitude != null ? 'From farms around you' : 'Fresh from local growers'}
          </p>
          <h2 id="seasonal-harvest-title" className="mt-3 font-display text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
            What&apos;s in season near you?
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-[#687267] dark:text-[#bdc8bc]">
            Explore available harvests, with recently picked produce surfaced first.
          </p>
        </div>
        <Link
          href="/marketplace"
          className="inline-flex min-h-11 items-center gap-2 self-start text-sm font-semibold text-[#385a3c] hover:gap-3 dark:text-[#c8dda7] sm:self-auto"
        >
          Browse all produce <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {locationLoading || loading ? (
        <div className="grid gap-4 md:grid-cols-3" role="status" aria-label="Loading seasonal harvests">
          {[0, 1, 2].map(item => (
            <div key={item} className="h-72 animate-pulse rounded-3xl bg-[#e9e7dd] dark:bg-white/10" />
          ))}
        </div>
      ) : loadError ? (
        <div role="alert" className="rounded-3xl border border-[#e3e1d7] bg-white/60 p-6 dark:border-white/10 dark:bg-white/[0.03]">
          <p className="font-semibold">We couldn&apos;t load local harvests right now.</p>
          <button
            type="button"
            onClick={() => setRetryCount(count => count + 1)}
            className="mt-3 inline-flex min-h-11 items-center font-semibold text-[#385a3c] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#718a51] dark:text-[#c8dda7]"
          >
            Try again
          </button>
        </div>
      ) : availableProducts.length > 0 ? (
        <>
          {latitude == null || longitude == null ? (
            <div className="mb-5 flex flex-col items-start justify-between gap-3 rounded-2xl border border-[#e3e1d7] bg-white/60 p-4 text-sm dark:border-white/10 dark:bg-white/[0.03] sm:flex-row sm:items-center">
              <p className="text-[#59645a] dark:text-[#c0c9bd]">Allow location access to sort these harvests by distance.</p>
              <button
                type="button"
                onClick={refreshLocation}
                className="inline-flex min-h-11 items-center gap-2 font-semibold text-[#385a3c] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#718a51] dark:text-[#c8dda7]"
              >
                <MapPin className="h-4 w-4" aria-hidden="true" />
                Use my location
              </button>
            </div>
          ) : null}
          <div className="grid gap-4 md:grid-cols-3">
            {availableProducts.map(product => (
              <HarvestProductCard key={product.id} product={product} />
            ))}
          </div>
        </>
      ) : (
        <div className="flex flex-col items-start justify-between gap-5 rounded-3xl border border-[#e3e1d7] bg-white/60 p-6 sm:flex-row sm:items-center sm:p-8 dark:border-white/10 dark:bg-white/[0.03]">
          <div>
            <h3 className="font-display text-xl font-semibold">A fresh harvest is just around the corner.</h3>
            <p className="mt-2 max-w-xl text-sm leading-6 text-[#687267] dark:text-[#bdc8bc]">
              There are no in-stock listings to show right now. Check the marketplace again soon.
            </p>
          </div>
          <Link
            href="/marketplace"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-[#cbd1c4] px-5 text-sm font-semibold hover:bg-white dark:border-white/20 dark:hover:bg-white/5"
          >
            Visit marketplace <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      )}
    </section>
  );
}
