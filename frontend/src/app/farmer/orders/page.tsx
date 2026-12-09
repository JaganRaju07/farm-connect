// frontend/src/app/farmer/orders/page.tsx
'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import { ShoppingBag, MapPin, Calendar, CheckCircle, Package, Truck, Award, XCircle, ChevronDown, Clock, AlertCircle } from 'lucide-react';
import Button from '@/components/ui/button';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { EmptyState } from '@/components/common/EmptyState';
import Link from 'next/link';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

const STATUS_TRANSITION_LABELS: Record<string, string> = {
  pending: 'Accept order',
  confirmed: 'Mark as packed',
  packed: 'Mark out for delivery',
  out_for_delivery: 'Mark as delivered',
  delivered: 'Record cash received'
};

const NEXT_STATUS: Record<string, string> = {
  pending: 'confirmed',
  confirmed: 'packed',
  packed: 'out_for_delivery',
  out_for_delivery: 'delivered',
  delivered: 'completed'
};

const getStatusConfig = (status: string) => {
  switch(status?.toLowerCase()) {
    case 'pending': return { icon: Clock, color: 'text-foreground', bg: 'bg-surface-muted', border: 'border-border-subtle' };
    case 'confirmed': return { icon: Package, color: 'text-foreground', bg: 'bg-surface-muted', border: 'border-border-subtle' };
    case 'packed': return { icon: Package, color: 'text-foreground', bg: 'bg-surface-muted', border: 'border-border-subtle' };
    case 'out_for_delivery': return { icon: Truck, color: 'text-foreground', bg: 'bg-surface-muted', border: 'border-border-subtle' };
    case 'delivered': 
    case 'completed': return { icon: CheckCircle, color: 'text-foreground', bg: 'bg-surface-muted', border: 'border-border-subtle' };
    case 'cancelled': return { icon: XCircle, color: 'text-red-700 dark:text-red-400', bg: 'bg-red-50 dark:bg-red-950', border: 'border-red-200 dark:border-red-900/50' };
    default: return { icon: Package, color: 'text-foreground-secondary', bg: 'bg-surface-muted', border: 'border-border-subtle' };
  }
};

