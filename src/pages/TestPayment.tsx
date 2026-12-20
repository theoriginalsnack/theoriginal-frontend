import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import '../styles/checkout.css';
import AuthCard from '../components/AuthCard';
import { api, errorMessage } from '../lib/api';
import { inr } from '../lib/format';
import { usePageMeta } from '../usePageMeta';

/** Stand-in for the bank page, on a developer's computer only (the backend offers it when PAYMENT_GATEWAY=test). */
export default function TestPayment() {
  usePageMeta('Test payment');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const id = params.get('merchantOrderId') ?? '';
  const finish = async (outcome: 'COMPLETED' | 'FAILED') => {
    setBusy(true);
    try {
      await api('/orders/test-payment', { method: 'POST', body: { merchantOrderId: id, outcome } });
      navigate(`/payment/status?merchantOrderId=${encodeURIComponent(id)}`, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };
  return (
    <AuthCard title="Test payment" subtitle={`${inr(Number(params.get('amount') ?? 0) / 100)} · This page is only on this computer. No real money moves.`}>
      <div className="tp-actions">
        <button type="button" className="btn-primary" disabled={busy} onClick={() => void finish('COMPLETED')}>Pay now (success)</button>
        <button type="button" className="btn-secondary" disabled={busy} onClick={() => void finish('FAILED')}>Make it fail</button>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
    </AuthCard>
  );
}
