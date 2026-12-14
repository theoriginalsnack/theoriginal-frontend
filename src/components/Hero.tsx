import { useEffect } from 'react';
import { useNavigate } from 'react-router';

const VIDEO_SRC = '/assets/hero-cashew.mp4?v=4';

/** Skip the 1.3 MB backdrop video for data savers, slow links and reduced motion: the navy backdrop stays. */
function videoWanted() {
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (conn?.saveData || /(^|-)2g$/.test(conn?.effectiveType ?? '')) return false;
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * The hero markup is static HTML in index.html (#home, outside the React root) so the headline is the
 * first thing painted, before any JS: that is the page's LCP. This component only:
 *  - shows it on the home route and hides it elsewhere (boot.js does the same before first paint),
 *  - routes its links through React Router,
 *  - starts the backdrop video once the page has finished loading.
 */
export default function Hero() {
  const navigate = useNavigate();

  useEffect(() => {
    const shell = document.getElementById('home');
    if (!shell) return;
    const html = document.documentElement;
    html.classList.remove('no-shell');

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const href = (e.target as Element | null)?.closest('a')?.getAttribute('href');
      if (!href?.startsWith('/')) return;
      e.preventDefault();
      void navigate(href, { viewTransition: true });
    };
    shell.addEventListener('click', onClick);

    const video = shell.querySelector('video');
    const start = () => {
      if (!video || video.src || !videoWanted()) return;
      video.addEventListener('playing', () => video.classList.add('is-ready'), { once: true });
      video.src = VIDEO_SRC;
      void video.play().catch(() => undefined);
    };
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });

    return () => {
      shell.removeEventListener('click', onClick);
      window.removeEventListener('load', start);
      html.classList.add('no-shell');
    };
  }, [navigate]);

  return null;
}
