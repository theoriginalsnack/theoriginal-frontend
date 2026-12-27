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
import { useCoinRules } from '../data/coins';
import { usePageMeta } from '../usePageMeta';
import { firstClearFor } from '../lib/clearedOrders';
import { clearGuestDraft } from '../lib/guestDetails';

interface PaymentResult {
  status: 'SUCCESS' | 'FAILED' | 'PENDING';
  orderId: string;
  orderStatus: string;
  transactionId?: string | null;
  totalAmount?: number;
  coins?: { used: number; toEarn: number; balance: number } | null;
}

/**
 * The payment gateway (Cashfree or PhonePe) sends the shopper back here with ?merchantOrderId=…. The result
 * always comes from the server (which asks the gateway), never from URL parameters.
 */
export default function PaymentStatusPage() {
  usePageMeta('Payment status');
  const [params] = useSearchParams();
  const merchantOrderId = params.get('merchantOrderId');
  const { refreshCart, clearCart } = useShop();
  const coinRules = useCoinRules();
  const { isLoggedIn, isLoading: authLoading, openLoginModal } = useAuth();
  const qc = useQueryClient();

  const result = useQuery({
    queryKey: ['payment-status', merchantOrderId, isLoggedIn],
    queryFn: () => api<PaymentResult>(isLoggedIn ? '/orders/payment/callback' : '/orders/guest/payment', { query: { merchantOrderId } }),
    enabled: Boolean(merchantOrderId) && !authLoading,
    retry: 1,
    // Banks sometimes take a moment: poll while the gateway still reports PENDING.
    refetchInterval: (q) => (q.state.data?.status === 'PENDING' ? 4000 : false),
  });

  const status = result.data?.status;
  useEffect(() => {
    if (status === 'SUCCESS') {
      // The server empties an account's bag itself; a guest's bag lives in this browser.
      if (isLoggedIn) void refreshCart();
      else if (merchantOrderId && firstClearFor(merchantOrderId)) {
        void clearCart();
        clearGuestDraft();
      }
      void qc.invalidateQueries({ queryKey: ['coins'] });
      void qc.invalidateQueries({ queryKey: ['orders'] });
    }
  }, [status, isLoggedIn, merchantOrderId, refreshCart, clearCart, qc]);

  if (!merchantOrderId) {
    return (
      <AuthCard title="Nothing to show here" subtitle="This page shows the result of an online payment.">
        <Link to="/profile?tab=orders" className="btn-primary auth-submit">View my orders</Link>
      </AuthCard>
    );
  }

  if (authLoading || result.isPending || status === 'PENDING') {
    return <AuthCard title="Confirming your payment…" subtitle="Please don't close this page. This usually takes a few seconds." ><div className="page-loader-spinner" aria-hidden="true" /></AuthCard>;
  }

  if (result.error && !isLoggedIn) {
    return (
      <AuthCard title="Sign in to see your payment" subtitle="Your payment is safe. If you ordered with your account, sign in to see the result.">
        <button type="button" className="btn-primary auth-submit" onClick={() => openLoginModal('sign-in')}>Sign in</button>
      </AuthCard>
    );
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
        {result.data!.coins && (result.data!.coins.used > 0 || result.data!.coins.toEarn > 0) && (
          <p className="auth-card-sub">
            {result.data!.coins.used > 0 && <>You used {result.data!.coins.used} TO Coins. </>}
            {result.data!.coins.toEarn > 0 && <>You’ll earn {result.data!.coins.toEarn} when this order is delivered. </>}
            Balance: {result.data!.coins.balance}.
          </p>
        )}
        {isLoggedIn ? (
          <Link to="/profile?tab=orders" className="btn-primary auth-submit">View my order</Link>
        ) : (
          <>
            <p className="auth-card-sub">
              We’ve sent the details to your email. Create an account with the same email to track this order
              {coinRules.enabled && coinRules.welcomeCoins > 0 ? `. Complete your profile to get ${coinRules.welcomeCoins} TO Coins.` : '.'}
            </p>
            <button type="button" className="btn-primary auth-submit" onClick={() => openLoginModal('sign-up')}>Create account</button>
          </>
        )}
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
