import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  BOX,
  PRODUCTS,
  buildBoxWhatsAppUrl,
  canFitPack,
  computeBoxTotals,
  formatBoxInr,
  formatBoxWeight,
  type BoxCartLine,
  type BoxConfig,
  type BoxProduct,
  type PackSizeGm,
} from '../config/box.config';
import { useCatalog, allOptions } from '../data/catalog';
import { useShop } from '../context/ShopContext';
import '../styles/to-box.css';

/* ── Runtime motion / device guards (SSR-safe) ── */
function getReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getIsLowEnd(): boolean {
  if (typeof navigator === 'undefined') return false;
  const cores = typeof navigator.hardwareConcurrency === 'number' ? navigator.hardwareConcurrency : 8;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return cores <= 4 || Boolean(conn?.saveData);
}

/* ── Subcomponent: <PouchImage /> ─────────────────────────────────────────────
 * Renders the real transparent WebP pouch when present in /public/to-box/.
 * If the image is missing or fails to load, displays a refined navy + gold CSS
 * pouch silhouette. 500 gm renders ~1.15x larger than 350 gm for real size feel.
 */
interface PouchImageProps {
  product: BoxProduct;
  packGm: PackSizeGm;
  compact?: boolean;
  decorative?: boolean;
  className?: string;
}

export function PouchImage({
  product,
  packGm,
  compact = false,
  decorative = false,
  className = '',
}: PouchImageProps) {
  const src = product.pouch[packGm];
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const hasSrc = Boolean(src) && failedSrc !== src;
  const isLoaded = Boolean(src) && loadedSrc === src;
  const sizeClass = packGm === 500 ? 'is-size-500' : 'is-size-350';

  return (
    <span
      className={`tb-pouch-visual ${sizeClass}${compact ? ' is-compact' : ''}${isLoaded ? ' has-photo' : ''}${className ? ` ${className}` : ''}`}
      data-pack-gm={packGm}
      aria-hidden={decorative ? 'true' : undefined}
    >
      {/* Clean navy-and-gold standing pouch silhouette fallback */}
      <span className="tb-pouch-placeholder" aria-hidden="true">
        <span className="tb-pouch-tear" />
        <span className="tb-pouch-zip" />
        <span className="tb-pouch-brand">TO</span>
        <span className="tb-pouch-grade">{product.name}</span>
        <span className="tb-pouch-window">
          <span className="tb-pouch-window-sheen" />
        </span>
        <span className="tb-pouch-weight">{product.prices ? `${packGm} gm` : product.tag}</span>
      </span>

      {hasSrc && src && (
        <img
          src={src}
          alt={decorative ? '' : `${product.name} ${packGm} gm pouch`}
          width={packGm === 500 ? 220 : 192}
          height={packGm === 500 ? 286 : 249}
          loading="lazy"
          decoding="async"
          className={`tb-pouch-img${isLoaded ? ' is-loaded' : ''}`}
          onLoad={() => setLoadedSrc(src)}
          onError={() => setFailedSrc(src)}
        />
      )}
    </span>
  );
}

/* ── Subcomponent: <CartonLayerImage /> ───────────────────────────────────────
 * Attempts to load optional transparent carton WebP layers from /public/to-box/.
 * If absent, returns null so the crisp CSS carton shows seamlessly underneath.
 */
function CartonLayerImage({ src, className }: { src: string; className: string }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  if (failed || !src) return null;
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      width={900}
      height={675}
      loading="lazy"
      decoding="async"
      className={`${className}${loaded ? ' is-loaded' : ''}`}
      onLoad={() => setLoaded(true)}
      onError={() => setFailed(true)}
    />
  );
}

/* ── Types for internal box entries & flying clones ── */
interface BoxEntry {
  uid: string;
  productId: string;
  packGm: PackSizeGm;
  unitPrice: number;
  arrived: boolean;
  justLanded: boolean;
  exiting: boolean;
}

interface FlyingClone {
  id: string;
  product: BoxProduct;
  packGm: PackSizeGm;
  startRect: { left: number; top: number; width: number; height: number };
  endRect: { left: number; top: number; width: number; height: number };
}

export interface TOBoxProps {
  /** Optional custom cart handler. Receives [{ productId, packGm, quantity, unitPrice }]. */
  onAddBoxToCart?: (lines: BoxCartLine[]) => void | Promise<void>;
  /** Optional custom Buy Now handler. Called right after addBoxToCart and animation start. */
  onBuyNow?: (lines: BoxCartLine[]) => void | Promise<void>;
  /** Optional config override (defaults to BOX from src/config/box.config.ts). */
  config?: BoxConfig;
  /** Optional product list override (defaults to PRODUCTS from src/config/box.config.ts). */
  products?: readonly BoxProduct[];
}

