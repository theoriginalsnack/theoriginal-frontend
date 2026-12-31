// Site configuration: committed defaults in src/config/site.ts, optionally overridden by VITE_* variables.
import { resolveSiteConfig } from '../config/site';

const site = resolveSiteConfig(import.meta.env.MODE, import.meta.env as unknown as Record<string, string | undefined>);

/** Origin of the backend API, e.g. https://api.theoriginal.in (no trailing slash). */
export const API_URL = site.apiUrl;

/** Public origin of the media bucket (MinIO/S3/R2), e.g. https://media.theoriginal.in. */
export const MEDIA_URL = site.mediaUrl;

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
export const RECAPTCHA_SITE_KEY: string = site.recaptchaSiteKey;

/** false = "not accepting orders" banner and no Add to cart / Buy now (set in src/config/site.ts). */
export const ORDERS_OPEN = site.ordersOpen;
export const ORDERS_PAUSED_MESSAGE = 'We are currently not accepting orders. We will be back soon!';

/** PhonePe environment; must match the backend's PHONEPE_ENV. */
export const PHONEPE_ENV: 'SANDBOX' | 'PRODUCTION' = site.phonepeEnv;

/** Cloudflare Web Analytics token (optional). */
export const CF_ANALYTICS_TOKEN = site.cfAnalyticsToken;
