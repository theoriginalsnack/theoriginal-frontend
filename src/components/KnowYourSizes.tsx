import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router';
import {
  CASHEW_DIMENSIONS,
  KNOW_YOUR_SIZES_ASSETS,
  KNOW_YOUR_SIZES_COPY,
  OTHER_TYPE_KEYS,
  SIZES,
  SLOTH_LINES,
  TOTAL_GRAMS,
  TRAY_CONFIG,
  WHOLE_SIZE_KEYS,
  type SizeKey,
  type WholeSizeKey,
} from '../config/sizes.config';
import '../styles/know-your-sizes.css';

interface CashewPlacement {
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  flipX: 1 | -1;
  batch: number;
}

/** Deterministic PRNG (Mulberry32) so each N produces the exact same natural cashew scatter. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth deceleration matching CSS cubic-bezier(0.22, 1, 0.36, 1). */
function easeOutQuart(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - (1 - c) ** 4;
}

function getInitialReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getIsLowEndDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const cores = typeof navigator.hardwareConcurrency === 'number' ? navigator.hardwareConcurrency : 8;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return cores <= 4 || Boolean(conn?.saveData);
}

/**
 * Compute deterministic packed jittered-hex positions for exactly N cashews inside the tray.
 * cellSize = sqrt(trayArea / N) * 0.95 ensures W320 cashews are visibly smaller than W180
 * purely from the math, while edge clamping guarantees 0 cashews are ever clipped.
 */
function buildTrayLayout(
  count: number,
  trayW: number,
  trayH: number,
  imgRatio: number,
): CashewPlacement[] {
  if (trayW <= 0 || trayH <= 0 || count <= 0) return [];

  const rand = mulberry32(count * 2654435761);
  const cellSize = Math.sqrt((trayW * trayH) / count) * TRAY_CONFIG.cellScale;

  // Pick grid dimensions (cols, rows) matching tray aspect with minimum unused cells
  const targetRatio = trayW / trayH;
  const baseCols = Math.max(1, Math.round(Math.sqrt(count * targetRatio)));
  let bestCols = baseCols;
  let bestRows = Math.ceil(count / baseCols);
  let bestScore = Infinity;

  for (let c = Math.max(1, baseCols - 2); c <= baseCols + 2; c++) {
    const r = Math.ceil(count / c);
    const waste = c * r - count;
    const ratioDiff = Math.abs(c / r - targetRatio);
    const score = waste * 0.65 + ratioDiff * 10;
    if (score < bestScore) {
      bestScore = score;
      bestCols = c;
      bestRows = r;
    }
  }

  // Max half-diagonal of rotated cashew keeps every single cashew strictly inside the tray frame
  const maxDrawH = cellSize * TRAY_CONFIG.scaleMax;
  const maxDrawW = maxDrawH * imgRatio;
  const safePad = Math.ceil(0.5 * Math.hypot(maxDrawW, maxDrawH) + 3);

  const usableW = Math.max(1, trayW - safePad * 2);
  const usableH = Math.max(1, trayH - safePad * 2);
  const stepX = bestCols > 1 ? usableW / (bestCols - 1) : 0;
  const stepY = bestRows > 1 ? usableH / (bestRows - 1) : 0;

  // Build exactly N grid slots (centered last row if needed)
  const slots: Array<{ row: number; col: number; rowCols: number }> = [];
  for (let row = 0; row < bestRows && slots.length < count; row++) {
    const remaining = count - slots.length;
    const rowCols = Math.min(bestCols, remaining);
    for (let col = 0; col < rowCols; col++) {
      slots.push({ row, col, rowCols });
    }
  }

  // Shuffle batch order deterministically so staggered groups bloom naturally across the tray
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }

  const placements: CashewPlacement[] = [];
  for (let i = 0; i < count; i++) {
    const { row, col, rowCols } = slots[i];
    const rowStepX = rowCols > 1 ? usableW / (rowCols - 1) : 0;
    const hexShift = row % 2 === 1 && rowCols > 1 ? rowStepX * 0.22 : -rowStepX * 0.11;

    const scaleVar =
      TRAY_CONFIG.scaleMin + rand() * (TRAY_CONFIG.scaleMax - TRAY_CONFIG.scaleMin);
    const drawH = cellSize * scaleVar;
    const drawW = drawH * imgRatio;
    const halfDiag = 0.5 * Math.hypot(drawW, drawH) + 2;

    const baseX = rowCols > 1 ? safePad + col * rowStepX : trayW / 2;
    const baseY = bestRows > 1 ? safePad + row * stepY : trayH / 2;
    const jx = (rand() * 2 - 1) * stepX * TRAY_CONFIG.jitterFactor;
    const jy = (rand() * 2 - 1) * stepY * TRAY_CONFIG.jitterFactor;

    const x = Math.max(halfDiag, Math.min(trayW - halfDiag, baseX + hexShift + jx));
    const y = Math.max(halfDiag, Math.min(trayH - halfDiag, baseY + jy));

    placements.push({
      x,
      y,
      w: drawW,
      h: drawH,
      rotation: rand() * Math.PI * 2,
      flipX: rand() > 0.5 ? 1 : -1,
      batch: order[i] % TRAY_CONFIG.staggerBatches,
    });
  }

  return placements;
}

