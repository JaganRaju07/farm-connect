'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Heart,
  Leaf,
  MapPin,
  Package,
  Search,
  ShoppingBasket,
  Sprout,
  Tractor,
} from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { Skeleton } from '@/components/common/Skeleton';
import FreshnessSnapshot from '@/components/product/FreshnessSnapshot';
import Input from '@/components/ui/Input';
import { useCart } from '@/context/cartcontext';
import { useToast } from '@/context/ToastContext';
import type { Product } from '@/lib/api/products';
import {
  getSavedFarms,
  removeSavedFarm,
  saveFarm,
  SAVED_FARMS_CHANGE_EVENT,
} from '@/lib/saved-farms';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

interface ProductsResponse {
  data?: Product[] | { products?: Product[] };
}

function formatPrice(price: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(price);
}

function isRecentlyHarvested(product: Product): boolean {
  if (!product.harvestDate) return false;

  const harvestDate = new Date(product.harvestDate);
  if (Number.isNaN(harvestDate.getTime())) return false;

  const daysSinceHarvest = (Date.now() - harvestDate.getTime()) / (1000 * 60 * 60 * 24);
  return daysSinceHarvest >= 0 && daysSinceHarvest <= 3;
}

function StoreProductCard({
  product,
  onAddToCart,
}: {
  product: Product;
  onAddToCart: (product: Product) => void;
}) {
  const [imageSrc, setImageSrc] = useState(
    product.imageUrl || '/images/placeholder-product.jpg'
  );

  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-3xl border border-border-default bg-surface transition-all hover:-translate-y-1 hover:border-primary-500 hover:shadow-lg">
      <Link
        href={`/product/${product.id}`}
        className="relative block aspect-[4/3] overflow-hidden bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500"
        aria-label={`View ${product.name}`}
      >
        <Image
          src={imageSrc}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          onError={() => setImageSrc('/images/placeholder-product.jpg')}
        />
        {product.isOrganic && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-surface/95 px-3 py-1.5 text-xs font-semibold text-primary-800 shadow-sm dark:text-primary-300">
            <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
            Organic
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              href={`/product/${product.id}`}
              className="line-clamp-2 font-display text-lg font-semibold text-foreground hover:text-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:hover:text-primary-400"
            >
              {product.name}
            </Link>
            <p className="mt-1 text-sm capitalize text-foreground-secondary">{product.category}</p>
          </div>
          <p className="shrink-0 font-bold tabular-nums text-primary-700 dark:text-primary-400">
            {formatPrice(product.price)}
            <span className="ml-1 text-sm font-medium text-foreground-secondary">/ {product.unit}</span>
          </p>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-4">
          <span className="text-sm text-foreground-secondary">
            {product.stockAvailable} {product.unit} available
          </span>
          <FreshnessSnapshot harvestDate={product.harvestDate} />
        </div>

        <button
          type="button"
          onClick={() => onAddToCart(product)}
          className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 dark:bg-primary-400 dark:text-background dark:hover:bg-primary-300"
        >
          <ShoppingBasket className="h-4 w-4" aria-hidden="true" />
          Add to cart
        </button>
      </div>
    </article>
  );
}

