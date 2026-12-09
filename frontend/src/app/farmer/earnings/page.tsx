'use client';

import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import ProtectedRoute from '@/components/common/ProtectedRoute';
import { TrendingUp, IndianRupee, Package, Clock, CreditCard, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import Button from '@/components/ui/button';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

const PERIODS = [
  { key: 'week', label: 'This week' },
  { key: 'month', label: 'This month' },
  { key: 'quarter', label: 'Last 3 months' }
];

const generateChartData = (orders: any[]) => {
  if (!Array.isArray(orders) || orders.length === 0) return [];

  const grouped = orders.reduce((acc: any, order: any) => {
    const date = new Date(order.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    if (!acc[date]) acc[date] = 0;
    acc[date] += parseFloat(order.total_amount);
    return acc;
  }, {});

  return Object.keys(grouped).map(date => ({
    name: date,
    revenue: grouped[date]
  })).reverse();
};

function EarningsContent() {
  const [period, setPeriod] = useState('month');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const retryFetchRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const fetchEarnings = () => {
      setLoading(true);
      setLoadError(false);
      axios.get(`${API}/farmer/earnings?period=${period}`)
        .then(res => {
          setData(res.data.data);
          if (!res.data.data || typeof res.data.data !== 'object') setLoadError(true);
        })
        .catch(error => {
          console.error('Failed to load earnings:', error);
          setData(null);
          setLoadError(true);
        })
        .finally(() => setLoading(false));
    };

    retryFetchRef.current = fetchEarnings;
    fetchEarnings();
  }, [period]);

  const chartData = generateChartData(data?.orders || []);

  const formatPrice = (price: string | number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(parseFloat(price as string));

  const summary = data?.summary;
  const summaryCards = [
    { label: 'Total revenue', value: summary?.totalEarned == null ? '—' : formatPrice(summary.totalEarned), icon: IndianRupee },
    { label: 'Pending cash', value: summary?.pendingAmount == null ? '—' : formatPrice(summary.pendingAmount), icon: Clock },
    { label: 'Total orders', value: summary?.totalOrders ?? '—', icon: Package },
    { label: 'Paid orders', value: summary?.paidOrders ?? '—', icon: TrendingUp }
  ];

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">Earnings</h1>
          <p className="mt-1 text-sm text-foreground-secondary">Review order totals and payment status.</p>
        </div>

        {/* Period selector */}
        <div className="flex max-w-full gap-2 overflow-x-auto rounded-xl bg-surface-muted p-1.5 scrollbar-hide" role="group" aria-label="Earnings period">
          {PERIODS.map(p => (
            <button key={p.key} type="button" onClick={() => setPeriod(p.key)} aria-pressed={period === p.key}
              className={`min-h-11 shrink-0 rounded-lg border border-control-boundary bg-surface px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 ${
                period === p.key
                  ? 'text-foreground shadow-sm'
                  : 'text-foreground-secondary hover:bg-surface-muted hover:text-foreground'
              }`}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4" role="status" aria-label="Loading earnings">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map(i => <div key={i} className="card h-32 animate-pulse p-5"><div className="h-4 w-24 rounded bg-surface-muted" /><div className="mt-8 h-7 w-32 rounded bg-surface-muted" /></div>)}
          </div>
          <div className="card h-80 animate-pulse" />
        </div>
      ) : loadError ? (
        <div role="alert" className="card mx-auto max-w-xl p-6 text-center sm:p-8">
          <AlertCircle className="mx-auto mb-4 h-10 w-10 text-red-700 dark:text-red-400" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold text-foreground">We couldn’t load earnings.</h2>
          <p className="mt-2 text-sm text-foreground-secondary">Check your connection, then try loading this period again.</p>
          <Button type="button" onClick={() => retryFetchRef.current?.()} className="mt-6 min-h-11 border border-control-boundary px-5 dark:bg-primary-950 dark:text-white dark:hover:bg-primary-900">
            Try again
          </Button>
        </div>
      ) : (
        <div className="space-y-8">
          
          {/* Summary cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {summaryCards.map(card => (
              <div key={card.label} className="card flex min-h-36 flex-col justify-between p-5">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-surface-muted text-foreground-secondary">
                  <card.icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="mt-5">
                  <p className="text-2xl font-bold tabular-nums text-foreground">{card.value}</p>
                  <p className="mt-1 text-sm text-foreground-secondary">{card.label}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Chart Section */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <div className="card flex h-80 min-w-0 flex-col p-4 sm:h-96 sm:p-6 lg:col-span-2">
              <h2 className="mb-5 font-display text-lg font-semibold text-foreground">Revenue by order date</h2>
              <div className="h-0 min-h-0 w-full flex-1">
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="rgb(var(--market-teal))" stopOpacity={0.24}/>
                          <stop offset="95%" stopColor="rgb(var(--market-teal))" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-subtle)" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'var(--foreground-secondary)', fontSize: 12 }} dy={10} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--foreground-secondary)', fontSize: 12 }} />
                      <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: '1px solid var(--border-subtle)', backgroundColor: 'var(--surface)', color: 'var(--foreground)' }}
                        formatter={(value: number) => [formatPrice(value), 'Revenue']}
                      />
                      <Area type="monotone" dataKey="revenue" stroke="rgb(var(--market-teal))" strokeWidth={2} fillOpacity={1} fill="url(#colorRevenue)" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center text-center text-foreground-secondary">
                    <TrendingUp className="mb-3 h-10 w-10 text-foreground-muted" aria-hidden="true" />
                    <p className="text-sm">No dated orders to chart for this period.</p>
                    <Link href="/farmer/orders" className="mt-3 inline-flex min-h-11 items-center rounded-lg px-3 font-semibold text-primary-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-primary-400">
                      Review orders
                    </Link>
                  </div>
                )}
              </div>
            </div>

            <div className="card flex flex-col overflow-hidden lg:col-span-1">
              <div className="border-b border-border-subtle bg-surface p-4 sm:p-5">
                <h2 className="font-display text-lg font-semibold text-foreground">Recent orders</h2>
              </div>
              <div className="max-h-96 flex-1 overflow-y-auto">
                {Array.isArray(data?.orders) && data.orders.length === 0 ? (
                   <div className="p-6 text-center sm:p-8">
                     <CreditCard className="mx-auto mb-3 h-10 w-10 text-foreground-muted" aria-hidden="true" />
                     <p className="text-sm text-foreground-secondary">No orders in this period yet.</p>
                     <Link href="/farmer/orders" className="mt-3 inline-flex min-h-11 items-center rounded-lg px-3 font-semibold text-primary-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-primary-400">
                       Review incoming orders
                     </Link>
                   </div>
                ) : !Array.isArray(data?.orders) ? (
                  <div className="p-6 text-sm text-foreground-secondary">
                    Order details are unavailable for this period.
                    <Link href="/farmer/orders" className="mt-2 inline-flex min-h-11 items-center rounded-lg px-2 font-semibold text-primary-700 underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-primary-400">Open orders</Link>
                  </div>
                ) : (
                  <div className="divide-y divide-border-subtle">
                    {data?.orders?.slice(0, 10).map((order: any) => (
                      <div key={order.id} className="space-y-2 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <p className="min-w-0 break-all font-semibold text-foreground">{order.order_number}</p>
                          <p className="min-w-0 break-words text-right font-semibold tabular-nums text-foreground">{formatPrice(order.total_amount)}</p>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                          <span className="text-foreground-secondary">{new Date(order.created_at).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}</span>
                          <span className="rounded-md border border-border-subtle bg-surface-muted px-2.5 py-1 font-medium text-foreground-secondary">
                            {order.payment_status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}

export default function EarningsPage() {
  return (
    <ProtectedRoute allowedRoles={['farmer']} redirectTo="/farmer/login">
      <EarningsContent />
    </ProtectedRoute>
  );
}
