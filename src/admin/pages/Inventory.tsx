import { useState } from 'react';
import { DataTable, FormDialog, PageHeader, Badge } from '../kit';
import { useAdminAction, useAdminList } from '../data';
import { formatDateTime } from '../../lib/format';

interface InventoryRow {
  inventoryId: string;
  variant: { id: string; sku: string; name: string | null };
  product: { id: string; name: string };
  stock: { quantity: number; reserved: number; available: number; backorderAllowed: boolean; lowStockThreshold: number | null; isLowStock: boolean };
  updatedAt: string;
}

export default function Inventory() {
  const list = useAdminList<InventoryRow>('/inventory', { limit: 50 });
  const [editing, setEditing] = useState<InventoryRow | null>(null);
  const save = useAdminAction(({ id, body }: { id: string; body: Record<string, unknown> }) => [`/inventory/${id}`, { method: 'PUT', body }]);

  return (
    <>
      <PageHeader title="Inventory" description="On hand = in the warehouse. Reserved = sold but not yet shipped. Available = what shoppers can buy." />
      <DataTable
        rows={list.data?.items ?? []}
        isLoading={list.isPending}
        error={list.error}
        rowKey={(r) => r.inventoryId}
        empty="No stock records."
        page={list.page}
        hasMore={list.data?.hasMore}
        onPage={list.setPage}
        columns={[
          { header: 'Product', cell: (r) => `${r.product.name} · ${r.variant.name ?? ''}` },
          { header: 'SKU', cell: (r) => <code className="adm-code">{r.variant.sku}</code> },
          { header: 'On hand', cell: (r) => r.stock.quantity, className: 'adm-num' },
          { header: 'Reserved', cell: (r) => r.stock.reserved, className: 'adm-num' },
          { header: 'Available', cell: (r) => <>{r.stock.available} {r.stock.isLowStock && <Badge tone="warn">low</Badge>}</>, className: 'adm-num' },
          { header: 'Updated', cell: (r) => formatDateTime(r.updatedAt) },
          { header: '', cell: (r) => <button type="button" className="adm-btn" onClick={() => setEditing(r)}>Adjust</button> },
        ]}
      />
      {editing && (
        <FormDialog
          title={`Adjust ${editing.product.name} · ${editing.variant.name ?? editing.variant.sku}`}
          initial={{ quantity: editing.stock.quantity, lowStockThreshold: editing.stock.lowStockThreshold ?? undefined, backorderAllowed: editing.stock.backorderAllowed }}
          fields={[
            { name: 'quantity', label: 'On hand', type: 'number', required: true, hint: `Currently reserved for open orders: ${editing.stock.reserved}. On hand can't go below that.` },
            { name: 'lowStockThreshold', label: 'Low-stock alert at', type: 'number' },
            { name: 'backorderAllowed', label: 'Allow orders when out of stock', type: 'checkbox' },
          ]}
          onSubmit={(v) => save.mutateAsync({ id: editing.inventoryId, body: { quantity: v.quantity, lowStockThreshold: v.lowStockThreshold, backorderAllowed: v.backorderAllowed } })}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
