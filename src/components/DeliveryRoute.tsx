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

const ROUTE_DURATION_MS = 5200;
const CONFIRMATION_DELAY_MS = 320;
const ROUTE_PATH = 'M 26 88 Q 160 44, 294 88';
/** The truck starts just after the first place and parks just before the second, so both stay visible. */
const TRUCK_FROM = 0.1;
const TRUCK_TO = 0.83;
const WHEEL_RADIUS = 6;

function getReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Pulls away gently, slows down on arrival. */
const drive = (x: number) => x * x * (3 - 2 * x);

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

/** Side view, driving right. (0, 0) is the ground between the wheels. */
function Truck() {
  return (
    <g aria-hidden="true" className="dr-truck">
      <path d="M -31 -5 H 31" className="dr-truck-chassis" />
      <rect x="-32" y="-38" width="41" height="32" rx="3" className="dr-truck-box" />
      <text x="-11.5" y="-16" textAnchor="middle" className="dr-truck-name">TO</text>
      <path d="M 11 -30 H 21.5 Q 24 -30 25.2 -27.8 L 29.5 -19.6 Q 32 -18.8 32 -16 V -6 H 11 Z" className="dr-truck-cab" />
      <path d="M 15 -26.5 H 21 L 24.8 -19 H 15 Z" className="dr-truck-glass" />
      <rect x="29.6" y="-14.5" width="2.4" height="4" rx="0.8" className="dr-truck-light" />
      {[-20, 20].map((x) => (
        <g key={x} transform={`translate(${x}, -5)`}>
          <circle r={WHEEL_RADIUS} className="dr-truck-tyre" />
          <g data-wheel>
            <circle r="2.8" className="dr-truck-hub" />
            <path d="M -2.8 0 H 2.8 M 0 -2.8 V 2.8" className="dr-truck-spoke" />
          </g>
        </g>
      ))}
    </g>
  );
}

/**
 * Abstract, reusable delivery route indicator (no map tiles, no external services).
 * - mode="confirmation": plays once shortly after mount (after order summary is visible).
 * - mode="scroll": non-interactive preview that draws once when 50% visible.
 * - Marker: uses /order-media/delivery-vehicle.webp (or .svg) when present, else our TO truck, driving along the road.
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

  // Move the truck along the road, tilted with the slope, wheels turning with the distance covered
  const elapsedRef = useRef<number>(0);
  const doneRef = useRef<boolean>(getReducedMotion());

  useEffect(() => {
    const pathEl = pathRef.current;
    const markerEl = markerRef.current;
    if (!pathEl || !markerEl) return;

    const totalLen = pathEl.getTotalLength();

    const applyProgress = (p: number) => {
      const at = totalLen * (TRUCK_FROM + (TRUCK_TO - TRUCK_FROM) * p);
      const pt = pathEl.getPointAtLength(at);
      const a = pathEl.getPointAtLength(at - 12);
      const b = pathEl.getPointAtLength(at + 12);
      const tilt = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      markerEl.setAttribute('transform', `translate(${pt.x.toFixed(2)}, ${pt.y.toFixed(2)}) rotate(${tilt.toFixed(2)})`);
      const spin = ((at / WHEEL_RADIUS) * 180) / Math.PI;
      markerEl.querySelectorAll('[data-wheel]').forEach((w) => w.setAttribute('transform', `rotate(${spin.toFixed(1)})`));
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
      const eased = drive(rawT);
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
        viewBox="0 12 320 114"
        role="img"
        aria-label={
          hasHub
            ? `Route from ${resolvedOrigin} via ${DELIVERY_COPY.hubName} to ${cleanCity}`
            : `Route from ${resolvedOrigin} to ${cleanCity}`
        }
      >
        <path ref={pathRef} d={ROUTE_PATH} className="dr-road" fill="none" />
        <path d={ROUTE_PATH} className="dr-road-line" fill="none" />

        {/* Origin node */}
        <g className={`dr-node${packedVisible ? ' is-reached' : ''}`}>
          <circle cx="26" cy="88" r="5" className="dr-node-dot" />
          <text x="10" y="119" textAnchor="start" className="dr-node-label">
            {resolvedOrigin}
          </text>
        </g>

        {/* Optional Hyderabad hub midpoint node (the top of the curve) */}
        {hasHub && (
          <g className={`dr-node dr-node-hub${hubReached ? ' is-reached' : ''}`}>
            <circle cx="160" cy="66" r="4" className="dr-node-dot" />
            <text x="160" y="93" textAnchor="middle" className="dr-node-sublabel">
              {DELIVERY_COPY.hubName}
            </text>
          </g>
        )}

        {/* Destination node */}
        <g className={`dr-node${destReached ? ' is-reached' : ''}`}>
          <circle cx="294" cy="88" r="5" className="dr-node-dot" />
          <text x="310" y="119" textAnchor="end" className="dr-node-label">
            {cleanCity}
          </text>
        </g>

        {/* The truck: uploaded image if present, else drawn. Its wheels stand on the middle of the road. */}
        <g ref={markerRef} className={`dr-marker${packedVisible ? ' is-visible' : ''}`} transform="translate(52, 80)">
          {resolvedVehicle ? (
            <image
              href={resolvedVehicle}
              x="-32"
              y="-40"
              width="64"
              height="44"
              preserveAspectRatio="xMidYMid meet"
            />
          ) : (
            <Truck />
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
