import { BoxTaxRows, BoxNudge, GstIncludedNote, FreeDeliveryNudge } from './BoxTaxRows';
import { useRef, useState, type FormEvent } from 'react';
import '../styles/checkout.css';
import { Link, useNavigate } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useShop } from '../context/ShopContext';
import { useAuth } from '../context/AuthContext';
import { useAddresses, formatAddress } from '../data/account';
import { api, ApiError, errorMessage } from '../lib/api';
import Was from './Was';
import { inr } from '../lib/format';
import { pay, type CheckoutSession, type GatewayId, type PaymentOptions } from '../lib/payments';
import AddressForm from './account/AddressForm';
import GuestDetailsForm from './GuestDetailsForm';
import CoinPicker from './CoinPicker';
import CouponPopup from './CouponPopup';
import { useCoinQuote, useCoinRules } from '../data/coins';
import { billAfterCoins, coinsForBag } from '../lib/coins';
import { guestErrors, type GuestErrors } from '../lib/guestDetails';
import { useGuestDraft } from '../lib/useGuestDraft';
import PageLoader from './PageLoader';
import ShopUnavailable from './ShopUnavailable';
import { useCatalog } from '../data/catalog';
import Nav from './Nav';
import Footer from './Footer';
import { LAST_ORDER_DEST_KEY } from '../config/order.config';

const COUPON_INVALID = 'This coupon is not valid with our current requirements.';

interface CouponSuggestion {
  id: string;
  code: string;
  description: string | null;
  discountPreview: number;
}

interface PlaceOrderResult {
  orderId: string;
  status: 'PAYMENT_PENDING';
  checkout?: CheckoutSession;
  merchantOrderId?: string;
}

interface ShippingQuote {
  serviceable: boolean | null;
  fee: number;
  feeMode: 'FREE' | 'COURIER_RATE';
  etd: string | null;
  estimatedDays: number | null;
}

/**
 * Checkout, with or without an account. Online payment only.
 *  - Guest: contact + address form on this page → POST /orders/guest.
 *  - Signed in: saved addresses, coupons and TO Coins → POST /orders.
 * The server recalculates every amount; the payment result is confirmed on /payment/status.
 */
