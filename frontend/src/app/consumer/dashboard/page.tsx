'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import axios from 'axios';
import { useAuth } from '@/context/AuthContext';
import ProtectedRoute from '@/components/common/ProtectedRoute';
import { ShoppingBag, Clock, CheckCircle, MapPin, Package, ArrowRight, Store, Star, User, AlertCircle } from 'lucide-react';

import Badge from '@/components/ui/Badge';
import { EmptyState } from '@/components/common/EmptyState';
import Skeleton from '@/components/ui/Skeleton';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

interface ConsumerDashboardData {
  stats?: {
    total_orders?: number;
    active_orders?: number;
    completed_orders?: number;
    total_spent?: number;
  };
  recentOrders?: any[];
  favouriteFarmers?: any[];
}

function ConsumerDashboardContent() {
  const { user } = useAuth();
  const [data, setData] = useState<ConsumerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [responseError, setResponseError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(false);
    setResponseError(false);
    axios.get(`${API}/consumer/dashboard`)
      .then(res => {
        if (!active) return;
        if (!res.data.data || typeof res.data.data !== 'object' || Array.isArray(res.data.data)) {
          setResponseError(true);
          setLoadError(true);
          return;
        }
        setData(res.data.data);
      })
      .catch(error => {
        console.error('Failed to load consumer dashboard:', error);
        if (active) setLoadError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retryCount]);

  const formatCurrency = (amount: number | string) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(typeof amount === 'string' ? parseFloat(amount) : amount);
  };

  const getStatusConfig = (status: string) => {
    switch(status?.toLowerCase()) {
      case 'pending': return { icon: Clock, variant: 'warning' as const };
      case 'confirmed': return { icon: CheckCircle, variant: 'info' as const };
      case 'delivered': 
      case 'completed': return { icon: CheckCircle, variant: 'success' as const };
      case 'out_for_delivery': return { icon: MapPin, variant: 'warning' as const };
      default: return { icon: Package, variant: 'default' as const };
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto space-y-8 py-10 px-4" role="status" aria-label="Loading dashboard">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="card h-32 flex flex-col justify-between p-6">
              <div className="flex justify-between items-start">
                <Skeleton className="w-10 h-10 rounded-lg" />
              </div>
              <Skeleton className="h-6 w-16 mt-4" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (loadError || !data) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4 py-12">
        <div role="alert" className="card w-full max-w-md p-8 text-center">
          <AlertCircle className="mx-auto mb-4 h-10 w-10 text-red-700 dark:text-red-400" aria-hidden="true" />
          <h1 className="text-xl font-bold text-foreground">We couldn’t load your dashboard.</h1>
          <p className="mt-2 text-sm text-foreground-secondary">
            {responseError ? 'The dashboard response was incomplete. Try again.' : 'Check your connection, then try again.'}
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button type="button" onClick={() => setRetryCount(count => count + 1)} className="btn-secondary min-h-11 px-4">
              Try again
            </button>
            <Link href="/marketplace" className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary-700 px-4 font-semibold text-white hover:bg-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:bg-primary-400 dark:text-background dark:hover:bg-primary-300">
              Browse nearby produce
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const stats = data?.stats;

  return (
    <div className="min-h-screen bg-background pt-10 pb-20 font-sans transition-colors duration-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        
        <div className="flex flex-col gap-4 border-b border-border-subtle pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-extrabold font-display tracking-tight text-foreground">
              {user?.name ? `Welcome back, ${user.name.split(' ')[0]}` : 'Your activity'}
            </h1>
            <p className="mt-2 text-foreground-secondary">Recent orders and account activity.</p>
          </div>
          <Link href="/marketplace" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary-700 px-5 font-semibold text-white hover:bg-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:bg-primary-400 dark:text-background dark:hover:bg-primary-300">
              <ShoppingBag className="h-5 w-5" aria-hidden="true" />
              Browse nearby produce
            </Link>
        </div>

        {/* ── Metrics Row ── */}
        <div>
          <h2 className="text-xl font-bold text-foreground mb-4 tracking-tight">Your activity</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            
            <div className="card p-6 flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div className="rounded-xl border border-primary-100 bg-primary-50 p-3 transition-colors dark:border-primary-800 dark:bg-primary-900/30">
                  <Package className="h-6 w-6 text-primary-700 dark:text-primary-400" aria-hidden="true" />
                </div>
              </div>
              <div className="mt-6">
                <p className="text-sm font-semibold text-foreground-secondary mb-1">Total orders</p>
                <p className="text-3xl font-black text-foreground tracking-tight">{stats?.total_orders ?? '—'}</p>
              </div>
            </div>

            <div className="card p-6 flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div className="rounded-xl border border-accent-100 bg-accent-50 p-3 transition-colors dark:border-accent-800 dark:bg-accent-900/30">
                  <Clock className="h-6 w-6 text-accent-700 dark:text-accent-400" aria-hidden="true" />
                </div>
              </div>
              <div className="mt-6">
                <p className="text-sm font-semibold text-foreground-secondary mb-1">Active orders</p>
                <p className="text-3xl font-black text-foreground tracking-tight">{stats?.active_orders ?? '—'}</p>
              </div>
            </div>

            <div className="card p-6 flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div className="p-3 bg-primary-50 dark:bg-primary-900/30 rounded-xl border border-primary-100 dark:border-primary-800 transition-colors">
                  <CheckCircle className="w-6 h-6 text-primary-700 dark:text-primary-400" />
                </div>
              </div>
              <div className="mt-6">
                <p className="text-sm font-semibold text-foreground-secondary mb-1">Completed orders</p>
                <p className="text-3xl font-black text-foreground tracking-tight">{stats?.completed_orders ?? '—'}</p>
              </div>
            </div>

            <div className="card p-6 flex flex-col justify-between">
              <div className="flex items-start justify-between">
                <div className="p-3 bg-primary-50 dark:bg-primary-900/30 rounded-xl border border-primary-100 dark:border-primary-800 transition-colors">
                  <ShoppingBag className="w-6 h-6 text-primary-700 dark:text-primary-400" />
                </div>
              </div>
              <div className="mt-6">
                <p className="text-sm font-semibold text-foreground-secondary mb-1">Total spent</p>
                <p className="text-3xl font-black text-primary-700 dark:text-primary-400 tracking-tight">{stats?.total_spent === undefined ? '—' : formatCurrency(stats.total_spent)}</p>
              </div>
            </div>

          </div>
        </div>

        {/* ── Main Content Grid ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Recent Orders */}
          <div className="lg:col-span-2">
            <div className="card overflow-hidden h-full flex flex-col">
              <div className="p-6 border-b border-border-default flex items-center justify-between bg-surface transition-colors">
                <h2 className="text-lg font-bold text-foreground tracking-tight">Recent orders</h2>
                <Link href="/consumer/orders" className="min-h-11 text-sm font-semibold text-primary-700 dark:text-primary-400 hover:text-primary-800 dark:hover:text-primary-300 flex items-center gap-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded px-1 -mr-1">
                  View all <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="p-6 flex-1 bg-surface-muted/30 transition-colors">
                {data.recentOrders === undefined ? (
                  <EmptyState
                    title="Recent orders are unavailable"
                    description="This dashboard did not include recent order details."
                    icon={<ShoppingBag className="w-12 h-12 text-foreground-muted" />}
                    actionText="Open order history"
                    actionHref="/consumer/orders"
                    className="shadow-none border-0 py-12 bg-transparent"
                  />
                ) : data.recentOrders.length === 0 ? (
                  <EmptyState 
                    title="No orders yet" 
                    description="Your recent purchases will appear here after checkout." 
                    icon={<ShoppingBag className="w-12 h-12 text-foreground-muted" />} 
                    actionText="Browse nearby produce"
                    actionHref="/marketplace"
                    className="shadow-none border-0 py-12 bg-transparent" 
                  />
                ) : (
                  <div className="space-y-4">
                    {data.recentOrders.map((order: any) => {
                      const statusConf = getStatusConfig(order.order_status);
                      const StatusIcon = statusConf.icon;
                      return (
                        <Link key={order.id} href={`/orders/${order.id}`}
                          className="flex min-h-11 flex-col sm:flex-row sm:items-center justify-between p-4 bg-surface border border-border-default rounded-xl hover:border-primary-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 transition-colors group sm:p-5">
                          <div>
                            <div className="mb-1 flex flex-wrap items-center gap-3">
                              <p className="break-all font-bold text-foreground text-lg group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                                {order.order_number}
                              </p>
                              <Badge variant={statusConf.variant} className="capitalize gap-1">
                                <StatusIcon className="w-3.5 h-3.5" />
                                {order.order_status.replace('_', ' ')}
                              </Badge>
                            </div>
                            <p className="text-sm font-medium text-foreground-secondary flex items-center gap-1.5 mt-1.5">
                              <Store className="w-4 h-4 text-foreground-muted" />
                              {order.farmer_name}
                            </p>
                          </div>
                          <div className="mt-4 sm:mt-0 sm:text-right">
                            <span className="text-lg font-black text-foreground">{formatCurrency(order.total_amount)}</span>
                            <div className="text-xs font-semibold text-primary-700 dark:text-primary-400 mt-1 flex items-center justify-end gap-1">
                              View details <ArrowRight className="w-3 h-3" />
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Favourite Farmers */}
          <div className="lg:col-span-1">
            <div className="card h-full flex flex-col mb-8">
              <div className="p-6 border-b border-border-default bg-surface transition-colors">
                <h2 className="text-lg font-bold text-foreground tracking-tight">Favourite farmers</h2>
                <p className="text-sm text-foreground-secondary mt-1">Farms you frequently buy from</p>
              </div>

              <div className="p-6 flex-1 bg-surface-muted/30 transition-colors">
                {data.favouriteFarmers === undefined ? (
                  <div className="text-center py-10">
                    <Star className="w-10 h-10 text-foreground-muted mx-auto mb-3" aria-hidden="true" />
                    <p className="text-sm text-foreground-secondary">Favourite farmer details are unavailable.</p>
                    <Link href="/marketplace" className="mt-4 inline-flex min-h-11 items-center rounded px-1 font-semibold text-primary-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-primary-400">
                      Browse nearby produce
                    </Link>
                  </div>
                ) : data.favouriteFarmers.length === 0 ? (
                  <div className="text-center py-10">
                    <Star className="w-10 h-10 text-foreground-muted mx-auto mb-3" />
                    <p className="text-sm text-foreground-secondary">No favourite farmers to show yet.</p>
                    <Link href="/marketplace" className="mt-4 inline-flex min-h-11 items-center rounded px-1 font-semibold text-primary-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-primary-400">
                      Browse nearby produce
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {data.favouriteFarmers.map((farmer: any) => (
                      <Link key={farmer.id} href={`/farmers/${farmer.id}`}
                        className="flex items-center gap-4 p-4 bg-surface border border-border-default rounded-xl hover:border-primary-500 transition-all group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
                        <div className="w-12 h-12 rounded-full bg-primary-50 dark:bg-primary-900/30 border border-primary-100 dark:border-primary-800 flex items-center justify-center font-bold text-primary-700 dark:text-primary-400 shrink-0 transition-colors">
                          {farmer.name[0]}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-foreground truncate group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">{farmer.name}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs font-medium text-foreground-secondary truncate flex items-center gap-1">
                              <MapPin className="w-3 h-3" /> {farmer.city}
                            </span>
                          </div>
                        </div>
                        <div className="text-xs font-bold bg-surface-elevated text-foreground-secondary px-2 py-1 rounded shrink-0 border border-border-default transition-colors">
                          {farmer.order_count} orders
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="card flex flex-col">
              <div className="p-6 border-b border-border-default bg-surface transition-colors">
                <h2 className="text-lg font-bold text-foreground tracking-tight">Quick actions</h2>
              </div>
              <div className="p-4 flex-1 bg-surface-muted/30 space-y-2 transition-colors">
                <Link href="/marketplace" className="flex items-center gap-3 p-3 bg-surface rounded-lg border border-border-default hover:border-primary-500 hover:text-primary-600 dark:hover:text-primary-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
                  <div className="p-2 bg-primary-50 dark:bg-primary-900/30 rounded-md text-primary-600 dark:text-primary-400"><ShoppingBag className="w-5 h-5" /></div>
                  <span className="font-semibold text-foreground">Browse marketplace</span>
                </Link>
                <Link href="/consumer/orders" className="flex items-center gap-3 p-3 bg-surface rounded-lg border border-border-default hover:border-primary-500 hover:text-primary-600 dark:hover:text-primary-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
                  <div className="p-2 bg-surface-elevated rounded-md text-foreground-secondary border border-border-default"><Package className="w-5 h-5" /></div>
                  <span className="font-semibold text-foreground">View all orders</span>
                </Link>
                <Link href="/profile" className="flex items-center gap-3 p-3 bg-surface rounded-lg border border-border-default hover:border-primary-500 hover:text-primary-600 dark:hover:text-primary-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
                  <div className="p-2 bg-surface-elevated rounded-md text-foreground-secondary border border-border-default"><User className="w-5 h-5" /></div>
                  <span className="font-semibold text-foreground">Manage profile</span>
                </Link>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

export default function ConsumerDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={['consumer']} redirectTo="/login">
      <ConsumerDashboardContent />
    </ProtectedRoute>
  );
}
