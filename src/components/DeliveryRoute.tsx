import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  DELIVERY_COPY,
  DELIVERY_DAYS,
  originFor,
  shouldShowHyderabadHub,
  type OriginHub,
} from '../config/order.config';
import '../styles/delivery-route.css';

export interface DeliveryRouteProps {
  mode: 'confirmation' | 'scroll';
  origin?: OriginHub;
  destinationState?: string;
  destinationCity: string;
  showHub?: boolean;
  deliveryDays?: string | null;
  vehicleSrc?: string | null;
  eyebrow?: string;
  className?: string;
}

const ROUTE_DURATION_MS = 2400;
const CONFIRMATION_DELAY_MS = 320;
const ROUTE_PATH = 'M 44 56 Q 210 14, 376 56';

function getReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Exact solver for CSS cubic-bezier(0.22, 1, 0.36, 1) so SVG stroke-dashoffset
 * and getPointAtLength marker travel stay locked together on the same soft deceleration curve.
 */
function cubicBezierSoft(x: number): number {
  const clamped = Math.max(0, Math.min(1, x));
  if (clamped === 0 || clamped === 1) return clamped;

  const p1x = 0.22;
  const p1y = 1.0;
  const p2x = 0.36;
  const p2y = 1.0;

  const sampleX = (t: number) =>
    ((1 - 3 * p2x + 3 * p1x) * t * t * t) +
    ((3 * p2x - 6 * p1x) * t * t) +
    (3 * p1x * t);
  const sampleDX = (t: number) =>
    (3 * (1 - 3 * p2x + 3 * p1x) * t * t) +
    (2 * (3 * p2x - 6 * p1x) * t) +
    (3 * p1x);
  const sampleY = (t: number) =>
    ((1 - 3 * p2y + 3 * p1y) * t * t * t) +
    ((3 * p2y - 6 * p1y) * t * t) +
    (3 * p1y * t);

  let t = clamped;
  for (let i = 0; i < 6; i++) {
    const dx = sampleDX(t);
    if (Math.abs(dx) < 1e-6) break;
    t -= (sampleX(t) - clamped) / dx;
    t = Math.max(0, Math.min(1, t));
  }
  return sampleY(t);
}

// Cache probe result once per page load so multiple instances never re-probe missing vehicle assets
let probedVehicleCache: string | null | undefined = undefined;
let probePromise: Promise<string | null> | null = null;

function probeVehicleImage(): Promise<string | null> {
  if (probedVehicleCache !== undefined) return Promise.resolve(probedVehicleCache);
  if (probePromise) return probePromise;
  if (typeof window === 'undefined') return Promise.resolve(null);

  const candidates = DELIVERY_COPY.vehicleImageSrc
    ? [DELIVERY_COPY.vehicleImageSrc]
    : [...DELIVERY_COPY.vehicleProbeOrder];

  probePromise = (async () => {
    for (const src of candidates) {
      const ok = await new Promise<boolean>((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img.naturalWidth > 0);
        img.onerror = () => resolve(false);
        img.src = src;
      });
      if (ok) {
        probedVehicleCache = src;
        return src;
      }
    }
    probedVehicleCache = null;
    return null;
  })();

  return probePromise;
}

/**
 * Abstract, reusable delivery route indicator (no map tiles, no external services).
 * - mode="confirmation": plays once shortly after mount (after order summary is visible).
 * - mode="scroll": non-interactive preview that draws once when 50% visible.
 * - Marker: uses /order-media/delivery-vehicle.webp (or .svg) when present, else a gold pouch-shaped dot.
 */
