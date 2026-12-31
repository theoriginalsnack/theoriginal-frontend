/**
 * Cashfree Checkout (Cashfree.js v3, Drop-in modal). The backend creates the order and returns a
 * `payment_session_id`; this only opens Cashfree's payment UI. The outcome is ALWAYS confirmed by the
 * backend afterwards (/payment/status), never trusted from the browser.
 */
type CashfreeResult = { error?: { message?: string }; redirect?: boolean; paymentDetails?: unknown };
type CashfreeInstance = { checkout: (opts: { paymentSessionId: string; redirectTarget: '_modal' | '_self' }) => Promise<CashfreeResult> };

declare global {
  interface Window {
    Cashfree?: (opts: { mode: 'sandbox' | 'production' }) => CashfreeInstance;
  }
}

const SDK_URL = 'https://sdk.cashfree.com/js/v3/cashfree.js';
let loading: Promise<void> | null = null;
const instances = new Map<string, CashfreeInstance>();

function loadSdk(): Promise<void> {
  if (window.Cashfree) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = SDK_URL;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      loading = null;
      reject(new Error('Could not load Cashfree'));
    };
    document.head.appendChild(s);
  });
  return loading;
}

/**
 * Opens the Cashfree payment modal.
 *  - 'submitted': the shopper attempted a payment (may still have failed: ask the backend)
 *  - 'closed':    the modal was dismissed without paying (not a failure)
 *  - 'redirect':  Cashfree is navigating the page (in-app browsers); return_url brings them back
 */
export async function payWithCashfree(paymentSessionId: string, mode: 'sandbox' | 'production'): Promise<'submitted' | 'closed' | 'redirect'> {
  await loadSdk();
  let cf = instances.get(mode);
  if (!cf) {
    cf = window.Cashfree!({ mode });
    instances.set(mode, cf);
  }
  const result = await cf.checkout({ paymentSessionId, redirectTarget: '_modal' });
  if (result.redirect) return 'redirect';
  if (result.paymentDetails) return 'submitted';
  return 'closed';
}
