import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { resolveSiteConfig } from './src/config/site';

/**
 * Writes dist/_headers (served by Cloudflare Workers static assets) with a CSP built from the
 * deploy's real API / media origins, plus the usual hardening headers and long caching for hashed assets.
 */
function securityHeaders(site: { apiUrl: string; mediaUrl: string }): Plugin {
  const origin = (url: string | undefined, fallback: string) => {
    try {
      return new URL(url || fallback).origin;
    } catch {
      return fallback;
    }
  };
  const api = origin(site.apiUrl, 'http://localhost:4000');
  const media = origin(site.mediaUrl, 'http://localhost:9000');
  const phonepe = 'https://mercury.phonepe.com https://mercury-stg.phonepe.com https://mercury-uat.phonepe.com https://mercury-t2.phonepe.com';
  // Cashfree.js v3: SDK from sdk.cashfree.com, checkout UI and API on *.cashfree.com.
  const cashfree = 'https://sdk.cashfree.com https://*.cashfree.com';
  const csp = [
    "default-src 'self'",
    `script-src 'self' https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/ https://static.cloudflareinsights.com ${phonepe} ${cashfree}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    `img-src 'self' data: blob: ${media} https://lh3.googleusercontent.com`,
    `media-src 'self' ${media}`,
    // api.postalpincode.in: checkout PIN code → city/state lookup (src/lib/pincode.ts).
    `connect-src 'self' ${api} ${media} https://cloudflareinsights.com https://www.google.com/recaptcha/ ${cashfree} https://api.postalpincode.in`,
    `frame-src https://www.google.com https://maps.google.com ${phonepe} ${cashfree}`,
    `form-action 'self' ${api} https://accounts.google.com ${cashfree}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "object-src 'none'",
    'upgrade-insecure-requests',
  ].join('; ');
  return {
    name: 'security-headers',
    apply: 'build',
    generateBundle() {
      // /static/*: no-cache = keep the file but revalidate by ETag (a 304) on every load. A missing file
      // gets the SPA fallback (index.html, 200) with these same headers, and during a rollout a server
      // still on the old version answers a new file that way; with any max-age the browser and the edge
      // keep that HTML and the page stays blank until it expires (seen live with 600s). no-cache makes a
      // reload heal it. ponytail: costs one 304 round trip per load; a Worker returning 404s for missing
      // /static files would allow immutable caching but counts against the Free-plan request limit.
      this.emitFile({
        type: 'asset',
        fileName: '_headers',
        source: `/*
  Content-Security-Policy: ${csp}
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(self "https://mercury.phonepe.com")
  Cross-Origin-Opener-Policy: same-origin-allow-popups

/static/*
  Cache-Control: public, no-cache

/assets/*
  Cache-Control: public, max-age=604800, stale-while-revalidate=86400
`,
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  // Hashed build output lives in /static (cached forever); /assets holds the editable public media.
  return { plugins: [react(), securityHeaders(resolveSiteConfig(mode, env))], build: { assetsDir: 'static' } };
});
