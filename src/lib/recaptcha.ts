import { RECAPTCHA_SITE_KEY } from './env';

type Grecaptcha = { ready(cb: () => void): void; execute(key: string, opts: { action: string }): Promise<string> };
declare global {
  interface Window {
    grecaptcha?: Grecaptcha;
  }
}

let loading: Promise<Grecaptcha> | null = null;

/** Loads the reCAPTCHA v3 script once, on first use (not on page load). */
function load(): Promise<Grecaptcha> {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(RECAPTCHA_SITE_KEY)}`;
    script.async = true;
    script.onload = () => window.grecaptcha?.ready(() => resolve(window.grecaptcha!));
    script.onerror = () => {
      loading = null;
      reject(new Error('Could not load reCAPTCHA. Check your connection and try again.'));
    };
    document.head.appendChild(script);
  });
  return loading;
}

/** A fresh v3 token for `action`, or null when captcha isn't configured (local development). */
export async function getRecaptchaToken(action: string): Promise<string | null> {
  if (!RECAPTCHA_SITE_KEY) return null;
  const grecaptcha = await load();
  return grecaptcha.execute(RECAPTCHA_SITE_KEY, { action: action.replace(/[^A-Za-z0-9_/]/g, '_') });
}
