'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  LayoutDashboard, Package, ShoppingBag, User, Menu, X, Sprout, LogOut, ChartNoAxesCombined
} from 'lucide-react';

const navItems = [
  { href: '/farmer/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/farmer/products', label: 'Inventory', icon: Package },
  { href: '/farmer/orders', label: 'Orders', icon: ShoppingBag },
  { href: '/farmer/earnings', label: 'Earnings', icon: ChartNoAxesCombined },
  { href: '/farmer/profile', label: 'Settings', icon: User },
];

export default function FarmerLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isAuthPage = pathname === '/farmer/login' || pathname === '/farmer/register';

  const handleLogout = () => {
    logout();
    router.push('/farmer/login');
  };

  if (isAuthPage) {
    return <>{children}</>;
  }

  return (
    <div className="flex h-screen bg-background overflow-hidden font-sans">
      
      {/* ── Mobile Sidebar Overlay ── */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 md:hidden animate-fade-in"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar ── */}
      <aside id="farmer-sidebar" aria-label="Farmer navigation" className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-surface border-r border-border-default
        transform transition-transform duration-300 ease-in-out flex flex-col
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        md:relative md:translate-x-0
      `}>
        {/* Brand */}
        <div className="flex items-center justify-between h-16 px-6 border-b border-border-subtle flex-shrink-0">
          <Link href="/farmer/dashboard" className="inline-flex min-h-11 items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
            <Sprout className="w-6 h-6 text-market" aria-hidden="true" />
            <span className="text-lg font-bold text-foreground tracking-tight">Farm Connect</span>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="md:hidden flex h-11 w-11 items-center justify-center rounded-lg text-foreground-secondary hover:text-foreground hover:bg-surface-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex min-h-11 items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-surface-muted text-foreground'
                    : 'text-foreground-secondary hover:bg-surface-muted hover:text-foreground'
                } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-market' : 'text-foreground-muted'}`} aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* User Profile / Logout */}
        <div className="p-4 border-t border-border-subtle flex-shrink-0">
          <div className="flex items-center gap-3 px-3 py-2 mb-2">
            <div className="w-8 h-8 bg-surface-muted rounded-full flex items-center justify-center border border-border-subtle">
              <span className="text-sm font-bold text-foreground">
                {user?.name?.charAt(0)?.toUpperCase() || 'F'}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">{user?.name || 'Farmer'}</p>
              <p className="text-xs text-foreground-muted truncate">Dashboard</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full min-h-11 flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium text-foreground-secondary hover:bg-red-50 hover:text-red-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:hover:bg-red-950 dark:hover:text-red-300"
          >
            <LogOut className="w-4 h-4 text-foreground-muted" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </aside>

      {/* ── Main Content Area ── */}
      <div className="flex-1 flex flex-col overflow-hidden relative">
        {/* Mobile Topbar */}
        <header className="md:hidden h-16 bg-surface border-b border-border-default flex items-center justify-between px-4 flex-shrink-0 z-10">
          <div className="flex items-center gap-2">
            <Sprout className="w-6 h-6 text-market" aria-hidden="true" />
            <span className="font-bold text-foreground tracking-tight">Portal</span>
          </div>
          <button
            onClick={() => setSidebarOpen(true)}
            className="flex h-11 w-11 items-center justify-center text-foreground-secondary rounded-lg hover:bg-surface-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            aria-label="Open navigation"
            aria-expanded={sidebarOpen}
            aria-controls="farmer-sidebar"
          >
            <Menu className="w-6 h-6" aria-hidden="true" />
          </button>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto bg-background">
          <div className="container-app py-6 md:py-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
