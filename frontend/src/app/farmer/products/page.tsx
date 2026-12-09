// frontend/src/app/farmer/products/page.tsx
'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Edit2, Trash2, Eye, EyeOff, Package, AlertCircle, Loader2 } from 'lucide-react';
import ProductFormModal from '@/components/farmer/ProductFormModal';
import { EmptyState } from '@/components/common/EmptyState';
import Button from '@/components/ui/button';
import FreshnessSnapshot from '@/components/product/FreshnessSnapshot';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

export default function FarmerProductsPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editProduct, setEditProduct] = useState<any>(null);
  const [apiError, setApiError] = useState(false);
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState('');
  
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : '';

  const fetchProducts = async () => {
    setLoading(true);
    setApiError(false);
    try {
      const res = await axios.get(`${API_BASE}/farmers/products`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProducts(res.data.data?.products || []);
      setApiError(false);
    } catch (error: any) {
      console.error('Failed to fetch products:', error.message);
      setApiError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchProducts();
    } else {
      setLoading(false);
      setApiError(true);
    }
  }, [token]);

  const handleToggleActive = async (productId: number, currentStatus: boolean) => {
    setTogglingId(productId);
    setActionError('');
    try {
      await axios.put(`${API_BASE}/farmers/products/${productId}`,
        { is_active: !currentStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setProducts(prev => prev.map(p =>
        p.id === productId ? { ...p, is_active: !currentStatus } : p
      ));
    } catch (error) {
      console.error('Toggle status failed:', error);
      setActionError('Could not update listing availability. Try that action again.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (productId: number, name: string) => {
    if (!confirm(`Remove "${name}" from your listing?`)) return;
    setActionError('');
    try {
      await axios.delete(`${API_BASE}/farmers/products/${productId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProducts(prev => prev.filter(p => p.id !== productId));
    } catch (error) {
      console.error('Delete product failed:', error);
      setActionError('Could not remove this listing. Check your connection and try again.');
    }
  };

  const formatPrice = (price: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(price);

  return (
    <div className="space-y-8 pb-12 animate-enter">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display text-foreground tracking-tight">Your listings</h1>
          <p className="text-sm text-foreground-secondary mt-1">Manage produce, prices, stock and availability.</p>
        </div>
        <Button
          onClick={() => { setEditProduct(null); setShowModal(true); }}
          className="min-h-11 shrink-0 border border-control-boundary dark:bg-primary-950 dark:text-white dark:hover:bg-primary-900"
          icon={<Plus className="w-5 h-5" />}
        >
          Add Product
        </Button>
      </div>

      {loading ? (
        <div className="space-y-3" role="status" aria-label="Loading listings">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-20 bg-surface-muted rounded-xl animate-pulse" />
          ))}
        </div>
      ) : apiError ? (
        <div role="alert" className="card mx-auto max-w-xl p-6 text-center sm:p-8">
          <AlertCircle className="mx-auto mb-4 h-10 w-10 text-red-700 dark:text-red-400" aria-hidden="true" />
          <p className="font-display text-lg font-bold text-foreground">We couldn’t load your listings.</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-foreground-secondary">
            {token ? 'Check your connection, then try loading the product list again.' : 'Sign in to manage products listed by your farm.'}
          </p>
          {token ? (
            <Button type="button" onClick={fetchProducts} className="mt-6 min-h-11 border border-control-boundary px-5 dark:bg-primary-950 dark:text-white dark:hover:bg-primary-900">Try again</Button>
          ) : (
            <Link href="/farmer/login" className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl border border-control-boundary bg-primary-700 px-5 font-semibold text-white hover:bg-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:bg-primary-950 dark:text-white dark:hover:bg-primary-900">Sign in</Link>
          )}
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          icon={<Package className="w-10 h-10 text-foreground-muted" />}
          title="No listings yet"
          description="Add a product to make it available to nearby buyers."
          actionText="Add your first product"
          onAction={() => { setEditProduct(null); setShowModal(true); }}
        />
      ) : (
        <div className="space-y-3">
          {actionError && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950 dark:text-red-200">
              {actionError}
            </p>
          )}
          <div className="space-y-3 md:hidden">
            {products.map(product => (
              <article key={product.id} className="card space-y-4 p-4">
                <div className="flex min-w-0 items-start gap-3">
                  {product.image_url ? (
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-border-subtle">
                      <Image src={product.image_url} alt={product.name} fill sizes="56px" className="object-cover" />
                    </div>
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface-muted text-foreground-muted">
                      <Package className="h-5 w-5" aria-hidden="true" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-semibold text-foreground">{product.name}</h2>
                    <p className="mt-1 text-sm text-foreground-secondary">{formatPrice(product.price)} / {product.unit}</p>
                    <p className="mt-1 text-sm text-foreground-secondary">{product.stock_available} {product.unit} in stock</p>
                    <p className="mt-1 text-sm font-medium text-foreground">
                      {product.is_active ? (product.stock_available > 0 ? 'Available' : 'Out of stock') : 'Hidden'}
                    </p>
                  </div>
                </div>
                <FreshnessSnapshot harvestDate={product.harvestDate ?? product.harvest_date} />
                <div className="flex flex-wrap gap-2 border-t border-border-subtle pt-3">
                  <button type="button" onClick={() => handleToggleActive(product.id, product.is_active)} disabled={togglingId === product.id} aria-label={product.is_active ? `Hide ${product.name}` : `Show ${product.name}`} className="inline-flex h-11 min-w-11 items-center justify-center rounded-lg border border-control-boundary bg-surface px-3 text-foreground-secondary hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:opacity-50">
                    {togglingId === product.id ? <Loader2 className="h-4 w-4 animate-spin" /> : product.is_active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </button>
                  <button type="button" onClick={() => { setEditProduct(product); setShowModal(true); }} aria-label={`Edit ${product.name}`} className="inline-flex h-11 min-w-11 items-center justify-center rounded-lg border border-control-boundary bg-surface px-3 text-foreground-secondary hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
                    <Edit2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button type="button" onClick={() => handleDelete(product.id, product.name)} aria-label={`Delete ${product.name}`} className="inline-flex h-11 min-w-11 items-center justify-center rounded-lg border border-control-boundary bg-surface px-3 text-red-700 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-red-400 dark:hover:bg-red-950">
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>

          <div className="hidden overflow-hidden rounded-2xl border border-border-subtle bg-surface md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="border-b border-border-default bg-surface-muted">
                  <tr>
                    <th className="px-5 py-4 text-sm font-semibold text-foreground-secondary">Product</th>
                    <th className="px-5 py-4 text-sm font-semibold text-foreground-secondary">Price</th>
                    <th className="px-5 py-4 text-sm font-semibold text-foreground-secondary">Stock</th>
                    <th className="px-5 py-4 text-sm font-semibold text-foreground-secondary">Availability</th>
                    <th className="px-5 py-4 text-right text-sm font-semibold text-foreground-secondary">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-default">
                  {products.map(product => (
                    <tr key={product.id} className="hover:bg-surface-muted/50">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          {product.image_url ? (
                            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-border-subtle">
                              <Image src={product.image_url} alt={product.name} fill sizes="48px" className="object-cover" />
                            </div>
                          ) : (
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-surface-muted text-foreground-muted">
                              <Package className="h-5 w-5" aria-hidden="true" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-foreground">{product.name}</p>
                            <p className="text-sm capitalize text-foreground-secondary">{product.category}</p>
                            <FreshnessSnapshot harvestDate={product.harvestDate ?? product.harvest_date} />
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 font-semibold text-foreground">{formatPrice(product.price)} / {product.unit}</td>
                      <td className="whitespace-nowrap px-5 py-4 text-foreground">{product.stock_available} {product.unit}</td>
                      <td className="px-5 py-4 text-sm font-medium text-foreground">
                        {product.is_active ? (product.stock_available > 0 ? 'Available' : 'Out of stock') : 'Hidden'}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button type="button" onClick={() => handleToggleActive(product.id, product.is_active)} disabled={togglingId === product.id} aria-label={product.is_active ? `Hide ${product.name}` : `Show ${product.name}`} className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-control-boundary bg-surface text-foreground-secondary hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:opacity-50">
                            {togglingId === product.id ? <Loader2 className="h-4 w-4 animate-spin" /> : product.is_active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                          </button>
                          <button type="button" onClick={() => { setEditProduct(product); setShowModal(true); }} aria-label={`Edit ${product.name}`} className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-control-boundary bg-surface text-foreground-secondary hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
                            <Edit2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button type="button" onClick={() => handleDelete(product.id, product.name)} aria-label={`Delete ${product.name}`} className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-control-boundary bg-surface text-red-700 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-red-400 dark:hover:bg-red-950">
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <ProductFormModal
          product={editProduct}
          onClose={() => setShowModal(false)}
          onSuccess={() => { setShowModal(false); fetchProducts(); }}
          token={token || ''}
        />
      )}
    </div>
  );
}
