// frontend/src/app/orders/[id]/page.tsx
'use client';

import { useState, useEffect, Suspense, useCallback } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { getOrderById, Order } from '@/lib/api/orders';
import OrderTimeline from '@/components/order/OrderTimeline';
import OrderCrate from '@/components/order/OrderCrate';
import { CheckCircle, Loader2, Phone, RefreshCw, Package, MapPin, Store, ArrowLeft, Copy } from 'lucide-react';
import Button from '@/components/ui/button';
import Link from 'next/link';
import { useToast } from '@/context/ToastContext';
import ReviewForm from '@/components/reviews/ReviewForm';

function OrderTrackingContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const orderId = params.id as string;
  const justPlaced = searchParams.get('placed') === 'true';

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [apiError, setApiError] = useState(false);
  const { success } = useToast();

  const fetchOrder = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getOrderById(orderId);
      setOrder(data);
      setApiError(false);
    } catch (e: any) {
      if (e.response?.status === 404) {
        setApiError(true);
      } else {
        setError('We couldn’t load this order. Check your connection, then try again.');
      }
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background px-4 py-10" role="status" aria-label="Loading order details">
        <div className="mx-auto max-w-4xl space-y-6">
          <div className="card h-36 animate-pulse bg-surface" />
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="card h-72 animate-pulse bg-surface" />
            <div className="card h-72 animate-pulse bg-surface" />
          </div>
        </div>
      </div>
    );
  }

  if (apiError) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="card max-w-md w-full p-8 text-center sm:p-12">
          <Package className="w-12 h-12 text-foreground-muted mx-auto mb-4" aria-hidden="true" />
          <p className="text-xl font-bold text-foreground mb-2">We couldn’t find this order.</p>
          <p className="text-foreground-secondary mb-8">Check the order link, or return to your order history.</p>
          <Link href="/consumer/orders" className="btn-secondary min-h-11 w-full justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">Back to orders</Link>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div role="alert" className="card max-w-md w-full p-8 text-center sm:p-12">
          <Package className="w-12 h-12 text-foreground-muted mx-auto mb-4" aria-hidden="true" />
          <p className="text-xl font-bold text-foreground mb-2">{error || 'We couldn’t find this order.'}</p>
          <p className="text-foreground-secondary mb-8">Try again, or return to your order history.</p>
          <div className="flex flex-col gap-3">
            <Button onClick={fetchOrder} variant="primary" className="min-h-11 w-full justify-center">Try again</Button>
            <Link href="/consumer/orders" className="btn-secondary min-h-11 w-full justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">Back to orders</Link>
          </div>
        </div>
      </div>
    );
  }

  let items: any[] = [];
  try {
    items = (typeof order.items === 'string' ? JSON.parse(order.items) : order.items) as Array<{
      productId: number;
      name: string;
      quantity: number;
      unit: string;
      price: number;
    }>;
  } catch (e) {
    items = [];
  }

  const formatPrice = (price: string | number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(parseFloat(price as string));

  const handleCopy = () => {
    if (order?.order_number) {
      navigator.clipboard.writeText(order.order_number);
      success('Order number copied!');
    }
  };

  return (
    <div className="min-h-screen bg-background font-sans pb-24">
      
      {/* ── Top Nav ── */}
      <div className="bg-surface border-b border-border-default sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center">
          <Link href="/consumer/orders" className="inline-flex min-h-11 items-center gap-2 rounded font-medium text-foreground-secondary transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
            <ArrowLeft className="w-4 h-4" />
            Back to orders
          </Link>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8 md:py-12">
        
        {/* Success banner */}
        {justPlaced && (
          <div className="bg-primary-50 dark:bg-primary-900/30 border border-primary-200 dark:border-primary-800 rounded-2xl p-5 mb-8 flex items-start gap-4">
            <div className="bg-surface p-2 rounded-full">
              <CheckCircle className="w-8 h-8 text-primary-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-foreground mb-1">
                Order placed successfully
              </h2>
              <p className="text-foreground-secondary font-medium text-sm md:text-base">
                Order <span className="font-bold">{order.order_number}</span> is waiting for farmer confirmation.
              </p>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="card p-6 md:p-8 mb-8">
          <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-6 mb-6">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="min-w-0 break-words text-3xl font-extrabold tracking-tight text-foreground">Order {order.order_number}</h1>
                <button 
                  onClick={handleCopy}
                  className="flex h-11 w-11 items-center justify-center rounded-lg border border-control-boundary bg-surface text-foreground-muted transition-colors hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                  aria-label="Copy order number"
                >
                  <Copy className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
              <p className="text-foreground-secondary font-medium mt-1">
                Placed on {new Date(order.created_at).toLocaleDateString('en-IN', { dateStyle: 'long', timeStyle: 'short' })}
              </p>
            </div>
            <div className="text-left md:text-right bg-surface-muted p-4 rounded-xl">
              <p className="text-sm font-semibold text-foreground-secondary mb-1">Total amount</p>
              <p className="text-3xl font-black text-primary-700 dark:text-primary-400">
                {formatPrice(order.total_amount)}
              </p>
              <p className="mt-2 inline-block rounded bg-accent-100 px-2 py-1 text-xs font-bold text-accent-800 dark:bg-accent-300 dark:text-accent-950">Cash on delivery</p>
            </div>
          </div>

          <OrderCrate status={order.order_status} orderNumber={order.order_number} itemCount={items.length > 0 ? items.length : undefined} />

          <div className="border-t border-border-subtle pt-6 flex flex-col sm:flex-row sm:justify-between gap-6">
            <div className="flex gap-4 items-start">
              <div className="w-12 h-12 rounded-full bg-primary-50 border border-primary-100 flex items-center justify-center shrink-0">
                <Store className="w-5 h-5 text-primary-700" />
              </div>
              <div>
                <p className="mb-0.5 text-xs font-bold text-foreground-muted">Sold by</p>
                <p className="text-lg font-bold text-foreground">{order.farmer_name}</p>
                <a
                  href={`tel:${order.farmer_phone}`}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded font-medium text-primary-600 transition-colors hover:text-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-primary-400 dark:hover:text-primary-300"
                >
                  <Phone className="w-4 h-4" />
                  {order.farmer_phone}
                </a>
              </div>
            </div>
            <button
              onClick={fetchOrder}
              className="btn-secondary min-h-11 self-start px-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 sm:self-center"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh status
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Timeline */}
          <div className="lg:col-span-3">
            <div className="card p-6 md:p-8">
              <h2 className="mb-8 text-xl font-bold tracking-tight text-foreground">Delivery status</h2>
              <OrderTimeline
                status={order.order_status}
                timestamps={{
                  created_at: order.created_at,
                  confirmed_at: order.confirmed_at,
                  packed_at: order.packed_at,
                  out_for_delivery_at: order.out_for_delivery_at,
                  delivered_at: order.delivered_at,
                  completed_at: order.completed_at,
                }}
              />
            </div>
          </div>

          {/* Items & Delivery Details */}
          <div className="lg:col-span-2 space-y-8">
            
            <div className="card p-6">
              <h2 className="mb-6 text-lg font-bold tracking-tight text-foreground">Delivery address</h2>
              <div className="flex gap-3 text-sm font-medium text-foreground-secondary">
                <MapPin className="w-5 h-5 shrink-0 text-foreground-muted" />
                <div>
                  <p className="font-bold text-foreground">{order.consumer_name}</p>
                  <p className="mt-1">{order.delivery_address}</p>
                  <p>{order.delivery_city} - {order.delivery_pincode}</p>
                  <p className="text-primary-600 mt-2 font-bold">{order.delivery_distance_km.toFixed(1)} km from farm</p>
                </div>
              </div>
            </div>

            <div className="card p-6">
              <h2 className="mb-6 text-lg font-bold tracking-tight text-foreground">Order items</h2>
              <div className="divide-y divide-border-subtle">
                {items.map((item, idx) => (
                  <div key={idx} className="flex min-w-0 justify-between gap-3 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="break-words font-bold text-foreground">{item.name}</p>
                      <p className="mt-0.5 text-xs font-medium text-foreground-muted">
                        {item.quantity} {item.unit} × {formatPrice(item.price)}
                      </p>
                    </div>
                    <p className="shrink-0 font-bold text-foreground">{formatPrice(item.quantity * item.price)}</p>
                  </div>
                ))}
                {items.length === 0 && (
                  <div className="py-4">
                    <p className="text-sm text-foreground-secondary">Item details are unavailable for this order.</p>
                    <Link href="/consumer/orders" className="mt-2 inline-flex min-h-11 items-center font-semibold text-primary-600 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-primary-400">
                      Back to order history
                    </Link>
                  </div>
                )}
              </div>

              <div className="mt-2 space-y-3 border-t border-border-subtle pt-4">
                <div className="flex justify-between text-sm font-medium text-foreground-secondary">
                  <span>Subtotal</span>
                  <span className="text-foreground">{formatPrice(order.subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm font-medium text-foreground-secondary">
                  <span>Delivery fee</span>
                  <span className="text-foreground">{formatPrice(order.delivery_fee)}</span>
                </div>
                <div className="flex justify-between border-t border-border-subtle pt-4 text-base font-bold text-foreground">
                  <span>Total</span>
                  <span className="text-primary-700">{formatPrice(order.total_amount)}</span>
                </div>
              </div>
            </div>
            
            {/* Review Prompt for Completed Orders */}
            {['delivered', 'completed'].includes(order.order_status) && (
              <div className="card p-6 mt-8">
                <h2 className="mb-2 text-lg font-bold tracking-tight text-foreground">Review your order</h2>
                <p className="mb-4 text-sm text-foreground-secondary">How was your experience with these items?</p>
                {/* For simplicity, we'll allow reviewing the first item in the order */}
                {items.length > 0 && (
                  <ReviewForm 
                    productId={items[0].productId} 
                    orderId={order.id} 
                    onSubmitted={() => fetchOrder()} 
                  />
                )}
              </div>
            )}
            
          </div>
        </div>

      </div>
    </div>
  );
}

export default function OrderTrackingPage() {
  return (
    <Suspense fallback={<div role="status" aria-label="Loading order details" className="flex min-h-screen items-center justify-center p-8"><Loader2 className="h-8 w-8 animate-spin text-primary-600" aria-hidden="true" /></div>}>
      <OrderTrackingContent />
    </Suspense>
  );
}