export default function FarmerOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [apiError, setApiError] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : '';

  const fetchOrders = async () => {
    setLoading(true);
    setApiError(false);
    try {
      const res = await axios.get(`${API_BASE}/farmers/orders`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setOrders(res.data.data?.orders || []);
      setApiError(false);
    } catch (error: any) {
      console.error('Failed to fetch orders:', error.message);
      setApiError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchOrders();
    } else {
      setLoading(false);
      setApiError(true);
    }
  }, [token]);

  const handleUpdateStatus = async (orderId: number, currentStatus: string, nextStatus: string) => {
    setActionLoadingId(orderId);
    try {
      await axios.patch(`${API_BASE}/farmers/orders/${orderId}/status`, 
        { status: nextStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setOrders(prev => prev.map(order => 
        order.id === orderId 
          ? { 
              ...order, 
              order_status: nextStatus,
              [`${nextStatus}_at`]: new Date().toISOString()
            } 
          : order
      ));
    } catch (error: any) {
      alert(error.response?.data?.error?.message || 'Could not update the order. Check your connection and try again.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCancelOrder = async (orderId: number) => {
    if (!confirm('Are you sure you want to cancel this order?')) return;
    setActionLoadingId(orderId);
    try {
      await axios.patch(`${API_BASE}/farmers/orders/${orderId}/status`, 
        { status: 'cancelled' },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setOrders(prev => prev.map(order => 
        order.id === orderId 
          ? { ...order, order_status: 'cancelled', cancelled_at: new Date().toISOString() } 
          : order
      ));
    } catch (error: any) {
      alert(error.response?.data?.error?.message || 'Could not cancel the order. Check your connection and try again.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const filteredOrders = orders.filter(order => {
    if (filter === 'all') return true;
    if (filter === 'pending') return order.order_status === 'pending';
    if (filter === 'active') return ['confirmed', 'packed', 'out_for_delivery'].includes(order.order_status);
    if (filter === 'completed') return ['delivered', 'completed'].includes(order.order_status);
    if (filter === 'cancelled') return order.order_status === 'cancelled';
    return true;
  });

  const formatPrice = (price: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(price);

  return (
    <div className="space-y-8 pb-12 animate-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display text-foreground tracking-tight">Incoming orders</h1>
          <p className="text-sm text-foreground-secondary mt-1">Review buyer details and move each order through fulfillment.</p>
        </div>
        
        {/* Filters */}
        <div className="flex max-w-full overflow-x-auto gap-2 bg-surface-muted p-1.5 rounded-xl self-start scrollbar-hide" role="group" aria-label="Filter orders">
          {[
            { id: 'all', label: 'All orders' },
            { id: 'pending', label: 'Pending' },
            { id: 'active', label: 'Active' },
            { id: 'completed', label: 'Completed' },
            { id: 'cancelled', label: 'Cancelled' }
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              aria-pressed={filter === tab.id}
              className={`min-h-11 border border-control-boundary bg-surface px-4 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
                filter === tab.id
                  ? 'text-foreground shadow-sm'
                  : 'text-foreground-secondary hover:text-foreground hover:bg-surface-muted'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4" role="status" aria-label="Loading incoming orders">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-32 bg-surface-muted rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : apiError ? (
        <div role="alert" className="card mx-auto max-w-xl p-6 text-center sm:p-8">
          <AlertCircle className="mx-auto mb-4 h-10 w-10 text-red-700 dark:text-red-400" aria-hidden="true" />
          <p className="font-display text-lg font-bold text-foreground">We couldn’t load your orders.</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-foreground-secondary">
            {token ? 'Check your connection, then try loading the order list again.' : 'Sign in to view orders assigned to your farm.'}
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            {token ? (
              <Button type="button" onClick={fetchOrders} className="min-h-11 border border-control-boundary px-5 dark:bg-primary-950 dark:text-white dark:hover:bg-primary-900">Try again</Button>
            ) : (
              <Link href="/farmer/login" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-control-boundary bg-primary-700 px-5 font-semibold text-white hover:bg-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:bg-primary-950 dark:text-white dark:hover:bg-primary-900">Sign in</Link>
            )}
          </div>
        </div>
      ) : filteredOrders.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="w-10 h-10 text-foreground-muted" />}
          title={orders.length === 0 ? 'No incoming orders yet' : 'No orders match this filter'}
          description={orders.length === 0 ? 'Orders placed for your listings will appear here.' : 'Choose another status to see more of your orders.'}
          actionText={orders.length === 0 ? 'Review your listings' : 'Show all orders'}
          actionHref={orders.length === 0 ? '/farmer/products' : undefined}
          onAction={orders.length > 0 ? () => setFilter('all') : undefined}
        />
      ) : (
        <div className="space-y-4">
          {filteredOrders.map(order => {
              const isExpanded = expandedOrderId === order.id;
              let itemsList: any[] = [];
              try {
                itemsList = typeof order.items === 'string' ? JSON.parse(order.items) : order.items;
              } catch (e) {
                itemsList = [];
              }
              const status = order.order_status;
              const nextStat = NEXT_STATUS[status];
              const nextLabel = STATUS_TRANSITION_LABELS[status];
              const isActionLoading = actionLoadingId === order.id;
              const statusConf = getStatusConfig(status);
              const StatusIcon = statusConf.icon;

              return (
                <div
                  key={order.id} 
                  className="card overflow-hidden"
                >
                  {/* Order Summary */}
                  <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                    <button
                      type="button"
                      onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                      aria-expanded={isExpanded}
                      aria-controls={`order-details-${order.id}`}
                      aria-label={`${isExpanded ? 'Hide' : 'Show'} details for order ${order.order_number}`}
                      className="flex min-w-0 flex-1 items-start justify-between gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                    >
                      <div className="min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="break-all font-display text-lg font-bold text-foreground">{order.order_number}</span>
                          <span className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${statusConf.bg} ${statusConf.color} ${statusConf.border}`}>
                            <StatusIcon className="h-3.5 w-3.5" aria-hidden="true" />
                            <span className="capitalize">{status.replace('_', ' ')}</span>
                          </span>
                        </div>
                        <p className="truncate text-sm font-medium text-foreground-secondary">Buyer: {order.consumer_name}</p>
                        <p className="line-clamp-2 text-sm text-foreground">
                          {Array.isArray(itemsList) && itemsList.length > 0 ? itemsList.map((item: any) => item.name).join(', ') : 'Item details unavailable'}
                        </p>
                        <p className="text-xs font-semibold text-foreground-secondary">Cash on delivery</p>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground-muted">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                            {new Date(order.created_at).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
                          </span>
                          {order.delivery_city && (
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                              {order.delivery_city}
                              {typeof order.delivery_distance_km === 'number' && Number.isFinite(order.delivery_distance_km) && (
                                <> ({order.delivery_distance_km.toFixed(1)} km away)</>
                              )}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2 pt-1">
                        <span className="font-bold tabular-nums text-foreground">{formatPrice(order.total_amount)}</span>
                        <motion.span animate={{ rotate: isExpanded ? 180 : 0 }} transition={{ duration: prefersReducedMotion ? 0 : 0.2 }} className="text-foreground-muted">
                          <ChevronDown className="h-5 w-5" aria-hidden="true" />
                        </motion.span>
                      </div>
                    </button>
                    {nextStat && nextLabel && (
                      <Button
                        onClick={() => handleUpdateStatus(order.id, status, nextStat)}
                        disabled={isActionLoading}
                        variant="primary"
                        className="min-h-11 w-full shrink-0 border border-control-boundary sm:w-auto dark:bg-primary-950 dark:text-white dark:hover:bg-primary-900"
                      >
                        {status === 'pending' && <CheckCircle className="h-4 w-4" aria-hidden="true" />}
                        {status === 'confirmed' && <Package className="h-4 w-4" aria-hidden="true" />}
                        {status === 'packed' && <Truck className="h-4 w-4" aria-hidden="true" />}
                        {status === 'out_for_delivery' && <Award className="h-4 w-4" aria-hidden="true" />}
                        {nextLabel}
                      </Button>
                    )}
                  </div>

                  {/* Details (Collapsible) */}
                  <AnimatePresence initial={!prefersReducedMotion}>
                    {isExpanded && (
                      <motion.div 
                        initial={prefersReducedMotion ? false : { height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={prefersReducedMotion ? { height: 'auto', opacity: 1 } : { height: 0, opacity: 0 }}
                        transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
                        id={`order-details-${order.id}`}
                        className="overflow-hidden"
                      >
                        <div className="space-y-6 border-t border-border-subtle bg-surface-muted/40 px-4 pb-5 pt-4 sm:px-5 sm:pb-6">
                          
                          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                            {/* Customer Info */}
                            <div className="rounded-xl border border-border-subtle bg-surface p-4 sm:p-5">
                              <h4 className="mb-3 text-sm font-semibold text-foreground">Buyer and delivery</h4>
                              <p className="font-semibold text-foreground">{order.consumer_name}</p>
                              <p className="mt-1 text-sm text-foreground-secondary">{order.delivery_address}</p>
                              <p className="text-sm text-foreground-secondary">{order.delivery_city} - {order.delivery_pincode}</p>
                              {order.consumer_notes && (
                                <div className="mt-4 rounded-lg border border-border-subtle bg-surface-muted p-3 text-sm text-foreground">
                                  <strong>Buyer’s note:</strong> {order.consumer_notes}
                                </div>
                              )}
                            </div>

                            {/* Items Summaries */}
                            <div className="rounded-xl border border-border-subtle bg-surface p-4 sm:p-5">
                              <h4 className="mb-3 text-sm font-semibold text-foreground">Order items</h4>
                              <div className="max-h-40 divide-y divide-border-subtle overflow-y-auto pr-2 scrollbar-hide">
                                {Array.isArray(itemsList) && itemsList.map((item: any, idx: number) => (
                                  <div key={idx} className="flex min-w-0 justify-between gap-3 py-2 text-sm group">
                                    <div className="min-w-0">
                                      <p className="break-words font-semibold text-foreground">{item.name}</p>
                                      <p className="text-xs text-foreground-secondary">{item.quantity} {item.unit} × {formatPrice(item.price)}</p>
                                    </div>
                                    <p className="shrink-0 font-semibold text-foreground">{formatPrice(item.quantity * item.price)}</p>
                                  </div>
                                ))}
                                {(!Array.isArray(itemsList) || itemsList.length === 0) && (
                                  <p className="py-2 text-sm text-foreground-secondary">Item details unavailable.</p>
                                )}
                              </div>
                              <div className="mt-2 space-y-2 border-t border-border-subtle pt-3">
                                <div className="flex justify-between text-sm text-foreground-secondary">
                                  <span>Subtotal</span>
                                  <span>{formatPrice(order.subtotal)}</span>
                                </div>
                                <div className="flex justify-between text-sm text-foreground-secondary">
                                  <span>Delivery fee</span>
                                  <span>{formatPrice(order.delivery_fee)}</span>
                                </div>
                                <div className="flex justify-between border-t border-border-subtle pt-2 text-sm font-bold text-foreground">
                                  <span>Total to collect</span>
                                  <span>{formatPrice(order.total_amount)}</span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Actions and Status Machine */}
                          <div className="flex flex-col gap-4 border-t border-border-subtle pt-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="inline-flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-control-boundary bg-surface px-3 py-2">
                              <span className="text-sm font-semibold text-foreground">Cash on delivery</span>
                              <span className="text-sm text-foreground-secondary">
                                {order.payment_status ? `Payment status: ${order.payment_status}` : 'Payment status not available'}
                              </span>
                            </div>

                            <div className="flex flex-wrap gap-3">
                              {/* Cancel Button */}
                              {['pending', 'confirmed'].includes(status) && (
                                <button
                                  onClick={() => handleCancelOrder(order.id)}
                                  disabled={isActionLoading}
                                  className="btn-secondary min-h-11 border-control-boundary text-red-700 hover:text-red-800 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-red-300 dark:hover:bg-red-950 dark:hover:text-red-200"
                                >
                                  <XCircle className="w-4 h-4" aria-hidden="true" /> Cancel order
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
          })}
        </div>
      )}
    </div>
  );
}
