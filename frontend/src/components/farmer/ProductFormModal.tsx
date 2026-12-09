// frontend/src/components/farmer/ProductFormModal.tsx
'use client';

import { useState, useRef } from 'react';
import axios from 'axios';
import Image from 'next/image';
import { X, ImageIcon } from 'lucide-react';

interface ProductFormModalProps {
  product?: any; // null for new, object for edit
  onClose: () => void;
  onSuccess: () => void;
  token: string;
}

/**
 * ProductFormModal Component
 * 
 * WHY A TWO-STEP IMAGE UPLOAD?
 * 1. Immediate visual feedback: As soon as a user selects a file, we create a local
 *    object URL preview (`URL.createObjectURL(file)`) to display it instantly without waiting
 *    for network latency.
 * 2. Separation of concerns: We first upload the raw file to `/api/v1/upload/image` which
 *    saves it on Cloudinary and returns a public URL. 
 * 3. Atomic payload submission: When the user submits the form, we only send standard JSON
 *    representing the form data and the already generated Cloudinary URL. This is simpler to debug
 *    and allows standard JSON payload processing on the backend product endpoints.
 */
export default function ProductFormModal({ product, onClose, onSuccess, token }: ProductFormModalProps) {
  const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
  const isEdit = !!product;

  const [form, setForm] = useState({
    name: product?.name || '',
    category: product?.category || 'vegetables',
    description: product?.description || '',
    price: product?.price || '',
    unit: product?.unit || 'kg',
    stock_available: product?.stock_available || '',
    is_organic: product?.is_organic ?? false,
  });

  const [imageUrl, setImageUrl] = useState(product?.image_url || '');
  const [imagePreview, setImagePreview] = useState(product?.image_url || '');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [validationErrors, setValidationErrors] = useState<{ [key: string]: string }>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateForm = () => {
    const errors: { [key: string]: string } = {};
    if (!form.name.trim()) errors.name = 'Product name is required';
    if (form.name.length > 50) errors.name = 'Name must be less than 50 characters';
    
    const priceNum = parseFloat(form.price as string);
    if (!form.price || isNaN(priceNum)) errors.price = 'Valid price is required';
    else if (priceNum <= 0) errors.price = 'Price must be greater than 0';
    else if (priceNum > 50000) errors.price = 'Price cannot exceed ₹50,000';
    
    const stockNum = parseInt(form.stock_available as string);
    if (form.stock_available === '' || isNaN(stockNum)) errors.stock_available = 'Valid stock amount is required';
    else if (stockNum < 0) errors.stock_available = 'Stock cannot be negative';
    else if (stockNum > 10000) errors.stock_available = 'Stock cannot exceed 10,000';

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Show local preview immediately
    setImagePreview(URL.createObjectURL(file));

    // Upload to Cloudinary via backend
    setUploading(true);
    setError('');
    
    try {
      const formData = new FormData();
      formData.append('image', file);

      const response = await axios.post(
        `${API}/upload/image?folder=products`,
        formData,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // The backend should return the Cloudinary URL in response.data.data.url
      const url = response.data?.data?.url ?? response.data?.url;
      if (url) {
        setImageUrl(url);
      } else {
        throw new Error('Image URL not received from server');
      }
    } catch (err: any) {
      console.error(err);
      setError('Could not upload the image. Check your connection and try again.');
      setImagePreview(imageUrl); // Revert preview to previous URL
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    
    setSaving(true);
    setError('');

    try {
      const payload = {
        ...form,
        image_url: imageUrl || null,
        price: parseFloat(form.price as string),
        stock_available: parseInt(form.stock_available as string) || 0,
      };

      if (isEdit) {
        await axios.put(
          `${API}/farmers/products/${product.id}`,
          payload,
          { headers: { Authorization: `Bearer ${token}` } }
        );
      } else {
        await axios.post(
          `${API}/farmers/products`,
          payload,
          { headers: { Authorization: `Bearer ${token}` } }
        );
      }
      onSuccess();
    } catch (err: any) {
      if (err.response?.status === 404) {
        setError('This product action is not available on the server yet. Try again later.');
      } else {
        setError(err.response?.data?.error?.message || 'Could not save this product. Check your connection and try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-2 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="my-2 max-h-[calc(100dvh-1rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-border-subtle bg-surface text-foreground shadow-xl sm:my-0 sm:max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-border-subtle p-4 sm:p-6">
          <h2 className="font-display text-xl font-bold text-foreground">{isEdit ? 'Edit product' : 'Add product'}</h2>
          <button 
            onClick={onClose}
            type="button"
            aria-label="Close product form"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-control-boundary bg-surface text-foreground-secondary hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-4 sm:p-6">
          {/* Image upload */}
          <div>
            <p className="mb-2 block text-sm font-medium text-foreground-secondary">Product image</p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Choose a product image"
              className="min-h-11 w-full rounded-xl border-2 border-dashed border-control-boundary bg-surface p-4 text-center transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              {imagePreview ? (
                <span className="relative block h-40 w-full">
                  <Image src={imagePreview} alt="Product image preview" fill sizes="(max-width: 640px) 100vw, 512px" className="rounded-lg object-contain" unoptimized />
                </span>
              ) : (
                <div className="py-4">
                  <ImageIcon className="mx-auto mb-2 h-10 w-10 text-foreground-muted" aria-hidden="true" />
                  <p className="text-sm font-medium text-foreground">Choose a product image</p>
                  <p className="mt-1 text-xs text-foreground-secondary">JPEG, PNG or WebP</p>
                </div>
              )}
              {uploading && <span className="mt-2 block text-sm font-medium text-foreground-secondary">Uploading image…</span>}
            </button>
            <input 
              ref={fileInputRef} 
              type="file" 
              accept="image/*" 
              className="hidden" 
              onChange={handleImageSelect} 
            />
          </div>

          {/* Name */}
          <div>
            <label htmlFor="farmer-product-name" className="mb-1 block text-sm font-medium text-foreground-secondary">Product name *</label>
            <input 
              id="farmer-product-name"
              type="text" 
              required 
              value={form.name} 
              onChange={e => {
                setForm(p => ({ ...p, name: e.target.value }));
                if (validationErrors.name) setValidationErrors(p => ({ ...p, name: '' }));
              }}
              className="min-h-11 w-full rounded-lg border border-control-boundary bg-surface px-4 py-2.5 text-foreground placeholder:text-foreground-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              placeholder="Tomatoes"
            />
            {validationErrors.name && <p className="mt-1 text-xs text-red-700 dark:text-red-400">{validationErrors.name}</p>}
          </div>

          {/* Category */}
          <div>
            <label htmlFor="farmer-product-category" className="mb-1 block text-sm font-medium text-foreground-secondary">Category *</label>
            <select 
              id="farmer-product-category"
              value={form.category} 
              onChange={e => setForm(p => ({ ...p, category: e.target.value }))}
              className="min-h-11 w-full rounded-lg border border-control-boundary bg-surface px-4 py-2.5 text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              {['vegetables', 'fruits', 'grains', 'dairy', 'herbs', 'other'].map(c => (
                <option key={c} value={c} className="capitalize">{c}</option>
              ))}
            </select>
          </div>

          {/* Price + Unit */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="farmer-product-price" className="mb-1 block text-sm font-medium text-foreground-secondary">Price (₹) *</label>
              <input 
                id="farmer-product-price"
                type="number" 
                required 
                min="1" 
                value={form.price} 
                onChange={e => {
                  setForm(p => ({ ...p, price: e.target.value }));
                  if (validationErrors.price) setValidationErrors(p => ({ ...p, price: '' }));
                }}
                className="min-h-11 w-full rounded-lg border border-control-boundary bg-surface px-4 py-2.5 text-foreground placeholder:text-foreground-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                placeholder="40" 
              />
              {validationErrors.price && <p className="mt-1 text-xs text-red-700 dark:text-red-400">{validationErrors.price}</p>}
            </div>
            <div>
              <label htmlFor="farmer-product-unit" className="mb-1 block text-sm font-medium text-foreground-secondary">Unit *</label>
              <select 
                id="farmer-product-unit"
                value={form.unit} 
                onChange={e => setForm(p => ({ ...p, unit: e.target.value }))}
                className="min-h-11 w-full rounded-lg border border-control-boundary bg-surface px-4 py-2.5 text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              >
                {['kg', 'g', 'litre', 'ml', 'dozen', 'bunch', 'piece'].map(u => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Stock */}
          <div>
            <label htmlFor="farmer-product-stock" className="mb-1 block text-sm font-medium text-foreground-secondary">Available stock *</label>
            <input 
              id="farmer-product-stock"
              type="number" 
              required 
              min="0" 
              value={form.stock_available}
              onChange={e => {
                setForm(p => ({ ...p, stock_available: e.target.value }));
                if (validationErrors.stock_available) setValidationErrors(p => ({ ...p, stock_available: '' }));
              }}
              className="min-h-11 w-full rounded-lg border border-control-boundary bg-surface px-4 py-2.5 text-foreground placeholder:text-foreground-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              placeholder="50" 
            />
            {validationErrors.stock_available && <p className="mt-1 text-xs text-red-700 dark:text-red-400">{validationErrors.stock_available}</p>}
          </div>

          {/* Organic toggle */}
          <label htmlFor="organic" className="flex min-h-11 items-center gap-3 rounded-lg text-sm font-medium text-foreground-secondary">
            <input 
              type="checkbox" 
              id="organic" 
              checked={form.is_organic}
              onChange={e => setForm(p => ({ ...p, is_organic: e.target.checked }))}
              className="h-5 w-5 rounded border border-control-boundary accent-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            />
            Organic product
          </label>

          {/* Error */}
          {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950 dark:text-red-200">{error}</p>}

          {/* Action buttons */}
          <div className="flex flex-col-reverse gap-3 border-t border-border-subtle pt-4 sm:flex-row">
            <button 
              type="button" 
              onClick={onClose}
              className="min-h-11 flex-1 rounded-lg border border-control-boundary bg-surface px-4 font-semibold text-foreground hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={saving || uploading}
              className="min-h-11 flex-1 rounded-lg bg-primary-700 px-4 font-semibold text-white hover:bg-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-primary-400 dark:text-background dark:hover:bg-primary-300"
            >
              {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
