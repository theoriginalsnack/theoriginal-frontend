import { useEffect, type ReactNode } from 'react';
import { useLocation } from 'react-router';

export default function ScrollRevealProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();

  useEffect(() => {
    // Respect prefers-reduced-motion
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.querySelectorAll('.section-reveal, .scroll-reveal').forEach((el) => {
        el.classList.add('is-revealed');
      });
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            obs.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.1,
        rootMargin: '0px 0px -40px 0px',
      }
    );

    const selectors = [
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

    // Content that mounts after the first scan (lazy pages, catalog-driven sections, the footer below them)
    // is picked up by the MutationObserver below; `seen` stops anything being set up twice.
    const seen = new WeakSet<Element>();
    let index = 0;
    const setup = (el: Element) => {
      if (seen.has(el)) return;
      seen.add(el);
      // Assign alternating animation classes: even sections from left, odd from right
      if (!el.classList.contains('anim-slide-left') && !el.classList.contains('anim-slide-right')) {
        el.classList.add(index++ % 2 === 0 ? 'anim-slide-left' : 'anim-slide-right');
      }

      const rect = el.getBoundingClientRect();
      // If already in top viewport on load, reveal smoothly
      if (rect.top < window.innerHeight * 0.85) {
        el.classList.add('is-revealed');
      } else {
        el.classList.remove('is-revealed');
        observer.observe(el);
      }
    };
    const scan = () => document.querySelectorAll(selectors.join(', ')).forEach(setup);
    scan();
    let frame = 0;
    const mutations = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(scan);
    });
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      mutations.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [pathname]);

  return <>{children}</>;
}
