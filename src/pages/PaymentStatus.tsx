import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import AuthCard from '../components/AuthCard';
import DeliveryRoute from '../components/DeliveryRoute';
import { LAST_ORDER_DEST_KEY, originFor } from '../config/order.config';
import { api, errorMessage } from '../lib/api';
import { inr } from '../lib/format';
import { useShop } from '../context/ShopContext';
import { useAuth } from '../context/AuthContext';
import { usePageMeta } from '../usePageMeta';

interface PaymentResult {
  status: 'SUCCESS' | 'FAILED' | 'PENDING';
  orderId: string;
  orderStatus: string;
  transactionId?: string | null;
  totalAmount?: number;
}

/**
 * The payment gateway (Cashfree or PhonePe) sends the shopper back here with ?merchantOrderId=…. The result
 * always comes from the server (which asks the gateway), never from URL parameters.
 */
export default function PaymentStatusPage() {
  usePageMeta('Payment status');
  const [params] = useSearchParams();
  const merchantOrderId = params.get('merchantOrderId');
  const { refreshCart } = useShop();
  const { isLoggedIn, isLoading: authLoading, openLoginModal } = useAuth();
  const qc = useQueryClient();

  const result = useQuery({
    queryKey: ['payment-status', merchantOrderId],
    queryFn: () => api<PaymentResult>('/orders/payment/callback', { query: { merchantOrderId } }),
    enabled: Boolean(merchantOrderId) && isLoggedIn,
    // Banks sometimes take a moment: poll while the gateway still reports PENDING.
    refetchInterval: (q) => (q.state.data?.status === 'PENDING' ? 4000 : false),
  });

  const status = result.data?.status;
  useEffect(() => {
    if (status === 'SUCCESS') {
      void refreshCart();
      void qc.invalidateQueries({ queryKey: ['orders'] });
    }
  }, [status, refreshCart, qc]);

  if (!merchantOrderId) {
    return (
      <AuthCard title="Nothing to show here" subtitle="This page shows the result of an online payment.">
        <Link to="/profile?tab=orders" className="btn-primary auth-submit">View my orders</Link>
      </AuthCard>
    );
  }

  if (!authLoading && !isLoggedIn) {
    return (
      <AuthCard title="Sign in to see your payment" subtitle="Your payment is safe. Sign in with the account you ordered from to see the result.">
        <button type="button" className="btn-primary auth-submit" onClick={() => openLoginModal('sign-in')}>Sign in</button>
      </AuthCard>
    );
  }

  if (authLoading || result.isPending || status === 'PENDING') {
    return <AuthCard title="Confirming your payment…" subtitle="Please don't close this page. This usually takes a few seconds." ><div className="page-loader-spinner" aria-hidden="true" /></AuthCard>;
  }

  if (result.error) {
    return (
      <AuthCard title="We couldn't confirm the payment" subtitle={errorMessage(result.error)}>
        <p className="auth-card-sub">If money left your account, it will either be confirmed shortly or refunded automatically.</p>
        <Link to="/profile?tab=orders" className="btn-primary auth-submit">Check my orders</Link>
      </AuthCard>
    );
  }

  if (status === 'SUCCESS') {
    let destCity = 'your city';
    let destState = '';
    try {
      const raw = sessionStorage.getItem(LAST_ORDER_DEST_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { city?: string; state?: string };
        if (parsed.city) destCity = parsed.city;
        if (parsed.state) destState = parsed.state;
      }
    } catch {
      /* storage unavailable */
    }
    const dispatchOrigin = originFor(destState, destCity);

    return (
      <AuthCard
        title="Payment successful"
        subtitle={`Order #${result.data!.orderId.slice(-8).toUpperCase()} is confirmed${result.data!.totalAmount ? ` · ${inr(result.data!.totalAmount)}` : ''}.`}
      >
        <DeliveryRoute
          mode="confirmation"
          origin={dispatchOrigin}
          destinationState={destState}
          destinationCity={destCity}
        />
        <Link to="/profile?tab=orders" className="btn-primary auth-submit">View my order</Link>
        <Link to="/products" className="auth-link-btn">Keep shopping</Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Payment didn't go through" subtitle="No money was taken. Your bag is still saved, so you can try again.">
      <Link to="/checkout" className="btn-primary auth-submit">Try again</Link>
      <Link to="/cart" className="auth-link-btn">Back to bag</Link>
    </AuthCard>
  );
}
