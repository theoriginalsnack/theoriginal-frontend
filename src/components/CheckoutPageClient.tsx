import { BoxTaxRows, BoxNudge, GstIncludedNote, FreeDeliveryNudge } from './BoxTaxRows';
import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useShop } from '../context/ShopContext';
import { useAuth } from '../context/AuthContext';
import { useAddresses, formatAddress } from '../data/account';
import { api, errorMessage } from '../lib/api';
import { inr } from '../lib/format';
import { pay, type CheckoutSession, type GatewayId, type PaymentOptions } from '../lib/payments';
import AddressForm from './account/AddressForm';
import DeliveryRoute from './DeliveryRoute';
import PageLoader from './PageLoader';
import Nav from './Nav';
import Footer from './Footer';
import { LAST_ORDER_DEST_KEY, originFor } from '../config/order.config';

type PaymentMethod = 'UPI' | 'COD';

interface CouponSuggestion {
  id: string;
  code: string;
  description: string | null;
  discountPreview: number;
}

interface PlaceOrderResult {
  orderId: string;
  status: 'PAYMENT_PENDING' | 'CONFIRMED';
  checkout?: CheckoutSession;
  merchantOrderId?: string;
  totalAmount?: number;
}

interface ShippingQuote {
  serviceable: boolean | null;
  fee: number;
  feeMode: 'FREE' | 'COURIER_RATE';
  etd: string | null;
  estimatedDays: number | null;
}

/**
 * Checkout: address → coupon → payment → place order (POST /orders).
 * Totals shown are the server's (cart summary + shipping quote); online payment opens the gateway the
 * backend picked (Cashfree or PhonePe, see lib/payments) and the result is confirmed on /payment/status.
 * Cash on delivery confirms immediately.
 */
