import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, errorMessage } from '../../lib/api';
import { PageHeader } from '../kit';

interface Module { id: string; key: string; name: string; description: string | null; permissions: { id: string; action: string }[] }
interface RoleGrants { grants: { permissionId: string }[] }
const ACTIONS = ['READ', 'WRITE', 'UPDATE', 'DELETE'];
const EDITABLE_ROLES = ['SITE_ADMIN', 'SELLER', 'USER'];

/** What each role may do per module. Store owners (DELIGHT_ADMIN) always have everything. */
export default function Permissions() {
  const [role, setRole] = useState('SITE_ADMIN');
  const modules = useQuery({ queryKey: ['admin', 'perm-modules'], queryFn: () => api<Module[]>('/permissions/modules') });
  const grants = useQuery({ queryKey: ['admin', 'perm-role', role], queryFn: () => api<RoleGrants>(`/permissions/role/${role}`) });
  return (
    <>
      <PageHeader
        title="Roles & permissions"
        description="Choose what each role can see and change. Store owners always have full access."
        actions={
          <select className="adm-select" value={role} onChange={(e) => setRole(e.target.value)} aria-label="Role">
            {EDITABLE_ROLES.map((r) => <option key={r} value={r}>{r.replace('_', ' ').toLowerCase()}</option>)}
          </select>
        }
      />
      {modules.data && grants.data && (
        // Remount per role/data so the checkbox state starts from what's saved.
        <Matrix key={`${role}-${grants.dataUpdatedAt}`} role={role} modules={modules.data} granted={grants.data.grants.map((g) => g.permissionId)} />
      )}
    </>
  );
}

function Matrix({ role, modules, granted }: { role: string; modules: Module[]; granted: string[] }) {
  const qc = useQueryClient();
  const [checked, setChecked] = useState<Set<string>>(() => new Set(granted));
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const original = new Set(granted);
  const grant = [...checked].filter((id) => !original.has(id));
  const revoke = [...original].filter((id) => !checked.has(id));

  const save = async () => {
    setBusy(true);
    setStatus(null);
    try {
      await api(`/permissions/role/${role}`, { method: 'PUT', body: { grant, revoke } });
      await qc.invalidateQueries({ queryKey: ['admin'] });
      setStatus({ ok: true, text: 'Permissions updated.' });
    } catch (err) {
      setStatus({ ok: false, text: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead><tr><th scope="col">Module</th>{ACTIONS.map((a) => <th key={a} scope="col" className="adm-center">{a.toLowerCase()}</th>)}</tr></thead>
          <tbody>
            {modules.map((m) => (
              <tr key={m.id}>
                <th scope="row"><strong>{m.name}</strong>{m.description && <span className="adm-muted adm-block">{m.description}</span>}</th>
                {ACTIONS.map((a) => {
                  const p = m.permissions.find((x) => x.action === a);
                  return (
                    <td key={a} className="adm-center">
                      {p && (
                        <input
                          type="checkbox"
                          aria-label={`${m.name} ${a.toLowerCase()}`}
                          checked={checked.has(p.id)}
                          onChange={(e) => setChecked((prev) => { const next = new Set(prev); if (e.target.checked) next.add(p.id); else next.delete(p.id); return next; })}
                        />
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {status && <p className={status.ok ? 'adm-success' : 'adm-error'} role="status">{status.text}</p>}
      <div className="adm-actions">
        <button type="button" className="adm-btn adm-btn-primary" onClick={save} disabled={busy || (grant.length === 0 && revoke.length === 0)}>
          {busy ? 'Saving…' : `Save changes${grant.length + revoke.length ? ` (${grant.length + revoke.length})` : ''}`}
        </button>
      </div>
    </>
  );
}
