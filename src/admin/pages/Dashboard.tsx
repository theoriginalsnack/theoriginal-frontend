import { useState } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { inr } from '../../lib/format';
import { DataTable, PageHeader, StatCard } from '../kit';

interface Summary { period: string; revenue: number; orderCount: number; unitsSold: number; averageOrderValue: number; revenueGrowthPct: number | null; series: { date: string; revenue: number }[] }
interface ProductStat { productId: string; name: string; unitsSold?: number; revenue?: number; returnRate?: number; averageRating?: number }
interface LowStock { inventoryId?: string; product?: { name: string }; variant?: { name: string | null; sku: string }; stock?: { available: number } }

const PERIODS = [
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: 'all', label: 'All time' },
];

export default function Dashboard() {
  const [period, setPeriod] = useState('30d');
  const summary = useQuery({ queryKey: ['admin', 'summary', period], queryFn: () => api<Summary>('/analytics/sales-summary', { query: { period } }) });
  const top = useQuery({ queryKey: ['admin', 'top', period], queryFn: () => api<ProductStat[]>('/analytics/top-selling', { query: { period, limit: 5 } }) });
  const lowStock = useQuery({ queryKey: ['admin', 'low-stock'], queryFn: () => api<{ items: LowStock[] }>('/inventory/alerts/low-stock') });
  const s = summary.data;
  const max = Math.max(1, ...(s?.series ?? []).map((p) => p.revenue));

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Sales at a glance."
        actions={
          <select className="adm-select" value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Period">
            {PERIODS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>
        }
      />
      <div className="adm-stats">
        <StatCard label="Revenue" value={s ? inr(s.revenue) : '—'} hint={s?.revenueGrowthPct != null ? `${s.revenueGrowthPct >= 0 ? '▲' : '▼'} ${Math.abs(s.revenueGrowthPct).toFixed(1)}% vs previous period` : undefined} />
        <StatCard label="Orders" value={s?.orderCount ?? '—'} />
        <StatCard label="Units sold" value={s?.unitsSold ?? '—'} />
        <StatCard label="Average order" value={s ? inr(s.averageOrderValue) : '—'} />
      </div>

      {s && s.series.length > 0 && (
        <section className="adm-card">
          <h2>Revenue by day</h2>
          <div className="adm-bars" role="img" aria-label="Revenue by day">
            {s.series.map((p) => (
              <div key={p.date} className="adm-bar" style={{ height: `${Math.max(2, (p.revenue / max) * 100)}%` }} title={`${p.date}: ${inr(p.revenue)}`} />
            ))}
          </div>
        </section>
      )}

      <div className="adm-grid-2">
        <section className="adm-card">
          <h2>Top sellers</h2>
          <DataTable
            rows={top.data ?? []}
            isLoading={top.isPending}
            error={top.error}
            rowKey={(r) => r.productId}
            empty="No sales in this period yet."
            columns={[
              { header: 'Product', cell: (r) => r.name },
              { header: 'Units', cell: (r) => r.unitsSold ?? 0, className: 'adm-num' },
              { header: 'Revenue', cell: (r) => inr(r.revenue ?? 0), className: 'adm-num' },
            ]}
          />
        </section>
        <section className="adm-card">
          <h2>Low stock</h2>
          <DataTable
            rows={lowStock.data?.items ?? []}
            isLoading={lowStock.isPending}
            error={lowStock.error}
            rowKey={(r) => r.inventoryId ?? `${r.variant?.sku}`}
            empty="Everything is well stocked."
            columns={[
              { header: 'Product', cell: (r) => `${r.product?.name ?? ''} · ${r.variant?.name ?? r.variant?.sku ?? ''}` },
              { header: 'Available', cell: (r) => r.stock?.available ?? '—', className: 'adm-num' },
            ]}
          />
          <Link to="/admin/inventory" className="adm-link">Manage inventory →</Link>
        </section>
      </div>
    </>
  );
}
