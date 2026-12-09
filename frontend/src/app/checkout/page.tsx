// frontend/src/app/checkout/page.tsx
'use client';

import { useState, FormEvent, useEffect, useRef } from 'react';
import ProtectedRoute from '@/components/common/ProtectedRoute';
import { useCart } from '@/context/cartcontext';
import { useGeolocation } from '@/hooks/useGeolocation';
import { useRouter } from 'next/navigation';
import { placeOrder } from '@/lib/api/orders';
import { MapPin, AlertCircle, ArrowLeft, CheckCircle2 } from 'lucide-react';
import Input from '@/components/ui/Input';
import Link from 'next/link';
import Button from '@/components/common/button';
import { useToast } from '@/context/ToastContext';

const DELIVERY_FEE = 30;

export default function CheckoutPage() {
  return (
    <ProtectedRoute allowedRoles={['consumer']} redirectTo="/login">
      <CheckoutContent />
    </ProtectedRoute>
  );
}

function CheckoutContent() {
  const { items, getSubtotal, clearCart } = useCart();
  const { latitude, longitude } = useGeolocation();
  const router = useRouter();
  const { success, error: toastError } = useToast();

  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isRedirecting, setIsRedirecting] = useState(false);

  const subtotal = getSubtotal();

  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const isSubmittingRef = useRef(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (loading || isSubmittingRef.current) return;

    if (!latitude || !longitude) {
      setError('Location required. Please enable location access.');
      return;
    }

    if (items.length === 0) {
      setError('Cart is empty.');
      return;
    }

    isSubmittingRef.current = true;
    setLoading(true);
    setError('');

    try {
      const orderItems = items.map(i => ({
        productId: i.product.id,
        quantity: i.quantity,
      }));

      const order = await placeOrder({
        items: orderItems,
        deliveryAddress: address,
        deliveryCity: city,
        deliveryPincode: pincode,
        consumerLat: latitude,
        consumerLon: longitude,
        consumerNotes: notes || undefined,
      });

      clearCart();
      success(`Order placed successfully! Confirmed total: ${formatPrice(Number(order.total_amount))}`);
      router.push(`/orders/${order.id}?placed=true`);
      // Intentionally NOT resetting loading/isSubmittingRef here.
      // We want the button to remain disabled and spinning while Next.js transitions routes.
    } catch (err: any) {
      const status = err.response?.status;
      const code = err.response?.data?.error?.code;
      if (status === 401) {
        setError('Your session has expired. Please sign in again.');
      } else if (code === 'INSUFFICIENT_STOCK') {
        setError(err.response?.data?.error?.message || 'Insufficient stock for one or more items.');
      } else {
        setError(err.response?.data?.error?.message || 'Failed to place order.');
      }
      isSubmittingRef.current = false;
      setLoading(false);
    }
  };

  useEffect(() => {
    if (items.length === 0) {
      setIsRedirecting(true);
      router.replace('/cart');
    }
  }, [items.length, router]);

  if (items.length === 0 || isRedirecting) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background font-sans pb-24 transition-colors duration-200">
      
      {/* ── Top Nav ── */}
      <div className="bg-surface border-b border-border-default sticky top-0 z-40 transition-colors">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center">
          <Link href="/cart" className="inline-flex min-h-11 items-center gap-2 rounded px-2 font-medium text-foreground-secondary transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
            <ArrowLeft className="w-4 h-4" />
            Back to cart
          </Link>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8 md:py-12 animate-enter">
        <div className="mb-10">
          <h1 className="text-3xl font-extrabold font-display text-foreground tracking-tight">Checkout</h1>
          <p className="text-foreground-secondary mt-2">Add your delivery details to place this order.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          
          {/* ── Form Section ── */}
          <div className="lg:col-span-2">
            <form onSubmit={handleSubmit} className="card space-y-8 p-6 md:p-8">
              
              <div className="border-b border-border-default pb-6 transition-colors">
                <h2 className="text-lg font-bold font-display text-foreground mb-6 flex items-center gap-2">
                  Delivery details
                </h2>
                
                {/* Location indicator */}
                <div className="bg-surface border border-control-boundary rounded-xl p-4 flex items-start gap-4 mb-6">
                  <div className="bg-surface p-2 rounded-lg shadow-sm border border-border-default">
                    <MapPin className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                  </div>
                  <div>
                    {latitude != null && longitude != null ? (
                      <>
                        <p className="font-semibold text-foreground">Delivery location available</p>
                        <p className="text-sm text-foreground-secondary mt-0.5">
                          {latitude.toFixed(4)}°N, {longitude.toFixed(4)}°E
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="font-semibold text-foreground">Delivery location needed</p>
                        <p className="text-sm text-foreground-secondary mt-0.5">Allow location access to place your order.</p>
                      </>
                    )}
                  </div>
                </div>

                <div className="space-y-6">
                  <div>
                    <label htmlFor="delivery-address" className="block text-sm font-medium text-foreground-secondary mb-1">Delivery Address *</label>
                    <textarea
                      id="delivery-address"
                      required
                      value={address}
                      onChange={e => setAddress(e.target.value)}
                      rows={3}
                      className="w-full min-h-11 px-4 py-2 bg-surface border rounded-lg text-foreground placeholder:text-foreground-muted transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-0 dark:focus:ring-offset-surface border-control-boundary focus:border-primary-500 focus:ring-primary-500 disabled:bg-surface-muted disabled:cursor-not-allowed resize-none"
                      placeholder="House/Flat, Street, Landmark..."
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-5">
                    <Input
                      label="City *"
                      type="text"
                      required
                      value={city}
                      onChange={e => setCity(e.target.value)}
                      placeholder="Bengaluru"
                      className="min-h-11"
                    />
                    <Input
                      label="Pincode *"
                      type="text"
                      required
                      value={pincode}
                      onChange={e => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="560001"
                      maxLength={6}
                      pattern="[0-9]{6}"
                      inputMode="numeric"
                      className="min-h-11"
                    />
                  </div>

                  <div>
                    <label htmlFor="delivery-notes" className="block text-sm font-medium text-foreground-secondary mb-1">
                      Special instructions (optional)
                    </label>
                    <textarea
                      id="delivery-notes"
                      value={notes}
                      onChange={e => setNotes(e.target.value)}
                      rows={2}
                      className="w-full min-h-11 px-4 py-2 bg-surface border rounded-lg text-foreground placeholder:text-foreground-muted transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-0 dark:focus:ring-offset-surface border-control-boundary focus:border-primary-500 focus:ring-primary-500 disabled:bg-surface-muted disabled:cursor-not-allowed resize-none"
                      placeholder="Any requests for the farmer (e.g. ring bell upon arrival)..."
                    />
                  </div>
                </div>
              </div>

              {error && (
                <div role="alert" className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800/50 rounded-xl p-4 flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 mt-0.5" aria-hidden="true" />
                  <p className="text-sm text-red-800 dark:text-red-300 font-medium">{error}</p>
                </div>
              )}

              <Button
                type="submit"
                disabled={loading}
                isLoading={loading}
                loadingText="Placing Order..."
                variant="primary"
                fullWidth
                size="lg"
                className="h-14 text-lg"
              >
                <CheckCircle2 className="w-5 h-5" />
                Place order (cash on delivery)
              </Button>
            </form>
          </div>

          {/* ── Order Summary Section ── */}
          <div className="lg:col-span-1">
            <div className="card p-6 sticky top-24 bg-surface border-border-default transition-colors">
              <h2 className="text-lg font-bold font-display text-foreground mb-6 flex items-center gap-2">
                Order summary
              </h2>

              <div className="space-y-4 mb-6 max-h-64 overflow-y-auto pr-2 scrollbar-hide">
                {items.map(({ product, quantity }) => (
                  <div key={product.id} className="group flex min-w-0 justify-between gap-3 text-sm">
                    <div className="min-w-0 pr-2">
                      <p className="break-words font-semibold text-foreground">{product.name}</p>
                      <p className="text-foreground-muted text-xs mt-0.5">Qty: {quantity}</p>
                    </div>
                    <span className="shrink-0 font-bold text-foreground">
                      {formatPrice(product.price * quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-border-default pt-6 space-y-4 transition-colors">
                <div className="flex justify-between text-sm text-foreground-secondary font-medium">
                  <span>Subtotal</span>
                  <span className="text-foreground font-semibold">{formatPrice(subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm text-foreground-secondary font-medium">
                  <span>Platform and delivery</span>
                  <span className="text-foreground font-semibold">{formatPrice(DELIVERY_FEE)}</span>
                </div>
                
                <div className="flex justify-between items-center pt-4 border-t border-border-default transition-colors">
                  <span className="text-base font-bold text-foreground">Total to pay</span>
                  <span className="text-2xl font-black text-primary-700 dark:text-primary-400">{formatPrice(subtotal + DELIVERY_FEE)}</span>
                </div>
              </div>

              <div className="mt-8 bg-accent-50 dark:bg-accent-50 border border-accent-200 dark:border-accent-200 rounded-xl p-4">
                <div>
                  <p className="text-sm font-bold text-primary-700 dark:text-accent-700">Cash on delivery</p>
                  <p className="text-sm text-foreground-secondary mt-0.5 leading-relaxed">
                    You only pay when your order arrives. No online payment required today.
                  </p>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
