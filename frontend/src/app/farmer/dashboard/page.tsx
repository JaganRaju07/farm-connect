'use client';

import { useState, useEffect, useRef } from 'react';
import { Package, ShoppingBag, ArrowRight, Clock, CheckCircle, PackageCheck, AlertCircle } from 'lucide-react';
import axios from 'axios';
import Link from 'next/link';
import ProtectedRoute from '@/components/common/ProtectedRoute';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import Skeleton from '@/components/ui/Skeleton';
import Button from '@/components/ui/button';
import Badge from '@/components/ui/Badge';
import { EmptyState } from '@/components/common/EmptyState';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

interface RecentOrder {
  id: string | number;
  order_number: string;
  consumer_name: string;
  total_amount: number;
  order_status: string;
}

interface DashboardStats {
  activeProducts: number;
  pendingOrders: number;
  totalEarnings: number;
  lowStockCount: number;
  recentOrders: RecentOrder[];
}

function FarmerDashboardContent() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [activeProductsAvailable, setActiveProductsAvailable] = useState(false);
  const retryFetchRef = useRef<(() => void) | null>(null);
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : '';

  useEffect(() => {
    let active = true;
    const fetchDashboard = async () => {
      setLoading(true);
      setLoadError(false);
      try {
        // Fallback-friendly fetch for routes that might not exist yet
        const fetchSafe = async (url: string) => {
          try {
            const res = await axios.get(url, { headers: { Authorization: `Bearer ${token}` } });
            return res.data?.data;
          } catch (e: any) {
            console.warn(`Safe fetch failed for ${url}:`, e.message);
            return null;
          }
        };

        const [dashboardData, lowStockData] = await Promise.all([
          fetchSafe(`${API_BASE}/farmers/dashboard`),
          fetchSafe(`${API_BASE}/farmers/products/low-stock`)
        ]);

        if (!dashboardData || !Array.isArray(dashboardData.recentOrders)) {
          if (active) {
            setStats(null);
            setActiveProductsAvailable(false);
            setLoadError(true);
          }
          return;
        }

        const overview = dashboardData?.overview || {};
        const recentOrders = dashboardData.recentOrders;

        if (active) {
          setStats({
            activeProducts: Number(overview.active_products) || 0,
            pendingOrders: Number(overview.pending_count) || 0,
            totalEarnings: Number(overview.total_earnings) || 0,
            lowStockCount: lowStockData?.count || 0,
            recentOrders: recentOrders,
          });
          setActiveProductsAvailable(
            overview.active_products !== undefined &&
            overview.active_products !== null &&
            overview.active_products !== '' &&
            Number.isFinite(Number(overview.active_products))
          );
        }
      } catch (error) {
        console.error('Dashboard load error:', error);
        if (active) {
          setStats(null);
          setActiveProductsAvailable(false);
          setLoadError(true);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    retryFetchRef.current = () => {
      if (token) void fetchDashboard();
    };

    if (token) {
      fetchDashboard();
    } else {
      setLoading(false);
      setLoadError(true);
    }
    return () => {
      active = false;
    };
  }, [token]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6" role="status" aria-label="Loading farmer dashboard">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="card h-40 p-6 lg:col-span-2"><Skeleton className="h-5 w-36" /><Skeleton className="mt-6 h-16 w-full" /></div>
          <div className="card h-40 p-6"><Skeleton className="h-5 w-32" /><Skeleton className="mt-6 h-11 w-full" /></div>
        </div>
      </div>
    );
  }

  if (loadError || !stats) {
    return (
      <div className="mx-auto max-w-xl py-12">
        <div role="alert" className="card p-6 text-center sm:p-8">
          <AlertCircle className="mx-auto mb-4 h-10 w-10 text-red-700 dark:text-red-400" aria-hidden="true" />
          <h1 className="font-display text-xl font-bold text-foreground">We couldn’t load your dashboard.</h1>
          <p className="mt-2 text-sm text-foreground-secondary">
            {token ? 'Check your connection, then try loading the farmer overview again.' : 'Sign in to view the farmer dashboard.'}
          </p>
          {token ? (
            <Button type="button" onClick={() => retryFetchRef.current?.()} className="mt-6 min-h-11 border border-control-boundary px-5 dark:bg-primary-950 dark:text-white dark:hover:bg-primary-900">
              Try again
            </Button>
          ) : (
            <Link href="/farmer/login" className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl border border-control-boundary bg-primary-700 px-5 font-semibold text-white hover:bg-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:bg-primary-950 dark:text-white dark:hover:bg-primary-900">
              Sign in
            </Link>
          )}
        </div>
      </div>
    );
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  const getStatusConfig = (status: string) => {
    switch(status?.toLowerCase()) {
      case 'pending': return { icon: Clock, variant: 'warning' as const };
      case 'confirmed': return { icon: CheckCircle, variant: 'info' as const };
      case 'delivered': 
      case 'completed': return { icon: PackageCheck, variant: 'success' as const };
      default: return { icon: Clock, variant: 'default' as const };
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">Incoming orders</h1>
        <p className="mt-1 text-sm text-foreground-secondary">Review recent orders and keep your listings up to date.</p>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="card overflow-hidden lg:col-span-2" aria-labelledby="recent-orders-title">
          <div className="flex items-center justify-between gap-3 border-b border-border-default bg-surface p-4 sm:p-6">
            <h2 id="recent-orders-title" className="font-display text-lg font-semibold text-foreground">Recent orders</h2>
            <Link href="/farmer/orders" className="inline-flex min-h-11 items-center gap-1 rounded px-2 text-sm font-semibold text-primary-700 hover:text-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-primary-400">
              All orders <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          {stats.recentOrders.length === 0 ? (
            <EmptyState
              className="border-0 shadow-none rounded-none py-12"
              icon={<ShoppingBag className="h-10 w-10 text-foreground-muted" />}
              title="No incoming orders yet"
              description="Orders placed for your listings will appear here."
              actionText="Review your listings"
              actionHref="/farmer/products"
            />
          ) : (
            <ul className="divide-y divide-border-default">
              {stats.recentOrders.map(order => {
                const statusConf = getStatusConfig(order.order_status);
                const StatusIcon = statusConf.icon;
                return (
                  <li key={order.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-foreground">{order.order_number}</p>
                      <p className="mt-1 truncate text-sm text-foreground-secondary">{order.consumer_name}</p>
                      <Badge variant={statusConf.variant} className="mt-2 inline-flex items-center gap-1.5 capitalize">
                        <StatusIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        {order.order_status.replace('_', ' ')}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <span className="break-words font-semibold tabular-nums text-foreground">{formatCurrency(order.total_amount)}</span>
                      <Link href="/farmer/orders" aria-label={`Manage order ${order.order_number}`} className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-control-boundary bg-surface text-foreground-secondary hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card flex flex-col p-5 sm:p-6" aria-labelledby="inventory-title">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface-muted text-foreground">
            <Package className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 id="inventory-title" className="mt-4 font-display text-lg font-semibold text-foreground">Your listings</h2>
          <div className="mt-3">
            <p className="text-sm text-foreground-secondary">Active listings</p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
              {activeProductsAvailable ? stats.activeProducts : '—'}
            </p>
          </div>
          <p className="mt-2 flex-1 text-sm leading-relaxed text-foreground-secondary">Update product details, prices, stock and availability.</p>
          <Link href="/farmer/products" className="mt-5 inline-flex min-h-11 items-center justify-center rounded-lg border border-control-boundary bg-surface px-4 font-semibold text-foreground hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
            Manage listings
          </Link>
        </section>
      </div>
    </div>
  );
}

export default function FarmerDashboard() {
  return (
    <ProtectedRoute allowedRoles={['farmer']}>
      <ErrorBoundary>
        <FarmerDashboardContent />
      </ErrorBoundary>
    </ProtectedRoute>
  );
}
