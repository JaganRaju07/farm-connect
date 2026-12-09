import React from 'react';
import { X, SlidersHorizontal } from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import Button from '@/components/ui/button';
import Input from '@/components/ui/Input';

export interface FilterState {
  category: string;
  minPrice: string;
  maxPrice: string;
  isOrganic: boolean;
  radius: number;
}

interface ProductFilterProps {
  isOpen: boolean;
  onClose: () => void;
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  onApply: () => void;
  onReset: () => void;
}

const CATEGORIES = ['All', 'Vegetables', 'Fruits', 'Dairy', 'Grains', 'Spices', 'Meat', 'Other'];

export function ProductFilter({ isOpen, onClose, filters, setFilters, onApply, onReset }: ProductFilterProps) {
  const reduceMotion = useReducedMotion();

  const handleCategory = (cat: string) => {
    setFilters(prev => ({ ...prev, category: cat === 'All' ? '' : cat }));
  };

  const handleApply = () => {
    onApply();
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={reduceMotion ? { duration: 0 } : undefined}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 transition-opacity"
          />

          {/* Drawer / Bottom Sheet */}
          <motion.div
            initial={reduceMotion ? false : { y: '100%', x: 0 }}
            animate={{ y: 0, x: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { y: '100%', x: 0 }}
            transition={reduceMotion ? { duration: 0 } : { type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed inset-x-0 bottom-0 z-50 w-full h-[85vh] bg-surface rounded-t-3xl shadow-2xl flex flex-col overflow-hidden md:inset-y-0 md:right-0 md:left-auto md:h-full md:max-w-sm md:rounded-none md:border-l md:border-border-default transition-colors duration-200"
          >
            {/* Mobile Drag Handle */}
            <div className="w-full flex justify-center pt-3 pb-1 md:hidden bg-surface-muted/50">
              <div className="w-12 h-1.5 bg-border-default rounded-full" />
            </div>

            {/* Header */}
            <div className="flex items-center justify-between p-4 md:p-6 border-b border-border-default bg-surface-muted/50 transition-colors">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-5 h-5 text-primary-600 dark:text-primary-500" aria-hidden="true" />
                <h2 className="text-lg font-bold font-display text-foreground">Filters</h2>
              </div>
              <button 
                onClick={onClose}
                aria-label="Close filters"
                className="h-11 w-11 rounded-full border border-control-boundary bg-surface flex items-center justify-center text-foreground-muted hover:text-foreground hover:bg-surface-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-8">
              
              {/* Category */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-foreground-secondary">Category</h3>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map(cat => {
                    const isActive = (cat === 'All' && !filters.category) || filters.category === cat.toLowerCase();
                    return (
                      <button
                        key={cat}
                        onClick={() => handleCategory(cat.toLowerCase())}
                        aria-pressed={isActive}
                        className={`min-h-11 px-4 rounded-xl text-sm font-medium transition-colors border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
                          isActive 
                            ? 'bg-surface text-primary-700 dark:text-primary-400 border-control-boundary shadow-sm' 
                            : 'bg-surface text-foreground-secondary border-control-boundary hover:border-primary-500 hover:bg-surface-muted'
                        }`}
                      >
                        {cat}
                      </button>
                    )
                  })}
                </div>
              </div>

              <hr className="border-border-default" />

              {/* Radius */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 id="marketplace-radius-label" className="text-sm font-bold text-foreground-secondary">Distance radius</h3>
                  <span className="text-sm font-bold text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/30 px-2 py-0.5 rounded-md">
                    {filters.radius} km
                  </span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="100"
                  step="5"
                  value={filters.radius}
                  aria-labelledby="marketplace-radius-label"
                  onChange={(e) => setFilters(prev => ({ ...prev, radius: Number(e.target.value) }))}
                  className="h-11 w-full rounded-lg border border-control-boundary bg-surface px-2 accent-primary-600 dark:accent-primary-500 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                />
                <div className="flex justify-between text-xs font-medium text-foreground-muted">
                  <span>5km</span>
                  <span>100km</span>
                </div>
              </div>

              <hr className="border-border-default" />

              {/* Price Range */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold text-foreground-secondary">Price range (₹)</h3>
                <div className="flex items-center gap-4">
                  <div className="flex-1">
                    <Input
                      id="marketplace-min-price"
                      label="Min"
                      type="number"
                      placeholder="0"
                      value={filters.minPrice}
                      onChange={(e: any) => setFilters(prev => ({ ...prev, minPrice: e.target.value }))}
                      className="min-h-11"
                    />
                  </div>
                  <div className="text-foreground-muted mt-5">-</div>
                  <div className="flex-1">
                    <Input
                      id="marketplace-max-price"
                      label="Max"
                      type="number"
                      placeholder="Max"
                      value={filters.maxPrice}
                      onChange={(e: any) => setFilters(prev => ({ ...prev, maxPrice: e.target.value }))}
                      className="min-h-11"
                    />
                  </div>
                </div>
              </div>

              <hr className="border-border-default" />

              {/* Organic Only */}
              <label className="flex min-h-11 items-center justify-between cursor-pointer group focus-within:outline-none focus-within:ring-2 focus-within:ring-primary-500 focus-within:rounded-lg">
                <span className="text-sm font-bold text-foreground">Organic produce only</span>
                <div className="relative">
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={filters.isOrganic}
                    onChange={(e) => setFilters(prev => ({ ...prev, isOrganic: e.target.checked }))}
                  />
                  <div className="w-12 h-6 rounded-full border border-control-boundary bg-surface transition-colors">
                    <div className={`absolute top-1 left-1 w-4 h-4 rounded-full transition-transform ${filters.isOrganic ? 'translate-x-6 bg-primary-600 dark:bg-primary-400' : 'translate-x-0 bg-foreground-muted'}`} />
                  </div>
                </div>
              </label>

            </div>

            {/* Footer */}
            <div className="p-6 border-t border-border-default bg-surface-muted/50 flex gap-3 transition-colors">
              <Button 
                variant="secondary"
                onClick={() => {
                  onReset();
                  onClose();
                }} 
                className="flex-1"
              >
                Clear all
              </Button>
              <Button onClick={handleApply} variant="primary" className="flex-1">
                Apply filters
              </Button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