export default function DeliveryRoute({
  mode,
  origin,
  destinationState,
  destinationCity,
  showHub,
  deliveryDays = DELIVERY_DAYS,
  vehicleSrc,
  eyebrow,
  className = '',
}: DeliveryRouteProps) {
  const titleId = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);
  const markerRef = useRef<SVGGElement | null>(null);

  const [reducedMotion, setReducedMotion] = useState<boolean>(getReducedMotion);
  const [started, setStarted] = useState<boolean>(() => getReducedMotion());
  const [stage, setStage] = useState<'idle' | 'packed' | 'way' | 'done'>(() =>
    getReducedMotion() ? 'done' : 'idle',
  );
  const [probedVehicle, setProbedVehicle] = useState<string | null>(() => probedVehicleCache ?? null);
  const resolvedVehicle = vehicleSrc !== undefined ? vehicleSrc : probedVehicle;

  const resolvedOrigin = useMemo<OriginHub>(
    () => origin ?? originFor(destinationState, destinationCity),
    [destinationCity, destinationState, origin],
  );
  const cleanCity = destinationCity.trim() || 'your city';
  const hasHub = useMemo(
    () => showHub ?? shouldShowHyderabadHub(resolvedOrigin, cleanCity, destinationState),
    [cleanCity, destinationState, resolvedOrigin, showHub],
  );

  // Listen for live prefers-reduced-motion changes
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => {
      setReducedMotion(e.matches);
      if (e.matches) {
        setStarted(true);
        setStage('done');
      }
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Probe optional /order-media/delivery-vehicle.webp or .svg once unless explicitly overridden
  useEffect(() => {
    if (vehicleSrc !== undefined) return;
    let alive = true;
    void probeVehicleImage().then((found) => {
      if (alive) setProbedVehicle(found);
    });
    return () => {
      alive = false;
    };
  }, [vehicleSrc]);

  // Trigger start: confirmation plays once after order summary paints; scroll plays once at 50% visibility
  useEffect(() => {
    if (reducedMotion || started || typeof window === 'undefined') return;

    if (mode === 'confirmation') {
      const t = window.setTimeout(() => {
        setStarted(true);
      }, CONFIRMATION_DELAY_MS);
      return () => window.clearTimeout(t);
    }

    const node = rootRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      const raf = window.requestAnimationFrame(() => setStarted(true));
      return () => window.cancelAnimationFrame(raf);
    }

    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
            setStarted(true);
            obs.disconnect();
            break;
          }
        }
      },
      { threshold: [0.5] },
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [mode, reducedMotion, started]);

  // Drive SVG stroke-dashoffset + marker position along the curve via getPointAtLength over 2.4s
  const elapsedRef = useRef<number>(0);
  const doneRef = useRef<boolean>(getReducedMotion());

  useEffect(() => {
    const pathEl = pathRef.current;
    const markerEl = markerRef.current;
    if (!pathEl || !markerEl) return;

    const totalLen = pathEl.getTotalLength();
    pathEl.style.strokeDasharray = `${totalLen}`;

    const applyProgress = (p: number) => {
      pathEl.style.strokeDashoffset = `${totalLen * (1 - p)}`;
      const pt = pathEl.getPointAtLength(totalLen * p);
      markerEl.setAttribute('transform', `translate(${pt.x.toFixed(2)}, ${pt.y.toFixed(2)})`);
    };

    if (reducedMotion || doneRef.current) {
      doneRef.current = true;
      applyProgress(1);
      return;
    }

    if (!started || typeof window === 'undefined') {
      applyProgress(0);
      return;
    }

    let raf = 0;
    let lastTs: number | null = null;
    let hidden = typeof document !== 'undefined' ? document.hidden : false;
    let announcedPacked = false;
    let announcedWay = false;

    const tick = (ts: number) => {
      if (hidden) {
        lastTs = null;
        return;
      }
      if (!announcedPacked) {
        announcedPacked = true;
        setStage('packed');
      }
      if (lastTs !== null) {
        elapsedRef.current += Math.min(48, ts - lastTs);
      }
      lastTs = ts;
      const rawT = Math.min(1, elapsedRef.current / ROUTE_DURATION_MS);
      const eased = cubicBezierSoft(rawT);
      applyProgress(eased);

      if (!announcedWay && eased >= 0.42) {
        announcedWay = true;
        setStage('way');
      }

      if (rawT >= 1) {
        doneRef.current = true;
        applyProgress(1);
        setStage('done');
        return;
      }
      raf = window.requestAnimationFrame(tick);
    };

    const onVis = () => {
      hidden = document.hidden;
      if (!hidden && !doneRef.current) {
        lastTs = null;
        raf = window.requestAnimationFrame(tick);
      }
    };

    raf = window.requestAnimationFrame(tick);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVis);
    }
    return () => {
      window.cancelAnimationFrame(raf);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVis);
      }
    };
  }, [reducedMotion, started]);

  const packedVisible = reducedMotion || stage === 'packed' || stage === 'way' || stage === 'done';
  const wayVisible = reducedMotion || stage === 'way' || stage === 'done';
  const hubReached = reducedMotion || stage === 'way' || stage === 'done';
  const destReached = reducedMotion || stage === 'done';

  const packedLine = DELIVERY_COPY.packedText(resolvedOrigin);
  const onItsWayLine = DELIVERY_COPY.onItsWayText(cleanCity);

  return (
    <div
      ref={rootRef}
      className={`dr-card dr-mode-${mode}${className ? ` ${className}` : ''}`}
      data-delivery-mode={mode}
      data-delivery-state={stage}
      role="region"
      aria-labelledby={titleId}
    >
      {eyebrow && (
        <p id={titleId} className="dr-eyebrow">
          {eyebrow}
        </p>
      )}
      {!eyebrow && (
        <span id={titleId} className="sr-only">
          Delivery route from {resolvedOrigin} to {cleanCity}
        </span>
      )}

      <svg
        className="dr-svg"
        viewBox="0 0 420 108"
        role="img"
        aria-label={
          hasHub
            ? `Route from ${resolvedOrigin} via ${DELIVERY_COPY.hubName} to ${cleanCity}`
            : `Route from ${resolvedOrigin} to ${cleanCity}`
        }
      >
        {/* Subtle base track */}
        <path
          d={ROUTE_PATH}
          className="dr-track-base"
          fill="none"
          strokeWidth="1.5"
          strokeDasharray="3 5"
          strokeLinecap="round"
        />

        {/* Animated theme-gold stroke */}
        <path
          ref={pathRef}
          d={ROUTE_PATH}
          className="dr-track-gold"
          fill="none"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Origin node */}
        <g className={`dr-node${packedVisible ? ' is-reached' : ''}`}>
          <circle cx="44" cy="56" r="5" className="dr-node-dot" />
          <text x="44" y="84" textAnchor="middle" className="dr-node-label">
            {resolvedOrigin}
          </text>
        </g>

        {/* Optional Hyderabad hub midpoint node (lies mathematically on Q 210 14 at (210, 35)) */}
        {hasHub && (
          <g className={`dr-node dr-node-hub${hubReached ? ' is-reached' : ''}`}>
            <circle cx="210" cy="35" r="4" className="dr-node-dot" />
            <text x="210" y="64" textAnchor="middle" className="dr-node-sublabel">
              {DELIVERY_COPY.hubName}
            </text>
          </g>
        )}

        {/* Destination node */}
        <g className={`dr-node${destReached ? ' is-reached' : ''}`}>
          <circle cx="376" cy="56" r="5" className="dr-node-dot" />
          <text x="376" y="84" textAnchor="middle" className="dr-node-label">
            {cleanCity}
          </text>
        </g>

        {/* Travelling marker: uploaded image slot if present, else minimal gold pouch-shaped dot */}
        <g ref={markerRef} className={`dr-marker${packedVisible ? ' is-visible' : ''}`} transform="translate(44, 56)">
          {resolvedVehicle ? (
            <image
              href={resolvedVehicle}
              x="-14"
              y="-14"
              width="28"
              height="28"
              preserveAspectRatio="xMidYMid meet"
            />
          ) : (
            <g aria-hidden="true">
              <path
                d="M -6.5 -7.5 L 6.5 -7.5 L 7.5 6.5 C 7.5 8.2, 6 9, 4.2 9 L -4.2 9 C -6 9, -7.5 8.2, -7.5 6.5 Z"
                className="dr-pouch-dot"
              />
              <line x1="-4.5" y1="-4.2" x2="4.5" y2="-4.2" className="dr-pouch-seal" />
              <circle cx="0" cy="2" r="2.1" className="dr-pouch-window" />
            </g>
          )}
        </g>
      </svg>

      <div className="dr-copy" aria-live={mode === 'confirmation' ? 'polite' : 'off'}>
        <p className={`dr-line dr-line-primary${packedVisible ? ' is-visible' : ''}`}>
          {packedLine}
        </p>
        <p className={`dr-line dr-line-secondary${wayVisible ? ' is-visible' : ''}`}>
          {onItsWayLine}
        </p>
        {deliveryDays && (
          <p className={`dr-line dr-line-eta${wayVisible ? ' is-visible' : ''}`}>
            {deliveryDays}
          </p>
        )}
      </div>
    </div>
  );
}
