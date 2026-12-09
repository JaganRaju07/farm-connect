// frontend/src/app/orders/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getMyOrders, Order } from '@/lib/api/orders';
import { ShoppingBag, Calendar, ArrowRight, Loader2, AlertCircle } from 'lucide-react';
import Link from 'next/link';

export default function ConsumerOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : '';

  useEffect(() => {
    if (!token) {
      router.push('/login');
      return;
    }

    const fetchOrders = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await getMyOrders();
        if (!Array.isArray(data)) {
          setError('The order list response was incomplete. Try again.');
          return;
        }
        setOrders(data);
      } catch (err) {
        setError('We couldn’t retrieve the order list. Check your connection, then try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [token, router, retryCount]);

  if (loading) {
    return (
      <div className="container mx-auto max-w-4xl space-y-4 px-4 py-12" role="status" aria-label="Loading orders">
        <Loader2 className="w-8 h-8 animate-spin text-primary-600 mx-auto" aria-hidden="true" />
        {[1, 2, 3].map(index => <div key={index} className="card h-24 animate-pulse bg-surface" />)}
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold font-display text-foreground">My orders</h1>
        <Link 
          href="/marketplace" 
          className="inline-flex min-h-11 items-center gap-1 rounded px-1 text-sm font-semibold text-primary-700 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-primary-400"
        >
          Browse produce <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {error ? (
        <div role="alert" className="card flex flex-col items-start gap-4 p-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700 dark:text-red-400" aria-hidden="true" />
            <div>
              <p className="font-semibold text-foreground">We couldn’t load your orders.</p>
              <p className="mt-1 text-sm text-foreground-secondary">{error}</p>
            </div>
          </div>
          <button type="button" onClick={() => setRetryCount(count => count + 1)} className="btn-secondary min-h-11 px-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
            Try again
          </button>
        </div>
      ) : orders.length === 0 ? (
        <div className="card p-8 text-center sm:p-12">
          <ShoppingBag className="w-12 h-12 text-foreground-muted mx-auto mb-3" aria-hidden="true" />
          <p className="text-foreground font-semibold text-lg">No orders yet</p>
          <p className="text-foreground-secondary text-sm mt-1 mb-6">Your orders will appear here after checkout.</p>
          <Link href="/marketplace" className="inline-flex min-h-11 items-center rounded-lg bg-primary-700 px-6 font-semibold text-white hover:bg-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:bg-primary-400 dark:text-background dark:hover:bg-primary-300">
            Browse nearby produce
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map(order => (
            <div 
              key={order.id} 
              className="card flex flex-col gap-4 p-4 transition-colors sm:p-6 md:flex-row md:items-center md:justify-between"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="break-all font-bold text-foreground text-base">#{order.order_number}</span>
                  <span className={`inline-flex text-xs px-2.5 py-1 rounded-full font-semibold ${
                    order.order_status === 'pending'
                      ? 'bg-accent-100 text-accent-800'
                      : order.order_status === 'confirmed'
                      ? 'bg-primary-50 text-primary-700'
                      : order.order_status === 'delivered' || order.order_status === 'completed'
                      ? 'bg-primary-100 text-primary-700 dark:bg-primary-900 dark:text-primary-300'
                      : 'bg-surface-muted text-foreground-secondary'
                  }`}>
                    {order.order_status.replace('_', ' ')}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs text-foreground-secondary">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                    {new Date(order.created_at).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
                  </span>
                  <span>Farmer: <strong className="text-foreground font-semibold">{order.farmer_name}</strong></span>
                </div>
              </div>

              <div className="flex items-center justify-between md:justify-end gap-6 border-t md:border-t-0 pt-3 md:pt-0">
                <div className="text-left md:text-right">
                  <p className="text-xs text-foreground-secondary">Total</p>
                  <p className="text-base font-bold text-primary-700 dark:text-primary-400">₹{order.total_amount.toFixed(2)}</p>
                </div>
                <Link
                  href={`/orders/${order.id}`}
                  className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-control-boundary bg-surface px-4 text-sm font-semibold text-foreground hover:bg-surface-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                >
                  Track order
                  <ArrowRight className="w-4 h-4 text-foreground-muted" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}