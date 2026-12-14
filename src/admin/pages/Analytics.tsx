import { useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { inr } from '../../lib/format';
import { useCatalog } from '../../data/catalog';
import { DataTable, PageHeader, type Column } from '../kit';

interface Sales { productId: string; name: string; unitsSold: number; revenue: number }
interface Returns { productId: string; name: string; unitsOrdered: number; unitsReturned: number; returnRatePct: number }
interface Rated { productId: string; name: string; averageRating: number; reviewCount: number }
interface Wished { productId: string; count: number }

const PERIODS = [
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: 'all', label: 'All time' },
];

/** One report card: fetches `path` and renders it as a table. */
function Report<T>({ title, hint, path, query, pick, columns, empty }: {
  title: string;
  hint?: string;
  path: string;
  query?: Record<string, string | number>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- each report picks from its own response shape
  pick?: (res: any) => T[];
  columns: Column<T>[];
  empty: string;
}) {
  const q = useQuery({
    queryKey: ['admin', 'analytics', path, query],
    queryFn: async () => {
      const res = await api<unknown>(path, { query });
      return pick ? pick(res) : (res as T[]);
    },
  });
  return (
    <section className="adm-card">
      <h2>{title}</h2>
      {hint && <p className="adm-muted">{hint}</p>}
      <DataTable rows={q.data ?? []} isLoading={q.isPending} error={q.error} rowKey={(r) => (r as { productId: string }).productId} empty={empty} columns={columns} />
    </section>
  );
}

const num = <T,>(header: string, cell: (r: T) => ReactNode): Column<T> => ({ header, cell, className: 'adm-num' });

export default function Analytics() {
  const [period, setPeriod] = useState('30d');
  const { products } = useCatalog();
  const nameOf = (id: string) => products.find((p) => p.productId === id)?.name ?? 'Unlisted product';
  const p = { period };

  return (
    <>
      <PageHeader
        title="Analytics"
        description="What sells, what comes back and what people want."
        actions={
          <select className="adm-select" value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Period">
            {PERIODS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        }
      />
      <div className="adm-grid-2">
        <Report<Sales>
          title="Sales by product"
          path="/analytics/sales-per-product"
          query={{ ...p, limit: 20 }}
          empty="No sales in this period yet."
          columns={[{ header: 'Product', cell: (r) => r.name }, num('Units', (r: Sales) => r.unitsSold), num('Revenue', (r: Sales) => inr(r.revenue))]}
        />
        <Report<Sales>
          title="Slow movers"
          hint="Live products with no or few sales."
          path="/analytics/least-selling"
          query={{ ...p, limit: 10 }}
          pick={(res: { zeroSales: Sales[]; lowSales: Sales[] }) => [...res.zeroSales, ...res.lowSales.filter((l) => !res.zeroSales.some((z) => z.productId === l.productId))]}
          empty="Every product is selling."
          columns={[{ header: 'Product', cell: (r) => r.name }, num('Units', (r: Sales) => r.unitsSold)]}
        />
        <Report<Returns>
          title="Highest return rate"
          path="/analytics/highest-return-rate"
          query={{ ...p, limit: 10 }}
          empty="Not enough orders to compare yet."
          columns={[{ header: 'Product', cell: (r) => r.name }, num('Returned', (r: Returns) => `${r.unitsReturned}/${r.unitsOrdered}`), num('Rate', (r: Returns) => `${r.returnRatePct}%`)]}
        />
        <Report<Rated>
          title="Low rated"
          hint="Average under 3★ with at least 3 reviews."
          path="/analytics/low-rated"
          empty="No poorly rated products."
          columns={[{ header: 'Product', cell: (r) => r.name }, num('Rating', (r: Rated) => `${r.averageRating}★`), num('Reviews', (r: Rated) => r.reviewCount)]}
        />
        <Report<Wished>
          title="Most wishlisted"
          path="/wishlist/analytics/top"
          empty="No wishlists yet."
          columns={[{ header: 'Product', cell: (r) => nameOf(r.productId) }, num('Saved by', (r: Wished) => r.count)]}
        />
      </div>
    </>
  );
}
