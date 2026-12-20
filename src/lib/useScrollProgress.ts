import { useEffect, useRef, type RefObject } from 'react';

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/**
 * Calls `onChange` with 0..1 for where `ref` is on the screen (`measure` turns its box into that number).
 * The value is wherever the scroll is. A very short glide (about a fifth of a second) only rounds off the jumps of
 * a mouse wheel; when the scrolling stops, it stops. `onChange` and `measure` must not change between renders.
 */
export function useScrollProgress(
  ref: RefObject<Element | null>,
  measure: (box: DOMRect, screenHeight: number) => number,
  onChange: (progress: number) => void,
  enabled = true,
) {
  const raf = useRef(0);
  useEffect(() => {
    if (!enabled) return;
    let shown = -1; // nothing reported yet
    let target = 0;
    let lastTs: number | null = null;

    const step = (ts: number) => {
      const sec = lastTs === null ? 0.016 : Math.min(0.1, (ts - lastTs) / 1000);
      lastTs = ts;
      shown = Math.max(0, shown);
      shown += (target - shown) * (1 - Math.exp(-16 * sec));
      if (Math.abs(target - shown) < 0.0004) shown = target;
      onChange(shown);
      if (shown === target) {
        raf.current = 0;
        lastTs = null;
      } else {
        raf.current = window.requestAnimationFrame(step);
      }
    };

    const read = () => {
      const el = ref.current;
      if (!el) return;
      target = clamp01(measure(el.getBoundingClientRect(), window.innerHeight));
      if (!raf.current && target !== shown) raf.current = window.requestAnimationFrame(step);
    };

    read();
    window.addEventListener('scroll', read, { passive: true });
    window.addEventListener('resize', read, { passive: true });
    return () => {
      window.removeEventListener('scroll', read);
      window.removeEventListener('resize', read);
      window.cancelAnimationFrame(raf.current);
      raf.current = 0;
    };
  }, [ref, measure, onChange, enabled]);
}