export default function TOBox({
  onAddBoxToCart,
  onBuyNow,
  config = BOX,
  products = PRODUCTS,
}: TOBoxProps) {
  const navigate = useNavigate();
  const { addToCart, openCartDrawer } = useShop();
  const { products: catalogProducts } = useCatalog();

  const [selectedPack, setSelectedPack] = useState<PackSizeGm>(config.defaultPack);
  const [isSwappingSize, setIsSwappingSize] = useState<boolean>(false);
  const [entries, setEntries] = useState<BoxEntry[]>([]);
  const [flyingClones, setFlyingClones] = useState<FlyingClone[]>([]);
  const [reducedMotion, setReducedMotion] = useState<boolean>(getReducedMotion);
  const [lowEnd] = useState<boolean>(getIsLowEnd);

  const [boxFullNotice, setBoxFullNotice] = useState<boolean>(false);
  const [isShaking, setIsShaking] = useState<boolean>(false);
  const [boxAnimPhase, setBoxAnimPhase] = useState<'open' | 'closing' | 'sealing' | 'flying'>('open');
  const [confirmationVisible, setConfirmationVisible] = useState<boolean>(false);
  const [sectionInView, setSectionInView] = useState<boolean>(false);
  const [announcement, setAnnouncement] = useState<string>('');

  const sectionRef = useRef<HTMLElement | null>(null);
  const cartonWrapRef = useRef<HTMLDivElement | null>(null);
  const dropZoneRef = useRef<HTMLDivElement | null>(null);
  const pouchNodeRefs = useRef<Map<string, HTMLElement>>(new Map());
  const activeAnimationsRef = useRef<Set<Animation>>(new Set());
  const timersRef = useRef<Set<number>>(new Set());
  const uidCounterRef = useRef<number>(1);

  const schedule = useCallback((fn: () => void, ms: number) => {
    if (typeof window === 'undefined') return 0;
    const id = window.setTimeout(() => {
      timersRef.current.delete(id);
      fn();
    }, ms);
    timersRef.current.add(id);
    return id;
  }, []);

  // Track live prefers-reduced-motion preference
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Cleanup all running WAAPI animations and timers on unmount
  useEffect(() => {
    const anims = activeAnimationsRef.current;
    const timers = timersRef.current;
    return () => {
      for (const a of anims) {
        try {
          a.cancel();
        } catch {
          /* already finished */
        }
      }
      anims.clear();
      if (typeof window !== 'undefined') {
        for (const t of timers) window.clearTimeout(t);
      }
      timers.clear();
    };
  }, []);

  // Track whether the TO Box section is on screen so the mobile fixed bottom bar only appears while in view
  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return;
    const node = sectionRef.current;
    if (!node) return;
    const obs = new IntersectionObserver(
      (list) => {
        for (const entry of list) {
          setSectionInView(entry.isIntersecting);
        }
      },
      { threshold: 0.04 },
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, []);

  const productById = useMemo(() => {
    const map = new Map<string, BoxProduct>();
    for (const p of products) map.set(p.id, p);
    return map;
  }, [products]);

  // Active (non-exiting) entries drive all totals and cart lines
  const activeEntries = useMemo(() => entries.filter((e) => !e.exiting), [entries]);

  // Aggregate active entries into lines: [{ productId, packGm, quantity, unitPrice }]
  const lines = useMemo<BoxCartLine[]>(() => {
    const grouped = new Map<string, BoxCartLine>();
    for (const entry of activeEntries) {
      const key = `${entry.productId}:${entry.packGm}`;
      const existing = grouped.get(key);
      if (existing) {
        existing.quantity += 1;
      } else {
        grouped.set(key, {
          productId: entry.productId,
          packGm: entry.packGm,
          quantity: 1,
          unitPrice: entry.unitPrice,
        });
      }
    }
    return [...grouped.values()];
  }, [activeEntries]);

  const totals = useMemo(() => computeBoxTotals(lines, config), [lines, config]);

  // Count per product (total across sizes, and at current selected pack size)
  const productCounts = useMemo(() => {
    const totalByProduct = new Map<string, number>();
    const currentSizeByProduct = new Map<string, number>();
    for (const entry of activeEntries) {
      totalByProduct.set(entry.productId, (totalByProduct.get(entry.productId) ?? 0) + 1);
      if (entry.packGm === selectedPack) {
        currentSizeByProduct.set(entry.productId, (currentSizeByProduct.get(entry.productId) ?? 0) + 1);
      }
    }
    return { totalByProduct, currentSizeByProduct };
  }, [activeEntries, selectedPack]);

  const canFitSelectedPack = canFitPack(totals.totalGrams, selectedPack, config.maxGrams);
  const isBoxFullForSelected = !canFitSelectedPack;
  const isBoxAtCapacity = !config.packSizes.some((sz) => canFitPack(totals.totalGrams, sz, config.maxGrams));
  const weightPercent = Math.min(100, (totals.totalGrams / Math.max(1, config.maxGrams)) * 100);
  const isClosingOrFlying = boxAnimPhase !== 'open';

  // Switch shelf pack size with a clean 300ms crossfade (items already in the box keep their added size)
  const handleSelectPack = useCallback(
    (size: PackSizeGm) => {
      if (size === selectedPack) return;
      setBoxFullNotice(false);
      if (reducedMotion) {
        setSelectedPack(size);
        return;
      }
      setIsSwappingSize(true);
      schedule(() => {
        setSelectedPack(size);
        schedule(() => setIsSwappingSize(false), 160);
      }, 140);
    },
    [reducedMotion, schedule, selectedPack],
  );

  // Trigger a brief subtle shake on the carton when full
  const triggerCartonShake = useCallback(() => {
    setBoxFullNotice(true);
    if (reducedMotion) return;
    setIsShaking(true);
    const el = cartonWrapRef.current;
    if (el && typeof el.animate === 'function') {
      const anim = el.animate(
        [
          { transform: 'translate3d(0, 0, 0)' },
          { transform: 'translate3d(-6px, 0, 0)' },
          { transform: 'translate3d(5px, 0, 0)' },
          { transform: 'translate3d(-3px, 0, 0)' },
          { transform: 'translate3d(0, 0, 0)' },
        ],
        { duration: 320, easing: 'ease-out' },
      );
      activeAnimationsRef.current.add(anim);
      anim.onfinish = () => {
        activeAnimationsRef.current.delete(anim);
        setIsShaking(false);
      };
      anim.oncancel = () => {
        activeAnimationsRef.current.delete(anim);
        setIsShaking(false);
      };
    } else {
      schedule(() => setIsShaking(false), 320);
    }
  }, [reducedMotion, schedule]);

  // Add one pouch of product at `packGm` into the box (with flight animation when source element is provided)
  const handleAddPack = useCallback(
    (product: BoxProduct, packGm: PackSizeGm, sourceEl?: HTMLElement | null) => {
      if (!product.prices || isClosingOrFlying) return;
      const unitPrice = product.prices[packGm];
      if (typeof unitPrice !== 'number') return;

      if (!canFitPack(totals.totalGrams, packGm, config.maxGrams)) {
        triggerCartonShake();
        setAnnouncement(
          `${config.copy.boxFullMessage}. Cannot add ${product.name} ${packGm} gm. Box weight ${formatBoxWeight(totals.totalGrams)} of ${formatBoxWeight(config.maxGrams)}.`,
        );
        return;
      }

      setConfirmationVisible(false);
      setBoxFullNotice(false);

      const uid = `pouch-${uidCounterRef.current++}`;
      const nextGrams = totals.totalGrams + packGm;
      const nextSubtotal = totals.subtotal + unitPrice;

      // Measure flight endpoints synchronously before state update
      const targetEl = dropZoneRef.current;
      const shouldFly = !reducedMotion && Boolean(sourceEl) && Boolean(targetEl) && typeof window !== 'undefined';

      const newEntry: BoxEntry = {
        uid,
        productId: product.id,
        packGm,
        unitPrice,
        arrived: !shouldFly,
        justLanded: false,
        exiting: false,
      };
      setEntries((prev) => [...prev, newEntry]);

      setAnnouncement(
        `Added ${product.name} ${packGm} gm. Box weight ${formatBoxWeight(nextGrams)} of ${formatBoxWeight(config.maxGrams)}. Subtotal ${nextSubtotal} rupees.`,
      );

      if (!canFitPack(nextGrams, selectedPack, config.maxGrams)) {
        setBoxFullNotice(true);
      }

      if (shouldFly && sourceEl && targetEl) {
        const sRect = sourceEl.getBoundingClientRect();
        const tRect = targetEl.getBoundingClientRect();
        const flightMs = lowEnd ? 350 : 650;

        const clone: FlyingClone = {
          id: uid,
          product,
          packGm,
          startRect: { left: sRect.left, top: sRect.top, width: sRect.width, height: sRect.height },
          endRect: { left: tRect.left, top: tRect.top, width: tRect.width, height: tRect.height },
        };
        setFlyingClones((prev) => [...prev, clone]);

        schedule(() => {
          setFlyingClones((prev) => prev.filter((c) => c.id !== uid));
          setEntries((prev) =>
            prev.map((e) => (e.uid === uid ? { ...e, arrived: true, justLanded: true } : e)),
          );
          schedule(() => {
            setEntries((prev) => prev.map((e) => (e.uid === uid ? { ...e, justLanded: false } : e)));
          }, 340);
        }, flightMs);
      }
    },
    [
      config.copy.boxFullMessage,
      config.maxGrams,
      isClosingOrFlying,
      lowEnd,
      reducedMotion,
      schedule,
      selectedPack,
      totals.subtotal,
      totals.totalGrams,
      triggerCartonShake,
    ],
  );

  // Remove a specific pouch entry (by uid, or the latest matching productId + packGm)
  const handleRemoveEntry = useCallback(
    (targetUid: string) => {
      if (isClosingOrFlying) return;
      const entry = activeEntries.find((e) => e.uid === targetUid);
      if (!entry) return;
      const product = productById.get(entry.productId);
      const nextGrams = Math.max(0, totals.totalGrams - entry.packGm);
      const nextSubtotal = Math.max(0, totals.subtotal - entry.unitPrice);

      setBoxFullNotice(false);
      setAnnouncement(
        `Removed ${product?.name ?? entry.productId} ${entry.packGm} gm. Box weight ${formatBoxWeight(nextGrams)} of ${formatBoxWeight(config.maxGrams)}. Subtotal ${nextSubtotal} rupees.`,
      );

      if (reducedMotion) {
        setEntries((prev) => prev.filter((e) => e.uid !== targetUid));
        return;
      }

      setEntries((prev) => prev.map((e) => (e.uid === targetUid ? { ...e, exiting: true } : e)));
      schedule(() => {
        setEntries((prev) => prev.filter((e) => e.uid !== targetUid));
      }, 240);
    },
    [activeEntries, config.maxGrams, isClosingOrFlying, productById, reducedMotion, schedule, totals.subtotal, totals.totalGrams],
  );

  const handleRemoveOneByLine = useCallback(
    (productId: string, packGm: PackSizeGm) => {
      // Remove the most recently added entry matching productId & packGm
      for (let i = activeEntries.length - 1; i >= 0; i--) {
        const e = activeEntries[i];
        if (e.productId === productId && e.packGm === packGm) {
          handleRemoveEntry(e.uid);
          return;
        }
      }
    },
    [activeEntries, handleRemoveEntry],
  );

  /* ── Default cart integration (wired to project ShopContext + Catalog with clean stub fallback) ── */
  const dispatchAddBoxToCart = useCallback(
    (boxLines: BoxCartLine[]) => {
      if (onAddBoxToCart) {
        void onAddBoxToCart(boxLines);
        return;
      }

      // Match each TO Box line to a live catalog variantId when available, then add via ShopContext.addToCart
      const matched: Array<{ variantId: string; quantity: number }> = [];
      for (const line of boxLines) {
        const catalogProduct = catalogProducts.find(
          (cp) =>
            cp.id.toLowerCase() === line.productId.toLowerCase() ||
            cp.gradeKey.toLowerCase().includes(line.productId.toLowerCase()) ||
            cp.name.toLowerCase().includes(line.productId.toLowerCase()),
        );
        const opt = catalogProduct
          ? allOptions(catalogProduct).find((o) => o.size.replace(/\s+/g, '').includes(`${line.packGm}`))
          : undefined;
        if (opt) {
          matched.push({ variantId: opt.variantId, quantity: line.quantity });
        }
      }

      if (matched.length > 0) {
        void (async () => {
          for (const item of matched) {
            await addToCart(item.variantId, item.quantity, false);
          }
        })();
      } else {
        // UI-first stub: catalog API offline or placeholder IDs not mapped yet.
        // Connect your custom cart handler via the `onAddBoxToCart(lines)` prop or here.
        if (typeof window !== 'undefined') {
          (window as Window & { __lastTOBoxCartLines?: BoxCartLine[] }).__lastTOBoxCartLines = boxLines;
        }
      }
    },
    [addToCart, catalogProducts, onAddBoxToCart],
  );

  // Run the parallel box close -> gold seal -> fly-to-header-cart animation, then reset & confirm
  const runCheckoutAction = useCallback(
    (mode: 'cart' | 'buy') => {
      if (lines.length === 0 || isClosingOrFlying) return;

      const snapshotLines = lines.map((l) => ({ ...l }));

      // (1) Update cart IMMEDIATELY — never delayed by animation
      dispatchAddBoxToCart(snapshotLines);

      setAnnouncement(
        `${config.copy.confirmationText} ${totals.totalPacks} ${totals.totalPacks === 1 ? 'pack' : 'packs'}, ${formatBoxWeight(totals.totalGrams)}, subtotal ${totals.finalSubtotal} rupees.`,
      );

      // (2) Reduced motion: skip lid/fly animation, confirm & navigate immediately
      if (reducedMotion) {
        setEntries([]);
        setBoxFullNotice(false);
        setConfirmationVisible(true);
        if (mode === 'buy') {
          if (onBuyNow) {
            void onBuyNow(snapshotLines);
          } else {
            navigate('/checkout');
          }
        }
        return;
      }

      // (3) In parallel: lid slides/fades closed (500ms) -> gold seal draws -> box flies to header cart icon (700ms)
      setBoxAnimPhase('closing');

      // For Buy Now, never block the user from reaching checkout
      if (mode === 'buy') {
        if (onBuyNow) {
          void onBuyNow(snapshotLines);
        } else {
          schedule(() => {
            navigate('/checkout');
          }, 420);
        }
      }

      const lidDuration = lowEnd ? 320 : 500;
      const sealPause = lowEnd ? 140 : 220;
      const flyDuration = lowEnd ? 420 : 700;

      schedule(() => {
        setBoxAnimPhase('sealing');

        schedule(() => {
          setBoxAnimPhase('flying');
          const boxEl = cartonWrapRef.current;

          if (boxEl && typeof boxEl.animate === 'function' && typeof window !== 'undefined') {
            const boxRect = boxEl.getBoundingClientRect();
            const cartBtn =
              document.querySelector<HTMLElement>('[data-cart-target="true"]') ??
              document.querySelector<HTMLElement>('.nav-cart-btn');

            const targetX = cartBtn
              ? cartBtn.getBoundingClientRect().left + cartBtn.getBoundingClientRect().width / 2
              : window.innerWidth - 36;
            const targetY = cartBtn
              ? cartBtn.getBoundingClientRect().top + cartBtn.getBoundingClientRect().height / 2
              : 32;

            const startX = boxRect.left + boxRect.width / 2;
            const startY = boxRect.top + boxRect.height / 2;
            const dx = targetX - startX;
            const dy = targetY - startY;

            const anim = boxEl.animate(
              [
                { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
                { transform: `translate3d(${(dx * 0.42).toFixed(1)}px, ${(dy * 0.55 - 24).toFixed(1)}px, 0) scale(0.56)`, opacity: 0.92, offset: 0.52 },
                { transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(0.14)`, opacity: 0 },
              ],
              { duration: flyDuration, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' },
            );
            activeAnimationsRef.current.add(anim);
            const finishFly = () => {
              activeAnimationsRef.current.delete(anim);
              anim.cancel();
              setEntries([]);
              setBoxFullNotice(false);
              setBoxAnimPhase('open');
              setConfirmationVisible(true);
            };
            anim.onfinish = finishFly;
          } else {
            schedule(() => {
              setEntries([]);
              setBoxFullNotice(false);
              setBoxAnimPhase('open');
              setConfirmationVisible(true);
            }, flyDuration);
          }
        }, sealPause);
      }, lidDuration);
    },
    [
      config.copy.confirmationText,
      dispatchAddBoxToCart,
      isClosingOrFlying,
      lines,
      lowEnd,
      navigate,
      onBuyNow,
      reducedMotion,
      schedule,
      totals.finalSubtotal,
      totals.totalGrams,
      totals.totalPacks,
    ],
  );

  const visibleBoxEntries = entries.slice(0, config.maxVisiblePouches);
  const extraPouchCount = Math.max(0, activeEntries.length - config.maxVisiblePouches);
  const needMoreHref = buildBoxWhatsAppUrl(config.copy.needMoreMessage, config.whatsapp);
  const skinnyHref = buildBoxWhatsAppUrl(config.copy.skinnyMessage, config.whatsapp);
  const showMobileBar = sectionInView && (lines.length > 0 || confirmationVisible);

  return (
    <section
      ref={sectionRef}
      id="to-box-builder"
      className={`tb-section${showMobileBar ? ' has-mobile-bar' : ''}${lowEnd ? ' is-low-end' : ''}`}
      aria-labelledby="tb-heading"
    >
      {/* Screen-reader live region */}
      <div className="tb-sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <div className="tb-wrap">
        {/* Heading area */}
        <header className="tb-header">
          <p className="cp-eyebrow tb-eyebrow">{config.copy.eyebrow}</p>
          <h2 id="tb-heading" className="cp-h2 tb-title">
            {config.copy.title}
          </h2>
          <p className="cp-lead tb-subline">{config.copy.subline}</p>
        </header>

        <div className="tb-grid">
          {/* ── RIGHT ON DESKTOP / STICKY TOP ON MOBILE: Carton & Box Panel ── */}
          <aside className="tb-box-col" aria-label="Your TO Box">
            <div className="tb-box-panel">
              {/* Carton stage (4:3 visual + packed pouches + overlapping front + closable lid + seal) */}
              <div
                ref={cartonWrapRef}
                className={`tb-carton-stage is-phase-${boxAnimPhase}${isShaking ? ' is-shaking' : ''}`}
                data-box-phase={boxAnimPhase}
              >
                <div className="tb-carton">
                  {/* Layer 1: Back & open interior */}
                  <div className="tb-carton-back" aria-hidden="true">
                    <span className="tb-flap tb-flap-left" />
                    <span className="tb-flap tb-flap-right" />
                    <span className="tb-flap tb-flap-back" />
                    <span className="tb-carton-interior" />
                    <CartonLayerImage src={config.carton.open} className="tb-carton-img tb-carton-img-open" />
                  </div>

                  {/* Layer 2: Packed pouches fan inside the carton */}
                  <div ref={dropZoneRef} className="tb-carton-pouches" aria-label="Pouches inside your TO Box">
                    {visibleBoxEntries.map((entry, idx) => {
                      const product = productById.get(entry.productId);
                      if (!product) return null;
                      const count = Math.max(1, visibleBoxEntries.length);
                      const norm = count === 1 ? 0 : (idx / (count - 1)) * 2 - 1; // -1 .. +1
                      const spreadPct = count <= 4 ? 26 : 17;
                      const offsetX = norm * Math.min(44, (count - 1) * spreadPct * 0.62);
                      const tiltDeg = norm * Math.min(8, count * 1.6) + (entry.justLanded ? 2 : 0);
                      const offsetY = Math.abs(norm) * 4;

                      return (
                        <button
                          key={entry.uid}
                          type="button"
                          className={`tb-packed-pouch${entry.arrived ? ' is-arrived' : ' is-inflight'}${entry.justLanded ? ' is-landing' : ''}${entry.exiting ? ' is-exiting' : ''}`}
                          style={{
                            ['--tb-x' as string]: `${offsetX.toFixed(1)}%`,
                            ['--tb-y' as string]: `${offsetY.toFixed(1)}px`,
                            ['--tb-rot' as string]: `${tiltDeg.toFixed(1)}deg`,
                            zIndex: idx + 1,
                          }}
                          onClick={() => handleRemoveEntry(entry.uid)}
                          aria-label={`Remove one ${product.name} ${entry.packGm} gm from box`}
                          title={`Tap to remove ${product.name} ${entry.packGm} gm`}
                        >
                          <PouchImage product={product} packGm={entry.packGm} compact decorative />
                        </button>
                      );
                    })}
                  </div>

                  {/* Layer 3: Front carton panel overlapping lower half of pouches */}
                  <div className="tb-carton-front" aria-hidden="true">
                    <span className="tb-carton-front-frame">
                      <span className="tb-carton-monogram">TO</span>
                      <span className="tb-carton-label">THE ORIGINAL · PALASA</span>
                    </span>
                    <CartonLayerImage src={config.carton.front} className="tb-carton-img tb-carton-img-front" />
                  </div>

                  {/* Layer 4: Closable lid + gold hairline seal */}
                  <div className="tb-carton-lid" aria-hidden="true">
                    <span className="tb-lid-panel">
                      <span className="tb-lid-mark">TO BOX</span>
                    </span>
                    <CartonLayerImage src={config.carton.lid} className="tb-carton-img tb-carton-img-lid" />
                  </div>
                  <span className="tb-carton-seal" aria-hidden="true" />

                  {/* Overflow chip when more than 8 pouches are packed */}
                  {extraPouchCount > 0 && (
                    <span className="tb-more-chip" aria-label={`${extraPouchCount} more pouches in box`}>
                      +{extraPouchCount} more
                    </span>
                  )}
                </div>
              </div>

              {/* Weight bar */}
              <div className="tb-weight-block">
                <div className="tb-weight-head">
                  <span className="tb-weight-label" data-testid="tb-weight-text">
                    <strong>{formatBoxWeight(totals.totalGrams)}</strong> of {formatBoxWeight(config.maxGrams)}
                  </span>
                  {(boxFullNotice || isBoxAtCapacity || isBoxFullForSelected) && totals.totalGrams > 0 && (
                    <span className="tb-full-pill" role="status">
                      {config.copy.boxFullMessage}
                    </span>
                  )}
                </div>
                <div
                  className="tb-weight-track"
                  role="progressbar"
                  aria-label="Box weight"
                  aria-valuemin={0}
                  aria-valuemax={config.maxGrams}
                  aria-valuenow={totals.totalGrams}
                  aria-valuetext={`${formatBoxWeight(totals.totalGrams)} of ${formatBoxWeight(config.maxGrams)}`}
                >
                  <span
                    className={`tb-weight-fill${weightPercent >= 99.9 ? ' is-full' : ''}`}
                    style={{ transform: `scaleX(${weightPercent / 100})` }}
                  />
                </div>
              </div>

              {/* Desktop inline summary, line list, totals & buttons (mobile renders line list below shelf + fixed checkout bar) */}
              <div className="tb-panel-details">
                <BoxLinesList
                  lines={lines}
                  productById={productById}
                  totalGrams={totals.totalGrams}
                  maxGrams={config.maxGrams}
                  emptyHint={config.copy.emptyBoxHint}
                  disabled={isClosingOrFlying}
                  onDecrement={handleRemoveOneByLine}
                  onIncrement={(productId, packGm) => {
                    const prod = productById.get(productId);
                    if (prod) handleAddPack(prod, packGm, pouchNodeRefs.current.get(productId));
                  }}
                />

                <div className="tb-totals">
                  <div className="tb-total-row">
                    <span>Subtotal</span>
                    <strong data-testid="tb-subtotal">
                      {totals.discountApplied ? (
                        <>
                          <s className="tb-strike">{formatBoxInr(totals.subtotal)}</s>{' '}
                          {formatBoxInr(totals.finalSubtotal)}
                        </>
                      ) : (
                        formatBoxInr(totals.subtotal)
                      )}
                    </strong>
                  </div>

                  {totals.discountApplied && (
                    <div className="tb-total-row tb-discount-row" data-testid="tb-discount-row">
                      <span>
                        {config.discount.label} &minus;{config.discount.percent}%
                      </span>
                      <strong>&minus;{formatBoxInr(totals.discountAmount)}</strong>
                    </div>
                  )}

                  <p className="tb-gst-note">{config.copy.gstNote}</p>
                </div>

                {confirmationVisible ? (
                  <div className="tb-confirmation" role="status" data-testid="tb-confirmation">
                    <p className="tb-confirmation-text">{config.copy.confirmationText}</p>
                    <button
                      type="button"
                      className="cp-btn cp-btn-primary tb-view-cart-btn"
                      onClick={() => openCartDrawer()}
                    >
                      {config.copy.viewCartLabel}
                    </button>
                  </div>
                ) : (
                  <div className="tb-actions">
                    <button
                      type="button"
                      className="cp-btn cp-btn-primary tb-buy-btn"
                      disabled={lines.length === 0 || isClosingOrFlying}
                      onClick={() => runCheckoutAction('buy')}
                    >
                      {config.copy.buyNowLabel}
                    </button>
                    <button
                      type="button"
                      className="tb-cart-btn"
                      disabled={lines.length === 0 || isClosingOrFlying}
                      onClick={() => runCheckoutAction('cart')}
                    >
                      {config.copy.addToCartLabel}
                    </button>
                  </div>
                )}

                <a
                  href={needMoreHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tb-need-more"
                >
                  {config.copy.needMoreLabel} &rarr;
                </a>
              </div>
            </div>
          </aside>

          {/* ── LEFT ON DESKTOP / SCROLLABLE SHELF BELOW STICKY BOX ON MOBILE ── */}
          <div className="tb-shelf-col">
            {/* Segmented pack-size toggle */}
            <div className="tb-size-bar">
              <span className="tb-size-label" id="tb-pack-size-label">
                Pack size
              </span>
              <div className="tb-segmented" role="group" aria-labelledby="tb-pack-size-label">
                {config.packSizes.map((size) => {
                  const active = selectedPack === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      className={`tb-seg-btn${active ? ' is-active' : ''}`}
                      aria-pressed={active}
                      onClick={() => handleSelectPack(size)}
                    >
                      {size} gm
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2-column shelf of pouch cards */}
            <div className={`tb-shelf-grid${isSwappingSize ? ' is-swapping' : ''}`}>
              {products.map((product) => {
                const isSkinny = product.prices === null;
                const price = product.prices ? product.prices[selectedPack] : null;
                const totalCount = productCounts.totalByProduct.get(product.id) ?? 0;
                const sizeCount = productCounts.currentSizeByProduct.get(product.id) ?? 0;
                const addDisabled = isSkinny || !canFitSelectedPack || isClosingOrFlying;

                if (isSkinny) {
                  return (
                    <article key={product.id} className="tb-card tb-card-skinny" data-product-id={product.id}>
                      <div className="tb-card-media">
                        <PouchImage product={product} packGm={selectedPack} />
                      </div>
                      <div className="tb-card-meta">
                        <div className="tb-card-name-row">
                          <span className="tb-card-name">{product.name}</span>
                          <span className="tb-card-tag">{product.tag}</span>
                        </div>
                        <span className="tb-card-price tb-card-price-muted">{config.copy.skinnyPriceLabel}</span>
                      </div>
                      <a
                        href={skinnyHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="tb-skinny-wa"
                      >
                        {config.copy.skinnyCtaLabel} &rarr;
                      </a>
                    </article>
                  );
                }

                return (
                  <article
                    key={product.id}
                    className={`tb-card${totalCount > 0 ? ' is-in-box' : ''}${addDisabled ? ' is-disabled' : ''}`}
                    data-product-id={product.id}
                  >
                    {totalCount > 0 && (
                      <span className="tb-card-badge" aria-label={`${totalCount} in box`}>
                        {totalCount}
                      </span>
                    )}

                    {sizeCount > 0 && (
                      <button
                        type="button"
                        className="tb-card-minus"
                        aria-label={`Remove one ${product.name} ${selectedPack} gm from box`}
                        disabled={isClosingOrFlying}
                        onClick={() => handleRemoveOneByLine(product.id, selectedPack)}
                      >
                        &minus;
                      </button>
                    )}

                    <button
                      type="button"
                      className="tb-card-btn"
                      aria-label={`Add ${product.name} ${selectedPack} gm to box, rupees ${price}`}
                      disabled={addDisabled}
                      onClick={() => handleAddPack(product, selectedPack, pouchNodeRefs.current.get(product.id))}
                    >
                      <span
                        className="tb-card-media"
                        ref={(el) => {
                          if (el) pouchNodeRefs.current.set(product.id, el);
                          else pouchNodeRefs.current.delete(product.id);
                        }}
                      >
                        <PouchImage product={product} packGm={selectedPack} decorative />
                      </span>

                      <span className="tb-card-footer">
                        <span className="tb-card-meta">
                          <span className="tb-card-name-row">
                            <span className="tb-card-name">{product.name}</span>
                            <span className="tb-card-tag">{product.tag}</span>
                          </span>
                          <span className="tb-card-price">{formatBoxInr(price!)}</span>
                        </span>
                        <span className="tb-card-plus" aria-hidden="true">
                          +
                        </span>
                      </span>
                    </button>
                  </article>
                );
              })}
            </div>

            {/* Mobile-only list & "Need more?" block below the shelf */}
            <div className="tb-mobile-summary">
              <BoxLinesList
                lines={lines}
                productById={productById}
                totalGrams={totals.totalGrams}
                maxGrams={config.maxGrams}
                emptyHint={config.copy.emptyBoxHint}
                disabled={isClosingOrFlying}
                onDecrement={handleRemoveOneByLine}
                onIncrement={(productId, packGm) => {
                  const prod = productById.get(productId);
                  if (prod) handleAddPack(prod, packGm, pouchNodeRefs.current.get(productId));
                }}
              />
              <a
                href={needMoreHref}
                target="_blank"
                rel="noopener noreferrer"
                className="tb-need-more"
              >
                {config.copy.needMoreLabel} &rarr;
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile-only fixed bottom bar: visible only while section is on screen and box is non-empty (or confirming) */}
      {showMobileBar && (
        <div className="tb-mobile-bar" role="region" aria-label="TO Box checkout summary">
          {confirmationVisible ? (
            <div className="tb-mobile-confirm" role="status">
              <span className="tb-confirmation-text">{config.copy.confirmationText}</span>
              <button
                type="button"
                className="cp-btn cp-btn-primary tb-mobile-buy"
                onClick={() => openCartDrawer()}
              >
                {config.copy.viewCartLabel}
              </button>
            </div>
          ) : (
            <>
              <div className="tb-mobile-totals">
                <div className="tb-mobile-price-row">
                  <strong>
                    {totals.discountApplied ? (
                      <>
                        <s className="tb-strike">{formatBoxInr(totals.subtotal)}</s>{' '}
                        {formatBoxInr(totals.finalSubtotal)}
                      </>
                    ) : (
                      formatBoxInr(totals.subtotal)
                    )}
                  </strong>
                  {totals.discountApplied && (
                    <span className="tb-mobile-discount-tag">
                      &minus;{config.discount.percent}%
                    </span>
                  )}
                </div>
                <span className="tb-mobile-gst">{config.copy.gstNote}</span>
              </div>
              <div className="tb-mobile-btns">
                <button
                  type="button"
                  className="tb-mobile-cart"
                  disabled={lines.length === 0 || isClosingOrFlying}
                  onClick={() => runCheckoutAction('cart')}
                >
                  {config.copy.addToCartLabel}
                </button>
                <button
                  type="button"
                  className="cp-btn cp-btn-primary tb-mobile-buy"
                  disabled={lines.length === 0 || isClosingOrFlying}
                  onClick={() => runCheckoutAction('buy')}
                >
                  {config.copy.buyNowLabel}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Flying pouch clones (fixed overlay, aria-hidden, transform + opacity only) */}
      {flyingClones.map((clone) => (
        <FlyingPouchSprite
          key={clone.id}
          clone={clone}
          duration={lowEnd ? 350 : 650}
          activeAnimationsRef={activeAnimationsRef}
        />
      ))}
    </section>
  );
}

/* ── Compact packed-item list with -/+ steppers ── */
interface BoxLinesListProps {
  lines: readonly BoxCartLine[];
  productById: Map<string, BoxProduct>;
  totalGrams: number;
  maxGrams: number;
  emptyHint: string;
  disabled: boolean;
  onDecrement: (productId: string, packGm: PackSizeGm) => void;
  onIncrement: (productId: string, packGm: PackSizeGm) => void;
}

function BoxLinesList({
  lines,
  productById,
  totalGrams,
  maxGrams,
  emptyHint,
  disabled,
  onDecrement,
  onIncrement,
}: BoxLinesListProps) {
  if (lines.length === 0) {
    return <p className="tb-empty-hint">{emptyHint}</p>;
  }

  return (
    <ul className="tb-lines" aria-label="Items in your TO Box">
      {lines.map((line) => {
        const product = productById.get(line.productId);
        const name = product?.name ?? line.productId;
        const canAddMore = canFitPack(totalGrams, line.packGm, maxGrams);
        return (
          <li key={`${line.productId}-${line.packGm}`} className="tb-line-row">
            <span className="tb-line-label">
              <strong>{name}</strong> {line.packGm} gm &times; {line.quantity}
            </span>
            <span className="tb-line-right">
              <span className="tb-line-price">{formatBoxInr(line.unitPrice * line.quantity)}</span>
              <span className="tb-stepper">
                <button
                  type="button"
                  className="tb-step-btn"
                  aria-label={`Remove one ${name} ${line.packGm} gm`}
                  disabled={disabled}
                  onClick={() => onDecrement(line.productId, line.packGm)}
                >
                  &minus;
                </button>
                <button
                  type="button"
                  className="tb-step-btn"
                  aria-label={`Add one more ${name} ${line.packGm} gm`}
                  disabled={disabled || !canAddMore}
                  onClick={() => onIncrement(line.productId, line.packGm)}
                >
                  +
                </button>
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/* ── Flying pouch clone animated via Web Animations API (transform + opacity only) ── */
function FlyingPouchSprite({
  clone,
  duration,
  activeAnimationsRef,
}: {
  clone: FlyingClone;
  duration: number;
  activeAnimationsRef: React.MutableRefObject<Set<Animation>>;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof el.animate !== 'function') return;

    const startCx = clone.startRect.left + clone.startRect.width / 2;
    const startCy = clone.startRect.top + clone.startRect.height / 2;
    const endCx = clone.endRect.left + clone.endRect.width / 2;
    const endCy = clone.endRect.top + clone.endRect.height * 0.56;

    const dx = endCx - startCx;
    const dy = endCy - startCy;
    const arcLift = Math.min(startCy, endCy) - startCy - 54;
    const targetScale = Math.max(0.42, Math.min(0.72, (clone.endRect.height * 0.85) / Math.max(1, clone.startRect.height)));
    const tiltSign = dx >= 0 ? 1 : -1;

    const anim = el.animate(
      [
        {
          transform: 'translate3d(0px, 0px, 0) scale(1) rotate(0deg)',
          opacity: 1,
        },
        {
          transform: `translate3d(${(dx * 0.48).toFixed(1)}px, ${arcLift.toFixed(1)}px, 0) scale(${(0.94).toFixed(2)}) rotate(${(tiltSign * 9).toFixed(1)}deg)`,
          opacity: 0.98,
          offset: 0.46,
        },
        {
          transform: `translate3d(${dx.toFixed(1)}px, ${(dy - 6).toFixed(1)}px, 0) scale(${targetScale.toFixed(2)}) rotate(${(tiltSign * 2).toFixed(1)}deg)`,
          opacity: 0.96,
          offset: 0.88,
        },
        {
          transform: `translate3d(${dx.toFixed(1)}px, ${(dy + 4).toFixed(1)}px, 0) scale(${targetScale.toFixed(2)}) rotate(2deg)`,
          opacity: 0,
        },
      ],
      {
        duration,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        fill: 'forwards',
      },
    );

    const set = activeAnimationsRef.current;
    set.add(anim);
    const cleanup = () => set.delete(anim);
    anim.onfinish = cleanup;
    anim.oncancel = cleanup;

    return () => {
      try {
        anim.cancel();
      } catch {
        /* ignore */
      }
      set.delete(anim);
    };
  }, [activeAnimationsRef, clone, duration]);

  return (
    <div
      ref={ref}
      className="tb-fly-clone"
      aria-hidden="true"
      style={{
        left: `${clone.startRect.left}px`,
        top: `${clone.startRect.top}px`,
        width: `${clone.startRect.width}px`,
        height: `${clone.startRect.height}px`,
      }}
    >
      <PouchImage product={clone.product} packGm={clone.packGm} decorative />
    </div>
  );
}
