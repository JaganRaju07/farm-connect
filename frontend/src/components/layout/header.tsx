'use client';

import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/cartcontext';
import { usePathname } from 'next/navigation';
import { Sprout, ShoppingCart, LogOut, User, Tractor, Heart } from 'lucide-react';
import NotificationBell from '@/components/notifications/NotificationBell';
import ThemeToggle from '@/components/layout/ThemeToggle';

export default function Header() {
  const { isAuthenticated, user, role, logout } = useAuth();
  const { getItemCount } = useCart();
  const pathname = usePathname();

  // Hide header on dashboard layouts (which have their own sidebars), auth pages, and the landing page (which has its own nav)
  const hideHeaderPaths = ['/farmer', '/admin', '/login', '/register'];
  if (hideHeaderPaths.some(path => pathname?.startsWith(path)) || pathname === '/') {
    return null;
  }

  const dashboardLink = 
    role === 'farmer' ? '/farmer/dashboard' : 
    role === 'consumer' ? '/marketplace' : 
    role === 'admin' ? '/admin/dashboard' : '/';

  const cartCount = getItemCount();

  return (
    <header className="bg-surface border-b border-border-default sticky top-0 z-40 transition-colors duration-200">
      <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-y-1 px-3 py-2 sm:px-4">
        
        {/* Logo */}
        <Link 
          href={isAuthenticated ? dashboardLink : '/'} 
          className="flex min-h-11 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          aria-label="Farm Connect Home"
        >
          <div className="bg-surface-muted p-1.5 rounded-lg border border-border-default">
            <Sprout className="w-5 h-5 text-market" aria-hidden="true" />
          </div>
          <span className="font-display text-base font-bold tracking-tight text-foreground sm:text-lg">Farm Connect</span>
        </Link>

        {/* Right side */}
        <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-1 sm:ml-0 sm:gap-3">
          {isAuthenticated ? (
            <>
              {/* Cart — consumers only */}
              {role === 'consumer' && (
                <Link 
                  href="/cart" 
                  className="relative flex h-11 w-11 items-center justify-center text-foreground-secondary hover:text-foreground hover:bg-surface-muted rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                  aria-label={`Shopping cart with ${cartCount} items`}
                >
                  <ShoppingCart className="w-5 h-5" aria-hidden="true" />
                  {cartCount > 0 && (
                    <span 
                      className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary-700 text-[11px] font-bold text-white dark:bg-primary-400 dark:text-background"
                      aria-hidden="true"
                    >
                      {cartCount}
                    </span>
                  )}
                </Link>
              )}

              {/* Wishlist — consumers only */}
              {role === 'consumer' && (
                <Link 
                  href="/consumer/wishlist" 
                  className="flex h-11 w-11 items-center justify-center text-foreground-secondary hover:text-red-500 hover:bg-surface-muted rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500" 
                  title="My Wishlist"
                  aria-label="View My Wishlist"
                >
                  <Heart className="w-5 h-5" aria-hidden="true" />
                </Link>
              )}

              {/* Notification Bell */}
              <NotificationBell />

              {/* Theme Toggle */}
              <ThemeToggle />

              {/* User badge */}
              <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-surface-muted rounded-lg border border-border-subtle">
                {role === 'farmer' 
                  ? <Tractor className="w-4 h-4 text-primary-700 dark:text-primary-400" aria-hidden="true" />
                  : <User className="w-4 h-4 text-primary-600 dark:text-primary-400" aria-hidden="true" />
                }
                <span className="text-xs font-semibold text-foreground">
                  {user?.name?.split(' ')[0] || 'User'}
                </span>
              </div>

              {/* Logout */}
              <button 
                onClick={logout}
                className="flex min-h-11 items-center gap-1.5 text-xs font-medium text-foreground-muted hover:text-red-600 dark:hover:text-red-400 hover:bg-surface-muted rounded-lg transition-colors px-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                aria-label="Sign out of your account"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </>
          ) : (
            <>
              <ThemeToggle />
              <Link 
                href="/login" 
                className="flex min-h-11 items-center text-xs sm:text-sm text-foreground-secondary hover:text-foreground font-semibold px-3 transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
              >
                Sign In
              </Link>
              <Link 
                href="/register" 
                className="flex min-h-11 items-center rounded-xl bg-primary-700 px-3 text-xs font-semibold text-white transition-colors hover:bg-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:bg-primary-400 dark:text-background dark:hover:bg-primary-300 sm:px-4 sm:text-sm"
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