export default function CheckoutPageClient() {
  const { cart, cartTotal, discount, payable, appliedCoupon, cartId, refreshCart, guardOrder, isCartLoading } = useShop();
  const { isLoggedIn, isLoading, openLoginModal } = useAuth();
  const { addresses, isLoading: addressesLoading, create: createAddress } = useAddresses();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const [addressId, setAddressId] = useState<string | null>(null);
  const [addingAddress, setAddingAddress] = useState(false);
  const [payment, setPayment] = useState<PaymentMethod>('UPI');
  const [giftWrapped, setGiftWrapped] = useState(false);
  const [message, setMessage] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponBusy, setCouponBusy] = useState(false);
  const [error, setError] = useState('');
  const [placing, setPlacing] = useState(false);
  const [confirmed, setConfirmed] = useState<{ orderId: string; total: number; city: string; state: string } | null>(null);
  // One key per checkout attempt: a double-click or retry can't create two orders.
  const idempotencyKey = useRef(crypto.randomUUID());
  // Coupons this cart qualifies for, so nobody has to hunt for a code.
  const suggestions = useQuery({
    queryKey: ['coupon-suggestions', cartId, cartTotal],
    queryFn: () => api<{ applicable: CouponSuggestion[] }>(`/coupons/suggestions/${cartId}`),
    enabled: Boolean(cartId) && !appliedCoupon,
  });

  // Pick the most recent address once they load.
  const selectedAddressId = addressId ?? addresses[0]?.id ?? null;
  const selectedAddress = addresses.find((a) => a.id === selectedAddressId) ?? null;
  const codAllowed = cart.length > 0 && cart.every((l) => l.codAllowed);
  // Cash on delivery only when every item allows it; otherwise online payment.
  const paymentMethod: PaymentMethod = codAllowed ? payment : 'UPI';

  // Online gateways enabled on the server (PAYMENT_GATEWAY=phonepe | cashfree | both).
  const paymentOptions = useQuery({
    queryKey: ['payment-options'],
    queryFn: () => api<PaymentOptions>('/orders/payment-options'),
    staleTime: 60_000,
  });
  const gateways = paymentOptions.data?.gateways ?? [];
  const [gatewayChoice, setGatewayChoice] = useState<GatewayId | null>(null);
  const gateway = gateways.find((g) => g.id === gatewayChoice)?.id ?? paymentOptions.data?.default ?? null;
  const onlineAvailable = gateways.length > 0;

  // Delivery estimate + shipping fee for the chosen address (the server recomputes it when the order is placed).
  const pincode = selectedAddress?.zipCode?.replace(/\D/g, '') ?? '';
  const quote = useQuery({
    queryKey: ['shipping-quote', pincode, paymentMethod === 'COD', payable, cart.length],
    queryFn: () => api<ShippingQuote>('/shipping/quote', { query: { pincode, cod: paymentMethod === 'COD' ? 1 : 0 } }),
    enabled: pincode.length === 6 && cart.length > 0,
    staleTime: 5 * 60_000,
  });
  const shippingFee = quote.data?.fee ?? 0;
  const notServiceable = quote.data?.serviceable === false;
  const grandTotal = payable + shippingFee;

  if (isLoading || (isLoggedIn && isCartLoading)) return <PageLoader label="Preparing checkout…" />;

  if (confirmed) {
    return (
      <>
        <Nav />
        <main className="checkout-page">
          <div className="checkout-success" role="status">
            <div className="checkout-success-icon" aria-hidden="true">✓</div>
            <h1 className="checkout-success-title">Order placed. Thank you.</h1>
            <p className="checkout-success-sub">
              Order #{confirmed.orderId.slice(-8).toUpperCase()} · {inr(confirmed.total)} · Cash on delivery.
            </p>
            <DeliveryRoute
              mode="confirmation"
              origin={originFor(confirmed.state, confirmed.city)}
              destinationState={confirmed.state}
              destinationCity={confirmed.city}
            />
            <div className="cart-empty-actions">
              <Link to="/profile?tab=orders" className="btn-primary">View my orders</Link>
              <Link to="/products" className="btn-secondary">Keep shopping</Link>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (!isLoggedIn) {
    return (
      <>
        <Nav />
        <main className="checkout-page">
          <div className="checkout-success">
            <h1 className="checkout-success-title">Sign in to check out</h1>
            <p className="checkout-success-sub">Your bag will be saved to your account, so you can track the order and request returns later.</p>
            <div className="cart-empty-actions">
              <button type="button" className="btn-primary" onClick={() => openLoginModal('sign-in')}>Sign in</button>
              <button type="button" className="btn-secondary" onClick={() => openLoginModal('sign-up')}>Create account</button>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (cart.length === 0) {
    return (
      <>
        <Nav />
        <main className="checkout-page">
          <div className="checkout-success">
            <h1 className="checkout-success-title">Nothing here yet.</h1>
            <p className="checkout-success-sub">Pick a grade.</p>
            <div className="cart-empty-actions"><Link to="/products" className="btn-primary">Shop cashews</Link></div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const applyCoupon = async (code: string) => {
    if (!code.trim() || !cartId) return;
    setCouponError('');
    setCouponBusy(true);
    try {
      await api('/coupons/apply', { method: 'POST', body: { code: code.trim().toUpperCase(), cartId } });
      setCouponCode('');
      await refreshCart();
    } catch (err) {
      setCouponError(errorMessage(err, 'That coupon can’t be applied.'));
    } finally {
      setCouponBusy(false);
    }
  };

  const removeCoupon = async () => {
    if (!cartId) return;
    setCouponBusy(true);
    try {
      await api(`/coupons/remove/${cartId}`, { method: 'DELETE' });
      await refreshCart();
    } catch (err) {
      setCouponError(errorMessage(err));
    } finally {
      setCouponBusy(false);
    }
  };

  const placeOrder = async () => {
    setError('');
    if (!guardOrder()) return;
    if (!selectedAddressId) return setError('Add a delivery address to continue.');
    const unavailable = cart.find((l) => l.available !== null && l.available < l.quantity);
    if (unavailable) return setError(`${unavailable.name} (${unavailable.size}) has only ${unavailable.available} left. Update your bag to continue.`);

    setPlacing(true);
    try {
      const result = await api<PlaceOrderResult>('/orders', {
        method: 'POST',
        headers: { 'Idempotency-Key': idempotencyKey.current },
        body: {
          paymentMethod,
          shipments: [{ addressId: selectedAddressId, items: cart.map((l) => ({ variantId: l.variantId, quantity: l.quantity })) }],
          giftWrapped,
          message: message.trim() || undefined,
          ...(paymentMethod !== 'COD' && gateway ? { paymentGateway: gateway } : {}),
        },
      });
      if (result.status === 'PAYMENT_PENDING' && result.checkout && result.merchantOrderId) {
        try {
          sessionStorage.setItem(
            LAST_ORDER_DEST_KEY,
            JSON.stringify({
              city: selectedAddress?.city ?? '',
              state: selectedAddress?.state ?? '',
            }),
          );
        } catch {
          /* storage unavailable */
        }
        idempotencyKey.current = crypto.randomUUID();
        const outcome = await pay(result.checkout).catch(() => 'cancelled' as const);
        if (outcome === 'navigated') return;
        if (outcome === 'cancelled') {
          setError('Payment was not completed. Your bag is unchanged, so you can try again.');
          return;
        }
        // CONCLUDED only means the pay page closed; the status page asks the backend what happened.
        navigate(`/payment/status?merchantOrderId=${encodeURIComponent(result.merchantOrderId)}`);
        return;
      }
      // Never show "Order placed" for an order that still needs paying.
      if (result.status !== 'CONFIRMED') throw new Error('We couldn’t start the payment. Your bag is unchanged, so please try again.');
      setConfirmed({
        orderId: result.orderId,
        total: Number(result.totalAmount ?? grandTotal),
        city: selectedAddress?.city ?? 'your city',
        state: selectedAddress?.state ?? '',
      });
      idempotencyKey.current = crypto.randomUUID();
      await refreshCart();
      void qc.invalidateQueries({ queryKey: ['orders'] });
    } catch (err) {
      setError(errorMessage(err, 'We couldn’t place your order. Please try again.'));
      idempotencyKey.current = crypto.randomUUID();
    } finally {
      setPlacing(false);
    }
  };

  return (
    <>
      <Nav />
      <main className="checkout-page">
        <div className="checkout-container">
          <nav className="checkout-breadcrumbs" aria-label="Breadcrumbs">
            <Link to="/cart">Bag</Link> <span aria-hidden="true">/</span> <span>Checkout</span>
          </nav>
          <h1 className="checkout-title">Checkout</h1>

          <div className="checkout-layout">
            <div className="checkout-steps">
              {/* 1. Address */}
              <section className="checkout-card" aria-labelledby="co-address">
                <h2 id="co-address" className="checkout-card-title"><span className="checkout-step-num">1</span> Delivery address</h2>
                {addressesLoading ? (
                  <p className="profile-empty-text">Loading addresses…</p>
                ) : (
                  <>
                    {addresses.length > 0 && !addingAddress && (
                      <div className="checkout-address-list" role="radiogroup" aria-label="Delivery address">
                        {addresses.map((a) => (
                          <label key={a.id} className={`checkout-address-option ${selectedAddressId === a.id ? 'is-selected' : ''}`}>
                            <input type="radio" name="address" checked={selectedAddressId === a.id} onChange={() => setAddressId(a.id)} />
                            <span>
                              <strong>{a.name}</strong>{a.phoneNumber ? ` · ${a.phoneNumber}` : ''}
                              <span className="checkout-address-text">{formatAddress(a)}</span>
                            </span>
                          </label>
                        ))}
                      </div>
                    )}
                    {addingAddress || addresses.length === 0 ? (
                      <AddressForm
                        submitLabel="Deliver here"
                        onCancel={addresses.length > 0 ? () => setAddingAddress(false) : undefined}
                        onSubmit={async (input) => {
                          const created = await createAddress.mutateAsync(input);
                          setAddressId(created.id);
                          setAddingAddress(false);
                        }}
                      />
                    ) : (
                      <button type="button" className="profile-edit-btn" onClick={() => setAddingAddress(true)}>+ Add a new address</button>
                    )}
                  </>
                )}
              </section>

              {/* 2. Payment */}
              <section className="checkout-card" aria-labelledby="co-payment">
                <h2 id="co-payment" className="checkout-card-title"><span className="checkout-step-num">2</span> Payment</h2>
                <div className="checkout-payment-options" role="radiogroup" aria-label="Payment method">
                  <label className={`checkout-payment-option ${paymentMethod === 'UPI' ? 'is-selected' : ''} ${onlineAvailable ? '' : 'is-disabled'}`}>
                    <input type="radio" name="payment" checked={paymentMethod === 'UPI'} onChange={() => setPayment('UPI')} disabled={!onlineAvailable} />
                    <span>
                      <strong>Pay online</strong>
                      <span className="checkout-address-text">
                        {onlineAvailable
                          ? `UPI, cards and net banking${gateways.length === 1 ? ` via ${gateways[0].label}` : ''}`
                          : 'Online payment is unavailable right now'}
                      </span>
                    </span>
                  </label>
                  {paymentMethod === 'UPI' && gateways.length > 1 && (
                    <div className="checkout-gateway-choice" role="radiogroup" aria-label="Pay with">
                      {gateways.map((g) => (
                        <label key={g.id} className={`checkout-gateway ${gateway === g.id ? 'is-selected' : ''}`}>
                          <input type="radio" name="gateway" checked={gateway === g.id} onChange={() => setGatewayChoice(g.id)} />
                          <span>{g.label}</span>
                        </label>
                      ))}
                    </div>
                  )}
                  <label className={`checkout-payment-option ${paymentMethod === 'COD' ? 'is-selected' : ''} ${codAllowed ? '' : 'is-disabled'}`}>
                    <input type="radio" name="payment" checked={paymentMethod === 'COD'} onChange={() => setPayment('COD')} disabled={!codAllowed} />
                    <span>
                      <strong>Cash on delivery</strong>
                      <span className="checkout-address-text">{codAllowed ? 'Pay when your order arrives' : 'Not available for one or more items in your bag'}</span>
                    </span>
                  </label>
                </div>
              </section>

              {/* 3. Extras */}
              <section className="checkout-card" aria-labelledby="co-extras">
                <h2 id="co-extras" className="checkout-card-title"><span className="checkout-step-num">3</span> Gift options</h2>
                <label className="auth-check">
                  <input type="checkbox" checked={giftWrapped} onChange={(e) => setGiftWrapped(e.target.checked)} /> Gift wrap this order
                </label>
                <label className="form-field">
                  <span>Note for the packing team (optional)</span>
                  <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={2} maxLength={500} placeholder="A gift message or delivery instructions" />
                </label>
              </section>
            </div>

            {/* Summary */}
            <aside className="checkout-summary" aria-labelledby="co-summary">
              <h2 id="co-summary" className="cart-summary-title">Order summary</h2>
              <ul className="checkout-items">
                {cart.map((l) => (
                  <li key={l.variantId} className="checkout-item">
                    <img loading="lazy" decoding="async" src={l.image} alt="" className="checkout-item-thumb" width={52} height={52} />
                    <span className="checkout-item-info"><strong>{l.name}</strong><span>{l.size} × {l.quantity}</span></span>
                    <span>{inr(l.price * l.quantity)}</span>
                  </li>
                ))}
              </ul>

              {appliedCoupon ? (
                <div className="checkout-coupon-applied">
                  <span>Coupon <strong>{appliedCoupon.code}</strong> applied</span>
                  <button type="button" className="auth-link-btn" onClick={removeCoupon} disabled={couponBusy}>Remove</button>
                </div>
              ) : (
                <>
                <form className="checkout-coupon" onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); void applyCoupon(couponCode); }}>
                  <input value={couponCode} onChange={(e) => setCouponCode(e.target.value)} placeholder="Coupon code" aria-label="Coupon code" maxLength={40} autoCapitalize="characters" />
                  <button type="submit" className="btn-secondary" disabled={couponBusy || !couponCode.trim()}>{couponBusy ? '…' : 'Apply'}</button>
                </form>
                {(suggestions.data?.applicable.length ?? 0) > 0 && (
                  <ul className="checkout-coupon-offers" aria-label="Available offers">
                    {suggestions.data!.applicable.map((c) => (
                      <li key={c.id}>
                        <button type="button" onClick={() => void applyCoupon(c.code)} disabled={couponBusy}>
                          <strong>{c.code}</strong>
                          <span>Save {inr(c.discountPreview)}{c.description ? ` · ${c.description}` : ''}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                </>
              )}
              {couponError && <p className="form-error" role="alert">{couponError}</p>}

              <div className="cart-summary-rows">
                <div className="cart-summary-row"><span>Subtotal</span><span>{inr(cartTotal)}</span></div>
                {discount > 0 && <div className="cart-summary-row savings"><span>Coupon discount</span><span>−{inr(discount)}</span></div>}
                <BoxTaxRows rowClass="cart-summary-row" />
                <div className="cart-summary-row">
                  <span>
                    Delivery
                    {quote.data?.etd && <span className="checkout-etd"> · arrives by {quote.data.etd}</span>}
                  </span>
                  <span>{quote.isFetching && !quote.data ? '…' : shippingFee > 0 ? inr(shippingFee) : 'Free'}</span>
                </div>
                {notServiceable && <p className="form-error" role="alert">We don't deliver to this PIN code yet. Please choose another address.</p>}
                <div className="cart-summary-divider" />
                <div className="cart-summary-row total"><span>Total</span><span>{inr(grandTotal)}</span></div>
                <GstIncludedNote />
                <BoxNudge />
                <FreeDeliveryNudge />
              </div>

              {error && <p className="form-error" role="alert">{error}</p>}
              <button type="button" className="btn-primary checkout-place-btn" onClick={placeOrder} disabled={placing || !selectedAddressId || addingAddress || notServiceable || (paymentMethod === 'UPI' && !onlineAvailable && !paymentOptions.isPending)}>
                {placing ? 'Placing order…' : paymentMethod === 'COD' ? `Place order · ${inr(grandTotal)}` : `Pay ${inr(grandTotal)} securely`}
              </button>
              <p className="checkout-fine-print">
                By placing this order you agree to our <Link to="/terms-conditions">Terms</Link> and <Link to="/refund-policy">Refund policy</Link>.
              </p>
            </aside>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
