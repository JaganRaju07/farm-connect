'use client';

import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Heart, MapPin, Package, Sprout, Trash2 } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/common/Skeleton';
import { useToast } from '@/context/ToastContext';
import {
  getSavedFarms,
  removeSavedFarm,
  SAVED_FARMS_CHANGE_EVENT,
  type SavedFarm,
} from '@/lib/saved-farms';
import type { Product } from '@/lib/api/products';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

interface ProductsResponse {
  data?: Product[] | { products?: Product[] };
}

export default function SavedFarmersPage() {
  const [savedFarms, setSavedFarms] = useState<SavedFarm[]>([]);
  const [savedReady, setSavedReady] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const { success, error: showError } = useToast();

  useEffect(() => {
    const syncSavedFarms = () => {
      try {
        setSavedFarms(getSavedFarms());
        setStorageError(false);
      } catch (error) {
        console.error('Failed to read saved farms:', error);
        setStorageError(true);
      } finally {
        setSavedReady(true);
      }
    };

    syncSavedFarms();
    window.addEventListener(SAVED_FARMS_CHANGE_EVENT, syncSavedFarms);
    window.addEventListener('storage', syncSavedFarms);
    return () => {
      window.removeEventListener(SAVED_FARMS_CHANGE_EVENT, syncSavedFarms);
      window.removeEventListener('storage', syncSavedFarms);
    };
  }, []);

  useEffect(() => {
    if (!savedReady) return;
    if (savedFarms.length === 0) {
      setProducts([]);
      setLoadError(false);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const loadProducts = async () => {
      setLoading(true);
      setLoadError(false);

      try {
        const response = await axios.get<ProductsResponse>(`${API}/products`, {
          signal: controller.signal,
        });
        const payload = response.data?.data;
        const allProducts = Array.isArray(payload) ? payload : payload?.products;

        if (!Array.isArray(allProducts)) {
          throw new Error('The products response did not contain a product list.');
        }

        const savedIds = new Set(savedFarms.map(farm => farm.id));
        setProducts(allProducts.filter(product => savedIds.has(String(product.farmerId))));
      } catch (error) {
        if (axios.isCancel(error)) return;
        console.error('Failed to load saved farm listings:', error);
        setProducts([]);
        setLoadError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    void loadProducts();
    return () => controller.abort();
  }, [savedFarms, savedReady, retryCount]);

  const productCounts = useMemo(() => {
    return products.reduce<Record<string, number>>((counts, product) => {
      const id = String(product.farmerId);
      counts[id] = (counts[id] || 0) + 1;
      return counts;
    }, {});
  }, [products]);

  const handleRemove = (farm: SavedFarm) => {
    try {
      removeSavedFarm(farm.id);
      success(`${farm.name} removed from saved farms.`);
    } catch (error) {
      console.error('Failed to remove saved farm:', error);
      showError('Could not update your saved farms. Check your browser storage settings.');
    }
  };

  return (
    <main className="min-h-screen bg-background pb-16 pt-8">
      <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6">
        <nav aria-label="Saved farms navigation">
          <Link
            href="/farmers"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 font-medium text-foreground-secondary transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Browse farmers
          </Link>
        </nav>

        <header className="rounded-3xl border border-border-default bg-surface p-6 sm:p-10">
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-primary-700 dark:text-primary-400">
            <Heart className="h-4 w-4" aria-hidden="true" />
            Your local growers
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Saved farms
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-foreground-secondary">
            Keep the growers you love close by. Your saved farms are stored on this device.
          </p>
        </header>

        {storageError ? (
          <div role="alert" className="rounded-2xl border border-red-300 bg-red-50 p-5 text-red-900 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200">
            We couldn’t read saved farms from this browser. Check your browser storage settings and refresh the page.
          </div>
        ) : loading || !savedReady ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" role="status" aria-label="Loading saved farms">
            {[0, 1, 2].map(item => <Skeleton key={item} className="h-52 rounded-3xl" />)}
          </div>
        ) : loadError ? (
          <div role="alert" className="rounded-2xl border border-red-300 bg-red-50 p-5 dark:border-red-900 dark:bg-red-950/30">
            <p className="font-semibold text-red-900 dark:text-red-200">We couldn’t load current listings for your saved farms.</p>
            <button
              type="button"
              onClick={() => setRetryCount(count => count + 1)}
              className="mt-3 inline-flex min-h-11 items-center font-semibold text-red-800 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 dark:text-red-200"
            >
              Try again
            </button>
          </div>
        ) : savedFarms.length === 0 ? (
          <EmptyState
            icon={<Heart className="h-10 w-10 text-foreground-muted" aria-hidden="true" />}
            title="No saved farms yet"
            description="Visit a farmer’s storefront and save it to find their latest harvest here."
            actionText="Discover local farms"
            actionHref="/farmers"
          />
        ) : (
          <section aria-label="Your saved farmers" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {savedFarms.map(farm => (
              <article key={farm.id} className="flex flex-col rounded-3xl border border-border-default bg-surface p-5 transition-colors hover:border-primary-500">
                <div className="flex items-start justify-between gap-3">
                  <Link href={`/farmers/${farm.id}`} className="flex min-w-0 items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300">
                      <Sprout className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-display text-lg font-semibold text-foreground">{farm.name}</span>
                      <span className="mt-1 flex items-center gap-1 text-sm text-foreground-secondary">
                        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">{farm.city || 'Local farm'}</span>
                      </span>
                    </span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleRemove(farm)}
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-foreground-muted transition-colors hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:hover:bg-red-950/30 dark:hover:text-red-300"
                    aria-label={`Remove ${farm.name} from saved farms`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <div className="mt-5 flex items-center justify-between gap-3 border-t border-border-subtle pt-4">
                  <span className="inline-flex items-center gap-2 text-sm text-foreground-secondary">
                    <Package className="h-4 w-4" aria-hidden="true" />
                    {productCounts[farm.id] || 0} in-stock listings
                  </span>
                  <Link
                    href={`/farmers/${farm.id}`}
                    className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-primary-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-primary-400"
                  >
                    Visit farm <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
