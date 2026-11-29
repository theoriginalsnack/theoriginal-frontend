/**
 * Site-wide micro-motion with three delegated listeners instead of per-component hooks:
 *  - [data-magnetic]  buttons lean toward the pointer
 *  - [data-tilt]      cards tilt in 3D and get a light sheen (--mx/--my for CSS)
 *  - --scroll-v       on <html>: smoothed scroll velocity (-1…1) for the velocity marquee
 * Mouse/trackpad only for the first two; everything is off with prefers-reduced-motion.
 * Only transforms and CSS variables change, so nothing triggers layout.
 */
export function initMotion() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const root = document.documentElement;

  // Scroll velocity → --scroll-v, eased back to 0 when scrolling stops.
  let lastY = window.scrollY;
  let v = 0;
  let raf = 0;
  const tick = () => {
    const y = window.scrollY;
    v += (Math.max(-1, Math.min(1, (y - lastY) / 60)) - v) * 0.12;
    lastY = y;
    root.style.setProperty('--scroll-v', v.toFixed(3));
    raf = Math.abs(v) > 0.002 ? requestAnimationFrame(tick) : 0;
    if (!raf) root.style.setProperty('--scroll-v', '0');
  };
  window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });

  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  let active: HTMLElement | null = null;
  const reset = (el: HTMLElement) => {
    el.style.transform = '';
    el.style.removeProperty('--mx');
    el.style.removeProperty('--my');
  };

  document.addEventListener('pointermove', (e) => {
    const el = (e.target as Element | null)?.closest<HTMLElement>('[data-magnetic], [data-tilt]') ?? null;
    if (active && active !== el) reset(active);
    active = el;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5; // -0.5 … 0.5
    const py = (e.clientY - r.top) / r.height - 0.5;
    if (el.hasAttribute('data-magnetic')) {
      el.style.transform = `translate(${px * 14}px, ${py * 10}px)`;
    } else {
      el.style.transform = `perspective(900px) rotateX(${-py * 7}deg) rotateY(${px * 9}deg) translateY(-4px)`;
      el.style.setProperty('--mx', `${(px + 0.5) * 100}%`);
      el.style.setProperty('--my', `${(py + 0.5) * 100}%`);
    }
  }, { passive: true });

  document.addEventListener('pointerleave', () => { if (active) reset(active); active = null; });
}
