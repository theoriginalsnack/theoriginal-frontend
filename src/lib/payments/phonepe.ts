import { PHONEPE_ENV } from '../env';

/**
 * PhonePe Standard Checkout. PhonePe's pay page checks the merchant's domain through its JS SDK,
 * so the URL from the backend must be opened with `PhonePeCheckout.transact` (opening it directly fails).
 * The script loads only when someone actually pays, so it costs nothing on other pages.
 */
type PhonePeResult = 'USER_CANCEL' | 'CONCLUDED';

declare global {
  interface Window {
    PhonePeCheckout?: {
      transact: (opts: { tokenUrl: string; type?: 'IFRAME'; callback?: (r: PhonePeResult) => void }) => void;
    };
  }
}

export const PHONEPE_SCRIPT =
  PHONEPE_ENV === 'PRODUCTION' ? 'https://mercury.phonepe.com/web/bundle/checkout.js' : 'https://mercury-stg.phonepe.com/web/bundle/checkout.js';

let loading: Promise<void> | null = null;
function loadSdk(): Promise<void> {
  if (window.PhonePeCheckout) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = PHONEPE_SCRIPT;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      loading = null;
      reject(new Error('Could not load PhonePe'));
    };
    document.head.appendChild(s);
  });
  return loading;
}

/**
 * Opens the PhonePe pay page in an overlay. Resolves when the shopper finishes (`CONCLUDED`, which
 * says nothing about success: always confirm with the backend) or closes it (`USER_CANCEL`).
 */
export async function payWithPhonePe(tokenUrl: string): Promise<PhonePeResult> {
  await loadSdk();
  return new Promise((resolve) => {
    window.PhonePeCheckout!.transact({ tokenUrl, type: 'IFRAME', callback: resolve });
  });
}
