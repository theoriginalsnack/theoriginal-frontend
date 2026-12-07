import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import './styles/app.css';
import './styles/motion.css';
import './styles/content.css';
import App from './App';
import { initMotion } from './motion';
import { CF_ANALYTICS_TOKEN } from './lib/env';

// Same rule as boot.js, re-checked against the URL React actually starts on.
document.documentElement.classList.toggle('no-shell', window.location.pathname !== '/');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
initMotion();

// Cloudflare Web Analytics: cookie-free page views + Core Web Vitals, only when a token is configured.
const cfToken = CF_ANALYTICS_TOKEN;
if (cfToken) {
  const s = document.createElement('script');
  s.defer = true;
  s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  s.dataset.cfBeacon = JSON.stringify({ token: cfToken, spa: true });
  document.head.appendChild(s);
}
