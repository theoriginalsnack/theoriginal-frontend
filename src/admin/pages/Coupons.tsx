import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatDate, inr } from '../../lib/format';
import { ActionButton, Badge, DataTable, FormDialog, PageHeader, type FormFieldSpec } from '../kit';
import { useAdminAction, useAdminList } from '../data';

interface CouponRow { id: string; code: string; isActive: boolean; validFrom: string; validUntil: string; usedCount: number }
interface CouponDetail extends CouponRow {
  discount: string;
  isPercentage: boolean;
  description: string | null;
  usageLimit: number | null;
  perUserLimit: number | null;
  firstOrderOnly: boolean;
  minCartValue: string | null;
  maxDiscountValue: string | null;
}

const FIELDS: FormFieldSpec[] = [
  { name: 'code', label: 'Code', required: true, hint: 'Uppercase letters, numbers, - or _ (e.g. DIWALI10)' },
  { name: 'description', label: 'Description (shown to shoppers)' },
  { name: 'discount', label: 'Discount', type: 'number', required: true, step: '0.01' },
  { name: 'isPercentage', label: 'Discount is a percentage', type: 'checkbox' },
  { name: 'maxDiscountValue', label: 'Maximum discount (₹)', type: 'number', hint: 'Caps percentage coupons' },
  { name: 'minCartValue', label: 'Minimum order value (₹)', type: 'number' },
  { name: 'validFrom', label: 'Valid from', type: 'date', required: true },
  { name: 'validUntil', label: 'Valid until', type: 'date', required: true, endOfDay: true },
  { name: 'usageLimit', label: 'Total uses allowed', type: 'number' },
  { name: 'perUserLimit', label: 'Uses per customer', type: 'number' },
  { name: 'firstOrderOnly', label: "Only for a customer's first order", type: 'checkbox' },
  { name: 'isActive', label: 'Active', type: 'checkbox' },
];

export default function Coupons() {
  const list = useAdminList<CouponRow>('/coupons');
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const detail = useQuery({
    queryKey: ['admin', 'coupon', editing],
    queryFn: () => api<CouponDetail>(`/coupons/${editing}`),
    enabled: Boolean(editing && editing !== 'new'),
  });
  const save = useAdminAction(({ id, body }: { id?: string; body: Record<string, unknown> }) => (id ? [`/coupons/${id}`, { method: 'PUT', body }] : ['/coupons', { method: 'POST', body }]));
  const remove = useAdminAction((id: string) => [`/coupons/${id}`, { method: 'DELETE' }]);

  const initial =
    editing === 'new'
      ? { isActive: true, isPercentage: true, validFrom: new Date().toISOString() }
      : detail.data && { ...detail.data, discount: Number(detail.data.discount) };

  return (
    <>
      <PageHeader title="Coupons" description="Codes shoppers enter at checkout." actions={<button type="button" className="adm-btn adm-btn-primary" onClick={() => setEditing('new')}>New coupon</button>} />
      <DataTable
        rows={list.data?.items ?? []}
        isLoading={list.isPending}
        error={list.error}
        rowKey={(c) => c.id}
        empty="No coupons yet."
        page={list.page}
        hasMore={list.data?.hasMore}
        onPage={list.setPage}
        columns={[
          { header: 'Code', cell: (c) => <code className="adm-code">{c.code}</code> },
          { header: 'Valid', cell: (c) => `${formatDate(c.validFrom)} – ${formatDate(c.validUntil)}` },
          { header: 'Used', cell: (c) => c.usedCount, className: 'adm-num' },
          { header: 'Status', cell: (c) => (c.isActive && new Date(c.validUntil) > new Date() ? <Badge tone="good">active</Badge> : <Badge>inactive</Badge>) },
          {
            header: 'Actions',
            cell: (c) => (
              <div className="adm-actions adm-actions-left">
                <button type="button" className="adm-btn" onClick={() => setEditing(c.id)}>Edit</button>
                <ActionButton label="Delete" tone="danger" confirm={`Delete coupon ${c.code}?`} run={() => remove.mutateAsync(c.id)} />
              </div>
            ),
          },
        ]}
      />
      {editing && initial && (
        <FormDialog
          title={editing === 'new' ? 'New coupon' : `Edit ${detail.data?.code}`}
          fields={editing === 'new' ? FIELDS : FIELDS.filter((f) => f.name !== 'code')}
          initial={initial}
          onClose={() => setEditing(null)}
          onSubmit={async (v) => {
            const body: Record<string, unknown> = { ...v, code: v.code ? String(v.code).toUpperCase() : undefined };
            for (const k of ['maxDiscountValue', 'minCartValue', 'usageLimit', 'perUserLimit']) if (body[k] === undefined && editing !== 'new') body[k] = null;
            await save.mutateAsync({ id: editing === 'new' ? undefined : editing, body });
          }}
        />
      )}
      {editing && editing !== 'new' && detail.isPending && <p className="adm-muted">Loading coupon…</p>}
      <p className="adm-muted adm-footnote">Discount preview: a 10% code with a ₹100 cap saves at most {inr(100)} per order.</p>
    </>
  );
}