export interface KnowYourSizesProps {
  /** Embedded mode for Cashew School Lesson 1: 450 gm tray + W180/W240/W320 toggles + ±10 count. */
  embedded?: boolean;
  /** Large headline shown over the tray in embedded mode (e.g. "Smaller number. Bigger nut."). */
  embeddedHeadline?: string;
}

export default function KnowYourSizes({
  embedded = false,
  embeddedHeadline = 'Smaller number. Bigger nut.',
}: KnowYourSizesProps = {}) {
  const [reducedMotion, setReducedMotion] = useState<boolean>(getInitialReducedMotion);
  const [lowEnd] = useState<boolean>(getIsLowEndDevice);

  const [selected, setSelected] = useState<SizeKey>('W180');
  const [activeWholeKey, setActiveWholeKey] = useState<WholeSizeKey>('W180');
  const [canvasFadingOut, setCanvasFadingOut] = useState<boolean>(false);
  const [canvasSwapId, setCanvasSwapId] = useState<number>(0);

  const [inView, setInView] = useState<boolean>(() => getInitialReducedMotion());
  const [entryRunId, setEntryRunId] = useState<number>(0);
  const [weightGrams, setWeightGrams] = useState<number>(() => (getInitialReducedMotion() ? TOTAL_GRAMS : 0));
  const [displayedCount, setDisplayedCount] = useState<number>(() =>
    getInitialReducedMotion() && SIZES.W180.group === 'whole' ? SIZES.W180.count : 0,
  );

  // Skinny reveal slider state (0..100, starts at 50%)
  const [sliderPct, setSliderPct] = useState<number>(50);
  const hasNudgedSliderRef = useRef<boolean>(false);
  const userTouchedSliderRef = useRef<boolean>(false);

  // Splits animation state (drifts apart 8% over 900ms on select / section entry)
  const [splitsParted, setSplitsParted] = useState<boolean>(() => getInitialReducedMotion());

  // Resilient image error flags
  const [failedImages, setFailedImages] = useState<Partial<Record<SizeKey, boolean>>>({});
  const [loadedTick, setLoadedTick] = useState<number>(0);

  const sectionRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const trayRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wholeBtnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const otherBtnRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const imageCacheRef = useRef<Partial<Record<WholeSizeKey, HTMLImageElement>>>({});
  const layoutCacheRef = useRef<{ key: WholeSizeKey; w: number; h: number; items: CashewPlacement[] } | null>(null);
  const isSectionActiveRef = useRef<boolean>(getInitialReducedMotion());
  const selectedRef = useRef<SizeKey>('W180');
  const displayedCountRef = useRef<number>(getInitialReducedMotion() ? 180 : 0);
  const traySettledRef = useRef<boolean>(getInitialReducedMotion());
  const weightDoneRef = useRef<boolean>(getInitialReducedMotion());

  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  // Track visibility state so all animations pause cleanly when the tab is hidden
  const isTabHiddenRef = useRef<boolean>(
    typeof document !== 'undefined' ? document.hidden : false,
  );
  const [tabVisibleTick, setTabVisibleTick] = useState<number>(0);

  // Cleanup fade-out timer when swapping whole sizes
  const swapTimerRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (swapTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(swapTimerRef.current);
      }
    };
  }, []);

  // Update reduced motion live if user toggles OS preference
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => {
      setReducedMotion(e.matches);
      if (e.matches) {
        isSectionActiveRef.current = true;
        setInView(true);
        setWeightGrams(TOTAL_GRAMS);
        weightDoneRef.current = true;
        traySettledRef.current = true;
        const spec = SIZES[selectedRef.current];
        if (spec.group === 'whole') {
          displayedCountRef.current = spec.count;
          setDisplayedCount(spec.count);
        }
        setSplitsParted(true);
      }
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Pause/resume loops on tab visibilitychange
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVis = () => {
      isTabHiddenRef.current = document.hidden;
      if (!document.hidden) {
        setTabVisibleTick((t) => t + 1);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // Preload the 3 whole-size cashew cutouts for instant canvas drawing
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let cancelled = false;
    WHOLE_SIZE_KEYS.forEach((key) => {
      if (imageCacheRef.current[key]) return;
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (cancelled) return;
        imageCacheRef.current[key] = img;
        setLoadedTick((n) => n + 1);
      };
      img.onerror = () => {
        if (cancelled) return;
        setFailedImages((prev) => ({ ...prev, [key]: true }));
      };
      img.src = `${KNOW_YOUR_SIZES_ASSETS.basePath}/${SIZES[key].file}`;
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Automatically replay section animations whenever the visitor scrolls into #sizes,
  // and reset cleanly when the section scrolls fully out of view.
  const weightElapsedRef = useRef<number>(0);
  const countAnimStateRef = useRef<{ from: number; to: number; elapsed: number; done: boolean }>({
    from: 0,
    to: getInitialReducedMotion() ? 180 : 0,
    elapsed: 0,
    done: getInitialReducedMotion(),
  });
  const trayElapsedRef = useRef<number>(0);
  const nudgeElapsedRef = useRef<number>(0);

  useEffect(() => {
    if (reducedMotion) return;
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return;
    const node = sectionRef.current;
    if (!node) return;

    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.22) {
            if (!isSectionActiveRef.current) {
              isSectionActiveRef.current = true;
              if (swapTimerRef.current !== null) {
                window.clearTimeout(swapTimerRef.current);
                swapTimerRef.current = null;
              }
              trayElapsedRef.current = 0;
              traySettledRef.current = lowEnd;
              weightElapsedRef.current = 0;
              weightDoneRef.current = false;
              displayedCountRef.current = 0;
              countAnimStateRef.current = { from: 0, to: 0, elapsed: 0, done: false };
              if (!userTouchedSliderRef.current) {
                hasNudgedSliderRef.current = false;
                nudgeElapsedRef.current = 0;
                setSliderPct(50);
              }
              setCanvasFadingOut(false);
              setWeightGrams(0);
              setDisplayedCount(0);
              setInView(true);
              setEntryRunId((n) => n + 1);
              setCanvasSwapId((n) => n + 1);
            }
          } else if (!entry.isIntersecting) {
            if (isSectionActiveRef.current) {
              isSectionActiveRef.current = false;
              if (swapTimerRef.current !== null) {
                window.clearTimeout(swapTimerRef.current);
                swapTimerRef.current = null;
              }
              trayElapsedRef.current = 0;
              traySettledRef.current = false;
              weightElapsedRef.current = 0;
              weightDoneRef.current = false;
              displayedCountRef.current = 0;
              countAnimStateRef.current = { from: 0, to: 0, elapsed: 0, done: false };
              const canvas = canvasRef.current;
              const ctx = canvas?.getContext('2d');
              if (canvas && ctx) {
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                ctx.clearRect(0, 0, canvas.width, canvas.height);
              }
              setInView(false);
              setCanvasFadingOut(false);
              setWeightGrams(0);
              setDisplayedCount(0);
              setSplitsParted(false);
            }
          }
        }
      },
      { threshold: [0, 0.22] },
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [lowEnd, reducedMotion]);

  // 1) Weight count-up: 0 -> 450 gm synchronized with tray fill on every scroll entry & Whole Size selection
  useEffect(() => {
    if (
      !inView ||
      canvasFadingOut ||
      SIZES[selected].group !== 'whole' ||
      weightDoneRef.current ||
      reducedMotion ||
      typeof window === 'undefined'
    ) {
      return;
    }

    let raf = 0;
    let lastTs: number | null = null;
    const tick = (ts: number) => {
      if (isTabHiddenRef.current) {
        lastTs = null;
        return;
      }
      if (lastTs !== null) {
        weightElapsedRef.current += Math.min(48, ts - lastTs);
      }
      lastTs = ts;
      const p = Math.min(1, weightElapsedRef.current / TRAY_CONFIG.weightCountMs);
      setWeightGrams(Math.round(easeOutQuart(p) * TOTAL_GRAMS));
      if (p >= 1) {
        weightDoneRef.current = true;
        setWeightGrams(TOTAL_GRAMS);
        return;
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [canvasFadingOut, entryRunId, inView, reducedMotion, selected, tabVisibleTick]);

  // 2) Count block animation: smoothly counts 0 -> N synchronized with tray fill & 450 gm on entry and size switches
  useEffect(() => {
    const spec = SIZES[selected];
    if (spec.group !== 'whole') return;
    const target = spec.count;

    if (reducedMotion) {
      displayedCountRef.current = target;
      countAnimStateRef.current = { from: target, to: target, elapsed: TRAY_CONFIG.countAnimMs, done: true };
      const rafImmediate = typeof window !== 'undefined' ? window.requestAnimationFrame(() => setDisplayedCount(target)) : 0;
      return () => {
        if (rafImmediate) window.cancelAnimationFrame(rafImmediate);
      };
    }

    if (!inView || canvasFadingOut || typeof window === 'undefined') return;

    if (countAnimStateRef.current.to !== target) {
      countAnimStateRef.current = {
        from: displayedCountRef.current,
        to: target,
        elapsed: 0,
        done: false,
      };
    }

    if (countAnimStateRef.current.done) return;

    let raf = 0;
    let lastTs: number | null = null;
    const tick = (ts: number) => {
      if (isTabHiddenRef.current) {
        lastTs = null;
        return;
      }
      if (lastTs !== null) {
        countAnimStateRef.current.elapsed += Math.min(48, ts - lastTs);
      }
      lastTs = ts;
      const p = Math.min(1, countAnimStateRef.current.elapsed / TRAY_CONFIG.countAnimMs);
      const val = Math.round(
        countAnimStateRef.current.from +
          (countAnimStateRef.current.to - countAnimStateRef.current.from) * easeOutQuart(p),
      );
      displayedCountRef.current = val;
      setDisplayedCount(val);
      if (p >= 1) {
        countAnimStateRef.current.done = true;
        return;
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [canvasFadingOut, entryRunId, inView, reducedMotion, selected, tabVisibleTick]);

  // 3) Draw helper for the tray <canvas> (DPR-aware, subtle black shadow under cashews only)
  const drawTrayFrame = useCallback((key: WholeSizeKey, elapsedMs: number, instant: boolean) => {
    const canvas = canvasRef.current;
    const tray = trayRef.current;
    const img = imageCacheRef.current[key];
    if (!canvas || !tray || !img || !img.complete || img.naturalWidth === 0) return true;

    const rect = tray.getBoundingClientRect();
    const cssW = Math.max(1, Math.floor(rect.width));
    const cssH = Math.max(1, Math.floor(rect.height));
    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;

    const pixelW = Math.round(cssW * dpr);
    const pixelH = Math.round(cssH * dpr);
    if (canvas.width !== pixelW || canvas.height !== pixelH) {
      canvas.width = pixelW;
      canvas.height = pixelH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return true;

    const spec = SIZES[key];
    if (spec.group !== 'whole') return true;
    const count = spec.count;
    const imgRatio = img.naturalWidth / img.naturalHeight;

    if (
      !layoutCacheRef.current ||
      layoutCacheRef.current.key !== key ||
      layoutCacheRef.current.w !== cssW ||
      layoutCacheRef.current.h !== cssH
    ) {
      layoutCacheRef.current = {
        key,
        w: cssW,
        h: cssH,
        items: buildTrayLayout(count, cssW, cssH, imgRatio),
      };
    }

    const items = layoutCacheRef.current.items;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    const totalMs = TRAY_CONFIG.trayEntranceMs;
    const batchFadeMs = 520;
    const staggerSpanMs = Math.max(1, totalMs - batchFadeMs);

    ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
    ctx.shadowOffsetX = 0;

    let allDone = true;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      let alpha = 1;
      let driftY = 0;

      if (!instant) {
        const startAt = (item.batch / Math.max(1, TRAY_CONFIG.staggerBatches - 1)) * staggerSpanMs;
        const localT = (elapsedMs - startAt) / batchFadeMs;
        if (localT <= 0) {
          allDone = false;
          continue;
        }
        if (localT < 1) {
          allDone = false;
          const eased = easeOutQuart(localT);
          alpha = eased;
          driftY = (1 - eased) * 6;
        }
      }

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.shadowBlur = Math.max(3, item.h * 0.2);
      ctx.shadowOffsetY = Math.max(1.5, item.h * 0.08);
      ctx.translate(item.x, item.y + driftY);
      ctx.rotate(item.rotation);
      ctx.scale(item.flipX, 1);
      ctx.drawImage(img, -item.w / 2, -item.h / 2, item.w, item.h);
      ctx.restore();
    }

    return allDone;
  }, []);

  // Single rAF loop for staggered tray entrance (skipped on low-end / reduced-motion)
  useEffect(() => {
    if (!inView || canvasFadingOut || typeof window === 'undefined') return;
    if (SIZES[selected].group !== 'whole') return;

    const skipStagger = reducedMotion || lowEnd;
    if (skipStagger) {
      traySettledRef.current = true;
      drawTrayFrame(activeWholeKey, TRAY_CONFIG.trayEntranceMs, true);
      return;
    }

    if (traySettledRef.current) {
      drawTrayFrame(activeWholeKey, TRAY_CONFIG.trayEntranceMs, true);
      return;
    }

    let raf = 0;
    let lastTs: number | null = null;
    const tick = (ts: number) => {
      if (isTabHiddenRef.current) {
        lastTs = null;
        return;
      }
      if (lastTs !== null) {
        trayElapsedRef.current += Math.min(48, ts - lastTs);
      }
      lastTs = ts;
      const done = drawTrayFrame(activeWholeKey, trayElapsedRef.current, false);
      if (done) {
        traySettledRef.current = true;
        return;
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [activeWholeKey, canvasFadingOut, canvasSwapId, drawTrayFrame, entryRunId, inView, loadedTick, lowEnd, reducedMotion, selected, tabVisibleTick]);

  // Redraw canvas crisply on resize with ZERO animation restart
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const tray = trayRef.current;
    if (!tray) return;

    const onResize = () => {
      if (!inView) return;
      drawTrayFrame(
        activeWholeKey,
        traySettledRef.current ? TRAY_CONFIG.trayEntranceMs : trayElapsedRef.current,
        traySettledRef.current || reducedMotion || lowEnd,
      );
    };

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(onResize);
      ro.observe(tray);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [activeWholeKey, drawTrayFrame, inView, lowEnd, reducedMotion]);

  // 4) Skinny slider gentle auto-nudge hint on select / section re-entry (stops permanently once user touches slider)
  useEffect(() => {
    if (!inView || selected !== 'Skinny' || reducedMotion || hasNudgedSliderRef.current || userTouchedSliderRef.current) {
      return;
    }
    if (typeof window === 'undefined') return;

    let raf = 0;
    let lastTs: number | null = null;
    const tick = (ts: number) => {
      if (userTouchedSliderRef.current) return;
      if (isTabHiddenRef.current) {
        lastTs = null;
        return;
      }
      if (lastTs !== null) {
        nudgeElapsedRef.current += Math.min(48, ts - lastTs);
      }
      lastTs = ts;
      const p = Math.min(1, nudgeElapsedRef.current / TRAY_CONFIG.sliderNudgeMs);
      // Gentle single sinusoidal wave: 50 -> 63 -> 39 -> 50
      const offset = Math.sin(p * Math.PI * 2) * (1 - p * 0.25) * 13;
      setSliderPct(Math.round((50 + offset) * 10) / 10);
      if (p >= 1) {
        hasNudgedSliderRef.current = true;
        setSliderPct(50);
        return;
      }
      raf = window.requestAnimationFrame(tick);
    };
    const startTimer = window.setTimeout(() => {
      if (!userTouchedSliderRef.current) {
        raf = window.requestAnimationFrame(tick);
      }
    }, 360);

    return () => {
      window.clearTimeout(startTimer);
      window.cancelAnimationFrame(raf);
    };
  }, [entryRunId, inView, reducedMotion, selected, tabVisibleTick]);

  // 5) Splits gentle 8% drift apart on select and every scroll entry
  useEffect(() => {
    if (selected !== 'Splits') return;
    if (reducedMotion || typeof window === 'undefined') {
      const raf = typeof window !== 'undefined' ? window.requestAnimationFrame(() => setSplitsParted(true)) : 0;
      return () => {
        if (raf) window.cancelAnimationFrame(raf);
      };
    }
    if (!inView) return;
    const rafReset = window.requestAnimationFrame(() => setSplitsParted(false));
    const t = window.setTimeout(() => setSplitsParted(true), 120);
    return () => {
      window.cancelAnimationFrame(rafReset);
      window.clearTimeout(t);
    };
  }, [entryRunId, inView, reducedMotion, selected]);

  const handleSelect = useCallback(
    (next: SizeKey) => {
      if (next === selected) return;
      if (swapTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(swapTimerRef.current);
        swapTimerRef.current = null;
      }

      isSectionActiveRef.current = true;
      setInView(true);
      setSelected(next);

      const nextSpec = SIZES[next];
      if (nextSpec.group !== 'whole') {
        setCanvasFadingOut(false);
        return;
      }

      const wholeNext = next as WholeSizeKey;

      if (reducedMotion || lowEnd || SIZES[selected].group !== 'whole') {
        trayElapsedRef.current = 0;
        traySettledRef.current = reducedMotion || lowEnd;
        if (!reducedMotion) {
          weightElapsedRef.current = 0;
          weightDoneRef.current = false;
          setWeightGrams(0);
          displayedCountRef.current = 0;
          countAnimStateRef.current = { from: 0, to: nextSpec.count, elapsed: 0, done: false };
          setDisplayedCount(0);
        }
        setCanvasFadingOut(false);
        setActiveWholeKey(wholeNext);
        setCanvasSwapId((n) => n + 1);
        return;
      }

      // Fade old tray, 450 gm & count softly out in 300ms, then fill & count 0 -> 450 gm & 0 -> N together
      setCanvasFadingOut(true);
      swapTimerRef.current = window.setTimeout(() => {
        trayElapsedRef.current = 0;
        traySettledRef.current = false;
        weightElapsedRef.current = 0;
        weightDoneRef.current = false;
        setWeightGrams(0);
        displayedCountRef.current = 0;
        countAnimStateRef.current = { from: 0, to: nextSpec.count, elapsed: 0, done: false };
        setDisplayedCount(0);
        setActiveWholeKey(wholeNext);
        setCanvasFadingOut(false);
        setCanvasSwapId((n) => n + 1);
        swapTimerRef.current = null;
      }, TRAY_CONFIG.trayFadeOutMs);
    },
    [lowEnd, reducedMotion, selected],
  );

  // Arrow-key navigation within each toggle group (Left/Right/Up/Down/Home/End)
  const handleGroupKeyDown = useCallback(
    (e: KeyboardEvent<HTMLButtonElement>, group: 'whole' | 'other', index: number) => {
      const refs = group === 'whole' ? wholeBtnRefs.current : otherBtnRefs.current;
      const len = group === 'whole' ? WHOLE_SIZE_KEYS.length : OTHER_TYPE_KEYS.length;
      let nextIdx: number | null = null;

      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        nextIdx = (index + 1) % len;
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        nextIdx = (index - 1 + len) % len;
      } else if (e.key === 'Home') {
        nextIdx = 0;
      } else if (e.key === 'End') {
        nextIdx = len - 1;
      }

      if (nextIdx !== null) {
        e.preventDefault();
        refs[nextIdx]?.focus();
      }
    },
    [],
  );

  const activeSpec = SIZES[selected];
  const isWhole = activeSpec.group === 'whole';
  const isSkinny = selected === 'Skinny';
  const isSplits = selected === 'Splits';

  const content = (
    <div className="kys-layout">
      {/* Stage column (Left on desktop 1024px+, order 2 on mobile between toggles & count block) */}
      <div className="kys-stage-col">
        {embedded && (
          <p className="kys-embedded-rule">{embeddedHeadline}</p>
        )}
        <div ref={stageRef} className="kys-stage">
            {/* STAGE MODE A: WHOLE SIZES (450 gm display + gold hairline tray with corner ticks + exact N canvas) */}
            <div
              className={`kys-stage-mode${isWhole ? ' is-active' : ''}`}
              aria-hidden={!isWhole}
            >
              <div
                className={`kys-weight-wrap${canvasFadingOut ? ' is-fading-out' : ''}${
                  weightGrams < TOTAL_GRAMS ? ' is-counting' : ''
                }`}
              >
                <span className="kys-weight-glow" aria-hidden="true" />
                <span className="kys-weight-digits">{weightGrams} gm</span>
              </div>

              <div ref={trayRef} className="kys-tray-frame">
                <span className="kys-tick kys-tick-tl" aria-hidden="true" />
                <span className="kys-tick kys-tick-tr" aria-hidden="true" />
                <span className="kys-tick kys-tick-bl" aria-hidden="true" />
                <span className="kys-tick kys-tick-br" aria-hidden="true" />
                {!failedImages[activeWholeKey] && (
                  <canvas
                    key={lowEnd ? `low-${canvasSwapId}` : 'tray-canvas'}
                    ref={canvasRef}
                    className={`kys-canvas${canvasFadingOut ? ' is-fading-out' : ''}${
                      lowEnd ? ' is-lowend-fade' : ''
                    }`}
                    aria-hidden="true"
                  />
                )}
              </div>
            </div>

            {/* STAGE MODE B: SKINNY REVEAL SLIDER (no W number, no 450 gm, no tray) */}
            <div
              className={`kys-stage-mode${isSkinny ? ' is-active' : ''}`}
              aria-hidden={!isSkinny}
            >
              <div className="kys-slider-stage">
                {!failedImages.W180 && (
                  <div
                    className="kys-slider-layer"
                    style={{ clipPath: `inset(0 0 0 ${sliderPct}%)` }}
                  >
                    <img
                      src={`${KNOW_YOUR_SIZES_ASSETS.basePath}/${SIZES.W180.file}`}
                      alt={KNOW_YOUR_SIZES_COPY.peeledCashewAlt}
                      width={CASHEW_DIMENSIONS.W180.width}
                      height={CASHEW_DIMENSIONS.W180.height}
                      loading="lazy"
                      decoding="async"
                      className="kys-slider-cashew"
                      onError={() => setFailedImages((p) => ({ ...p, W180: true }))}
                    />
                  </div>
                )}

                {!failedImages.Skinny && (
                  <div
                    className="kys-slider-layer"
                    style={{ clipPath: `inset(0 ${100 - sliderPct}% 0 0)` }}
                  >
                    <img
                      src={`${KNOW_YOUR_SIZES_ASSETS.basePath}/${SIZES.Skinny.file}`}
                      alt={KNOW_YOUR_SIZES_COPY.skinnyCashewAlt}
                      width={CASHEW_DIMENSIONS.Skinny.width}
                      height={CASHEW_DIMENSIONS.Skinny.height}
                      loading="lazy"
                      decoding="async"
                      className="kys-slider-cashew"
                      onError={() => setFailedImages((p) => ({ ...p, Skinny: true }))}
                    />
                  </div>
                )}

                <input
                  type="range"
                  min={8}
                  max={92}
                  step={1}
                  value={Math.round(sliderPct)}
                  tabIndex={isSkinny ? 0 : -1}
                  aria-label="Reveal slider comparing skin-on cashew and peeled cashew"
                  className="kys-slider-input"
                  onPointerDown={() => {
                    userTouchedSliderRef.current = true;
                  }}
                  onKeyDown={() => {
                    userTouchedSliderRef.current = true;
                  }}
                  onChange={(e) => {
                    userTouchedSliderRef.current = true;
                    setSliderPct(Number(e.target.value));
                  }}
                />

                <div
                  className="kys-slider-divider"
                  style={{ left: `${sliderPct}%` }}
                  aria-hidden="true"
                >
                  <span className="kys-slider-handle">
                    <span className="kys-slider-grip" />
                    <span className="kys-slider-grip" />
                  </span>
                </div>
              </div>

              <div className="kys-slider-captions" aria-hidden="true">
                <p className="kys-stage-caption">{KNOW_YOUR_SIZES_COPY.skinnyLeftCaption}</p>
                <p className="kys-stage-caption">{KNOW_YOUR_SIZES_COPY.skinnyRightCaption}</p>
              </div>
            </div>

            {/* STAGE MODE C: SPLITS EQUATION (1 whole = 2 halves drifting apart 8% over 900ms) */}
            <div
              className={`kys-stage-mode${isSplits ? ' is-active' : ''}`}
              aria-hidden={!isSplits}
            >
              <div className="kys-splits-stage">
                {!failedImages.W180 && (
                  <div className="kys-splits-whole">
                    <img
                      src={`${KNOW_YOUR_SIZES_ASSETS.basePath}/${SIZES.W180.file}`}
                      alt={KNOW_YOUR_SIZES_COPY.wholeCashewAlt}
                      width={CASHEW_DIMENSIONS.W180.width}
                      height={CASHEW_DIMENSIONS.W180.height}
                      loading="lazy"
                      decoding="async"
                      className="kys-splits-img"
                      onError={() => setFailedImages((p) => ({ ...p, W180: true }))}
                    />
                  </div>
                )}

                <span className="kys-splits-eq" aria-hidden="true">=</span>

                {!failedImages.Splits && (
                  <div className={`kys-splits-pair${splitsParted ? ' is-parted' : ''}`}>
                    <div className="kys-split-half kys-split-half-left">
                      <img
                        src={`${KNOW_YOUR_SIZES_ASSETS.basePath}/${SIZES.Splits.file}`}
                        alt={KNOW_YOUR_SIZES_COPY.splitHalfLeftAlt}
                        width={CASHEW_DIMENSIONS.Splits.width}
                        height={CASHEW_DIMENSIONS.Splits.height}
                        loading="lazy"
                        decoding="async"
                        className="kys-splits-img"
                        onError={() => setFailedImages((p) => ({ ...p, Splits: true }))}
                      />
                    </div>
                    <div className="kys-split-half kys-split-half-right">
                      <img
                        src={`${KNOW_YOUR_SIZES_ASSETS.basePath}/${SIZES.Splits.file}`}
                        alt={KNOW_YOUR_SIZES_COPY.splitHalfRightAlt}
                        width={CASHEW_DIMENSIONS.Splits.width}
                        height={CASHEW_DIMENSIONS.Splits.height}
                        loading="lazy"
                        decoding="async"
                        className="kys-splits-img kys-splits-img-mirror"
                        onError={() => setFailedImages((p) => ({ ...p, Splits: true }))}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="kys-splits-caption-wrap">
                <p className="kys-stage-caption">{KNOW_YOUR_SIZES_COPY.splitsCaption}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right column on desktop (display: contents on mobile so head sits above stage & details sit below) */}
        <div className="kys-right-col">
          <div className="kys-head-group">
            {!embedded && (
              <header className="kys-header">
                <p className="kys-tagline">{KNOW_YOUR_SIZES_COPY.tagline}</p>
                <h2 id="kys-heading" className="kys-heading">
                  {KNOW_YOUR_SIZES_COPY.heading}
                </h2>
                <p className="kys-subline">{KNOW_YOUR_SIZES_COPY.subline}</p>
              </header>
            )}

            <div className="kys-toggles">
              <div className="kys-toggle-group" role="group" aria-labelledby={embedded ? 'kys-school-grp-whole' : 'kys-grp-whole'}>
                <p id={embedded ? 'kys-school-grp-whole' : 'kys-grp-whole'} className="kys-group-label">
                  {KNOW_YOUR_SIZES_COPY.wholeGroupLabel}
                </p>
                <div className="kys-pill-row">
                  {WHOLE_SIZE_KEYS.map((key, idx) => (
                    <button
                      key={key}
                      ref={(el) => {
                        wholeBtnRefs.current[idx] = el;
                      }}
                      type="button"
                      className="kys-pill"
                      aria-pressed={selected === key}
                      onClick={() => handleSelect(key)}
                      onKeyDown={(e) => handleGroupKeyDown(e, 'whole', idx)}
                    >
                      {key}
                    </button>
                  ))}
                </div>
              </div>

              {!embedded && (
                <div className="kys-toggle-group" role="group" aria-labelledby="kys-grp-other">
                  <p id="kys-grp-other" className="kys-group-label">
                    {KNOW_YOUR_SIZES_COPY.otherGroupLabel}
                  </p>
                  <div className="kys-pill-row">
                    {OTHER_TYPE_KEYS.map((key, idx) => (
                      <button
                        key={key}
                        ref={(el) => {
                          otherBtnRefs.current[idx] = el;
                        }}
                        type="button"
                        className="kys-pill"
                        aria-pressed={selected === key}
                        onClick={() => handleSelect(key)}
                        onKeyDown={(e) => handleGroupKeyDown(e, 'other', idx)}
                      >
                        {key}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="kys-detail-group">
            {/* Count block (Whole Sizes) or clean Type indicator (Skinny/Splits) inside reserved height */}
            <div className={`kys-count-slot${canvasFadingOut && isWhole ? ' is-fading-out' : ''}`} aria-live="polite" aria-atomic="true">
              {activeSpec.group === 'whole' ? (
                <>
                  <div className="kys-count-figure-row">
                    <span className="kys-count-number">{displayedCount}</span>
                    <span className="kys-count-tol">±{activeSpec.tolerance}</span>
                  </div>
                  <p className="kys-count-label">{KNOW_YOUR_SIZES_COPY.countLabel}</p>
                </>
              ) : (
                <p key={selected} className="kys-type-note">
                  {selected === 'Skinny'
                    ? KNOW_YOUR_SIZES_COPY.skinnyTypeLabel
                    : KNOW_YOUR_SIZES_COPY.splitsTypeLabel}
                </p>
              )}
            </div>

            {!embedded && (
              <>
                {/* Sloth one-liner per selection */}
                <p key={`sloth-${selected}`} className="kys-sloth-line">
                  “{SLOTH_LINES[selected]}”
                </p>

                {/* Text card with reserved min-height + 300ms crossfade + aria-live="polite" */}
                <div className="kys-card" aria-live="polite" aria-atomic="true">
                  <div key={selected} className="kys-card-inner">
                    <p className="kys-card-line">{activeSpec.line}</p>
                    <p className="kys-card-detail">{activeSpec.detail}</p>
                    <p className="kys-card-best">{activeSpec.best}</p>
                  </div>
                </div>

                <div className="kys-footer-actions">
                  <Link to={KNOW_YOUR_SIZES_COPY.shopUrl} className="kys-cta">
                    {KNOW_YOUR_SIZES_COPY.ctaLabel}
                  </Link>
                  <p className="kys-footnote">{KNOW_YOUR_SIZES_COPY.footnote}</p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
  );

  if (embedded) {
    return (
      <div ref={sectionRef} className="kys-section kys-embedded">
        {content}
      </div>
    );
  }

  return (
    <section
      ref={sectionRef}
      id="sizes"
      className="kys-section"
      aria-labelledby="kys-heading"
    >
      {content}
    </section>
  );
}
