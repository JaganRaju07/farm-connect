// frontend/src/app/complete-profile/page.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useGeolocation } from '@/hooks/useGeolocation';
import axios from 'axios';
import { User, MapPin, Camera } from 'lucide-react';

/**
 * Profile Completion Page
 * 
 * WHY A SEPARATE STEP?
 * OTP registration is designed to be minimal to maximize user sign-up rates.
 * Asking for detailed addresses, profile pictures, and farmer qualifications upfront
 * causes onboarding friction. We use progressive onboarding: register instantly,
 * then prompt to complete the profile once authenticated before executing protected actions.
 * 
 * WHY FORMDATA?
 * When uploading binary assets (like files/images), standard JSON payloads won't suffice.
 * We construct a multipart/form-data request using JavaScript's FormData object.
 * Axios automatically appends the correct Content-Type header with the appropriate
 * boundary parameters.
 */
export default function CompleteProfilePage() {
  const router = useRouter();
  const { latitude, longitude } = useGeolocation();
  
  const userRole = typeof window !== 'undefined'
    ? localStorage.getItem('auth_role') // 'farmer' or 'consumer'
    : null;

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    address: '',
    city: '',
    pincode: '',
    farming_type: 'organic',
    bio: '',
    years_of_farming: '',
  });

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Only JPEG, PNG, or WebP images allowed');
      return;
    }

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be smaller than 5MB');
      return;
    }

    setPhotoFile(file);
    // Create local preview URL
    const previewUrl = URL.createObjectURL(file);
    setPhotoPreview(previewUrl);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const finalLat = latitude || 12.9716; // Default to Bangalore if geolocation fails
    const finalLng = longitude || 77.5946;

    setLoading(true);
    setError('');

    try {
      const payload: any = {
        name: formData.name,
        latitude: finalLat,
        longitude: finalLng,
        city: formData.city,
        pincode: formData.pincode,
      };

      if (formData.email?.trim()) {
        payload.email = formData.email.trim();
      }

      if (userRole === 'farmer') {
        payload.address = formData.address;
        payload.farming_type = formData.farming_type;
        payload.bio = formData.bio;
        payload.years_of_farming = formData.years_of_farming;
      } else {
        payload.delivery_address = formData.address;
      }

      const token = localStorage.getItem('auth_token');
      const endpoint = '/auth/complete-registration';

      await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1'}${endpoint}`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        }
      );

      // Redirect to appropriate dashboard
      router.push(userRole === 'farmer' ? '/farmer/dashboard' : '/marketplace');
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to save profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background px-4 py-8 sm:py-12">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-8 text-left">
          <h1 className="mb-2 font-display text-3xl font-bold text-foreground">Complete your profile</h1>
          <p className="text-foreground-secondary">
            {userRole === 'farmer'
              ? 'Add the details for your farmer profile.'
              : 'Add the details for your buyer profile.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="card space-y-6 p-4 sm:p-8">
          {/* Profile Photo */}
          <div className="flex flex-col items-center gap-4">
            <div className="relative w-24 h-24">
              {photoPreview ? (
                <img
                  src={photoPreview}
                  alt="Profile preview"
                  className="h-24 w-24 rounded-full border border-border-subtle object-cover"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-full border border-border-subtle bg-surface-muted">
                  <User className="h-10 w-10 text-foreground-muted" aria-hidden="true" />
                </div>
              )}
              <input
                id="photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="peer sr-only"
                aria-label="Upload profile photo"
                onChange={handlePhotoChange}
              />
              <label
                htmlFor="photo"
                className="absolute -bottom-1 -right-1 inline-flex h-11 w-11 items-center justify-center rounded-full border border-control-boundary bg-surface text-foreground-secondary transition-colors hover:bg-surface-muted peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-primary-500"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only">Upload profile photo</span>
              </label>
            </div>
            <p className="text-sm text-foreground-secondary">Upload profile photo (optional)</p>
          </div>

          {/* Name */}
          <div>
            <label htmlFor="profile-name" className="mb-1 block text-sm font-medium text-foreground-secondary">
              Full Name *
            </label>
            <input
              id="profile-name"
              type="text"
              required
              value={formData.name}
              onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
              className="min-h-11 w-full rounded-lg border border-control-boundary bg-surface px-4 py-2.5 text-foreground placeholder:text-foreground-muted outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary-500"
              placeholder={userRole === 'farmer' ? 'Ravi Kumar' : 'Arjun Mehta'}
            />
          </div>

          {/* Email */}
          <div>
            <label htmlFor="profile-email" className="mb-1 block text-sm font-medium text-foreground-secondary">
              Email (optional)
            </label>
            <input
              id="profile-email"
              type="email"
              value={formData.email}
              onChange={e => setFormData(prev => ({ ...prev, email: e.target.value }))}
              className="min-h-11 w-full rounded-lg border border-control-boundary bg-surface px-4 py-2.5 text-foreground placeholder:text-foreground-muted outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary-500"
              placeholder="yourname@email.com"
            />
          </div>

          {/* Address */}
          <div>
            <label htmlFor="profile-address" className="mb-1 block text-sm font-medium text-foreground-secondary">
              {userRole === 'farmer' ? 'Farm Address *' : 'Delivery Address *'}
            </label>
            <textarea
              id="profile-address"
              required
              rows={2}
              value={formData.address}
              onChange={e => setFormData(prev => ({ ...prev, address: e.target.value }))}
              className="min-h-11 w-full resize-y rounded-lg border border-control-boundary bg-surface px-4 py-2.5 text-foreground placeholder:text-foreground-muted outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary-500"
              placeholder="House/Farm number, Street, Landmark..."
            />
          </div>

          {/* City + Pincode */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="profile-city" className="mb-1 block text-sm font-medium text-foreground-secondary">City *</label>
              <input
                id="profile-city"
                type="text"
                required
                value={formData.city}
                onChange={e => setFormData(prev => ({ ...prev, city: e.target.value }))}
                className="min-h-11 w-full rounded-lg border border-control-boundary bg-surface px-4 py-2.5 text-foreground placeholder:text-foreground-muted outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary-500"
                placeholder="Bengaluru"
              />
            </div>
            <div>
              <label htmlFor="profile-pincode" className="mb-1 block text-sm font-medium text-foreground-secondary">Pincode *</label>
              <input
                id="profile-pincode"
                type="text"
                required
                value={formData.pincode}
                onChange={e => setFormData(prev => ({ ...prev, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) }))}
                className="min-h-11 w-full rounded-lg border border-control-boundary bg-surface px-4 py-2.5 text-foreground placeholder:text-foreground-muted outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary-500"
                placeholder="560001"
                maxLength={6}
                pattern="[0-9]{6}"
                inputMode="numeric"
              />
            </div>
          </div>

          {/* Farmer-specific fields */}
          {userRole === 'farmer' && (
            <>
              <div>
                <p id="profile-farming-type-label" className="mb-2 block text-sm font-medium text-foreground-secondary">
                  Farming Type *
                </p>
                <div role="group" aria-labelledby="profile-farming-type-label" className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
                  {['organic', 'conventional', 'mixed'].map(type => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, farming_type: type }))}
                      aria-pressed={formData.farming_type === type}
                      className={`flex min-h-11 items-center justify-center rounded-lg border border-control-boundary px-4 py-2 text-sm font-medium capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
                        formData.farming_type === type
                          ? 'bg-primary-700 text-white dark:bg-primary-950 dark:hover:bg-primary-900'
                          : 'bg-surface text-foreground hover:bg-surface-muted'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="profile-bio" className="mb-1 block text-sm font-medium text-foreground-secondary">
                  About Your Farm (optional)
                </label>
                <textarea
                  id="profile-bio"
                  rows={3}
                  value={formData.bio}
                  onChange={e => setFormData(prev => ({ ...prev, bio: e.target.value }))}
                  className="min-h-11 w-full resize-y rounded-lg border border-control-boundary bg-surface px-4 py-2.5 text-foreground placeholder:text-foreground-muted outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary-500"
                  placeholder="Tell consumers about your farm, your practices..."
                />
              </div>
              <div>
                <label htmlFor="profile-years-farming" className="mb-1 block text-sm font-medium text-foreground-secondary">
                  Years of Farming Experience
                </label>
                <input
                  id="profile-years-farming"
                  type="number"
                  min="0"
                  max="70"
                  value={formData.years_of_farming}
                  onChange={e => setFormData(prev => ({ ...prev, years_of_farming: e.target.value }))}
                  className="min-h-11 w-full rounded-lg border border-control-boundary bg-surface px-4 py-2.5 text-foreground placeholder:text-foreground-muted outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary-500"
                  placeholder="10"
                />
              </div>
            </>
          )}

          {/* GPS Location indicator */}
          <div className="flex items-center gap-3 rounded-xl border border-border-subtle bg-surface-muted p-4">
            <MapPin className="h-5 w-5 shrink-0 text-foreground-secondary" aria-hidden="true" />
            <div className="text-sm text-foreground-secondary">
              {latitude && longitude ? (
                `Location detected: ${latitude.toFixed(5)}°N, ${longitude.toFixed(5)}°E`
              ) : (
                <>
                  <p>{error || 'Detecting your location...'}</p>
                  <p className="mt-1 text-xs">If location cannot be detected, a default location will be used.</p>
                </>
              )}
            </div>
          </div>

          {/* Error */}
          {error && (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950 dark:text-red-200">
              {error}
            </p>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="min-h-11 w-full rounded-xl border border-control-boundary bg-primary-700 px-4 py-3 font-semibold text-white transition-colors hover:bg-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-primary-950 dark:text-white dark:hover:bg-primary-900"
          >
            {loading ? 'Saving...' : 'Complete profile'}
          </button>
        </form>
      </div>
    </div>
  );
}
