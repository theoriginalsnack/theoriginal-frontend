import { useEffect, useRef } from 'react';
import '../styles/scroll-text.css';

/** A heading and paragraphs (blank line between them) whose words turn dark one by one as the page is scrolled, and back. */
export default function ScrollText({ heading, text }: { heading: string; text: string }) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const words = [...el.querySelectorAll<HTMLElement>('.st-word')];
    let at: number[] = [];
    let raf = 0;

    const paint = () => {
      raf = 0;
      const line = window.innerHeight * 0.78 - el.getBoundingClientRect().top; // words above this line have been read
      words.forEach((w, i) => w.classList.toggle('is-read', at[i] < line));
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(paint);
    };
    // Each line is read from left to right while it moves up by its own height
    const place = () => {
      const box = el.getBoundingClientRect();
      at = words.map((w) => {
        const r = w.getBoundingClientRect();
        return r.top - box.top + ((r.left - box.left) / box.width) * r.height * 1.5;
      });
      onScroll();
    };

    place();
    const ro = new ResizeObserver(place); // also when the brand font arrives
    ro.observe(el);
    window.addEventListener('scroll', onScroll, { passive: true });
    el.classList.add('is-on');
    return () => {
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.cancelAnimationFrame(raf);
    };
  }, []);

  const words = (s: string) => s.trim().split(/\s+/).map((w, i) => <span key={i}>{i > 0 && ' '}<span className="st-word">{w}</span></span>);
  return (
    <div ref={ref} className="st">
      <h2 className="cp-h2">{words(heading)}</h2>
      <div className="cp-prose">{text.split(/\n\s*\n/).map((p, i) => <p key={i}>{words(p)}</p>)}</div>
    </div>
  );
}
