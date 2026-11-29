/**
 * Public site configuration, committed on purpose so Cloudflare needs NO build variables.
 *
 * Everything here is public by nature: it ends up in every visitor's browser (API address, media address,
 * reCAPTCHA SITE key). Never put secrets here — secrets live only on the backend server.
 *
 * `production` is used by `vite build` (Cloudflare), `development` by `npm run dev`.
 * A VITE_* variable (e.g. in a local, git-ignored .env.local) still overrides any value.
 */
export interface SiteConfig {
  apiUrl: string;
  mediaUrl: string;
  recaptchaSiteKey: string;
  /** Must match the backend's PHONEPE_ENV. Switch to PRODUCTION together with the production keys. */
  phonepeEnv: 'SANDBOX' | 'PRODUCTION';
  /** false = show "We are currently not accepting orders" and block Add to cart / Buy now. */
  ordersOpen: boolean;
  cfAnalyticsToken: string;
}

export const SITE_CONFIG: Record<'production' | 'development', SiteConfig> = {
  production: {
    apiUrl: 'https://api.theoriginal.in',
    mediaUrl: 'https://media.theoriginal.in',
    recaptchaSiteKey: '6LdMzzMuAAAAAJsRkBuGU7pOX7JPW9Smb0ieprUG',
    phonepeEnv: 'SANDBOX',
    ordersOpen: true,
    cfAnalyticsToken: '',
  },
  development: {
    apiUrl: 'http://localhost:4000',
    mediaUrl: 'http://localhost:9000',
    recaptchaSiteKey: '',
    phonepeEnv: 'SANDBOX',
    ordersOpen: true,
    cfAnalyticsToken: '',
  },
};

/** Picks the config for a Vite mode, applying any VITE_* overrides. Used by the app and vite.config.ts. */
export function resolveSiteConfig(mode: string, env: Record<string, string | undefined>): SiteConfig {
  const base = SITE_CONFIG[mode === 'production' ? 'production' : 'development'];
  const pick = (v: string | undefined) => (v !== undefined && v !== '' ? v : undefined);
  return {
    apiUrl: (pick(env.VITE_API_URL) ?? base.apiUrl).replace(/\/$/, ''),
    mediaUrl: (pick(env.VITE_MEDIA_URL) ?? base.mediaUrl).replace(/\/$/, ''),
    recaptchaSiteKey: pick(env.VITE_RECAPTCHA_SITE_KEY) ?? base.recaptchaSiteKey,
    phonepeEnv: (pick(env.VITE_PHONEPE_ENV) ?? base.phonepeEnv) === 'PRODUCTION' ? 'PRODUCTION' : 'SANDBOX',
    ordersOpen: pick(env.VITE_ORDERS_OPEN) !== undefined ? env.VITE_ORDERS_OPEN === 'true' : base.ordersOpen,
    cfAnalyticsToken: pick(env.VITE_CF_ANALYTICS_TOKEN) ?? base.cfAnalyticsToken,
  };
}
