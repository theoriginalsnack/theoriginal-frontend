import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import type { Manufacturer } from '../../config/manufacturers';
import { ActionButton, DataTable, FormDialog, PageHeader, type FormFieldSpec } from '../kit';
import { useAdminAction } from '../data';

const FIELDS: FormFieldSpec[] = [
  { name: 'name', label: 'Name', required: true },
  { name: 'address', label: 'Address', type: 'textarea', required: true },
  { name: 'fssai', label: 'FSSAI licence number', required: true, hint: '14 digits' },
  { name: 'gstin', label: 'GSTIN (optional)', hint: 'Leave empty to hide it on the page.' },
  { name: 'batchCode', label: 'Batch code (optional)', hint: 'Leave empty to hide it on the page. For more than one, separate with commas.' },
];

/** The units shown on the public /manufacturers page. */
export default function Manufacturers() {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ['admin', '/manufacturers'], queryFn: () => api<Manufacturer[]>('/manufacturers') });
  const [editing, setEditing] = useState<Manufacturer | 'new' | null>(null);
  const save = useAdminAction(({ id, body }: { id?: string; body: object }) => [id ? `/manufacturers/${id}` : '/manufacturers', { method: id ? 'PUT' : 'POST', body }]);
  const remove = useAdminAction((id: string) => [`/manufacturers/${id}`, { method: 'DELETE' }]);
  const refreshPage = () => qc.invalidateQueries({ queryKey: ['manufacturers'] });
  return (
    <>
      <PageHeader
        title="Manufacturers"
        description="Shown on the manufacturer details page, whose address is printed on your packs."
        actions={
          <>
            <a href="/manufacturers" target="_blank" rel="noopener noreferrer" className="adm-btn">See the page</a>
            <button type="button" className="adm-btn adm-btn-primary" onClick={() => setEditing('new')}>Add manufacturer</button>
          </>
        }
      />
      <DataTable
        rows={list.data ?? []}
        isLoading={list.isPending}
        error={list.error}
        rowKey={(m) => m.id}
        empty="No manufacturers yet. The page printed on your packs is empty until you add one."
        columns={[
          { header: 'Name', cell: (m) => <strong>{m.name}</strong> },
          { header: 'Address', cell: (m) => m.address },
          { header: 'FSSAI', cell: (m) => m.fssai },
          { header: 'GSTIN', cell: (m) => m.gstin ?? '—' },
          { header: 'Batch code', cell: (m) => m.batchCode ?? '—' },
          {
            header: '',
            cell: (m) => (
              <div className="adm-actions adm-actions-left">
                <button type="button" className="adm-btn" onClick={() => setEditing(m)}>Edit</button>
                <ActionButton label="Delete" tone="danger" confirm={`Delete ${m.name}? It will disappear from the manufacturer details page.`} run={() => remove.mutateAsync(m.id).then(refreshPage)} />
              </div>
            ),
          },
        ]}
      />
      {editing && (
        <FormDialog
          title={editing === 'new' ? 'Add manufacturer' : `Edit ${editing.name}`}
          fields={FIELDS}
          initial={editing === 'new' ? {} : editing}
          onClose={() => setEditing(null)}
          onSubmit={(body) => save.mutateAsync({ id: editing === 'new' ? undefined : editing.id, body }).then(refreshPage)}
        />
      )}
    </>
  );
}
