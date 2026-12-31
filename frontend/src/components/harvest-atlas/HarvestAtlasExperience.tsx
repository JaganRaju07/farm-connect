'use client';

import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Leaf, MapPin, Sprout } from 'lucide-react';
import { useLocation } from '@/context/LocationContext';
import type { Product } from '@/lib/api/products';
import styles from './HarvestAtlasExperience.module.css';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

interface ProductsResponse {
  data?: Product[] | { products?: Product[] };
}

function getHarvestTime(product: Product): number {
  if (!product.harvestDate) return 0;
  const timestamp = Date.parse(product.harvestDate);
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function formatPrice(price: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(price);
}

function IsometricHarvestField() {
  return (
    <svg
      className={styles.fieldArt}
      viewBox="0 0 620 500"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="atlas-ground" x1="147" y1="138" x2="450" y2="408" gradientUnits="userSpaceOnUse">
          <stop stopColor="#C5D79C" />
          <stop offset="1" stopColor="#668450" />
        </linearGradient>
        <linearGradient id="atlas-front" x1="186" y1="314" x2="331" y2="421" gradientUnits="userSpaceOnUse">
          <stop stopColor="#799863" />
          <stop offset="1" stopColor="#496B4D" />
        </linearGradient>
        <linearGradient id="atlas-field" x1="181" y1="158" x2="392" y2="273" gradientUnits="userSpaceOnUse">
          <stop stopColor="#829D5E" />
          <stop offset="1" stopColor="#536F47" />
        </linearGradient>
        <linearGradient id="atlas-roof" x1="330" y1="130" x2="398" y2="171" gradientUnits="userSpaceOnUse">
          <stop stopColor="#D8A96E" />
          <stop offset="1" stopColor="#A8734B" />
        </linearGradient>
        <filter id="atlas-shadow" x="75" y="46" width="477" height="420" colorInterpolationFilters="sRGB" filterUnits="userSpaceOnUse">
          <feGaussianBlur stdDeviation="13" />
        </filter>
      </defs>

      <circle cx="466" cy="93" r="36" fill="#E8C875" fillOpacity=".85" />
      <circle cx="466" cy="93" r="57" stroke="#E8C875" strokeOpacity=".2" strokeWidth="1.5" />
      <ellipse cx="311" cy="385" rx="211" ry="55" fill="#15271C" fillOpacity=".32" filter="url(#atlas-shadow)" />

      <path d="m93 220 222-112 236 113-223 119L93 220Z" fill="url(#atlas-ground)" />
      <path d="m93 220 235 120v67L93 285v-65Z" fill="url(#atlas-front)" />
      <path d="m328 340 223-119v66L328 407v-67Z" fill="#3E6047" />

      <path d="m133 220 180-91 187 91-181 96-186-96Z" fill="url(#atlas-field)" />
      <path d="m162 220 151-76 154 76-153 81-152-81Z" fill="#A0AF6D" />
      <path d="m183 220 130-65 132 65-131 70-131-70Z" fill="#718E53" />
      <path d="m205 220 108-54 110 54-109 58-109-58Z" fill="#A9B975" />
      <path d="m225 220 88-44 90 44-89 47-89-47Z" fill="#607C4A" />
      <path d="m245 220 68-34 70 34-69 36-69-36Z" fill="#A0AF6D" />

      <path d="M150 226c24-22 47-24 64-11 13 10 24 11 39 2 14-9 25-8 39 3 14 12 28 11 43 2 16-10 29-8 43 4 15 13 28 13 44 3 13-9 25-8 38 1" stroke="#D7DDAA" strokeOpacity=".7" strokeWidth="3" strokeLinecap="round" />
      <path d="M148 245c23-21 45-22 63-10 14 10 25 10 40 1 14-8 25-7 39 4 14 11 28 10 43 1 16-9 29-7 43 5 15 12 28 12 44 2 13-8 25-7 38 2" stroke="#D7DDAA" strokeOpacity=".48" strokeWidth="2.5" strokeLinecap="round" />

      <path d="m344 139 42-22 44 22-42 23-44-23Z" fill="url(#atlas-roof)" />
      <path d="m344 139 44 23v48l-44-23v-48Z" fill="#F0D8A5" />
      <path d="m388 162 42-23v48l-42 23v-48Z" fill="#C68E5A" />
      <path d="m340 138 46-25 48 25" stroke="#F0D6A4" strokeWidth="4" strokeLinecap="round" />
      <path d="m365 151 22-12v52l-22-12v-28Z" fill="#78955F" />
      <path d="m396 158 18-10v18l-18 10v-18Z" fill="#8C6844" />
      <path d="M389 204v14m-7-10 7 4 7-8" stroke="#F0D6A4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

      <path d="M234 174c-6-12-2-22 8-24 7-10 21-7 24 3 12 3 14 17 5 24l-37-3Z" fill="#3F6949" />
      <path d="M238 173v26m16-24v34m16-33v27" stroke="#52784E" strokeWidth="5" strokeLinecap="round" />
      <path d="M229 174h48" stroke="#C1A16A" strokeWidth="4" strokeLinecap="round" />

      <path d="M120 293v20m15-13v21m-30-30v18m44-11v20" stroke="#D8E0AD" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round" />
      <path d="m481 286 12-6m-12 20 12-6m-12 20 12-6" stroke="#D8E0AD" strokeOpacity=".5" strokeWidth="3" strokeLinecap="round" />

      <path d="M104 198c7-8 18-8 24 0m-15-9c4-5 11-5 15 0" stroke="#F6F0D8" strokeOpacity=".8" strokeWidth="2" strokeLinecap="round" />
      <path d="M469 181c7-8 18-8 24 0m-15-9c4-5 11-5 15 0" stroke="#F6F0D8" strokeOpacity=".8" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export default function HarvestAtlasExperience() {
  const { latitude, longitude, loading: locationLoading } = useLocation();
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (locationLoading) return;

    const controller = new AbortController();
    const loadProducts = async () => {
      setLoading(true);
      setLoadError(false);

      try {
        const response = await axios.get<ProductsResponse>(`${API}/products`, {
          signal: controller.signal,
          params: {
            ...(latitude != null && longitude != null
              ? { lat: latitude, lon: longitude, radius: 25 }
              : {}),
          },
        });
        const payload = response.data?.data;
        const availableProducts = (Array.isArray(payload) ? payload : payload?.products)
          ?.filter(product => product.isActive && product.stockAvailable > 0);

        if (!Array.isArray(availableProducts)) {
          throw new Error('The products response did not contain a product list.');
        }

        setProducts(availableProducts);
      } catch (error) {
        if (axios.isCancel(error)) return;
        console.error('Failed to load products for the Harvest Atlas:', error);
        setProducts([]);
        setLoadError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    void loadProducts();
    return () => controller.abort();
  }, [latitude, longitude, locationLoading, retryCount]);

  const featuredProducts = useMemo(
    () => [...products]
      .sort((first, second) => {
        const harvestDifference = getHarvestTime(second) - getHarvestTime(first);
        if (harvestDifference !== 0) return harvestDifference;
        return (first.distance_km ?? Number.POSITIVE_INFINITY)
          - (second.distance_km ?? Number.POSITIVE_INFINITY);
      })
      .slice(0, 3),
    [products]
  );
  const selectedProduct = featuredProducts.find(product => product.id === selectedId)
    || featuredProducts[0];
  const areaName = selectedProduct?.farmerCity || 'your local farms';

  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.topline}>
          <Link href="/" className={styles.backLink}>
            <ArrowLeft size={16} aria-hidden="true" />
            Back to Farm Connect
          </Link>
          <span className={styles.edition}>FIELD NOTES <span>01</span></span>
        </div>

        <div className={styles.heroGrid}>
          <div className={styles.intro}>
            <div className={styles.eyebrow}>
              <span className={styles.liveDot} />
              A LIVING HARVEST ATLAS
            </div>
            <h1>
              Good things grow
              <br />
              <em>close to home.</em>
            </h1>
            <p className={styles.lede}>
              A little window into the farms around you. Explore what local growers have picked
              and find the next fresh thing for your table.
            </p>
            <div className={styles.locationLine}>
              <MapPin size={16} aria-hidden="true" />
              {locationLoading ? 'Finding your neighborhood…' : `A fresh look at ${areaName}`}
            </div>
            <div className={styles.actions}>
              <Link href="/marketplace" className={styles.primaryAction}>
                Shop local harvests <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link href="/basket" className={styles.secondaryAction}>
                Build a basket
              </Link>
            </div>
          </div>

          <div className={styles.sceneWrap}>
            <div className={styles.sceneLabel}>
              <span>THE NEIGHBORHOOD, IN SEASON</span>
              <span className={styles.sceneIndex}>01 / 03</span>
            </div>
            <div className={styles.scene} role="group" aria-label="Select a currently available local harvest">
              <div className={styles.sceneGlow} />
              <IsometricHarvestField />
              {featuredProducts.map((product, index) => (
                <button
                  type="button"
                  key={product.id}
                  onClick={() => setSelectedId(product.id)}
                  aria-pressed={selectedProduct?.id === product.id}
                  aria-label={`${product.name}, from ${product.farmerName || 'a local farmer'}, ${formatPrice(product.price)} per ${product.unit}`}
                  className={`${styles.harvestPin} ${styles[`pin${index + 1}`]} ${
                    selectedProduct?.id === product.id ? styles.pinSelected : ''
                  }`}
                >
                  <span className={styles.pinIcon}>
                    <Leaf size={17} aria-hidden="true" />
                  </span>
                  <span className={styles.pinText}>
                    <strong>{product.name}</strong>
                    <small>{product.farmerCity || 'Local farm'}</small>
                  </span>
                </button>
              ))}
              {featuredProducts.length === 0 && !loading && (
                <div className={styles.sceneEmpty}>
                  <Sprout size={24} aria-hidden="true" />
                  <span>Waiting for the next harvest</span>
                </div>
              )}
              {loading && (
                <div className={styles.sceneLoading} role="status">
                  <span className={styles.loadingDot} />
                  Gathering today&apos;s harvest
                </div>
              )}
            </div>
            <p className={styles.sceneCaption}>
              An illustrated field, with live listings from Farm Connect growers.
            </p>
          </div>
        </div>

        <div className={styles.harvestPanel}>
          <div className={styles.panelIntro}>
            <span className={styles.panelEyebrow}>PICKED AROUND {areaName.toUpperCase()}</span>
            <h2>{selectedProduct ? 'A fresh find for today.' : 'The next harvest is on its way.'}</h2>
            <p>
              {selectedProduct
                ? `A little closer to the grower, ${selectedProduct.farmerName ? `and from ${selectedProduct.farmerName}` : 'and ready to discover'}.`
                : 'When a nearby farm lists available produce, you’ll find it here.'}
            </p>
          </div>

          {loadError ? (
            <div className={styles.productState} role="alert">
              <p>We couldn&apos;t load local harvests right now.</p>
              <button type="button" onClick={() => setRetryCount(count => count + 1)}>
                Try again <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          ) : selectedProduct ? (
            <div className={styles.harvestCard}>
              <div className={styles.harvestMark}>
                <Sprout size={22} aria-hidden="true" />
              </div>
              <div className={styles.harvestInfo}>
                <span className={styles.harvestCategory}>{selectedProduct.category}</span>
                <h3>{selectedProduct.name}</h3>
                <p>
                  {selectedProduct.farmerName || 'Local grower'}
                  {selectedProduct.distance_km != null && Number.isFinite(selectedProduct.distance_km)
                    ? ` · ${selectedProduct.distance_km.toFixed(1)} km away`
                    : ''}
                </p>
              </div>
              <div className={styles.harvestPrice}>
                <strong>{formatPrice(selectedProduct.price)}</strong>
                <span>/ {selectedProduct.unit}</span>
              </div>
              <Link href={`/product/${selectedProduct.id}`} className={styles.viewHarvest}>
                Meet this harvest <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          ) : loadError ? null : (
            <div className={styles.productState}>
              <p>{loading ? 'Looking for available harvests…' : 'No in-stock local listings just yet.'}</p>
              {!loading && (
                <Link href="/marketplace">
                  Explore the marketplace <ArrowRight size={14} aria-hidden="true" />
                </Link>
              )}
            </div>
          )}
        </div>

        <div className={styles.footerNote}>
          <span><Sprout size={16} aria-hidden="true" /> Grown nearby, shared directly.</span>
          <span>Live product availability · Illustrated scene is not a geographic map</span>
        </div>
      </section>
    </main>
  );
}
