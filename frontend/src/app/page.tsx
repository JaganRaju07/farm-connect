'use client';

import { useEffect, useState } from 'react';
import axios from 'axios';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowDownRight,
  ArrowRight,
  Check,
  Leaf,
  MapPin,
  Sprout,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useLocation } from '@/context/LocationContext';
import ThemeToggle from '@/components/layout/ThemeToggle';

interface NearbyFarmer {
  id: string | number;
  name: string;
  city?: string;
  distance_km?: number;
}

const categories = [
  {
    name: 'Greens & vegetables',
    detail: 'Everyday goodness, picked close by',
    image: '/images/products/fresh_coriander_hq.jpg',
    alt: 'A bunch of fresh coriander',
  },
  {
    name: 'Seasonal fruit',
    detail: 'Follow the season, taste the difference',
    image: '/images/products/alphonso_mangoes_hq.jpg',
    alt: 'Fresh seasonal mangoes',
  },
  {
    name: 'Pantry favourites',
    detail: 'Thoughtful staples from local makers',
    image: '/images/products/wild_honey_hq.jpg',
    alt: 'A jar of wild honey',
  },
];

export default function HomePage() {
  const { isAuthenticated, role, isLoading } = useAuth();
  const { latitude, longitude, loading: locationLoading } = useLocation();
  const [farmers, setFarmers] = useState<NearbyFarmer[]>([]);
  const [farmerLoading, setFarmerLoading] = useState(true);
  const [locationName, setLocationName] = useState('');

  useEffect(() => {
    if (locationLoading) return;

    const fetchNearbyFarmers = async () => {
      if (latitude == null || longitude == null) {
        setFarmerLoading(false);
        return;
      }

      const api = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

      try {
        const response = await axios.get(`${api}/farmers/nearby`, {
          params: { latitude, longitude },
        });
        const nearbyFarmers = response.data?.data?.farmers;

        if (response.data?.success && Array.isArray(nearbyFarmers)) {
          setFarmers(nearbyFarmers);
          setLocationName(nearbyFarmers[0]?.city || '');
        }
      } catch (error) {
        console.warn('Could not load nearby farmers:', error);
      } finally {
        setFarmerLoading(false);
      }
    };

    fetchNearbyFarmers();
  }, [latitude, longitude, locationLoading]);

  if (isLoading) {
    return (
      <div
        className="flex min-h-screen items-center justify-center bg-[#f7f6f1] dark:bg-[#101b17]"
        role="status"
        aria-label="Loading Farm Connect"
      >
        <Sprout className="h-8 w-8 animate-pulse text-emerald-800 dark:text-emerald-300" />
      </div>
    );
  }

  const dashboardHref =
    role === 'farmer' ? '/farmer/dashboard' : role === 'admin' ? '/admin/dashboard' : '/marketplace';

  return (
    <main className="overflow-hidden bg-[#f7f6f1] text-[#1d2b22] dark:bg-[#101b17] dark:text-[#f3f2e9]">
      <header className="relative z-10 border-b border-[#e6e3d8] bg-[#f7f6f1]/95 dark:border-white/10 dark:bg-[#101b17]/95">
        <nav
          className="mx-auto flex min-h-[76px] max-w-7xl items-center justify-between gap-5 px-5 sm:px-8 lg:px-12"
          aria-label="Main navigation"
        >
          <Link href="/" className="flex items-center gap-2.5" aria-label="Farm Connect home">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1f4933] text-[#e8f0d7] dark:bg-[#d5e6bd] dark:text-[#1c3425]">
              <Sprout className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight sm:text-xl">
              farm<span className="text-[#748d54] dark:text-[#b5ce8b]">connect</span>
            </span>
          </Link>

          <div className="hidden items-center gap-8 text-sm font-medium text-[#576258] dark:text-[#bdc8bc] md:flex">
            <Link className="transition-colors hover:text-[#1f4933] dark:hover:text-white" href="/marketplace">
              Shop local
            </Link>
            <Link className="transition-colors hover:text-[#1f4933] dark:hover:text-white" href="/farmers">
              Meet the farmers
            </Link>
            <Link className="transition-colors hover:text-[#1f4933] dark:hover:text-white" href="/farmer/register">
              Grow with us
            </Link>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            {isAuthenticated ? (
              <Link
                href={dashboardHref}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#1f4933] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#173a28] dark:bg-[#d5e6bd] dark:text-[#1c3425] dark:hover:bg-[#c5dba4]"
              >
                My account <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden min-h-11 items-center px-2 text-sm font-semibold text-[#405045] hover:text-[#1f4933] dark:text-[#d4ddd1] dark:hover:text-white sm:inline-flex"
                >
                  Sign in
                </Link>
                <Link
                  href="/marketplace"
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#1f4933] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#173a28] dark:bg-[#d5e6bd] dark:text-[#1c3425] dark:hover:bg-[#c5dba4]"
                >
                  Start shopping <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </>
            )}
          </div>
        </nav>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-14 pt-12 sm:px-8 sm:pb-20 sm:pt-16 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14 lg:px-12 lg:pb-24 lg:pt-20">
        <div className="max-w-2xl">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[#d6ddc9] bg-[#edf0e5] px-3.5 py-2 text-xs font-semibold tracking-wide text-[#36553b] dark:border-[#52664c] dark:bg-[#1d2a20] dark:text-[#d4e3bf]">
            <span className="h-2 w-2 rounded-full bg-[#779d58]" aria-hidden="true" />
            GOOD FOOD, GROWN A LITTLE CLOSER
          </div>

          <h1 className="max-w-[12ch] font-display text-[clamp(3.2rem,7.2vw,6.4rem)] font-semibold leading-[0.98] tracking-[-0.065em]">
            A better kind
            <br />
            of <span className="font-normal italic text-[#708b50] dark:text-[#b5ce8b]">groceries.</span>
          </h1>
          <p className="mt-7 max-w-lg text-base leading-7 text-[#59645a] dark:text-[#c0c9bd] sm:text-lg sm:leading-8">
            Meet the people who grow your food. Find fresh, local harvests and bring a little more
            care to what lands on your table.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/marketplace"
              className="inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-[#1f4933] px-6 py-3.5 text-sm font-semibold text-white transition-transform hover:-translate-y-0.5 hover:bg-[#173a28] dark:bg-[#d5e6bd] dark:text-[#1c3425] dark:hover:bg-[#c5dba4]"
            >
              Explore the marketplace <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/farmers"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[#cbd1c4] px-6 py-3.5 text-sm font-semibold text-[#35463a] transition-colors hover:bg-white dark:border-white/20 dark:text-[#e3e8df] dark:hover:bg-white/5"
            >
              Get to know your farmers
            </Link>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-[#e3e0d5] pt-6 text-sm text-[#5b665b] dark:border-white/10 dark:text-[#c0c9bd]">
            <span className="inline-flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#718a51]" aria-hidden="true" />
              {locationName ? `Around ${locationName}` : 'Rooted in your community'}
            </span>
            <span className="inline-flex items-center gap-2">
              <Check className="h-4 w-4 text-[#718a51]" aria-hidden="true" />
              Direct from local growers
            </span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[610px] lg:ml-auto">
          <div className="absolute -left-5 -top-5 h-28 w-28 rounded-full bg-[#e5e9d8] dark:bg-[#293b29] sm:-left-7 sm:-top-7 sm:h-36 sm:w-36" />
          <div className="absolute -bottom-5 -right-3 h-24 w-24 rounded-full border border-[#c8d0b8] dark:border-[#57664a] sm:-bottom-7 sm:-right-5 sm:h-32 sm:w-32" />
          <div className="relative aspect-[1.02/1] overflow-hidden rounded-[2rem] bg-[#d6d4c7] shadow-[0_30px_70px_-38px_rgba(27,48,31,0.42)] sm:rounded-[2.4rem]">
            <Image
              src="/images/products/organic_carrots_hq.jpg"
              alt="Freshly harvested carrots and greens on a farmhouse table"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 48vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#10190f]/65 via-transparent to-transparent" />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 text-white sm:p-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/75">From nearby fields</p>
                <p className="mt-2 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
                  Fresh has a place.
                </p>
              </div>
              <Link
                href="/marketplace"
                aria-label="Browse fresh local produce"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#f3f1e8] text-[#203c2a] transition-transform hover:scale-105"
              >
                <ArrowDownRight className="h-5 w-5" aria-hidden="true" />
              </Link>
            </div>
          </div>
          <div className="absolute -left-2 top-7 rounded-2xl border border-white/70 bg-[#f7f6f1]/95 px-4 py-3 shadow-lg backdrop-blur dark:border-white/10 dark:bg-[#17231b]/95 sm:-left-8 sm:top-10">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e7eddb] text-[#547543] dark:bg-[#2a3a29] dark:text-[#c3d89f]">
                <Leaf className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-bold text-[#273b2b] dark:text-[#f3f2e9]">Grown with care</p>
                <p className="mt-0.5 text-[11px] text-[#687267] dark:text-[#bdc8bc]">Know where it comes from</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-[#e5e2d7] bg-[#efeee6] dark:border-white/10 dark:bg-[#16221a]">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-9 sm:px-8 md:grid-cols-[1.1fr_2fr] md:items-center lg:px-12">
          <p className="font-display text-xl font-semibold leading-snug tracking-tight sm:text-2xl">
            A shorter journey from soil to supper.
          </p>
          <div className="grid gap-5 sm:grid-cols-3">
            {[
              ['01', 'Meet your grower', 'Know the people behind your food.'],
              ['02', 'Choose what is fresh', 'Browse harvests from farms nearby.'],
              ['03', 'Bring it home', 'Order directly through Farm Connect.'],
            ].map(([number, title, detail]) => (
              <div key={number} className="flex gap-3 border-t border-[#d8d8ca] pt-4 dark:border-white/15 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                <span className="font-mono text-[11px] text-[#7a8d5c]">{number}</span>
                <div>
                  <h2 className="text-sm font-bold">{title}</h2>
                  <p className="mt-1 text-xs leading-5 text-[#657064] dark:text-[#bdc8bc]">{detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
        <div className="mb-8 flex flex-col gap-4 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#718a51] dark:text-[#b5ce8b]">
              A good place to start
            </p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
              Follow what&apos;s in season.
            </h2>
          </div>
          <Link
            href="/marketplace"
            className="inline-flex min-h-11 items-center gap-2 self-start text-sm font-semibold text-[#385a3c] hover:gap-3 dark:text-[#c8dda7] sm:self-auto"
          >
            Browse all produce <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category, index) => (
            <Link
              key={category.name}
              href="/marketplace"
              className={`group relative min-h-[310px] overflow-hidden rounded-[1.7rem] bg-[#dad8cd] sm:min-h-[350px] ${
                index === 1 ? 'lg:translate-y-6' : ''
              }`}
            >
              <Image
                src={category.image}
                alt={category.alt}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#142017]/85 via-[#142017]/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6 text-white sm:p-7">
                <div>
                  <h3 className="font-display text-2xl font-semibold tracking-tight">{category.name}</h3>
                  <p className="mt-2 text-sm text-white/80">{category.detail}</p>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/50 transition-colors group-hover:bg-white group-hover:text-[#203c2a]">
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-[#1d3928] py-16 text-[#f4f1e7] dark:bg-[#19291e] sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-end lg:px-12">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c5d69f]">Your local food community</p>
            <h2 className="mt-4 max-w-xl font-display text-3xl font-semibold leading-tight tracking-[-0.045em] sm:text-5xl">
              The best part of the market is knowing who grew it.
            </h2>
          </div>
          <div className="lg:pl-12">
            <p className="max-w-xl text-sm leading-7 text-[#d3dbcf] sm:text-base">
              Farm Connect brings independent growers and nearby households together. Browse local
              farms, learn their stories, and make your next shop a little more connected.
            </p>
            <Link
              href="/farmers"
              className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#e5edcf] px-5 text-sm font-semibold text-[#203a29] transition-colors hover:bg-white"
            >
              Meet the growers <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#718a51] dark:text-[#b5ce8b]">
              Around your neighbourhood
            </p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
              Farms worth knowing.
            </h2>
          </div>
          <Link
            href="/farmers"
            className="inline-flex min-h-11 items-center gap-2 self-start text-sm font-semibold text-[#385a3c] hover:gap-3 dark:text-[#c8dda7] sm:self-auto"
          >
            All local farms <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {farmerLoading ? (
          <div className="grid gap-4 md:grid-cols-3" aria-label="Loading nearby farms">
            {[0, 1, 2].map((item) => (
              <div key={item} className="h-48 animate-pulse rounded-3xl bg-[#e9e7dd] dark:bg-white/10" />
            ))}
          </div>
        ) : farmers.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-3">
            {farmers.slice(0, 3).map((farmer) => (
              <Link
                key={farmer.id}
                href={`/farmers/${farmer.id}`}
                className="group rounded-3xl border border-[#e3e1d7] bg-white/70 p-6 transition-all hover:-translate-y-1 hover:border-[#a9b79a] hover:shadow-lg dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-[#758d65]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#e8eddf] text-[#547543] dark:bg-[#293a2b] dark:text-[#c3d89f]">
                  <Sprout className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="mt-5 flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-xl font-semibold tracking-tight">{farmer.name}</h3>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-[#687267] dark:text-[#bdc8bc]">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      {farmer.city || 'Local farm'}
                    </p>
                  </div>
                  <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-[#708b50] transition-transform group-hover:translate-x-1 dark:text-[#b5ce8b]" aria-hidden="true" />
                </div>
                {typeof farmer.distance_km === 'number' && (
                  <p className="mt-5 border-t border-[#e9e7dd] pt-4 text-xs font-medium text-[#687267] dark:border-white/10 dark:text-[#bdc8bc]">
                    {farmer.distance_km.toFixed(1)} km from you
                  </p>
                )}
              </Link>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-start justify-between gap-5 rounded-3xl border border-[#e3e1d7] bg-white/60 p-6 sm:flex-row sm:items-center sm:p-8 dark:border-white/10 dark:bg-white/[0.03]">
            <div>
              <h3 className="font-display text-xl font-semibold">Your next favourite farm is out there.</h3>
              <p className="mt-2 max-w-xl text-sm leading-6 text-[#687267] dark:text-[#bdc8bc]">
                Explore the grower community and see what is being cultivated around you.
              </p>
            </div>
            <Link
              href="/farmers"
              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-[#cbd1c4] px-5 text-sm font-semibold hover:bg-white dark:border-white/20 dark:hover:bg-white/5"
            >
              Explore farms <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        )}
      </section>

      <section className="px-5 pb-16 sm:px-8 sm:pb-20 lg:px-12">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 rounded-[2rem] bg-[#e9eddf] px-6 py-9 dark:bg-[#1d2b20] sm:flex-row sm:items-center sm:justify-between sm:px-10 sm:py-11 lg:px-14">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#718a51] dark:text-[#b5ce8b]">
              For farmers and growers
            </p>
            <h2 className="mt-3 max-w-2xl font-display text-2xl font-semibold tracking-[-0.035em] sm:text-3xl">
              Your harvest deserves a direct connection.
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-[#59645a] dark:text-[#c0c9bd]">
              Create your farm store and connect with people looking for fresh food nearby.
            </p>
          </div>
          <Link
            href="/farmer/register"
            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-[#1f4933] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#173a28] dark:bg-[#d5e6bd] dark:text-[#1c3425] dark:hover:bg-[#c5dba4]"
          >
            Join Farm Connect <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-[#e5e2d7] dark:border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-8 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12">
          <Link href="/" className="font-display text-base font-bold tracking-tight">
            farm<span className="text-[#748d54] dark:text-[#b5ce8b]">connect</span>
          </Link>
          <p className="text-xs text-[#687267] dark:text-[#bdc8bc]">
            A closer connection between local farms and your table.
          </p>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-[#576258] dark:text-[#c0c9bd]">
            <Link href="/marketplace" className="hover:text-[#1f4933] dark:hover:text-white">Marketplace</Link>
            <Link href="/farmers" className="hover:text-[#1f4933] dark:hover:text-white">Farmers</Link>
            <Link href="/farmer/login" className="hover:text-[#1f4933] dark:hover:text-white">Farmer sign in</Link>
            <Link href="/login" className="hover:text-[#1f4933] dark:hover:text-white">Consumer sign in</Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
