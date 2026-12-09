'use client';

import { useState, useRef } from 'react';
import axios from 'axios';
import Image from 'next/image';
import { useAuth } from '@/context/AuthContext';
import Input from '@/components/ui/Input';
import { useToast } from '@/context/ToastContext';
import ProtectedRoute from '@/components/common/ProtectedRoute';
import { Camera, Tractor, Check, ShieldCheck } from 'lucide-react';
import Button from '@/components/common/button';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

function FarmerProfileContent() {
  const { user, updateUser } = useAuth();
  const { success, error: showError } = useToast();
  
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<string>(user?.profile_photo_url || '');
  const [photoFile, setPhotoFile] = useState<File | null>(null);

  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    delivery_address: (user as any)?.address || '',
    city: user?.city || '',
    pincode: (user as any)?.pincode || '',
    bio: (user as any)?.bio || '',
    farming_type: (user as any)?.farming_type || '',
    farm_size_acres: (user as any)?.farm_size_acres || '',
    years_of_farming: (user as any)?.years_of_farming || ''
  });

  const fileRef = useRef<HTMLInputElement>(null);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const data = new FormData();
      
      if (form.name !== user?.name) data.append('name', form.name);
      if (form.email) data.append('email', form.email);
      if (form.delivery_address) data.append('address', form.delivery_address);
      if (form.city) data.append('city', form.city);
      if (form.pincode) data.append('pincode', form.pincode);
      if (form.bio) data.append('bio', form.bio);
      if (form.farming_type) data.append('farming_type', form.farming_type);
      if (form.farm_size_acres) data.append('farm_size_acres', form.farm_size_acres.toString());
      if (form.years_of_farming) data.append('years_of_farming', form.years_of_farming.toString());
      if (photoFile) data.append('photo', photoFile);

      const res = await axios.patch(`${API}/farmer/profile`, data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      updateUser(res.data.data.farmer);
      success('Farmer profile updated successfully!');
      setEditing(false);
    } catch (err: any) {
      showError(err.response?.data?.error?.message || 'Could not save your profile. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setEditing(false);
    setPreview(user?.profile_photo_url || '');
    setPhotoFile(null);
    setForm({
      name: user?.name || '',
      email: user?.email || '',
      delivery_address: (user as any)?.address || '',
      city: user?.city || '',
      pincode: (user as any)?.pincode || '',
      bio: (user as any)?.bio || '',
      farming_type: (user as any)?.farming_type || '',
      farm_size_acres: (user as any)?.farm_size_acres || '',
      years_of_farming: (user as any)?.years_of_farming || ''
    });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-12">
      
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-border-subtle pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">Farm profile</h1>
          <p className="mt-1 text-sm text-foreground-secondary">Manage the details shown on your farmer profile.</p>
        </div>
        {!editing ? (
          <Button onClick={() => setEditing(true)} variant="secondary" className="min-h-11 self-start md:self-auto">
            Edit profile
          </Button>
        ) : (
          <div className="flex gap-2 self-start md:self-auto">
            <Button onClick={handleCancel} disabled={loading} variant="secondary" className="min-h-11">
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={loading} isLoading={loading} variant="primary" className="min-h-11 border border-control-boundary dark:bg-primary-950 dark:text-white dark:hover:bg-primary-900">
              {!loading && <Check className="w-4 h-4" />}
              Save changes
            </Button>
          </div>
        )}
      </div>

      <div className="space-y-8">
        
        {/* Section 1: Public Profile */}
        <div className="grid grid-cols-1 gap-5 pt-4 md:grid-cols-3 sm:gap-8">
          <div className="md:col-span-1">
            <h2 className="text-base font-semibold text-foreground">Public profile</h2>
            <p className="mt-1 text-sm leading-relaxed text-foreground-secondary">
              This information appears on your farmer profile.
            </p>
          </div>
          
          <div className="card space-y-6 p-4 sm:p-6 md:col-span-2">
            {/* Photo Upload */}
            <div>
              <p className="mb-4 text-sm font-medium text-foreground-secondary">Farm photo</p>
              <div className="flex flex-wrap items-center gap-4 sm:gap-6">
                <div className="relative">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border border-border-subtle bg-surface-muted">
                    {preview 
                      ? <Image src={preview} alt="Farm profile" fill sizes="80px" className="object-cover" unoptimized />
                      : <div className="flex h-full w-full items-center justify-center"><Tractor className="h-8 w-8 text-foreground-muted" aria-hidden="true" /></div>
                    }
                  </div>
                  {editing && (
                    <button type="button" onClick={() => fileRef.current?.click()} aria-label="Change farm photo" className="absolute -bottom-2 -right-2 inline-flex h-11 w-11 items-center justify-center rounded-full border border-control-boundary bg-surface text-foreground hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
                      <Camera className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                  {editing && <input ref={fileRef} type="file" accept="image/*" onChange={handlePhotoChange} className="sr-only" aria-label="Choose farm photo" />}
                </div>
                <div className="text-sm text-foreground-secondary">
                  <p>Choose an image for your public profile.</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6">
              <div>
                <label htmlFor="farmer-profile-name" className="mb-1.5 block text-sm font-medium text-foreground-secondary">Farm or farmer name</label>
                <Input
                  id="farmer-profile-name"
                  type="text"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder="Kisan Farm"
                  disabled={!editing}
                  className="min-h-11 max-w-md border-control-boundary disabled:bg-surface"
                />
              </div>

              <div>
                <label htmlFor="farmer-profile-bio" className="mb-1.5 block text-sm font-medium text-foreground-secondary">Farm bio</label>
                <textarea
                  id="farmer-profile-bio"
                  value={form.bio}
                  onChange={e => setForm({ ...form, bio: e.target.value })}
                  disabled={!editing}
                  rows={4}
                  placeholder="Tell consumers about your farming practices and history..."
                  className="min-h-11 w-full resize-none rounded-lg border border-control-boundary bg-surface px-4 py-3 text-foreground placeholder:text-foreground-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-not-allowed disabled:bg-surface"
                />
                <p className="mt-1.5 text-xs text-foreground-secondary">Brief description for your farm profile.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Farm Specifics */}
        <div className="grid grid-cols-1 gap-5 border-t border-border-subtle pt-6 md:grid-cols-3 sm:gap-8">
          <div className="md:col-span-1">
            <h2 className="text-base font-semibold text-foreground">Farm details</h2>
            <p className="mt-1 text-sm leading-relaxed text-foreground-secondary">
              Add the farming details available on your profile.
            </p>
          </div>
          
          <div className="card p-4 sm:p-6 md:col-span-2">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6">
              <div className="sm:col-span-2">
                <label htmlFor="farmer-farming-type" className="mb-1.5 block text-sm font-medium text-foreground-secondary">Farming type</label>
                <div className="relative">
                  <select
                    id="farmer-farming-type"
                    value={form.farming_type}
                    onChange={e => setForm({ ...form, farming_type: e.target.value })}
                    disabled={!editing}
                    className="min-h-11 w-full appearance-none rounded-lg border border-control-boundary bg-surface px-4 py-2 text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 disabled:cursor-not-allowed disabled:bg-surface"
                  >
                    <option value="">Select type</option>
                    <option value="organic">100% Organic</option>
                    <option value="conventional">Conventional</option>
                    <option value="mixed">Mixed</option>
                    <option value="hydroponic">Hydroponic</option>
                  </select>
                  {form.farming_type === 'organic' && (
                    <ShieldCheck className="absolute right-10 top-1/2 -translate-y-1/2 w-4 h-4 text-primary-600" aria-hidden="true" />
                  )}
                </div>
              </div>
              
              <div>
                <label htmlFor="farmer-size" className="mb-1.5 block text-sm font-medium text-foreground-secondary">Farm size (acres)</label>
                <Input
                  id="farmer-size"
                  type="number"
                  value={form.farm_size_acres}
                  onChange={e => setForm({ ...form, farm_size_acres: e.target.value })}
                  disabled={!editing}
                  placeholder="e.g. 5"
                  className="min-h-11 border-control-boundary disabled:bg-surface"
                />
              </div>
              
              <div>
                <label htmlFor="farmer-years" className="mb-1.5 block text-sm font-medium text-foreground-secondary">Years of farming</label>
                <Input
                  id="farmer-years"
                  type="number"
                  value={form.years_of_farming}
                  onChange={e => setForm({ ...form, years_of_farming: e.target.value })}
                  disabled={!editing}
                  placeholder="e.g. 10"
                  className="min-h-11 border-control-boundary disabled:bg-surface"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: Contact & Location */}
        <div className="grid grid-cols-1 gap-5 border-t border-border-subtle pt-6 md:grid-cols-3 sm:gap-8">
          <div className="md:col-span-1">
            <h2 className="text-base font-semibold text-foreground">Contact and location</h2>
            <p className="mt-1 text-sm leading-relaxed text-foreground-secondary">
              Contact and delivery details for your farm.
            </p>
          </div>
          
          <div className="card p-4 sm:p-6 md:col-span-2">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6">
              <div className="sm:col-span-2">
                <label htmlFor="farmer-email" className="mb-1.5 block text-sm font-medium text-foreground-secondary">Email address (optional)</label>
                <Input
                  id="farmer-email"
                  type="email"
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                  placeholder="kisan@example.com"
                  disabled={!editing}
                  className="min-h-11 border-control-boundary disabled:bg-surface"
                />
              </div>
              
              <div className="sm:col-span-2">
                <label htmlFor="farmer-address" className="mb-1.5 block text-sm font-medium text-foreground-secondary">Farm address</label>
                <Input
                  id="farmer-address"
                  type="text"
                  value={form.delivery_address}
                  onChange={e => setForm({ ...form, delivery_address: e.target.value })}
                  placeholder="Survey No 12..."
                  disabled={!editing}
                  className="min-h-11 border-control-boundary disabled:bg-surface"
                />
              </div>
              
              <div>
                <label htmlFor="farmer-city" className="mb-1.5 block text-sm font-medium text-foreground-secondary">City or district</label>
                <Input
                  id="farmer-city"
                  type="text"
                  value={form.city}
                  onChange={e => setForm({ ...form, city: e.target.value })}
                  placeholder="Mandya"
                  disabled={!editing}
                  className="min-h-11 border-control-boundary disabled:bg-surface"
                />
              </div>

              <div>
                <label htmlFor="farmer-pincode" className="mb-1.5 block text-sm font-medium text-foreground-secondary">Pincode</label>
                <Input
                  id="farmer-pincode"
                  type="text"
                  value={form.pincode}
                  onChange={e => setForm({ ...form, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                  placeholder="571401"
                  disabled={!editing}
                  maxLength={6}
                  pattern="[0-9]{6}"
                  inputMode="numeric"
                  className="min-h-11 border-control-boundary disabled:bg-surface"
                />
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

export default function FarmerProfilePage() {
  return (
    <ProtectedRoute allowedRoles={['farmer']} redirectTo="/farmer/login">
      <FarmerProfileContent />
    </ProtectedRoute>
  );
}