export default function CheckoutPageClient() {
  const { cart, cartTotal, discount, payable, gst, gstIncluded, gstRate, freeDelivery, appliedCoupon, cartId, refreshCart, guardOrder, isCartLoading } = useShop();
  const { isLoggedIn, isLoading, openLoginModal } = useAuth();
  const catalog = useCatalog();
  const { addresses, isLoading: addressesLoading, create: createAddress } = useAddresses();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const [addressId, setAddressId] = useState<string | null>(null);
  const [addingAddress, setAddingAddress] = useState(false);
  // Kept for this tab, so "Try again" after a failed payment doesn't mean typing it all again.
  const [guest, setGuest] = useGuestDraft();
  const [errors, setErrors] = useState<GuestErrors>({});
  const [coinsWanted, setCoinsWanted] = useState(0);
  const [won, setWon] = useState<{ code: string; saving: number; coinsRemoved: boolean } | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponBusy, setCouponBusy] = useState(false);
  const [error, setError] = useState('');
  const [placing, setPlacing] = useState(false);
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

  // TO Coins: the server says what can be used and what this bag earns.
  const coinRules = useCoinRules();
  // Goods after TO Box and coupon, before GST added on top: what coins are capped and earned on.
  const goods = gstIncluded ? payable : Math.round((payable - gst) * 100) / 100;
  const coins = useCoinQuote(`${payable}|${appliedCoupon?.code ?? ''}`).data;
  const coinsUsed = Math.min(coinsWanted, coins?.max ?? 0); // max is 0 while a coupon is on
  const willEarn = coinsUsed > 0 ? coinsForBag(goods - coinsUsed, coinRules) : coins?.earn ?? 0;
  const earnIfSignedIn = coinRules.enabled ? coinsForBag(goods, coinRules) : 0;

  // Delivery estimate + shipping fee for the chosen address (the server recomputes it when the order is placed).
  const pincode = (isLoggedIn ? selectedAddress?.zipCode : guest.zipCode)?.replace(/\D/g, '') ?? '';
  const bagItems = cart.map((l) => `${l.variantId}:${l.quantity}`).join(',');
  const quote = useQuery({
    queryKey: ['shipping-quote', pincode, bagItems],
    queryFn: () => api<ShippingQuote>('/shipping/quote', { query: { pincode, cod: 0, items: bagItems } }),
    enabled: pincode.length === 6 && cart.length > 0,
    staleTime: 5 * 60_000,
  });
  const shippingFee = quote.data?.fee ?? 0;
  const notServiceable = quote.data?.serviceable === false;
  // Never promise free delivery before the PIN code has been checked.
  const deliveryText = quote.data ? (shippingFee > 0 ? inr(shippingFee) : 'Free') : quote.isFetching ? '…' : freeDelivery ? 'Free' : 'Based on PIN code';
  // Coins come off before GST (as the server charges it): with GST on top, the tax shrinks with them.
  const billed = billAfterCoins(goods, coinsUsed, gstIncluded, gstRate);
  const grandTotal = Math.round((billed.payable + shippingFee) * 100) / 100;

  if (isLoading || isCartLoading) return <PageLoader label="Preparing checkout…" />;
  if (catalog.unavailable) return <ShopUnavailable onRetry={catalog.retry} />;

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
      const applied = code.trim().toUpperCase();
      const r = await api<{ applicable?: boolean; message?: string; discountAmount: number }>('/coupons/apply', { method: 'POST', body: { code: applied, cartId } });
      // A coupon that doesn't fit this order comes back as a normal answer with the reason.
      if (r.applicable === false) return setCouponError(`${COUPON_INVALID} ${r.message ?? ''}`);
      setCouponCode('');
      await refreshCart();
      setWon({ code: applied, saving: r.discountAmount, coinsRemoved: coinsUsed > 0 });
      setCoinsWanted(0);
    } catch (err) {
      setCouponError(err instanceof ApiError && err.status === 404 ? `${COUPON_INVALID} Please check the code.` : errorMessage(err, COUPON_INVALID));
    } finally {
      setCouponBusy(false);
    }
  };

  const removeCoupon = async () => {
    if (!cartId) return;
    setCouponError('');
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
    if (isLoggedIn) {
      if (!selectedAddressId) return setError('Add a delivery address to continue.');
    } else {
      const found = guestErrors(guest);
      setErrors(found);
      const first = Object.keys(found)[0];
      if (first) {
        document.getElementById(`guest-${first}`)?.focus();
        return setError('Please fill in the highlighted fields.');
      }
    }
    const unavailable = cart.find((l) => l.available !== null && l.available < l.quantity);
    if (unavailable) return setError(`${unavailable.name} (${unavailable.size}) has only ${unavailable.available} left. Update your bag to continue.`);

    setPlacing(true);
    try {
      const items = cart.map((l) => ({ variantId: l.variantId, quantity: l.quantity }));
      const result = await api<PlaceOrderResult>(isLoggedIn ? '/orders' : '/orders/guest', {
        method: 'POST',
        headers: { 'Idempotency-Key': idempotencyKey.current },
        body: {
          ...(isLoggedIn
            ? { paymentMethod: 'UPI', shipments: [{ addressId: selectedAddressId, items }], useCoins: coinsUsed }
            : {
                contact: { name: guest.name.trim(), email: guest.email.trim(), phone: guest.phone },
                address: { line1: guest.line1.trim(), line2: guest.line2.trim() || undefined, city: guest.city.trim(), state: guest.state, zipCode: guest.zipCode },
                items,
              }),
          ...(gateway ? { paymentGateway: gateway } : {}),
        },
      });
      // Never show "Order placed" for an order that still needs paying.
      if (!result.checkout || !result.merchantOrderId) throw new Error('We couldn’t start the payment. Your bag is unchanged, so please try again.');
      const dest = isLoggedIn ? selectedAddress : guest;
      try {
        sessionStorage.setItem(LAST_ORDER_DEST_KEY, JSON.stringify({ city: dest?.city ?? '', state: dest?.state ?? '' }));
      } catch {
        /* storage unavailable */
      }
      idempotencyKey.current = crypto.randomUUID();
      const outcome = await pay(result.checkout).catch(() => 'cancelled' as const);
      if (outcome === 'navigated') return;
      if (outcome === 'cancelled') {
        setError('Payment was not completed. Your bag is unchanged, so you can try again.');
        setCoinsWanted(0);
        void qc.invalidateQueries({ queryKey: ['coins'] });
        return;
      }
      // The pay page closing says nothing about the result; the status page asks the backend.
      navigate(`/payment/status?merchantOrderId=${encodeURIComponent(result.merchantOrderId)}`);
    } catch (err) {
      if (isLoggedIn && err instanceof ApiError && err.status === 401) {
        // The sign-in ended while on this page: sign in again here, the bag and address are kept.
        setError('Your sign-in has expired. Please sign in again, then tap Pay.');
        openLoginModal('sign-in');
      } else {
        setError(errorMessage(err, 'We couldn’t place your order. Please try again.'));
      }
      idempotencyKey.current = crypto.randomUUID();
      setCoinsWanted(0);
      void qc.invalidateQueries({ queryKey: ['coins'] });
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
              {!isLoggedIn && (
                <div className="co-offer">
                  {coinRules.enabled ? (
                    <p>
                      <strong>{coinRules.welcomeCoins > 0 ? `Sign in to get ${coinRules.welcomeCoins} TO Coins worth ₹${coinRules.welcomeCoins}` : 'Sign in and earn TO Coins'}</strong>
                      {coinRules.welcomeCoins > 0 ? 'Added when your profile is complete. ' : ''}{earnIfSignedIn > 0 ? `Plus ${earnIfSignedIn} coins on this order. 1 coin = ₹1 off your next one.` : 'Earn coins on every order. 1 coin = ₹1 off your next one.'}
                    </p>
                  ) : (
                    <p><strong>Have an account?</strong>Sign in to use your saved address.</p>
                  )}
                  <div className="co-offer-actions">
                    <button type="button" onClick={() => openLoginModal('sign-in')}>Sign in</button>
                    <button type="button" onClick={() => openLoginModal('sign-up')}>Create account</button>
                  </div>
                </div>
              )}

              {/* 1. Address */}
              <section className="checkout-card" aria-labelledby="co-address">
                <h2 id="co-address" className="checkout-card-title"><span className="checkout-step-num">1</span> {isLoggedIn ? 'Delivery address' : 'Your details'}</h2>
                {!isLoggedIn ? (
                  <GuestDetailsForm
                    value={guest}
                    errors={errors}
                    onChange={(next) => {
                      setGuest(next);
                      // Clear a message as soon as that field is right; never show new ones while typing.
                      if (Object.keys(errors).length) {
                        const now = guestErrors(next);
                        const left = Object.entries(errors).filter(([k]) => k in now);
                        setErrors(Object.fromEntries(left));
                        if (left.length === 0) setError('');
                      }
                    }}
                  />
                ) : addressesLoading ? (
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
                        initial={addresses.length === 0 ? { ...guest, phoneNumber: guest.phone } : undefined}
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
                <p className="co-pay-line">
                  {onlineAvailable || paymentOptions.isPending
                    ? `UPI, cards and net banking${gateways.length === 1 ? `, via ${gateways[0].label}` : ''}. You pay on the next screen.`
                    : 'Online payment is unavailable right now. Please try again in a little while.'}
                </p>
                {gateways.length > 1 && (
                  <div className="checkout-gateway-choice" role="radiogroup" aria-label="Pay with" style={{ marginLeft: 0 }}>
                    {gateways.map((g) => (
                      <label key={g.id} className={`checkout-gateway ${gateway === g.id ? 'is-selected' : ''}`}>
                        <input type="radio" name="gateway" checked={gateway === g.id} onChange={() => setGatewayChoice(g.id)} />
                        <span>{g.label}</span>
                      </label>
                    ))}
                  </div>
                )}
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
                    <span className="checkout-item-price">{inr(l.price * l.quantity)}<Was price={l.price * l.quantity} mrp={l.mrp * l.quantity} /></span>
                  </li>
                ))}
              </ul>

              {!isLoggedIn ? (
                <p className="co-hint">Have a coupon? <button type="button" onClick={() => openLoginModal('sign-in')}>Sign in to use it</button></p>
              ) : appliedCoupon ? (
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

              {coins?.enabled && (
                <div className="co-coins">
                  {appliedCoupon && coins.balance > 0 ? (
                    <p>You’re using a coupon, so your <strong>{coins.balance} TO Coins</strong> stay safe for your next order. To use coins now, remove the coupon.</p>
                  ) : coins.max > 0 ? (
                    <CoinPicker balance={coins.balance} max={coins.max} value={coinsUsed} payable={payable} onChange={setCoinsWanted} />
                  ) : (
                    <p>TO Coins balance: <strong>{coins.balance}</strong></p>
                  )}
                  {coins.held > 0 && <p className="co-hint">{coins.held} coins are held by a payment you didn’t finish. They come back on their own.</p>}
                  <p className="co-earn">
                    {willEarn > 0
                      ? `You’ll earn ${willEarn} TO Coins on this order.`
                      : appliedCoupon ? 'This offer doesn’t earn TO Coins.' : 'This order is too small to earn TO Coins.'}
                  </p>
                </div>
              )}

              <div className="cart-summary-rows">
                <div className="cart-summary-row"><span>Subtotal</span><span>{inr(cartTotal)}</span></div>
                {discount > 0 && <div className="cart-summary-row savings"><span>Coupon discount</span><span>−{inr(discount)}</span></div>}
                <BoxTaxRows rowClass="cart-summary-row" gstAmount={billed.gst} />
                {coinsUsed > 0 && <div className="cart-summary-row savings"><span>TO Coins</span><span>−{inr(coinsUsed)}</span></div>}
                <div className="cart-summary-row">
                  <span>
                    Delivery
                    {quote.data?.etd && <span className="checkout-etd"> · arrives by {quote.data.etd}</span>}
                  </span>
                  <span>{deliveryText}</span>
                </div>
                {notServiceable && <p className="form-error" role="alert">We don't deliver to this PIN code yet. Please choose another address.</p>}
                <div className="cart-summary-divider" />
                <div className="cart-summary-row total"><span>Total</span><span>{inr(grandTotal)}</span></div>
                <GstIncludedNote />
                <BoxNudge />
                {(shippingFee > 0 || !quote.data) && <FreeDeliveryNudge />}
              </div>

              {error && <p className="form-error" role="alert">{error}</p>}
              <button type="button" className="btn-primary checkout-place-btn" onClick={placeOrder} disabled={placing || (isLoggedIn && (!selectedAddressId || addingAddress)) || notServiceable || (!onlineAvailable && !paymentOptions.isPending)}>
                {placing ? 'Opening payment…' : `Pay ${inr(grandTotal)} securely`}
              </button>
              <p className="checkout-fine-print">
                By placing this order you agree to our <Link to="/terms-conditions">Terms</Link> and <Link to="/refund-policy">Refund policy</Link>.
              </p>
            </aside>
          </div>
        </div>
      </main>
      {won && <CouponPopup {...won} onClose={() => setWon(null)} />}
      <Footer />
    </>
  );
}
