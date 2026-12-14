import { useEffect, type ReactNode } from 'react';
import { useLocation } from 'react-router';

const LEGACY_SELECTORS = [
  '.section-reveal',
  '.scroll-reveal',
  '.about-drone-inner',
  '.about-founder-inner',
  '.about-philosophy-inner',
  '.gifting-showcase-inner',
  '.gifting-editions-inner',
  '.gifting-process-inner',
  '.gifting-form-inner',
  '.contact-quick-inner',
  '.contact-grid-section',
  '.footer-inner',
];

const EDITORIAL_SELECTORS = [
  '.cp-section',
  '.products',
  '.home-flow',
  '.home-sizes',
  '.cp-tiles',
  '.cp-steps',
  '.cp-stats',
  '.cp-faq',
];

export default function ScrollRevealProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();

  useEffect(() => {
    const html = document.documentElement;
    // Reset scroll progress cleanly on route navigation.
    const max = Math.max(1, html.scrollHeight - window.innerHeight);
    html.style.setProperty('--scroll-p', Math.max(0, Math.min(1, window.scrollY / max)).toFixed(4));

    // Respect prefers-reduced-motion: reveal everything immediately.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.querySelectorAll(LEGACY_SELECTORS.join(', ')).forEach((el) => el.classList.add('is-revealed'));
      document.querySelectorAll(EDITORIAL_SELECTORS.join(', ')).forEach((el) => el.classList.add('is-inview'));
      return;
    }

    html.classList.add('has-reveal');

    const legacyObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' },
    );

    const editorialObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-inview');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -32px 0px' },
    );

    // Content that mounts after the first scan (lazy pages, catalog-driven sections) is picked up
    // by the MutationObserver below; `seen` prevents double-setup.
    const seenLegacy = new WeakSet<Element>();
    const seenEditorial = new WeakSet<Element>();
    let index = 0;

    const setupLegacy = (el: Element) => {
      if (seenLegacy.has(el)) return;
      seenLegacy.add(el);
      if (!el.classList.contains('anim-slide-left') && !el.classList.contains('anim-slide-right')) {
        el.classList.add(index++ % 2 === 0 ? 'anim-slide-left' : 'anim-slide-right');
      }
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.85) {
        el.classList.add('is-revealed');
      } else {
        el.classList.remove('is-revealed');
        legacyObserver.observe(el);
      }
    };

    const setupEditorial = (el: Element) => {
      if (seenEditorial.has(el)) return;
      seenEditorial.add(el);
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.9) {
        el.classList.add('is-inview');
      } else {
        editorialObserver.observe(el);
      }
    };

    const scan = () => {
      document.querySelectorAll(LEGACY_SELECTORS.join(', ')).forEach(setupLegacy);
      document.querySelectorAll(EDITORIAL_SELECTORS.join(', ')).forEach(setupEditorial);
    };

    scan();
    let frame = 0;
    const mutations = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(scan);
    });
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      legacyObserver.disconnect();
      editorialObserver.disconnect();
      mutations.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [pathname]);

  return <>{children}</>;
}
