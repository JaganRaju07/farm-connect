'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import axios from 'axios';
import Image from 'next/image';
import Link from 'next/link';
import { useLocation } from '@/context/LocationContext';
import ProtectedRoute from '@/components/common/ProtectedRoute';
import { ProductFilter, FilterState } from '@/components/product/productfilter';
import { AlertCircle, MapPin, Search, SlidersHorizontal, X, Map, List, History } from 'lucide-react';
import { Product } from '@/types';
import MapExplorer from '@/components/common/MapExplorer';
import Input from '@/components/ui/Input';
import { debounce, getRelativeHarvestDate } from '@/lib/utils';
import { EmptyState } from '@/components/common/EmptyState';
import Button from '@/components/ui/button';
import Badge from '@/components/ui/Badge';
import { getFallbackImageUrl } from '@/components/product/productcard';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

function MarketplaceContent() {
  const { latitude, longitude, loading: locLoading, error: locError, refreshLocation } = useLocation();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [inputValue, setInputValue] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'map'>('grid');
  
  const debouncedSetSearchQuery = useMemo(
    () => debounce((val: any) => {
      setSearchQuery(val);
    }, 300),
    []
  );

  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [isSearchFocused, setIsSearchFocused] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('farmconnect_recent_searches');
    if (saved) {
      try { setRecentSearches(JSON.parse(saved)); } catch (e) { setRecentSearches([]); }
    }
  }, []);

  const saveRecentSearch = (term: string) => {
    if (!term.trim()) return;
    let saved = [...recentSearches];
    saved = saved.filter(t => t.toLowerCase() !== term.trim().toLowerCase());
    saved.unshift(term.trim());
    if (saved.length > 5) saved = saved.slice(0, 5);
    setRecentSearches(saved);
    localStorage.setItem('farmconnect_recent_searches', JSON.stringify(saved));
  };

  const initialFilters: FilterState = {
    category: '',
    minPrice: '',
    maxPrice: '',
    isOrganic: false,
    radius: 25,
  };
  
  const [filters, setFilters] = useState<FilterState>(initialFilters);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState<FilterState>(initialFilters);

  useEffect(() => {
    const controller = new AbortController();
    
    const fetchProducts = async () => {
      // Only fetch if we have location, or if location failed (we can fetch without it, just no distance sorting)
      if (locLoading) return;
      
      setLoading(true);
      setLoadError(false);
      try {
        const res = await axios.get(`${API}/products`, {
          signal: controller.signal,
          params: {
            ...(latitude && longitude ? { lat: latitude, lon: longitude, radius: appliedFilters.radius } : {}),
            ...(appliedFilters.category ? { category: appliedFilters.category } : {}),
            ...(appliedFilters.minPrice ? { minPrice: appliedFilters.minPrice } : {}),
            ...(appliedFilters.maxPrice ? { maxPrice: appliedFilters.maxPrice } : {}),
            ...(appliedFilters.isOrganic ? { isOrganic: true } : {}),
            ...(searchQuery ? { search: searchQuery } : {})
          }
        });
        if (!Array.isArray(res.data.data)) {
          setProducts([]);
          setLoadError(true);
          return;
        }
        setProducts(res.data.data);
      } catch (error) {
        if (axios.isCancel(error)) {
          console.log('Request canceled', error.message);
        } else {
          console.error('Failed to fetch marketplace products:', error);
          setProducts([]);
          setLoadError(true);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
    
    return () => {
      controller.abort();
    };
  }, [latitude, longitude, locLoading, appliedFilters, searchQuery, retryCount]);

  const [quickFilter, setQuickFilter] = useState<'all' | 'nearby' | 'harvested' | 'available'>('all');

  const displayedProducts = useMemo(() => {
    let filtered = products;
    if (quickFilter === 'nearby') {
      filtered = filtered.filter(p => p.distance_km != null && p.distance_km <= 5);
    } else if (quickFilter === 'harvested') {
      const now = new Date();
      filtered = filtered.filter(p => {
        if (!p.harvestDate) return false;
        const diff = (now.getTime() - new Date(p.harvestDate).getTime()) / (1000 * 3600 * 24);
        return diff >= 0 && diff <= 3;
      });
    } else if (quickFilter === 'available') {
      filtered = filtered.filter(p => p.stockAvailable > 0);
    }
    return filtered;
  }, [products, quickFilter]);

  return (
    <div className="min-h-screen bg-background pb-16 pt-6 font-sans transition-colors duration-200 sm:pt-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* ── Page Header & Search ── */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <h1 className="text-3xl md:text-4xl font-extrabold text-foreground tracking-tight font-display">Produce near you</h1>
            <div className="flex items-center gap-2 mt-2">
              <MapPin className="w-4 h-4 text-primary-600 dark:text-primary-500" />
              <span className="text-sm font-medium text-foreground-secondary">
                {locLoading ? 'Locating you...' : locError ? 'Location unavailable' : `Showing farms within ${appliedFilters.radius}km`}
              </span>
              {!locLoading && (
                <button onClick={refreshLocation} className="min-h-11 px-2 text-sm text-primary-700 dark:text-primary-400 hover:underline ml-2 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
                  Update
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            {/* View Toggle */}
            <div className="flex bg-surface rounded-xl p-1 border border-control-boundary shadow-sm shrink-0 transition-colors lg:hidden" role="group" aria-label="Product display mode">
              <button 
                onClick={() => setViewMode('grid')}
                aria-pressed={viewMode === 'grid'}
                className={`min-h-11 px-3 rounded-lg border text-sm font-bold flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${viewMode === 'grid' ? 'bg-surface text-primary-700 dark:text-primary-400 border-control-boundary shadow-sm' : 'border-transparent text-foreground-muted hover:text-foreground'}`}
              >
                <List className="w-4 h-4" aria-hidden="true" /> List
              </button>
              <button 
                onClick={() => setViewMode('map')}
                aria-pressed={viewMode === 'map'}
                className={`min-h-11 px-3 rounded-lg border text-sm font-bold flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${viewMode === 'map' ? 'bg-surface text-primary-700 dark:text-primary-400 border-control-boundary shadow-sm' : 'border-transparent text-foreground-muted hover:text-foreground'}`}
              >
                <Map className="w-4 h-4" aria-hidden="true" /> Map
              </button>
            </div>
            
            <div className="relative flex-1 md:w-64">
              <Input
                type="text"
                aria-label="Search produce or farms"
                placeholder="Search produce or farms..."
                value={inputValue}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setTimeout(() => setIsSearchFocused(false), 200)}
                onChange={(e) => {
                  setInputValue(e.target.value);
                  debouncedSetSearchQuery(e.target.value);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    saveRecentSearch(inputValue);
                  }
                }}
                leftIcon={<Search className="w-5 h-5" />}
                className="min-h-11 h-full"
              />
              
              {isSearchFocused && recentSearches.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-surface rounded-xl shadow-lg border border-border-default py-2 z-50 animate-fade-in transition-colors">
                  <div className="px-4 py-2 flex justify-between items-center border-b border-border-subtle">
                    <span className="text-sm font-semibold text-foreground-muted">Recent searches</span>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setRecentSearches([]);
                        localStorage.removeItem('farmconnect_recent_searches');
                      }} 
                      className="min-h-11 px-2 text-sm font-medium text-primary-700 dark:text-primary-400 hover:text-primary-800 dark:hover:text-primary-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                    >
                      Clear all
                    </button>
                  </div>
                  {recentSearches.map((term, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        setInputValue(term);
                        setSearchQuery(term);
                        saveRecentSearch(term);
                        setIsSearchFocused(false);
                      }}
                      className="w-full min-h-11 text-left px-4 py-2.5 hover:bg-surface-muted flex items-center gap-3 transition-colors text-foreground-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                    >
                      <History className="w-4 h-4 text-foreground-muted" />
                      <span className="min-w-0 break-all font-medium">{term}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <Button 
              variant="secondary"
              onClick={() => setIsFilterOpen(true)}
              aria-expanded={isFilterOpen}
              aria-label="Open product filters panel"
              className="min-h-11 px-4 shrink-0 relative"
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Filters</span>
              {(appliedFilters.category || appliedFilters.isOrganic || appliedFilters.minPrice || appliedFilters.maxPrice) && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-primary-600 rounded-full border-2 border-white" aria-hidden="true" />
              )}
            </Button>
          </div>
        </div>
        
        {/* ── Discovery Quick Filters ── */}
        <div className="flex gap-2 overflow-x-auto pb-4 mb-2 scrollbar-hide" role="group" aria-label="Quick filters">
          <button
            onClick={() => setQuickFilter('all')}
            aria-pressed={quickFilter === 'all'}
            className={`min-h-11 whitespace-nowrap px-4 rounded-full text-sm font-semibold transition-colors border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${quickFilter === 'all' ? 'bg-surface text-primary-700 dark:text-primary-400 border-control-boundary shadow-sm' : 'bg-surface text-foreground-secondary border-control-boundary hover:bg-surface-muted'}`}
          >
            All produce
          </button>
          <button
            onClick={() => setQuickFilter('nearby')}
            aria-pressed={quickFilter === 'nearby'}
            className={`min-h-11 whitespace-nowrap px-4 rounded-full text-sm font-semibold transition-colors border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${quickFilter === 'nearby' ? 'bg-surface text-primary-700 dark:text-primary-400 border-control-boundary shadow-sm' : 'bg-surface text-foreground-secondary border-control-boundary hover:bg-surface-muted'}`}
          >
            Nearby (5 km)
          </button>
          <button
            onClick={() => setQuickFilter('harvested')}
            aria-pressed={quickFilter === 'harvested'}
            className={`min-h-11 whitespace-nowrap px-4 rounded-full text-sm font-semibold transition-colors border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${quickFilter === 'harvested' ? 'bg-surface text-primary-700 dark:text-primary-400 border-control-boundary shadow-sm' : 'bg-surface text-foreground-secondary border-control-boundary hover:bg-surface-muted'}`}
          >
            Recently harvested
          </button>
          <button
            onClick={() => setQuickFilter('available')}
            aria-pressed={quickFilter === 'available'}
            className={`min-h-11 whitespace-nowrap px-4 rounded-full text-sm font-semibold transition-colors border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${quickFilter === 'available' ? 'bg-surface text-primary-700 dark:text-primary-400 border-control-boundary shadow-sm' : 'bg-surface text-foreground-secondary border-control-boundary hover:bg-surface-muted'}`}
          >
            Available now
          </button>
        </div>

        {/* ── Active Filters Display ── */}
        {(appliedFilters.category || appliedFilters.isOrganic || appliedFilters.minPrice || appliedFilters.maxPrice) && (
          <div className="flex flex-wrap gap-2 mb-6 animate-fade-in">
            {appliedFilters.category && (
              <Badge variant="primary" className="pl-3 pr-1 py-1 text-sm rounded-lg gap-1.5 bg-surface text-foreground-secondary border-control-boundary">
                {appliedFilters.category}
                <button aria-label={`Remove ${appliedFilters.category} filter`} onClick={() => { setFilters(prev => ({ ...prev, category: '' })); setAppliedFilters(prev => ({ ...prev, category: '' })); }} className="flex h-11 w-11 items-center justify-center rounded-md p-1 transition-colors hover:bg-primary-200 hover:text-primary-800 dark:hover:bg-primary-900/50 dark:hover:text-primary-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"><X className="w-3.5 h-3.5" aria-hidden="true" /></button>
              </Badge>
            )}
            {appliedFilters.isOrganic && (
              <Badge variant="success" className="pl-3 pr-1 py-1 text-sm rounded-lg gap-1.5 bg-surface text-foreground-secondary border-control-boundary">
                Organic only
                <button aria-label="Remove organic only filter" onClick={() => { setFilters(prev => ({ ...prev, isOrganic: false })); setAppliedFilters(prev => ({ ...prev, isOrganic: false })); }} className="flex h-11 w-11 items-center justify-center rounded-md p-1 transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"><X className="w-3.5 h-3.5" aria-hidden="true" /></button>
              </Badge>
            )}
            {(appliedFilters.minPrice || appliedFilters.maxPrice) && (
              <Badge variant="info" className="pl-3 pr-1 py-1 text-sm rounded-lg gap-1.5 bg-surface text-foreground-secondary border-control-boundary">
                ₹{appliedFilters.minPrice || '0'} - ₹{appliedFilters.maxPrice || 'Any'}
                <button aria-label="Remove price filter" onClick={() => { setFilters(prev => ({ ...prev, minPrice: '', maxPrice: '' })); setAppliedFilters(prev => ({ ...prev, minPrice: '', maxPrice: '' })); }} className="flex h-11 w-11 items-center justify-center rounded-md p-1 transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"><X className="w-3.5 h-3.5" aria-hidden="true" /></button>
              </Badge>
            )}
            <button 
              onClick={() => { setFilters(initialFilters); setAppliedFilters(initialFilters); }}
              className="min-h-11 rounded px-2 text-sm font-medium text-foreground-muted hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              Clear all
            </button>
          </div>
        )}

        {/* ── Main Content Area ── */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(22rem,0.9fr)] lg:items-start">
          <section className={viewMode === 'map' ? 'hidden lg:block' : 'block'}>
            <h2 className="sr-only">Nearby produce</h2>
            {loadError ? (
              <div role="alert" className="card flex flex-col items-start gap-4 p-6">
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />
                  <div>
                    <h3 className="font-semibold text-foreground">We couldn’t load nearby produce.</h3>
                    <p className="mt-1 text-sm text-foreground-secondary">Try again to reload the nearby listings.</p>
                  </div>
                </div>
                <Button variant="secondary" onClick={() => setRetryCount(count => count + 1)}>
                  Try again
                </Button>
              </div>
            ) : loading ? (
              <div className="space-y-3" aria-label="Loading nearby produce" role="status">
                {[1, 2, 3, 4].map(index => (
                  <div key={index} className="card flex gap-4 p-3 sm:p-4">
                    <div className="h-24 w-24 shrink-0 animate-pulse rounded-lg bg-surface-muted sm:h-28 sm:w-28" />
                    <div className="flex flex-1 flex-col justify-center gap-3">
                      <div className="h-5 w-2/3 animate-pulse rounded bg-surface-muted" />
                      <div className="h-4 w-1/2 animate-pulse rounded bg-surface-muted" />
                      <div className="h-4 w-3/4 animate-pulse rounded bg-surface-muted" />
                    </div>
                  </div>
                ))}
              </div>
            ) : displayedProducts.length === 0 ? (
              <EmptyState
                icon={<Search className="w-12 h-12 text-foreground-muted" />}
                title="No produce found"
                description="Try a different search or adjust your filters."
                actionText="Adjust filters"
                onAction={() => setIsFilterOpen(true)}
              />
            ) : (
              <div className="space-y-3">
                {displayedProducts.map((product: Product) => {
                  const harvestStamp = getRelativeHarvestDate(product.harvestDate);
                  return (
                    <Link
                      key={product.id}
                      href={`/product/${product.id}`}
                      className="group flex min-w-0 gap-3 rounded-2xl border border-border-subtle bg-surface p-3 transition-colors hover:border-primary-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 sm:gap-4 sm:p-4"
                    >
                      <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-surface-muted sm:h-28 sm:w-28">
                        <Image
                          src={product.imageUrl || getFallbackImageUrl(product.category, product.name)}
                          alt={product.name}
                          fill
                          sizes="(max-width: 640px) 96px, 112px"
                          className="object-cover"
                        />
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="line-clamp-2 font-semibold text-foreground group-hover:text-primary-700 dark:group-hover:text-primary-400">
                            {product.name}
                          </h3>
                          <p className="mt-1 truncate text-sm text-foreground-secondary">{product.farmerName}</p>
                        </div>
                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                          <p className="font-bold text-primary-700 dark:text-primary-400">
                            {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(product.price)}
                            <span className="ml-1 text-sm font-medium text-foreground-secondary">/ {product.unit}</span>
                          </p>
                          {typeof product.distance_km === 'number' && Number.isFinite(product.distance_km) && (
                            <span className="inline-flex items-center gap-1 text-sm text-foreground-secondary">
                              <MapPin className="h-4 w-4 text-foreground-muted" aria-hidden="true" />
                              {product.distance_km.toFixed(1)} km
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`text-sm font-medium ${product.stockAvailable > 0 ? 'text-foreground-secondary' : 'text-red-700 dark:text-red-400'}`}>
                            {product.stockAvailable > 0 ? `${product.stockAvailable} ${product.unit} available` : 'Out of stock'}
                          </span>
                          {harvestStamp && (
                            <span className="inline-flex items-center rounded-md border border-accent-500 bg-accent-300 px-2.5 py-1 text-xs font-semibold text-primary-600 dark:border-accent-500 dark:bg-accent-300 dark:text-background">
                              {harvestStamp}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          <section className={viewMode === 'grid' ? 'hidden lg:sticky lg:top-24 lg:block' : 'block lg:sticky lg:top-24'}>
            <h2 className="sr-only">Map of nearby farms</h2>
            {loadError && (
              <div role="alert" className="mb-3 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800 dark:border-red-900/50 dark:bg-red-950 dark:text-red-200 lg:hidden">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700 dark:text-red-300" aria-hidden="true" />
                <div>
                  <p className="font-semibold">We couldn’t load nearby produce.</p>
                  <p className="mt-1 text-sm">Try again to reload the nearby listings.</p>
                  <button
                    type="button"
                    onClick={() => setRetryCount(count => count + 1)}
                    className="mt-3 min-h-11 rounded-lg px-3 font-semibold underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                  >
                    Try again
                  </button>
                </div>
              </div>
            )}
            {!loadError && loading && (
              <div role="status" className="mb-3 rounded-xl border border-border-subtle bg-surface p-4 text-sm text-foreground-secondary lg:hidden">
                Loading nearby produce on the map…
              </div>
            )}
            {!loadError && !loading && displayedProducts.length === 0 && (
              <div className="mb-3 rounded-xl border border-border-subtle bg-surface p-4 lg:hidden">
                <p className="font-semibold text-foreground">No produce to show on the map.</p>
                <p className="mt-1 text-sm text-foreground-secondary">Try another search or adjust your filters.</p>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className="mt-2 inline-flex min-h-11 items-center font-semibold text-primary-700 dark:text-primary-400 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                >
                  View list
                </button>
              </div>
            )}
            <MapExplorer
              products={displayedProducts}
              consumerLocation={latitude && longitude ? { lat: latitude, lon: longitude } : null}
            />
          </section>
        </div>
      </div>

      <ProductFilter 
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        filters={filters}
        setFilters={setFilters}
        onApply={() => setAppliedFilters(filters)}
        onReset={() => {
          setFilters(initialFilters);
          setAppliedFilters(initialFilters);
        }}
      />
    </div>
  );
}

export default function MarketplacePage() {
  return <MarketplaceContent />;
}