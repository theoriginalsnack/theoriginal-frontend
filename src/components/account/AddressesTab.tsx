import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { useAddresses, formatAddress, type Address } from '../../data/account';
import { errorMessage } from '../../lib/api';
import AddressForm from './AddressForm';

export default function AddressesTab() {
  const { addresses, isLoading, create, update, remove } = useAddresses();
  const [params, setParams] = useSearchParams();
  const [picked, setPicked] = useState<Address | null>(null);
  // "New" lives in the address bar, so the progress ring can open this form.
  const editing: Address | 'new' | null = picked ?? (params.get('edit') === '1' ? 'new' : null);
  const setEditing = (next: Address | 'new' | null) => {
    setPicked(next === 'new' ? null : next);
    setParams(next === 'new' ? { tab: 'addresses', edit: '1' } : { tab: 'addresses' }, { replace: true });
  };
  const [error, setError] = useState('');

  const handleRemove = async (id: string) => {
    if (!window.confirm('Remove this address?')) return;
    setError('');
    try {
      await remove.mutateAsync(id);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <section className="profile-section">
      <div className="profile-section-header">
        <h2>Saved addresses</h2>
        {!editing && <button type="button" className="profile-edit-btn" onClick={() => setEditing('new')}>+ Add address</button>}
      </div>

      {editing && (
        <AddressForm
          // A fresh form per address: switching from one "Edit" to another must not keep the first one's fields.
          key={editing === 'new' ? 'new' : editing.id}
          initial={editing === 'new' ? undefined : editing}
          onCancel={() => setEditing(null)}
          onSubmit={async (input) => {
            if (editing === 'new') await create.mutateAsync(input);
            else await update.mutateAsync({ id: editing.id, ...input });
            setEditing(null);
          }}
        />
      )}

      {error && <p className="form-error" role="alert">{error}</p>}
      {isLoading ? (
        <p className="profile-empty-text">Loading addresses…</p>
      ) : addresses.length === 0 && !editing ? (
        <div className="profile-empty">
          <p className="profile-empty-text">No saved addresses yet. Add one to check out faster.</p>
        </div>
      ) : (
        <ul className="profile-address-list">
          {addresses.map((a) => (
            <li key={a.id} className="profile-address-card">
              <div>
                <strong>{a.name}</strong>
                {a.phoneNumber && <span className="profile-address-phone"> · {a.phoneNumber}</span>}
                <p className="profile-address-text">{formatAddress(a)}</p>
              </div>
              <div className="profile-address-actions">
                <button type="button" className="profile-edit-btn" onClick={() => setEditing(a)}>Edit</button>
                <button type="button" className="profile-remove-btn" onClick={() => handleRemove(a.id)}>Remove</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
