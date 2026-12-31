import { useEffect, useLayoutEffect, useRef } from 'react';

/**
 * Cashews and the opening pouch of "How to order", drawn on their own canvas. Redrawing them inside the
 * section's SVG on every scroll frame was slow; a canvas only has to move ready-made pictures.
 *
 * The pouch is the real pack photo, opened in 12 steps (pouch-open-frames.webp).
 * Top row: inside and back wall. Bottom row: front wall. Cashews are drawn between the two.
 */
const POUCH = { frames: 12, w: 255, h: 388, baseY: 385, scale: 0.352 };
const WINDOW = { top: 236, bottom: 325 };

export interface CashewPose {
  src: string;
  w: number;
  h: number;
  x: number;
  y: number;
  rot: number;
  scale: number;
  visible: boolean;
}

interface Props {
  cashews: readonly CashewPose[];
  pouch: { x: number; y: number; rot: number; scale: number; opacity: number; open: number };
  /** 0 = window empty, 1 = full. */
  fill: number;
  /** Same view box as the SVG layers: x, y, width, height. */
  view: readonly [number, number, number, number];
}

/** Room above the drawing, where cashews fly. Same value as the canvas `top` in our-grades.css. */
const HEADROOM = 160;

const FRAMES = '/assets/pouch-open-frames.webp';
const EMPTY = '/assets/pouch-window-empty.webp';

/** Part of the pack window that is still empty: everything above a bumpy line of cashews. */
function emptyWindow(ctx: CanvasRenderingContext2D, fill: number) {
  const y = WINDOW.bottom + 8 - fill * (WINDOW.bottom - WINDOW.top + 20);
  ctx.beginPath();
  ctx.moveTo(60, 200);
  ctx.lineTo(192, 200);
  ctx.lineTo(192, y);
  [5, -4, 6, -2, 4, -5, 3].forEach((b, i) => ctx.quadraticCurveTo(183 - i * 18, y + b - 7, 174 - i * 18, y + b * 0.4));
  ctx.lineTo(60, y);
  ctx.closePath();
}

export default function PouchScene(props: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const size = useRef({ w: 0, h: 0, dpr: 1 });
  const images = useRef(new Map<string, HTMLImageElement>());
  const draw = useRef<() => void>(() => {});

  // Redraw with the newest positions after every render
  useLayoutEffect(() => {
    draw.current = () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      const { w, h, dpr } = size.current;
      if (!canvas || !ctx || !w) return;

      const image = (src: string) => {
        let img = images.current.get(src);
        if (!img) {
          img = new Image();
          img.onload = () => draw.current();
          img.src = src;
          images.current.set(src, img);
        }
        return img.complete && img.naturalWidth ? img : null;
      };

      const { cashews, pouch, fill, view } = props;
      const [vx, vy, vw, vh] = view;
      const sceneH = h - HEADROOM;
      const k = Math.min(w / vw, sceneH / vh); // same fit as the SVG: centred, resting on the bottom
      const place = () => ctx.setTransform(k * dpr, 0, 0, k * dpr, ((w - vw * k) / 2 - vx * k) * dpr, (h - (vy + vh) * k) * dpr);

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const frames = image(FRAMES);
      const empty = image(EMPTY);

      // Two neighbouring steps are blended, so the opening has no visible jumps
      const at = pouch.open * (POUCH.frames - 1);
      const first = Math.floor(at);
      const blend = at - first;
      const wall = (row: 0 | 1) => {
        if (!frames) return;
        const paint = (frame: number, alpha: number) => {
          ctx.globalAlpha = pouch.opacity * alpha;
          ctx.drawImage(frames, frame * POUCH.w, row * POUCH.h, POUCH.w, POUCH.h, 0, 0, POUCH.w, POUCH.h);
        };
        paint(first, 1);
        if (blend > 0.01) paint(first + 1, blend);
      };
      const pouchSpace = () => {
        place();
        ctx.translate(pouch.x, pouch.y);
        ctx.rotate((pouch.rot * Math.PI) / 180);
        ctx.scale(pouch.scale * POUCH.scale, pouch.scale * POUCH.scale);
        ctx.translate(-POUCH.w / 2, -POUCH.baseY);
      };
      const pouchShown = pouch.opacity > 0.01;

      if (pouchShown && at > 0) {
        pouchSpace();
        wall(0);
      }

      ctx.globalAlpha = 1;
      cashews.forEach((c) => {
        const img = c.visible && image(c.src);
        if (!img) return;
        place();
        ctx.translate(c.x, c.y);
        ctx.rotate((c.rot * Math.PI) / 180);
        ctx.scale(c.scale, c.scale);
        const fit = Math.min(c.w / img.naturalWidth, c.h / img.naturalHeight);
        const iw = img.naturalWidth * fit;
        const ih = img.naturalHeight * fit;
        ctx.drawImage(img, -iw / 2, -ih / 2, iw, ih);
      });

      if (pouchShown) {
        pouchSpace();
        wall(1);
        if (empty && fill < 0.999) {
          ctx.globalAlpha = pouch.opacity;
          ctx.save();
          emptyWindow(ctx, fill);
          ctx.clip();
          ctx.drawImage(empty, 0, 0, POUCH.w, POUCH.h);
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
    };
    draw.current();
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      size.current = { w: canvas.clientWidth, h: canvas.clientHeight, dpr };
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      draw.current();
    };
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  return <canvas ref={canvasRef} className="og-scene-canvas" aria-hidden="true" />;
}
