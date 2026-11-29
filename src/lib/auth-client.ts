import { createAuthClient } from 'better-auth/react';
import { twoFactorClient } from 'better-auth/client/plugins';
import { API_URL } from './env';
import { getRecaptchaToken } from './recaptcha';

/**
 * Better Auth client. Sign-in methods: email + password and Google. 2FA via authenticator app.
 * When an account has 2FA, sign-in stops and redirects to /two-factor to collect the code.
 */
export const authClient = createAuthClient({
  baseURL: API_URL,
  fetchOptions: { credentials: 'include' },
  plugins: [
    twoFactorClient({
      onTwoFactorRedirect() {
        const next = new URLSearchParams(window.location.search).get('next') ?? window.location.pathname;
        window.location.assign(`/two-factor?next=${encodeURIComponent(next)}`);
      },
    }),
  ],
});

/** Captcha header for the endpoints the backend protects (sign-up, sign-in, password reset). */
export async function captchaHeaders(action: string): Promise<Record<string, string>> {
  const token = await getRecaptchaToken(action);
  return token ? { 'x-captcha-response': token } : {};
}

/** Absolute storefront URL for Better Auth redirects (email links, Google callback). */
export const siteUrl = (path: string) => new URL(path, window.location.origin).toString();
