/**
 * Site-wide micro-motion with three delegated listeners instead of per-component hooks:
 *  - [data-magnetic]  buttons lean toward the pointer
 *  - [data-tilt]      cards tilt in 3D and get a light sheen (--mx/--my for CSS)
 *  - --scroll-v       on <html>: smoothed scroll velocity (-1…1) for the velocity marquee
 *  - --scroll-p       on <html>: normalized page scroll progress (0…1) for the brushed-gold reading bar
 *  - [data-parallax]  elements drift against the scroll by the given factor (e.g. 0.08), visible ones only
 *  - #home            hero depth: backdrop and headline drift opposite ways with the pointer (--hx/--hy)
 * Mouse/trackpad only for tilt, magnet, parallax and hero depth (phones scroll natively, no JS per frame);
 * everything is off with prefers-reduced-motion.
 * Only transforms and CSS variables change, so nothing triggers layout.
 */
export function initMotion() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const root = document.documentElement;

  // Scroll velocity → --scroll-v (eased back to 0) + page progress → --scroll-p (0…1).
  let lastY = window.scrollY;
  let v = 0;
  let raf = 0;
  const setProgress = (y: number) => {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    root.style.setProperty('--scroll-p', Math.max(0, Math.min(1, y / max)).toFixed(4));
  };
  setProgress(lastY);
  const tick = () => {
    const y = window.scrollY;
    setProgress(y);
    v += (Math.max(-1, Math.min(1, (y - lastY) / 60)) - v) * 0.12;
    lastY = y;
    root.style.setProperty('--scroll-v', v.toFixed(3));
    raf = Math.abs(v) > 0.002 ? requestAnimationFrame(tick) : 0;
    if (!raf) root.style.setProperty('--scroll-v', '0');
  };
  window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
  window.addEventListener('resize', () => setProgress(window.scrollY), { passive: true });

  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  // Scroll parallax: only elements currently on screen are moved, one rAF per scroll frame.
  const visible = new Set<HTMLElement>();
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) visible.add(e.target as HTMLElement);
      else visible.delete(e.target as HTMLElement);
    }
  }, { rootMargin: '10% 0px' });
  const watched = new WeakSet<Element>();
  const watch = () => document.querySelectorAll('[data-parallax]').forEach((el) => { if (!watched.has(el)) { watched.add(el); io.observe(el); } });
  watch();
  new MutationObserver(() => watch()).observe(document.body, { childList: true, subtree: true });
  let pRaf = 0;
  const parallax = () => {
    pRaf = 0;
    const mid = window.innerHeight / 2;
    for (const el of visible) {
      const f = Number(el.dataset.parallax) || 0.08;
      const r = el.getBoundingClientRect();
      el.style.translate = `0 ${((r.top + r.height / 2 - mid) * -f).toFixed(1)}px`;
    }
  };
  window.addEventListener('scroll', () => { if (!pRaf) pRaf = requestAnimationFrame(parallax); }, { passive: true });

  // Hero depth: pointer position over the hero → --hx/--hy (-0.5…0.5), read by motion.css.
  let hRaf = 0;
  let hx = 0;
  let hy = 0;
  document.addEventListener('pointermove', (e) => {
    const hero = document.getElementById('home');
    if (!hero || window.scrollY > window.innerHeight) return;
    hx = e.clientX / window.innerWidth - 0.5;
    hy = e.clientY / window.innerHeight - 0.5;
    if (!hRaf) hRaf = requestAnimationFrame(() => {
      hRaf = 0;
      hero.style.setProperty('--hx', hx.toFixed(3));
      hero.style.setProperty('--hy', hy.toFixed(3));
    });
  }, { passive: true });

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
