'use client';

import { useEffect } from 'react';
import dynamic from 'next/dynamic';
import 'leaflet/dist/leaflet.css';
import { Loader2, Leaf, ExternalLink, MapPin } from 'lucide-react';
import Link from 'next/link';
import { getRelativeHarvestDate } from '@/lib/utils';

// Dynamically import the map components with SSR disabled to prevent 'window is not defined' errors
const MapContainer = dynamic(() => import('react-leaflet').then(mod => mod.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import('react-leaflet').then(mod => mod.TileLayer), { ssr: false });
const Marker = dynamic(() => import('react-leaflet').then(mod => mod.Marker), { ssr: false });
const Popup = dynamic(() => import('react-leaflet').then(mod => mod.Popup), { ssr: false });
const Circle = dynamic(() => import('react-leaflet').then(mod => mod.Circle), { ssr: false });

import { Product } from '@/types';

// Helper to fix missing marker icons in leaflet with Next.js
const fixLeafletIcons = () => {
  if (typeof window !== 'undefined') {
    const L = require('leaflet');
    delete L.Icon.Default.prototype._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
      iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
      shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
    });
  }
};

interface MapExplorerProps {
  products: (Product & { 
    farmerLat?: number; 
    farmerLon?: number; 
    distance_km?: number;
  })[];
  consumerLocation?: { lat: number; lon: number } | null;
}

export default function MapExplorer({ products, consumerLocation }: MapExplorerProps) {
  useEffect(() => {
    fixLeafletIcons();
  }, []);

  if (typeof window === 'undefined') {
    return (
      <div role="status" aria-label="Loading nearby farms" className="flex h-[500px] w-full items-center justify-center rounded-2xl border border-border-subtle bg-surface-muted">
        <Loader2 className="h-8 w-8 animate-spin text-primary-500" aria-hidden="true" />
      </div>
    );
  }

  // Extract unique farmers from the products list
  const farmersMap = new Map();
  products.forEach(p => {
    if (p.farmerLat && p.farmerLon) {
      if (!farmersMap.has(p.farmerId)) {
        farmersMap.set(p.farmerId, {
          id: p.farmerId,
          name: p.farmerName,
          city: p.farmerCity,
          lat: p.farmerLat,
          lon: p.farmerLon,
          distance: p.distance_km,
          products: []
        });
      }
      // Add product to this farmer
      farmersMap.get(p.farmerId).products.push(p);
    }
  });

  const uniqueFarmers = Array.from(farmersMap.values());
  const center: [number, number] = consumerLocation ? [consumerLocation.lat, consumerLocation.lon] : [12.9716, 77.5946];

  let bounds = undefined;
  if (typeof window !== 'undefined' && uniqueFarmers.length > 0) {
    const L = require('leaflet');
    bounds = L.latLngBounds(uniqueFarmers.map(f => [f.lat, f.lon]));
    if (consumerLocation) {
      bounds.extend([consumerLocation.lat, consumerLocation.lon]);
    }
  }

  return (
    <div className="farm-connect-map relative z-0 h-[600px] w-full overflow-hidden rounded-2xl border border-border-subtle shadow-sm">
      <MapContainer 
        center={bounds ? undefined : center} 
        zoom={bounds ? undefined : 11} 
        bounds={bounds}
        boundsOptions={{ padding: [50, 50] }}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {/* Consumer Location Circle */}
        {consumerLocation && (
          <Circle 
            center={center} 
            pathOptions={{ fillColor: 'rgb(var(--market-teal))', color: 'rgb(var(--market-teal))', fillOpacity: 0.1, weight: 1 }} 
            radius={15000} // 15km default radius
          />
        )}
        
        {/* Consumer Marker */}
        <Marker position={center}>
          <Popup>
            <div className="font-bold text-foreground">Your location</div>
            <div className="text-sm text-foreground-secondary">Searching for farms nearby.</div>
          </Popup>
        </Marker>

        {/* Farmer Markers */}
        {uniqueFarmers.map((farmer) => (
          <Marker key={farmer.id} position={[farmer.lat, farmer.lon]}>
            <Popup className="custom-popup">
              <div className="min-w-[200px]">
                <h3 className="mb-1 break-words text-lg font-bold text-foreground">{farmer.name}</h3>
                <p className="mb-3 flex items-center gap-1 text-sm text-foreground-secondary">
                  <MapPin className="h-4 w-4 shrink-0 text-foreground-muted" aria-hidden="true" /> {farmer.city} {typeof farmer.distance === 'number' && !isNaN(farmer.distance) && <span className="font-semibold text-primary-600">&bull; {Number(farmer.distance).toFixed(1)} km away</span>}
                </p>
                
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-foreground-muted">Available produce</p>
                  <ul className="text-sm space-y-2">
                    {farmer.products.slice(0, 3).map((p: any) => (
                      <li key={p.id} className="flex flex-col gap-1 rounded border border-border-subtle bg-surface px-3 py-2">
                        <div className="flex justify-between items-center">
                          <span className="truncate pr-2 font-semibold text-foreground">{p.name} {p.isOrganic && '🌱'}</span>
                          <span className="font-bold text-primary-700 whitespace-nowrap">₹{p.price}/{p.unit}</span>
                        </div>
                        {p.harvestDate && getRelativeHarvestDate(p.harvestDate) && (
                          <div className="flex w-fit items-center rounded-md border border-accent-500 bg-accent-300 px-2 py-1 text-xs font-semibold text-primary-600 dark:border-accent-500 dark:bg-accent-300 dark:text-background">
                            <Leaf className="mr-1 h-2.5 w-2.5" aria-hidden="true" />
                            {getRelativeHarvestDate(p.harvestDate)}
                          </div>
                        )}
                        <Link href={`/product/${p.id}`} className="mt-1 inline-flex min-h-11 items-center gap-1 text-sm text-primary-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-primary-400">
                          View details <ExternalLink className="ml-1 h-3 w-3" aria-hidden="true" />
                        </Link>
                      </li>
                    ))}
                    {farmer.products.length > 3 && (
                      <li className="mt-2 text-center text-xs italic text-foreground-muted">
                        + {farmer.products.length - 3} more items
                      </li>
                    )}
                  </ul>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
