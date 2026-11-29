// Build-time configuration (Vite inlines VITE_* variables). See .env.example.

/** Origin of the backend API, e.g. https://api.theoriginal.in (no trailing slash). */
export const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:4000').replace(/\/$/, '');

/** Public origin of the media bucket (MinIO/S3/R2), e.g. https://media.theoriginal.in. */
export const MEDIA_URL = (import.meta.env.VITE_MEDIA_URL ?? 'http://localhost:9000').replace(/\/$/, '');

/**
 * Turns a stored media path into a URL. Uploaded files are stored as "<bucket>/<key>"; storefront
 * assets ("/assets/…") and absolute URLs pass through unchanged.
 */
export const mediaUrl = (path: string | null | undefined): string | undefined => {
  if (!path) return undefined;
  if (/^(https?:)?\/\//.test(path) || path.startsWith('/') || path.startsWith('data:') || path.startsWith('blob:')) return path;
  return `${MEDIA_URL}/${path}`;
};

/** reCAPTCHA v3 site key. Empty in local development: the backend skips captcha when it has no secret. */
export const RECAPTCHA_SITE_KEY: string = import.meta.env.VITE_RECAPTCHA_SITE_KEY ?? '';

/** Orders stay paused until the deploy sets VITE_ORDERS_OPEN=true. */
export const ORDERS_OPEN = import.meta.env.VITE_ORDERS_OPEN === 'true';
export const ORDERS_PAUSED_MESSAGE = 'We are currently not accepting orders. We will be back soon!';

/** PhonePe environment; must match the backend's PHONEPE_ENV. */
export const PHONEPE_ENV: 'SANDBOX' | 'PRODUCTION' = import.meta.env.VITE_PHONEPE_ENV === 'PRODUCTION' ? 'PRODUCTION' : 'SANDBOX';
