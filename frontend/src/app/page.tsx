'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useLocation } from '@/context/LocationContext';
import { Loader2, Sprout } from 'lucide-react';
import ThemeToggle from '@/components/layout/ThemeToggle';
import { getButtonClasses } from '@/components/ui/button';
import HeroNarrative from '@/components/home/HeroNarrative';
import FeaturedFarmersEditorial from '@/components/home/FeaturedFarmersEditorial';

export default function HomePage() {
  const { isAuthenticated, role, isLoading } = useAuth();
  const { latitude, longitude, loading: locLoading } = useLocation();

  const [featuredFarmers, setFeaturedFarmers] = useState<any[]>([]);
  const [isLoadingFarmers, setIsLoadingFarmers] = useState(true);
  const [userTaluk, setUserTaluk] = useState('');
  const [closestDistance, setClosestDistance] = useState<number | null>(null);

  useEffect(() => {
    if (locLoading) return;

    const fetchFarmers = async () => {
      if (!latitude || !longitude) {
        setIsLoadingFarmers(false);
        return;
      }

      const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
      try {
        const queryParams = `?latitude=${latitude}&longitude=${longitude}`;
        const res = await axios.get(`${API}/farmers/nearby${queryParams}`);

        if (res.data?.success && res.data?.data?.farmers && res.data.data.farmers.length > 0) {
          const farmers = res.data.data.farmers;
          setFeaturedFarmers(farmers);
          if (farmers[0]?.city) {
            setUserTaluk(farmers[0].city);
          }
          if (typeof farmers[0]?.distance_km === 'number') {
            setClosestDistance(farmers[0].distance_km);
          }
        }
      } catch (err) {
        console.warn('Using default local farmers:', err);
      } finally {
        setIsLoadingFarmers(false);
      }
    };

    fetchFarmers();
  }, [latitude, longitude, locLoading]);

  if (isLoading) {
    return (
      <div
        className="flex min-h-screen items-center justify-center bg-background"
        role="status"
        aria-label="Loading Farm Connect"
      >
        <Loader2 className="h-10 w-10 animate-spin text-primary-700 dark:text-primary-400" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background font-sans text-foreground transition-colors">
      <nav
        className="sticky top-0 z-50 border-b border-border-default bg-background/95 px-4 py-2 backdrop-blur-md sm:px-6"
        aria-label="Main navigation"
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            aria-label="Farm Connect home"
          >
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border-default bg-surface-muted">
              <Sprout className="h-5 w-5 text-primary-700 dark:text-primary-400" aria-hidden="true" />
            </span>
            <span className="font-display text-base font-bold tracking-tight sm:text-lg">Farm Connect</span>
          </Link>

          <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-1 sm:gap-2">
            <Link
              href="/marketplace"
              className="hidden min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-foreground-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 sm:inline-flex"
            >
              Marketplace
            </Link>
            <Link
              href="/farmers"
              className="hidden min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-foreground-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 md:inline-flex"
            >
              Farmers
            </Link>

            <ThemeToggle />

            {isAuthenticated ? (
              <Link
                href={role === 'farmer' ? '/farmer/dashboard' : role === 'admin' ? '/admin/dashboard' : '/marketplace'}
                className={getButtonClasses('primary', 'sm', false, 'min-h-11 px-3 text-xs sm:text-sm')}
              >
                Go to {role === 'farmer' ? 'Dashboard' : role === 'admin' ? 'Dashboard' : 'Marketplace'}
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex min-h-11 items-center rounded-lg px-2 text-xs font-semibold text-foreground-secondary transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 sm:px-3 sm:text-sm"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className={getButtonClasses('primary', 'sm', false, 'min-h-11 px-3 text-xs sm:text-sm')}
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      <main>
        <HeroNarrative userTaluk={userTaluk} closestDistance={closestDistance} />
        <FeaturedFarmersEditorial farmers={featuredFarmers} isLoading={isLoadingFarmers} />
      </main>
    </div>
  );
}
