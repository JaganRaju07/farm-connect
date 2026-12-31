'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Minus, Plus, Search, ShoppingBasket, Sprout } from 'lucide-react';
import { useCart } from '@/context/cartcontext';
import { useLocation } from '@/context/LocationContext';
import { useToast } from '@/context/ToastContext';
import type { Product } from '@/lib/api/products';
import { getFallbackImageUrl } from '@/components/product/productcard';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

function formatPrice(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function BasketPage() {
  const { latitude, longitude, loading: locationLoading } = useLocation();
  const { items: cartItems, addToCart } = useCart();
  const { success } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [search, setSearch] = useState('');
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
        const response = await axios.get<{ data?: Product[] | { products?: Product[] } }>(
          `${API}/products`,
          {
            signal: controller.signal,
            params: {
              ...(latitude != null && longitude != null
                ? { lat: latitude, lon: longitude, radius: 25 }
                : {}),
            },
          }
        );
        const payload = response.data?.data;
        const productList = Array.isArray(payload) ? payload : payload?.products;

        if (!Array.isArray(productList)) {
          throw new Error('The products response did not contain a product list.');
        }

        setProducts(productList.filter(product => product.stockAvailable > 0));
      } catch (error) {
        if (axios.isCancel(error)) return;
        console.error('Failed to load products for the farm basket:', error);
        setProducts([]);
        setLoadError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    void fetchProducts();
    return () => controller.abort();
  }, [latitude, longitude, locationLoading, retryCount]);

  const cartQuantityById = useMemo(
    () => new Map(cartItems.map(item => [item.product.id, item.quantity])),
    [cartItems]
  );
  const visibleProducts = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return products;

    return products.filter(product =>
      [product.name, product.category, product.farmerName, product.farmerCity]
        .some(value => value?.toLowerCase().includes(term))
    );
  }, [products, search]);
  const selectedProducts = useMemo(
    () => products
      .filter(product => (quantities[product.id] || 0) > 0)
      .map(product => ({ product, quantity: quantities[product.id] })),
    [products, quantities]
  );
  const selectedCount = selectedProducts.reduce((total, item) => total + item.quantity, 0);
  const basketTotal = selectedProducts.reduce(
    (total, item) => total + item.product.price * item.quantity,
    0
  );

  const updateQuantity = useCallback((product: Product, quantity: number) => {
    const alreadyInCart = cartQuantityById.get(product.id) || 0;
    const remainingStock = Math.max(0, product.stockAvailable - alreadyInCart);
    const nextQuantity = Math.min(Math.max(0, quantity), remainingStock);

    setQuantities(current => {
      if (nextQuantity === 0) {
        const remaining = { ...current };
        delete remaining[product.id];
        return remaining;
      }
      return { ...current, [product.id]: nextQuantity };
    });
  }, [cartQuantityById]);

  const addBasketToCart = () => {
    if (selectedProducts.length === 0) return;

    selectedProducts.forEach(({ product, quantity }) => addToCart(product, quantity));
    setQuantities({});
    success(`${selectedCount} item${selectedCount === 1 ? '' : 's'} added to your cart.`);
  };

  return (
    <main className="min-h-screen bg-[#f7f6f1] pb-16 text-[#1d2b22] dark:bg-[#101b17] dark:text-[#f3f2e9]">
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-12 lg:px-12">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-[#526052] transition-colors hover:bg-white/70 hover:text-[#1f4933] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#718a51] dark:text-[#c0c9bd] dark:hover:bg-white/5 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Farm Connect
        </Link>

        <section className="mt-8 rounded-[2rem] bg-[#e9eddf] px-6 py-8 dark:bg-[#1d2b20] sm:px-10 sm:py-11">
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-[#718a51] dark:text-[#b5ce8b]">
            <Sprout className="h-4 w-4" aria-hidden="true" />
            Picked from nearby farms
          </p>
          <div className="mt-4 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="font-display text-3xl font-semibold tracking-[-0.045em] sm:text-5xl">
                Build your farm basket.
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-[#59645a] dark:text-[#c0c9bd] sm:text-base">
                Choose what looks good today. Your basket total updates as you go, and everything
                you pick can be added to your cart together.
              </p>
            </div>
            <Link
              href="/marketplace"
              className="inline-flex min-h-11 shrink-0 items-center gap-2 self-start rounded-full border border-[#bdc8b3] px-5 text-sm font-semibold text-[#35463a] transition-colors hover:bg-white/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#718a51] dark:border-white/20 dark:text-[#e3e8df] dark:hover:bg-white/5 md:self-auto"
            >
              Browse all produce <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section aria-labelledby="basket-produce-heading">
            <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 id="basket-produce-heading" className="font-display text-2xl font-semibold tracking-tight">
                  Today’s local produce
                </h2>
                <p className="mt-1 text-sm text-[#687267] dark:text-[#bdc8bc]">
                  Quantities are limited to what each farm has available.
                </p>
              </div>
              <label className="relative block w-full sm:max-w-xs">
                <span className="sr-only">Search produce or farms</span>
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#748074]" aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={event => setSearch(event.target.value)}
                  placeholder="Search produce or farms"
                  className="min-h-11 w-full rounded-full border border-[#d7d9cf] bg-white/80 pl-10 pr-4 text-sm outline-none transition focus:border-[#718a51] focus:ring-2 focus:ring-[#718a51]/20 dark:border-white/15 dark:bg-white/[0.04]"
                />
              </label>
            </div>

            {loading ? (
              <div role="status" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <span className="sr-only">Loading available produce</span>
                {[0, 1, 2, 3, 4, 5].map(item => (
                  <div key={item} className="h-80 animate-pulse rounded-3xl bg-[#e9e7dd] dark:bg-white/10" />
                ))}
              </div>
            ) : loadError ? (
              <div role="alert" className="rounded-3xl border border-red-200 bg-red-50 p-6 text-red-900 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-100">
                <h3 className="font-semibold">We couldn’t load the available produce.</h3>
                <p className="mt-1 text-sm">Check your connection and try again.</p>
                <button
                  type="button"
                  onClick={() => setRetryCount(count => count + 1)}
                  className="mt-4 inline-flex min-h-11 items-center rounded-full bg-red-900 px-4 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2 dark:bg-red-200 dark:text-red-950"
                >
                  Try again
                </button>
              </div>
            ) : visibleProducts.length === 0 ? (
              <div className="rounded-3xl border border-[#e3e1d7] bg-white/70 p-8 text-center dark:border-white/10 dark:bg-white/[0.03]">
                <ShoppingBasket className="mx-auto h-8 w-8 text-[#718a51] dark:text-[#b5ce8b]" aria-hidden="true" />
                <h3 className="mt-3 font-display text-xl font-semibold">
                  {products.length === 0 ? 'No produce is available right now.' : 'No produce matches that search.'}
                </h3>
                <p className="mt-2 text-sm text-[#687267] dark:text-[#bdc8bc]">
                  {products.length === 0
                    ? 'Check back soon or browse the marketplace for more local listings.'
                    : 'Try another product, category, or farm name.'}
                </p>
                {products.length === 0 && (
                  <Link href="/marketplace" className="mt-4 inline-flex min-h-11 items-center gap-2 font-semibold text-[#385a3c] hover:underline dark:text-[#c8dda7]">
                    Browse marketplace <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                )}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {visibleProducts.map(product => {
                  const quantity = quantities[product.id] || 0;
                  const remainingStock = Math.max(
                    0,
                    product.stockAvailable - (cartQuantityById.get(product.id) || 0)
                  );
                  const image = product.imageUrl || getFallbackImageUrl(product.category, product.name);

                  return (
                    <article
                      key={product.id}
                      className="overflow-hidden rounded-3xl border border-[#e3e1d7] bg-white/75 shadow-sm dark:border-white/10 dark:bg-white/[0.03]"
                    >
                      <Link href={`/product/${product.id}`} className="group block">
                        <div className="relative aspect-[1.4/1] overflow-hidden bg-[#e9e7dd] dark:bg-white/10">
                          <Image
                            src={image}
                            alt={product.name}
                            fill
                            sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw"
                            className="object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          {product.isOrganic && (
                            <span className="absolute left-3 top-3 rounded-full bg-[#f7f6f1]/95 px-3 py-1.5 text-xs font-semibold text-[#36553b] shadow-sm dark:bg-[#17231b]/95 dark:text-[#d4e3bf]">
                              Organic
                            </span>
                          )}
                        </div>
                      </Link>

                      <div className="p-4">
                        <div className="min-h-[82px]">
                          <p className="text-xs font-semibold uppercase tracking-wide text-[#718a51] dark:text-[#b5ce8b]">
                            {product.category}
                          </p>
                          <Link href={`/product/${product.id}`} className="mt-1 block font-display text-lg font-semibold leading-snug tracking-tight hover:text-[#385a3c] dark:hover:text-[#c8dda7]">
                            {product.name}
                          </Link>
                          <p className="mt-1 truncate text-sm text-[#687267] dark:text-[#bdc8bc]">
                            From {product.farmerName || 'a local grower'}
                          </p>
                        </div>

                        <div className="mt-4 flex items-baseline justify-between gap-2 border-t border-[#e9e7dd] pt-3 dark:border-white/10">
                          <p className="font-bold text-[#1f4933] dark:text-[#c8dda7]">
                            {formatPrice(product.price)}
                            <span className="ml-1 text-sm font-normal text-[#687267] dark:text-[#bdc8bc]">
                              / {product.unit}
                            </span>
                          </p>
                          <span className="text-xs text-[#687267] dark:text-[#bdc8bc]">
                            {remainingStock} {product.unit} left
                          </span>
                        </div>

                        <div className="mt-4 flex items-center justify-between rounded-2xl border border-[#dfe2d8] p-1 dark:border-white/15">
                          <button
                            type="button"
                            onClick={() => updateQuantity(product, quantity - 1)}
                            disabled={quantity === 0}
                            aria-label={`Remove one ${product.name} from basket`}
                            className="flex h-11 w-11 items-center justify-center rounded-xl text-[#405045] transition-colors hover:bg-[#edf0e5] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#718a51] dark:text-[#d4ddd1] dark:hover:bg-white/10"
                          >
                            <Minus className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <span aria-live="polite" className="min-w-8 text-center text-sm font-bold">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(product, quantity + 1)}
                            disabled={quantity >= remainingStock}
                            aria-label={`Add one ${product.name} to basket`}
                            className="flex h-11 w-11 items-center justify-center rounded-xl text-[#405045] transition-colors hover:bg-[#edf0e5] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#718a51] dark:text-[#d4ddd1] dark:hover:bg-white/10"
                          >
                            <Plus className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <aside className="lg:sticky lg:top-24 lg:self-start" aria-labelledby="basket-summary-heading">
            <div className="rounded-3xl border border-[#e3e1d7] bg-white/80 p-6 shadow-sm dark:border-white/10 dark:bg-white/[0.03]">
              <div className="flex items-center justify-between gap-3">
                <h2 id="basket-summary-heading" className="font-display text-xl font-semibold">Your basket</h2>
                <span className="rounded-full bg-[#e9eddf] px-3 py-1 text-xs font-bold text-[#36553b] dark:bg-[#293a2b] dark:text-[#d4e3bf]">
                  {selectedCount} item{selectedCount === 1 ? '' : 's'}
                </span>
              </div>

              {selectedProducts.length === 0 ? (
                <p className="mt-5 rounded-2xl bg-[#f1f0e9] p-4 text-sm leading-6 text-[#687267] dark:bg-white/[0.05] dark:text-[#bdc8bc]">
                  Add produce to see your basket total here.
                </p>
              ) : (
                <ul className="mt-5 max-h-72 space-y-3 overflow-y-auto">
                  {selectedProducts.map(({ product, quantity }) => (
                    <li key={product.id} className="flex items-start justify-between gap-3 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{product.name}</p>
                        <p className="mt-0.5 text-xs text-[#687267] dark:text-[#bdc8bc]">
                          {quantity} × {formatPrice(product.price)}
                        </p>
                      </div>
                      <span className="shrink-0 font-semibold">{formatPrice(product.price * quantity)}</span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-5 flex items-center justify-between border-t border-[#e9e7dd] pt-4 dark:border-white/10">
                <span className="font-semibold">Basket total</span>
                <span aria-live="polite" className="font-display text-2xl font-bold text-[#1f4933] dark:text-[#c8dda7]">
                  {formatPrice(basketTotal)}
                </span>
              </div>
              <p className="mt-2 text-xs leading-5 text-[#687267] dark:text-[#bdc8bc]">
                Delivery and any applicable fees are calculated at checkout.
              </p>

              <button
                type="button"
                onClick={addBasketToCart}
                disabled={selectedProducts.length === 0}
                className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1f4933] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#173a28] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#718a51] focus-visible:ring-offset-2 dark:bg-[#d5e6bd] dark:text-[#1c3425] dark:hover:bg-[#c5dba4]"
              >
                Add basket to cart <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <Link
                href="/cart"
                className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-full border border-[#cbd1c4] text-sm font-semibold text-[#35463a] transition-colors hover:bg-[#f1f0e9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#718a51] dark:border-white/20 dark:text-[#e3e8df] dark:hover:bg-white/5"
              >
                View shopping cart
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
