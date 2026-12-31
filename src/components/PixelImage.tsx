import { useEffect, useMemo, useState } from 'react';
import '../styles/pixel-image.css';

type Grid = {
  rows: number;
  cols: number;
};

const DEFAULT_GRIDS: Record<string, Grid> = {
  '6x4': { rows: 4, cols: 6 },
  '8x8': { rows: 8, cols: 8 },
  '8x3': { rows: 3, cols: 8 },
  '4x6': { rows: 6, cols: 4 },
  '3x8': { rows: 8, cols: 3 },
};

type PredefinedGridKey = keyof typeof DEFAULT_GRIDS;

export interface PixelImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  grid?: PredefinedGridKey;
  customGrid?: Grid;
  grayscaleAnimation?: boolean;
  pixelFadeInDuration?: number;
  maxAnimationDelay?: number;
  colorRevealDelay?: number;
  colorTransitionDuration?: number;
  replayOnView?: boolean;
  className?: string;
  imgClassName?: string;
}

/** Deterministic PRNG (mulberry32) so tile delays are pure across renders. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Magic UI-style PixelImage reveal implemented cleanly with CSS clip-path tiles:
 * - Preserves the image's exact original aspect ratio (never forces a square)
 * - Plays once when scrolled into view (IntersectionObserver)
 * - Exposes one proper accessible <img> with alt text; hides all pieces with aria-hidden
 * - Skips animation completely when prefers-reduced-motion is enabled
 */
export function PixelImage({
  src,
  alt,
  width,
  height,
  grid = '6x4',
  customGrid,
  grayscaleAnimation = true,
  pixelFadeInDuration = 1550,
  maxAnimationDelay = 1950,
  colorRevealDelay = 2200,
  colorTransitionDuration = 1400,
  replayOnView = true,
  className = '',
  imgClassName = '',
}: PixelImageProps) {
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const [reducedMotion, setReducedMotion] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [isInView, setIsInView] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);
  const [showColor, setShowColor] = useState(false);
  const [isSettled, setIsSettled] = useState(false);

  const { rows, cols } = useMemo(() => {
    if (customGrid) {
      return {
        rows: Math.max(1, Math.min(16, Math.round(customGrid.rows))),
        cols: Math.max(1, Math.min(16, Math.round(customGrid.cols))),
      };
    }
    return DEFAULT_GRIDS[grid] ?? DEFAULT_GRIDS['6x4'];
  }, [customGrid, grid]);

  // Listen for runtime changes to prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Observe visibility; replay cleanly every time the section scrolls into view
  useEffect(() => {
    if (reducedMotion) return;
    if (!node || typeof window === 'undefined') return;

    if (typeof IntersectionObserver === 'undefined') {
      const id = window.requestAnimationFrame(() => setIsInView(true));
      return () => window.cancelAnimationFrame(id);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          setIsInView(true);
          if (!replayOnView) {
            observer.disconnect();
          }
        } else if (replayOnView) {
          setIsInView(false);
          setHasEntered(false);
          setShowColor(false);
          setIsSettled(false);
        }
      },
      { threshold: 0.16 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [node, reducedMotion, replayOnView]);

  // Drive slow pixel fade-in -> grayscale-to-color bloom -> seamless base image handoff
  useEffect(() => {
    if (!isInView || reducedMotion) return;

    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setHasEntered(true);
      });
    });

    const colorTimer = window.setTimeout(() => {
      setShowColor(true);
    }, colorRevealDelay);

    const settleMs =
      Math.max(maxAnimationDelay + pixelFadeInDuration, colorRevealDelay + colorTransitionDuration) +
      160;
    const settleTimer = window.setTimeout(() => {
      setIsSettled(true);
    }, settleMs);

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.clearTimeout(colorTimer);
      window.clearTimeout(settleTimer);
    };
  }, [
    isInView,
    reducedMotion,
    colorRevealDelay,
    colorTransitionDuration,
    maxAnimationDelay,
    pixelFadeInDuration,
  ]);

  const pieces = useMemo(() => {
    const total = rows * cols;
    const rand = mulberry32(hashSeed(`${src}:${rows}x${cols}`));
    // Slight 0.35% edge bleed eliminates sub-pixel hairline seams between adjacent polygons
    const bleed = 0.35;

    return Array.from({ length: total }, (_, index) => {
      const row = Math.floor(index / cols);
      const col = index % cols;

      const x0 = Math.max(0, (col * 100) / cols - (col > 0 ? bleed : 0));
      const y0 = Math.max(0, (row * 100) / rows - (row > 0 ? bleed : 0));
      const x1 = Math.min(100, ((col + 1) * 100) / cols + (col < cols - 1 ? bleed : 0));
      const y1 = Math.min(100, ((row + 1) * 100) / rows + (row < rows - 1 ? bleed : 0));

      const clipPath = `polygon(${x0.toFixed(3)}% ${y0.toFixed(3)}%, ${x1.toFixed(3)}% ${y0.toFixed(3)}%, ${x1.toFixed(3)}% ${y1.toFixed(3)}%, ${x0.toFixed(3)}% ${y1.toFixed(3)}%)`;
      const delay = Math.round(rand() * maxAnimationDelay);

      return { key: `${row}-${col}`, clipPath, delay };
    });
  }, [rows, cols, src, maxAnimationDelay]);

  const showBaseImage = reducedMotion || isSettled;

  return (
    <div
      ref={setNode}
      className={`pi-root ${hasEntered ? 'is-entered' : ''} ${showBaseImage ? 'is-settled' : ''} ${className}`.trim()}
    >
      {/* Single accessible image preserving natural aspect ratio & exact alt text */}
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading="lazy"
        decoding="async"
        draggable={false}
        className={`pi-base-img ${imgClassName}`.trim()}
      />

      {/* Decorative Magic UI pixel tiles (hidden from screen readers; skipped on reduced motion) */}
      {!reducedMotion && !isSettled && (
        <div className="pi-pieces" aria-hidden="true">
          {pieces.map((piece) => (
            <div
              key={piece.key}
              className={`pi-piece ${hasEntered ? 'is-visible' : ''}`}
              style={{
                clipPath: piece.clipPath,
                transitionDelay: `${piece.delay}ms`,
                transitionDuration: `${pixelFadeInDuration}ms`,
              }}
            >
              <img
                src={src}
                alt=""
                aria-hidden="true"
                width={width}
                height={height}
                loading="lazy"
                decoding="async"
                draggable={false}
                className={`pi-piece-img ${grayscaleAnimation ? (showColor ? 'is-color' : 'is-gray') : ''} ${imgClassName}`.trim()}
                style={
                  grayscaleAnimation
                    ? { transitionDuration: `${colorTransitionDuration}ms` }
                    : undefined
                }
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default PixelImage;