export default function PublicFarmerProfilePage() {
  const params = useParams();
  const id = String(params.id);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [isSaved, setIsSaved] = useState(false);
  const { addToCart } = useCart();
  const { success, error: showError } = useToast();

  const fetchStoreProducts = useCallback(async (signal: AbortSignal) => {
    setLoading(true);
    setLoadError(false);

    try {
      const response = await axios.get<ProductsResponse>(`${API}/products`, { signal });
      const payload = response.data?.data;
      const allProducts = Array.isArray(payload) ? payload : payload?.products;

      if (!Array.isArray(allProducts)) {
        throw new Error('The products response did not contain a product list.');
      }

      setProducts(allProducts.filter(product => String(product.farmerId) === id));
    } catch (error) {
      if (axios.isCancel(error)) return;
      console.error('Failed to load farmer storefront:', error);
      setProducts([]);
      setLoadError(true);
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const controller = new AbortController();
    void fetchStoreProducts(controller.signal);
    return () => controller.abort();
  }, [fetchStoreProducts, retryCount]);

  const farmer = products[0];
  const categories = useMemo(
    () => Array.from(new Set(products.map(product => product.category).filter(Boolean))).sort(),
    [products]
  );
  const recentlyHarvestedCount = products.filter(isRecentlyHarvested).length;

  useEffect(() => {
    if (!farmer) return;

    const syncSavedState = () => {
      try {
        setIsSaved(getSavedFarms().some(savedFarm => savedFarm.id === id));
      } catch (error) {
        console.error('Failed to read saved farms:', error);
        showError('Could not load your saved farms on this device.');
      }
    };

    syncSavedState();
    window.addEventListener(SAVED_FARMS_CHANGE_EVENT, syncSavedState);
    window.addEventListener('storage', syncSavedState);
    return () => {
      window.removeEventListener(SAVED_FARMS_CHANGE_EVENT, syncSavedState);
      window.removeEventListener('storage', syncSavedState);
    };
  }, [farmer, id, showError]);

  const filteredProducts = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return products.filter(product => {
      const matchesCategory = !selectedCategory || product.category === selectedCategory;
      const matchesSearch =
        !normalizedQuery ||
        product.name.toLowerCase().includes(normalizedQuery) ||
        product.category.toLowerCase().includes(normalizedQuery);
      return matchesCategory && matchesSearch;
    });
  }, [products, searchQuery, selectedCategory]);

  const handleAddToCart = (product: Product) => {
    addToCart(product, 1);
    success(`${product.name} added to your cart.`);
  };

  const toggleSavedFarm = () => {
    if (!farmer) return;

    try {
      if (isSaved) {
        removeSavedFarm(id);
        success(`${farmer.farmerName} removed from saved farms.`);
      } else {
        saveFarm({
          id,
          name: farmer.farmerName,
          city: farmer.farmerCity || '',
        });
        success(`${farmer.farmerName} saved for later.`);
      }
    } catch (error) {
      console.error('Failed to update saved farms:', error);
      showError('Could not update your saved farms. Check your browser storage settings.');
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-background px-4 py-8 sm:px-6">
        <div className="mx-auto max-w-6xl space-y-6" role="status" aria-label="Loading farmer storefront">
          <Skeleton className="h-72 w-full rounded-3xl" />
          <Skeleton className="h-12 w-full max-w-md" />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map(index => <Skeleton key={index} className="h-96 w-full rounded-3xl" />)}
          </div>
        </div>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="min-h-screen bg-background px-4 py-8">
        <div className="mx-auto max-w-2xl">
          <EmptyState
            icon={<Package className="h-10 w-10 text-foreground-muted" aria-hidden="true" />}
            title="We couldn’t load this storefront"
            description="Check your connection, then try again. You can also browse nearby produce."
            actionText="Try again"
            onAction={() => setRetryCount(count => count + 1)}
          />
        </div>
      </main>
    );
  }

  if (!farmer) {
    return (
      <main className="min-h-screen bg-background px-4 py-8">
        <div className="mx-auto max-w-2xl">
          <EmptyState
            icon={<Tractor className="h-10 w-10 text-foreground-muted" aria-hidden="true" />}
            title="No available produce from this farm"
            description="This grower has no in-stock listings right now. Browse the directory to discover other local farms."
            actionText="Browse farmers"
            actionHref="/farmers"
          />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background pb-16 font-sans">
      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
        <nav className="mb-5 flex flex-wrap items-center justify-between gap-2" aria-label="Storefront navigation">
          <Link
            href="/farmers"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 font-medium text-foreground-secondary transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            All farmers
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/farmers/saved"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold text-foreground-secondary transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              <Heart className="h-4 w-4" aria-hidden="true" />
              Saved farms
            </Link>
            <Link
              href="/marketplace"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold text-primary-700 transition-colors hover:text-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-primary-400"
            >
              Shop all produce <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </nav>

        <section className="relative isolate overflow-hidden rounded-[2rem] bg-[#1d3928] text-white">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-[#78915d] via-[#31533a] to-[#172a1d]" />
          {farmer.imageUrl && (
            <div className="absolute inset-y-0 right-0 -z-10 hidden w-1/2 opacity-20 md:block">
              <Image
                src={farmer.imageUrl}
                alt=""
                fill
                sizes="50vw"
                className="object-cover"
              />
            </div>
          )}
          <div className="relative grid gap-8 px-6 py-9 sm:px-10 sm:py-12 lg:grid-cols-[1fr_auto] lg:items-end lg:px-14 lg:py-14">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold tracking-wide text-[#e5edcf]">
                <Check className="h-4 w-4" aria-hidden="true" />
                VERIFIED LOCAL GROWER
              </span>
              <div className="mt-6 flex items-center gap-4">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#e5edcf] text-[#203a29]">
                  <Sprout className="h-7 w-7" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h1 className="break-words font-display text-3xl font-semibold tracking-tight sm:text-5xl">
                    {farmer.farmerName}
                  </h1>
                  <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-white/75">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                    {farmer.farmerCity || 'Local farm'}
                  </p>
                </div>
              </div>
              <p className="mt-6 max-w-2xl text-sm leading-7 text-white/80 sm:text-base">
                A closer look at what this farm is growing and has ready to share. Browse the current harvest and find something fresh for your table.
              </p>
              <button
                type="button"
                onClick={toggleSavedFarm}
                aria-pressed={isSaved}
                className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full border border-white/30 bg-white/10 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <Heart className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
                {isSaved ? 'Saved farm' : 'Save this farm'}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:min-w-[300px]">
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                <Package className="h-5 w-5 text-[#d5e6bd]" aria-hidden="true" />
                <p className="mt-3 font-display text-2xl font-semibold">{products.length}</p>
                <p className="mt-1 text-xs text-white/70">Available listings</p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                <Leaf className="h-5 w-5 text-[#d5e6bd]" aria-hidden="true" />
                <p className="mt-3 font-display text-2xl font-semibold">{recentlyHarvestedCount}</p>
                <p className="mt-1 text-xs text-white/70">Picked in the last 3 days</p>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-10" aria-labelledby="farmer-produce-heading">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary-700 dark:text-primary-400">
                Direct from the farm
              </p>
              <h2 id="farmer-produce-heading" className="mt-2 font-display text-2xl font-bold text-foreground sm:text-3xl">
                The current harvest
              </h2>
              <p className="mt-2 text-sm text-foreground-secondary">
                {products.length} {products.length === 1 ? 'product' : 'products'} across {categories.length} {categories.length === 1 ? 'category' : 'categories'}
              </p>
            </div>
            <div className="w-full sm:max-w-xs">
              <Input
                type="search"
                aria-label="Search this farm's produce"
                placeholder="Search this farm..."
                value={searchQuery}
                onChange={event => setSearchQuery(event.target.value)}
                leftIcon={<Search className="h-5 w-5" aria-hidden="true" />}
              />
            </div>
          </div>

          {categories.length > 1 && (
            <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Filter products by category">
              <button
                type="button"
                aria-pressed={!selectedCategory}
                onClick={() => setSelectedCategory('')}
                className={`inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${!selectedCategory ? 'border-primary-700 bg-primary-700 text-white dark:border-primary-400 dark:bg-primary-400 dark:text-background' : 'border-border-default bg-surface text-foreground-secondary hover:bg-surface-muted'}`}
              >
                All produce
              </button>
              {categories.map(category => (
                <button
                  key={category}
                  type="button"
                  aria-pressed={selectedCategory === category}
                  onClick={() => setSelectedCategory(category === selectedCategory ? '' : category)}
                  className={`inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-semibold capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${selectedCategory === category ? 'border-primary-700 bg-primary-700 text-white dark:border-primary-400 dark:bg-primary-400 dark:text-background' : 'border-border-default bg-surface text-foreground-secondary hover:bg-surface-muted'}`}
                >
                  {category}
                </button>
              ))}
            </div>
          )}

          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map(product => (
                <StoreProductCard
                  key={product.id}
                  product={product}
                  onAddToCart={handleAddToCart}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Search className="h-10 w-10 text-foreground-muted" aria-hidden="true" />}
              title="No produce matches that search"
              description="Try another product name or select a different category."
              actionText="Clear filters"
              onAction={() => {
                setSearchQuery('');
                setSelectedCategory('');
              }}
            />
          )}
        </section>
      </div>
    </main>
  );
}
