'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import axios from 'axios';
import ProtectedRoute from '@/components/common/ProtectedRoute';
import { useToast } from '@/context/ToastContext';
import { Package, XCircle, ChevronRight, Loader2, Clock, CheckCircle, MapPin, Store, AlertCircle } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

const TABS = [
  { key: 'all', label: 'All orders' },
  { key: 'active', label: 'Active' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' }
];

function ConsumerOrdersContent() {
  const { error: showError, success } = useToast();
  const [activeTab, setActiveTab] = useState('all');
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState<number | null>(null);
  const [apiError, setApiError] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [responseError, setResponseError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    setApiError(false);
    setResponseError(false);
    try {
      const params = activeTab !== 'all' ? `?status=${activeTab}` : '';
      const res = await axios.get(`${API}/consumer/orders${params}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }
      });
      const responseOrders = res.data.data?.orders;
      if (!Array.isArray(responseOrders)) {
        setResponseError(true);
        setLoadError(true);
        return;
      }
      setOrders(responseOrders);
    } catch (error: any) {
      if (error.response?.status === 404) {
        setApiError(true);
      }
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [activeTab, retryCount]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleCancel = async (orderId: number) => {
    if (!confirm('Cancel this order? Stock will be restored.')) return;
    setCancelling(orderId);
    try {
      await axios.patch(`${API}/consumer/orders/${orderId}/cancel`, {
        reason: 'Cancelled by consumer'
      });
      success('Order cancelled. Stock restored.');
      fetchOrders();
    } catch (err: any) {
      showError(err.response?.data?.error?.message || 'Cannot cancel this order');
    } finally {
      setCancelling(null);
    }
  };

  const formatCurrency = (amount: number | string) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(typeof amount === 'string' ? parseFloat(amount) : amount);
  };

  const getStatusConfig = (status: string) => {
    switch(status?.toLowerCase()) {
      case 'pending': return { icon: Clock, color: 'text-accent-800 dark:text-accent-500', bg: 'bg-accent-100', border: 'border-accent-200' };
      case 'confirmed': return { icon: CheckCircle, color: 'text-primary-700', bg: 'bg-primary-50', border: 'border-primary-200' };
      case 'delivered': 
      case 'completed': return { icon: CheckCircle, color: 'text-primary-700', bg: 'bg-primary-50', border: 'border-primary-200' };
      case 'out_for_delivery': return { icon: MapPin, color: 'text-primary-700', bg: 'bg-primary-50', border: 'border-primary-200' };
      case 'cancelled': return { icon: XCircle, color: 'text-red-700 dark:text-red-200', bg: 'bg-red-50 dark:bg-red-950', border: 'border-red-200 dark:border-red-900/50' };
      default: return { icon: Package, color: 'text-foreground-secondary', bg: 'bg-surface-muted', border: 'border-border-subtle' };
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24 pt-10 font-sans">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold font-display text-foreground tracking-tight">Your orders</h1>
          <p className="text-foreground-secondary mt-1">Track deliveries and review past orders.</p>
        </div>
        
        {/* ── Tabs ── */}
        <div className="flex max-w-full overflow-x-auto gap-2 bg-surface p-1 rounded-xl mb-8 w-fit scrollbar-hide border border-control-boundary" role="group" aria-label="Filter orders">
          {TABS.map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              aria-pressed={activeTab === tab.key}
              className={`min-h-11 px-4 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
                activeTab === tab.key
                  ? 'bg-primary-700 text-white dark:bg-primary-400 dark:text-background'
                  : 'text-foreground-secondary hover:text-foreground hover:bg-surface-muted'
              }`}>
              {tab.label}
            </button>
          ))}
        </div>

        {/* ── Orders List ── */}
        {loading ? (
          <div role="status" aria-label="Loading your orders" className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="card h-32 animate-pulse" />
            ))}
          </div>
        ) : loadError ? (
          <div role="alert" className="card flex flex-col items-start gap-4 p-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700 dark:text-red-400" aria-hidden="true" />
              <div>
                <p className="font-semibold text-foreground">
                  {apiError ? 'Your order history is unavailable.' : 'We couldn’t load your orders.'}
                </p>
                <p className="mt-1 text-sm text-foreground-secondary">
                  {apiError
                    ? 'The order list could not be retrieved. Try again, or browse nearby produce.'
                    : responseError
                    ? 'The response did not include order details. Try again.'
                    : 'Check your connection, then try again.'}
                </p>
              </div>
            </div>
            <button type="button" onClick={() => setRetryCount(count => count + 1)} className="btn-secondary min-h-11 px-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
              Try again
            </button>
          </div>
        ) : orders.length === 0 ? (
          <EmptyState
            icon={<Package className="w-10 h-10 text-foreground-muted" />}
            title={activeTab === 'all' ? 'No orders yet' : `No ${activeTab} orders`}
            description="Your orders will appear here after checkout."
            actionText="Browse nearby produce"
            actionHref="/marketplace"
          />
        ) : (
          <div className="space-y-5">
            {orders.map((order: any) => {
              const statusConf = getStatusConfig(order.order_status);
              const StatusIcon = statusConf.icon;
              
              return (
                <div key={order.id} className="card p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between group transition-colors sm:p-6">
                  
                  <div className="mb-4 sm:mb-0">
                    <div className="mb-2 flex flex-wrap items-center gap-3">
                      <p className="break-all font-bold text-foreground text-lg group-hover:text-primary-700 dark:group-hover:text-primary-400 transition-colors">
                        {order.order_number}
                      </p>
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold border ${statusConf.bg} ${statusConf.color} ${statusConf.border}`}>
                        <StatusIcon className="w-3.5 h-3.5" />
                        <span className="capitalize">{order.order_status.replace('_', ' ')}</span>
                      </span>
                    </div>
                    
                    <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground-secondary">
                      <span>{new Date(order.created_at).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</span>
                      <span className="w-1 h-1 rounded-full bg-border-default" />
                      <span className="flex items-center gap-1 text-foreground">
                        <Store className="w-3.5 h-3.5 text-foreground-muted" aria-hidden="true" />
                        {order.farmer_name}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:flex-col sm:items-end gap-3 sm:gap-2">
                    <p className="font-black text-xl text-primary-700 dark:text-primary-400">{formatCurrency(order.total_amount)}</p>
                    
                    <div className="flex items-center gap-3">
                      {order.order_status === 'pending' && (
                        <button
                          onClick={() => handleCancel(order.id)}
                          disabled={cancelling === order.id}
                          className="flex min-h-11 items-center gap-1.5 rounded-lg border border-control-boundary bg-surface px-3 text-sm font-bold text-red-700 hover:bg-surface-muted dark:text-red-400 transition-colors disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
                          {cancelling === order.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
                          Cancel
                        </button>
                      )}
                      <Link href={`/orders/${order.id}`}
                        className="flex min-h-11 items-center gap-1.5 rounded-lg border border-control-boundary bg-surface px-4 text-sm font-bold text-foreground hover:bg-surface-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
                        Track order <ChevronRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ConsumerOrdersPage() {
  return (
    <ProtectedRoute allowedRoles={['consumer']} redirectTo="/login">
      <ConsumerOrdersContent />
    </ProtectedRoute>
  );
}
