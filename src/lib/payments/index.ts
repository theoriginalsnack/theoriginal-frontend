import { payWithCashfree } from './cashfree';
import { payWithPhonePe } from './phonepe';

/** What the backend returns to open a payment (mirrors CheckoutSession in theoriginal-be/src/payments/types.ts). */
export type CheckoutSession =
  | { gateway: 'phonepe'; type: 'phonepe_iframe'; tokenUrl: string }
  | { gateway: 'cashfree'; type: 'cashfree_checkout'; paymentSessionId: string; mode: 'sandbox' | 'production' }
  /** Local development only. */
  | { gateway: 'test'; type: 'test_page'; merchantOrderId: string; amountPaise: number };

export type GatewayId = CheckoutSession['gateway'];

export interface PaymentOptions {
  gateways: { id: GatewayId; label: string }[];
  default: GatewayId | null;
}

/**
 * Opens whichever gateway the backend chose.
 *  - 'done':      the payment page closed after an attempt → go to /payment/status (backend decides)
 *  - 'cancelled': the shopper closed it without paying → stay on checkout
 *  - 'navigated': the page is leaving (redirect flow) → do nothing
 */
export async function pay(session: CheckoutSession): Promise<'done' | 'cancelled' | 'navigated'> {
  if (session.type === 'test_page') {
    window.location.assign(`/payment/test?merchantOrderId=${encodeURIComponent(session.merchantOrderId)}&amount=${session.amountPaise}`);
    return 'navigated';
  }
  if (session.type === 'cashfree_checkout') {
    const r = await payWithCashfree(session.paymentSessionId, session.mode);
    return r === 'submitted' ? 'done' : r === 'redirect' ? 'navigated' : 'cancelled';
  }
  const r = await payWithPhonePe(session.tokenUrl).catch(() => null);
  if (r === null) {
    window.location.assign(session.tokenUrl); // SDK blocked: PhonePe's own redirect brings them back
    return 'navigated';
  }
  return r === 'USER_CANCEL' ? 'cancelled' : 'done';
}
