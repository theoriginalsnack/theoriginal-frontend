import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { HOW_TO_ORDER_CARDS, HOW_TO_ORDER_COPY } from '../config/grades.config';
import { useCatalog } from '../data/catalog';
import { packSizesText, productNamesText } from '../data/boxProducts';
import PouchScene from './PouchScene';
import { useScrollProgress } from '../lib/useScrollProgress';
import '../styles/our-grades.css';

function getReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getIsMobile(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 768;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeInOut(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function easeOut(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

/** Exact rising curve on the 1000x310 SVG viewBox */
const RISING_PATH_D =
  'M 40 256 C 170 252, 245 225, 360 200 C 475 175, 530 162, 610 146 C 690 130, 725 96, 782 96 L 966 96';

/**
 * Everything is tied to the scroll position, forwards and backwards; nothing plays by itself.
 * Share of the scroll used by steps 1 to 4 (box reaches the house), then by the house scene. The rest is a short
 * rest on the finished picture before the next section comes in.
 */
const JOURNEY = 0.74;
const HOUSE_DONE = 0.95;

const runwayProgress = (box: DOMRect, screenHeight: number) => -box.top / Math.max(1, box.height - screenHeight);

/** 4 step station positions along the rising path; scrollTarget is the journey progress a tap on the step goes to */
const STATIONS = [
  { x: 110, y: 251, scrollTarget: 0.04 },
  { x: 360, y: 200, scrollTarget: 0.44 },
  { x: 610, y: 146, scrollTarget: 0.76 },
  { x: 782, y: 96, scrollTarget: HOUSE_DONE / JOURNEY },
] as const;

/**
 * Heap of real Palasa cashews on Step 01. They leave top-first and drop into the open pouch on Step 02.
 * x0/y0: place in the heap; tx: where each one passes through the pouch mouth; lift: height of its throw.
 */
const KERNEL = {
  w180: { src: '/know-sizes/cashew_w180.webp', w: 30, h: 37 },
  w240: { src: '/know-sizes/cashew_w240.webp', w: 28, h: 34 },
  w320: { src: '/know-sizes/cashew_w320.webp', w: 26, h: 32 },
} as const;

const HEAP = [
  { k: 'w240', x0: 112, y0: 201, rot0: 74, tx: 352, lift: 118, spin: 300 },
  { k: 'w320', x0: 92, y0: 209, rot0: -62, tx: 371, lift: 132, spin: -250 },
  { k: 'w180', x0: 130, y0: 217, rot0: 108, tx: 360, lift: 124, spin: 270 },
  { k: 'w240', x0: 106, y0: 221, rot0: -96, tx: 345, lift: 138, spin: 330 },
  { k: 'w320', x0: 80, y0: 228, rot0: 80, tx: 366, lift: 122, spin: -290 },
  { k: 'w180', x0: 152, y0: 234, rot0: -74, tx: 354, lift: 130, spin: 240 },
  { k: 'w240', x0: 126, y0: 237, rot0: 92, tx: 374, lift: 126, spin: -310 },
  { k: 'w320', x0: 98, y0: 240, rot0: 98, tx: 358, lift: 136, spin: 280 },
  { k: 'w180', x0: 70, y0: 242, rot0: -84, tx: 364, lift: 140, spin: 260 },
] as const;

const FIRST_THROW = 0.15; // scroll progress when the first cashew leaves
const THROW_GAP = 0.018;
const THROW_TIME = 0.12;

interface CurveSample {
  x: number;
  y: number;
  deg: number;
}

/**
 * Pure analytical cubic Bezier evaluator for segment 3 of RISING_PATH_D:
 *   P0=(610, 146) -> C1=(690, 130), C2=(725, 96) -> P3=(782, 96)
 * Gives exact (x, y, tangent angle) with zero DOM/ref reads during render.
 */
function evalSegment3(t: number): CurveSample {
  const u = clamp01(t);
  const inv = 1 - u;
  const x0 = 610, y0 = 146;
  const x1 = 690, y1 = 130;
  const x2 = 725, y2 = 96;
  const x3 = 782, y3 = 96;

  const x = inv * inv * inv * x0 + 3 * inv * inv * u * x1 + 3 * inv * u * u * x2 + u * u * u * x3;
  const y = inv * inv * inv * y0 + 3 * inv * inv * u * y1 + 3 * inv * u * u * y2 + u * u * u * y3;

  const dx = 3 * inv * inv * (x1 - x0) + 6 * inv * u * (x2 - x1) + 3 * u * u * (x3 - x2);
  const dy = 3 * inv * inv * (y1 - y0) + 6 * inv * u * (y2 - y1) + 3 * u * u * (y3 - y2);
  const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
  return { x, y, deg };
}

/**
 * Step 04 arrival sequence (driven by the scroll, arrivalT in [0, 1], once the sealed box reaches Step 04):
 *   0.00 -> 0.22 : Monoline house rises cleanly onto the top-right plateau
 *   0.22 -> 0.46 : Front door swings open, person walks out to our sealed TO Box
 *   0.46 -> 0.64 : Person bends down & lifts the TO Box cleanly into their arms
 *   0.64 -> 0.90 : Person turns & carries the TO Box inside through the doorway
 *   0.90 -> 1.00 : Door closes cleanly, window glows warm gold, delivered checkmark appears
 */
function computeFinalArrival(arrivalT: number) {
  const t = clamp01(arrivalT);

  const houseAppear = easeOut(clamp01(t / 0.22));
  const houseYOffset = (1 - houseAppear) * 16;

  let doorOpen = 0;
  if (t >= 0.2 && t < 0.3) doorOpen = easeInOut((t - 0.2) / 0.1);
  else if (t >= 0.3 && t <= 0.88) doorOpen = 1;
  else if (t > 0.88) doorOpen = 1 - easeInOut((t - 0.88) / 0.12);

  let personX = 876;
  let personOpacity: number;
  let facingRight = false;
  let walkBob = 0;
  let stride = 0;
  let bendDeg = 0;
  let holdingBox = false;

  let boxX = 782;
  let boxY = 96;
  let boxScale = 1;
  let boxOpacity = 1;
  let boxTilt = 0;

  if (t < 0.22) {
    personOpacity = 0;
  } else if (t < 0.46) {
    const u = easeInOut((t - 0.22) / 0.24);
    personX = 876 - (876 - 814) * u;
    personOpacity = clamp01((t - 0.22) / 0.06);
    walkBob = -Math.abs(Math.sin(u * Math.PI * 3)) * 2;
    stride = Math.sin(u * Math.PI * 3) * 4.8;
  } else if (t < 0.64) {
    personX = 814;
    personOpacity = 1;
    if (t < 0.54) {
      const u = easeInOut((t - 0.46) / 0.08);
      bendDeg = -20 * u;
    } else {
      const u = easeInOut((t - 0.54) / 0.1);
      bendDeg = -20 * (1 - u);
      holdingBox = true;
      boxX = 782 + (798 - 782) * u;
      boxY = 96 + (79 - 96) * u;
      boxScale = 1 - 0.26 * u;
      boxTilt = 4 * u;
    }
  } else if (t < 0.9) {
    const u = easeInOut((t - 0.64) / 0.26);
    facingRight = true;
    holdingBox = true;
    personX = 814 + (878 - 814) * u;
    walkBob = -Math.abs(Math.sin(u * Math.PI * 3)) * 1.8;
    stride = Math.sin(u * Math.PI * 3) * 4.4;
    personOpacity = u > 0.72 ? clamp01(1 - (u - 0.72) / 0.24) : 1;

    boxX = personX + 16;
    boxY = 79 + walkBob;
    boxScale = 0.74;
    boxTilt = -3;
    boxOpacity = u > 0.62 ? clamp01(1 - (u - 0.62) / 0.24) : 1;
  } else {
    personX = 878;
    personOpacity = 0;
    facingRight = true;
    holdingBox = true;
    boxX = 886;
    boxY = 79;
    boxScale = 0.74;
    boxOpacity = 0;
  }

  return {
    houseAppear,
    houseYOffset,
    doorOpen,
    personX,
    personOpacity,
    facingRight,
    walkBob,
    stride,
    bendDeg,
    holdingBox,
    boxX,
    boxY,
    boxScale,
    boxOpacity,
    boxTilt,
    safelyHome: t >= 0.9,
  };
}

/**
 * Editorial "How to Order" story flow driven by the scroll position:
 *   Step 01 (Grade):     A heap of real Palasa cashews — no box yet
 *   Step 02 (Pack size): Our real pouch opens, the cashews drop in, its window fills up, and it closes
 *   Step 03 (Checkout):  The pouch drops inside the open TO Box, flaps fold shut & gold tape seals it
 *   Step 04 (Delivery):  Sealed TO Box climbs along the rising path to the house, where the person takes it inside
 */
export default function OurGrades() {
  const { products } = useCatalog();
  const packs = packSizesText(products, 'or');
  const names = productNamesText(products);
  const [reducedMotion, setReducedMotion] = useState<boolean>(getReducedMotion);
  const [isMobile, setIsMobile] = useState<boolean>(getIsMobile);
  const [progress, setProgress] = useState<number>(() => (getReducedMotion() ? 1 : 0)); // 0..1 over the whole section

  const [near, setNear] = useState<boolean>(false);

  const runwayRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize, { passive: true });
    if (typeof window.matchMedia !== 'function') {
      return () => window.removeEventListener('resize', onResize);
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMq = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onMq);
    return () => {
      window.removeEventListener('resize', onResize);
      mq.removeEventListener('change', onMq);
    };
  }, []);

  // Load the pouch pictures shortly before the section is reached, so they never pop in late
  useEffect(() => {
    const el = runwayRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: '800px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useScrollProgress(runwayRef, runwayProgress, setProgress, !reducedMotion);

  const p = reducedMotion ? 1 : clamp01(progress / JOURNEY);
  const arrivalT = reducedMotion ? 1 : clamp01((progress - JOURNEY) / (HOUSE_DONE - JOURNEY));

  // Map continuous scroll progress onto active step index (0..3)
  const activeStep = reducedMotion
    ? 3
    : p < 0.15
      ? 0
      : p < 0.54
        ? 1
        : p < 0.86
          ? 2
          : 3;

  // The sealed TO Box has arrived: the house comes up and the person takes it in
  const atFinalStep = reducedMotion || p >= 1;

  // ── STAGE 1 -> 2: each cashew is thrown up, falls through the open mouth and lands inside the pouch ──
  const pouchSize = isMobile ? 1 : 1.22;
  const mouthY = 200 - 114 * pouchSize; // height of the open pouch mouth
  const cashewPoses = HEAP.map((c, i) => {
    const t = (p - FIRST_THROW - i * THROW_GAP) / THROW_TIME;
    const u = Math.pow(Math.max(0, t), 1.3); // leaves the heap softly instead of shooting off
    // Constant sideways speed plus gravity, as in a real throw. Past u = 1 it is inside the pouch.
    const x = u < 1 ? c.x0 + (c.tx - c.x0) * u : c.tx + 6 * easeOut((u - 1) / 0.3);
    const y = c.y0 + (mouthY - c.y0) * u - 3.2 * c.lift * u * (1 - u);
    return {
      ...KERNEL[c.k],
      id: i,
      x,
      y,
      rot: c.rot0 + c.spin * Math.min(u, 1.25),
      scale: 1 - 0.14 * Math.min(u, 1),
      visible: u < 1.22, // by now it is fully hidden behind the front wall
      inside: clamp01((u - 1) / 0.22),
      knock: Math.sin(clamp01((u - 1.08) / 0.3) * Math.PI) * 1.5,
    };
  });
  const landed = cashewPoses.reduce((sum, c) => sum + c.inside, 0) / HEAP.length; // 0 empty, 1 full
  const pouchKnock = cashewPoses.reduce((sum, c) => sum + c.knock, 0); // small dip as each one lands

  // ── STAGE 2 -> 3: pouch appears closed, opens, fills, closes, then drops into the open TO Box ──
  const pouchAppear = easeOut(clamp01((p - 0.04) / 0.09));
  const pouchOpen = clamp01((p - 0.13) / 0.1) * (1 - clamp01((p - 0.445) / 0.045));

  // Pouch lifts from Station 2 (360, 200), clears the box flaps and comes down inside the TO Box at Station 3
  const pouchFlyRaw = clamp01((p - 0.49) / 0.18);
  const pouchSlide = easeInOut(clamp01(pouchFlyRaw / 0.62)); // sideways part, finished before it drops
  const pouchRise = easeOut(clamp01(pouchFlyRaw / 0.34));
  const pouchDrop = Math.pow(clamp01((pouchFlyRaw - 0.55) / 0.45), 2); // falls faster and faster
  const pouchX = 360 + 250 * pouchSlide;
  const pouchY = 200 + pouchKnock + (1 - pouchAppear) * 14 - 126 * pouchRise + 69 * pouchDrop;
  const pouchScale = (0.94 + 0.06 * pouchAppear) * (pouchSize + (0.54 - pouchSize) * pouchSlide);
  const pouchRot = Math.sin(pouchSlide * Math.PI) * 10;
  // Fade smoothly once tucked inside the open TO Box before flaps close
  const pouchOpacity =
    pouchAppear <= 0.01
      ? 0
      : pouchFlyRaw >= 0.93
        ? clamp01(1 - (pouchFlyRaw - 0.93) / 0.07)
        : pouchAppear;

  // ── STAGE 3 -> 4: Open TO Box appears at Step 3, flaps close, gold tape seals, then glides up curve to House ──
  const boxAppear = easeOut(clamp01((p - 0.46) / 0.08));
  const flapCloseU = easeInOut(clamp01((p - 0.66) / 0.08));
  const tapeDrawU = easeOut(clamp01((p - 0.73) / 0.05));

  // Box glides along exact analytical cubic Bezier of Segment 3 from Station 3 -> Station 4
  const boxRideU = easeInOut(clamp01((p - 0.78) / 0.16));
  const curveSample = evalSegment3(boxRideU);

  const arrival = computeFinalArrival(atFinalStep ? arrivalT : 0);

  const boxBaseX = boxRideU <= 0 ? 610 : curveSample.x;
  const boxBaseY = boxRideU <= 0 ? 146 + (1 - boxAppear) * 14 : curveSample.y;
  const boxBaseTilt = boxRideU <= 0 ? 0 : curveSample.deg * (1 - easeInOut(clamp01((boxRideU - 0.72) / 0.28)));

  const boxX = atFinalStep ? arrival.boxX : boxBaseX;
  const boxY = atFinalStep ? arrival.boxY : boxBaseY;
  const boxTilt = atFinalStep ? arrival.boxTilt : boxBaseTilt;
  const boxScale = (atFinalStep ? arrival.boxScale : 1.5 - 0.5 * boxRideU) * (isMobile ? 1.15 : 1.05);
  const boxOpacity = boxAppear <= 0.01 ? 0 : atFinalStep ? arrival.boxOpacity : boxAppear;

  // Gold rising path length draws smoothly in lockstep with whichever hero element is advancing
  const goldPathPct =
    p < 0.4
      ? 10 + easeInOut(clamp01((p - 0.06) / 0.3)) * 28 // 10% -> 38% (Station 1 -> Station 2)
      : p < 0.7
        ? 38 + easeInOut(clamp01((p - 0.47) / 0.2)) * 27 // 38% -> 65% (Station 2 -> Station 3)
        : 65 + easeInOut(clamp01((p - 0.77) / 0.17)) * 35; // 65% -> 100% (Station 3 -> House!)

  // Smooth mobile camera follows the currently active hero element (cashews -> pouch -> box -> house)
  const focusX =
    p < 0.4
      ? 110 + easeInOut(clamp01((p - 0.08) / 0.16)) * 250
      : p < 0.7
        ? 360 + easeInOut(clamp01((p - 0.47) / 0.17)) * 250
        : 610 + easeInOut(clamp01((p - 0.77) / 0.17)) * 240;
  const mobileCamX = Math.max(0, Math.min(480, focusX - 200));
  const mobileCamY = 36 * (1 - p);
  const view = isMobile ? ([mobileCamX, mobileCamY, 520, 264] as const) : ([0, 0, 1000, 310] as const);
  const svgViewBox = view.map((n) => n.toFixed(2)).join(' ');

  const activeCard = HOW_TO_ORDER_CARDS[activeStep] ?? HOW_TO_ORDER_CARDS[0];

  const jumpToStep = (idx: number) => {
    if (typeof window === 'undefined') return;
    const el = runwayRef.current;
    if (!el || reducedMotion) return;
    const rect = el.getBoundingClientRect();
    const docTop = window.scrollY + rect.top;
    const scrollable = Math.max(1, rect.height - window.innerHeight);
    const targetFrac = STATIONS[idx]?.scrollTarget ?? 0;
    window.scrollTo({
      top: docTop + scrollable * targetFrac * JOURNEY,
      behavior: 'smooth',
    });
  };

  return (
    <section
      id="how-to-order"
      className="og-section"
      data-flow-step={activeStep + 1}
      data-box-visible={boxOpacity > 0.05 ? 'true' : 'false'}
      data-pouch-visible={pouchOpacity > 0.05 ? 'true' : 'false'}
      data-house-visible={arrival.houseAppear > 0.05 ? 'true' : 'false'}
      data-pickup-phase={
        !atFinalStep
          ? 'journey'
          : arrivalT < 0.22
            ? 'house-enter'
            : arrivalT < 0.46
              ? 'exiting'
              : arrivalT < 0.64
                ? 'lifting'
                : arrivalT < 0.9
                  ? 'carrying'
                  : 'home'
      }
      aria-labelledby="og-heading"
    >
      <div ref={runwayRef} className="og-runway">
        <div className="og-sticky">
          <div className="og-container">
            {/* ── Top-Left Bold Editorial Title + Dynamic Step Narrative ── */}
            <div className="og-top-row">
              <div className="og-editorial">
                <p className="og-eyebrow">{HOW_TO_ORDER_COPY.eyebrow}</p>
                <h2 id="og-heading" className="og-heading">
                  {HOW_TO_ORDER_COPY.heading}
                </h2>

                <div key={activeCard.id} className="og-step-copy" aria-live="polite">
                  <p className="og-step-lead">
                    <span className="og-step-accent">
                      0{activeCard.index}. {activeCard.title}.
                    </span>{' '}
                    {activeCard.id === 'pick-size' && packs
                      ? `${packs}.`
                      : activeCard.id === 'select-grade' && names
                        ? `${names}. ${activeCard.body}`
                        : activeCard.body}
                  </p>

                  {activeCard.subBody && <p className="og-step-sub">{activeCard.subBody}</p>}

                  <div className="og-step-actions">
                    {activeCard.bulkLink && (
                      <a href={activeCard.bulkLink.href} target="_blank" rel="noopener noreferrer" className="cp-btn cp-btn-line">
                        {activeCard.bulkLink.label}
                      </a>
                    )}
                    {activeCard.link &&
                      (activeCard.link.isHash ? (
                        <a href={activeCard.link.to} className="cp-btn cp-btn-line">
                          {activeCard.link.label}
                        </a>
                      ) : (
                        <Link to={activeCard.link.to} className="cp-btn cp-btn-line">
                          {activeCard.link.label}
                        </Link>
                      ))}
                    <Link to={HOW_TO_ORDER_COPY.ctaHref} className="og-cta-pill">
                      {HOW_TO_ORDER_COPY.ctaLabel} <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* ── Silky-Smooth 4-Stage Monoline Rising Canvas: Cashews -> Pouch -> Box & Tape -> House ── */}
            <div className="og-canvas-wrap">
              <div className="og-scene">
              <svg
                className="og-story-svg"
                viewBox={svgViewBox}
                preserveAspectRatio="xMidYMax meet"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <defs>
                  <clipPath id="og-story-door-clip">
                    <rect x="740" y="0" width="136" height="120" />
                  </clipPath>
                </defs>

                {/* Faint rising guide ahead */}
                <path
                  d={RISING_PATH_D}
                  stroke="#14212C"
                  strokeOpacity="0.12"
                  strokeWidth="2"
                  strokeDasharray="6 7"
                  strokeLinecap="round"
                />

                {/* Active gold rising path drawing smoothly step-by-step */}
                <path
                  d={RISING_PATH_D}
                  pathLength={100}
                  stroke="#C9A455"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  style={{
                    strokeDasharray: 100,
                    strokeDashoffset: Math.max(0, 100 - goldPathPct),
                  }}
                />
                <path
                  d="M 40 264 C 172 260, 247 233, 362 208 C 477 183, 532 170, 612 154 C 692 138, 727 104, 784 104 L 966 104"
                  pathLength={100}
                  stroke="#14212C"
                  strokeOpacity="0.2"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  style={{
                    strokeDasharray: 100,
                    strokeDashoffset: Math.max(0, 100 - goldPathPct),
                  }}
                />

                {/* Quiet vertical elevation lines connecting each rising milestone to bottom horizon */}
                {STATIONS.map((st, idx) => {
                  const reached = idx <= activeStep;
                  const markerX = idx === 3 ? 840 : st.x;
                  return (
                    <g key={st.x}>
                      <line
                        x1={markerX}
                        y1={st.y}
                        x2={markerX}
                        y2={284}
                        stroke={reached ? '#C9A455' : '#14212C'}
                        strokeOpacity={reached ? '0.42' : '0.1'}
                        strokeWidth="1.2"
                        strokeDasharray="3 5"
                      />
                      <circle
                        cx={markerX}
                        cy={st.y}
                        r={idx === activeStep ? 5.2 : 3.6}
                        fill={idx === activeStep ? '#14212C' : reached ? '#C9A455' : '#FFFFFF'}
                        stroke={reached ? '#C9A455' : 'rgba(20, 33, 44, 0.25)'}
                        strokeWidth="1.8"
                      />
                    </g>
                  );
                })}

                {/* Clean bottom horizon axis */}
                <line
                  x1="20"
                  y1="284"
                  x2="980"
                  y2="284"
                  stroke="#14212C"
                  strokeOpacity="0.18"
                  strokeWidth="1.4"
                />

                {/* ── STEP 03 BACK LAYER: Open TO Box Interior + Back Flaps (behind incoming pouch!) ── */}
                {boxOpacity > 0.01 && (
                  <g
                    opacity={boxOpacity.toFixed(3)}
                    transform={`translate(${boxX.toFixed(1)}, ${boxY.toFixed(1)}) rotate(${boxTilt.toFixed(1)}) scale(${boxScale.toFixed(3)})`}
                  >
                    {/* Dark box interior recess visible while flaps are open */}
                    <path
                      d="M -27 -38 H 27 L 23 -30 H -23 Z"
                      fill="#14212C"
                      fillOpacity={(0.88 * (1 - flapCloseU)).toFixed(3)}
                    />
                  </g>
                )}

              </svg>

              {/* ── STEP 01 -> 03: cashews and the pouch ── */}
              {near && (
                <PouchScene
                  cashews={cashewPoses}
                  pouch={{ x: pouchX, y: pouchY, rot: pouchRot, scale: pouchScale, opacity: pouchOpacity, open: pouchOpen }}
                  fill={landed}
                  view={view}
                />
              )}

              <svg
                className="og-story-svg og-story-front"
                viewBox={svgViewBox}
                preserveAspectRatio="xMidYMax meet"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                {/* ── STEP 04 TOP LAYER: Clean Monoline House (appears ONLY when sealed box reaches Step 04!) ── */}
                {arrival.houseAppear > 0.01 && (
                  <g
                    opacity={arrival.houseAppear.toFixed(3)}
                    transform={`translate(0, ${arrival.houseYOffset.toFixed(1)})`}
                  >
                    <ellipse
                      cx="902"
                      cy="64"
                      rx="56"
                      ry="28"
                      fill="#C9A455"
                      fillOpacity={arrival.safelyHome ? '0.16' : '0'}
                    />
                    <path
                      d="M 926 16 V 34 M 937 16 V 40 M 924 16 H 939"
                      stroke="#14212C"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M 844 48 L 902 14 L 960 48"
                      stroke="#14212C"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M 854 44 V 96 H 950 V 44"
                      stroke="#14212C"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill="#FFFFFF"
                    />
                    <line x1="854" y1="46" x2="950" y2="46" stroke="#C9A455" strokeWidth="1.8" />

                    {/* Warm interior glow revealed when door swings open */}
                    <path
                      d="M 868 96 V 62 C 868 58 871 55 875 55 H 885 C 889 55 892 58 892 62 V 96 Z"
                      fill={arrival.doorOpen > 0.05 ? '#F2D88A' : 'none'}
                      fillOpacity={arrival.doorOpen > 0.05 ? '0.55' : '0'}
                      stroke="#14212C"
                      strokeWidth="2"
                    />

                    {/* Swinging front door leaf */}
                    <g
                      transform={`translate(892, 0) scale(${(1 - arrival.doorOpen * 0.85).toFixed(3)}, 1) translate(-892, 0)`}
                    >
                      <path
                        d="M 868 96 V 62 C 868 58 871 55 875 55 H 885 C 889 55 892 58 892 62 V 96 Z"
                        fill="#FFFFFF"
                        stroke="#14212C"
                        strokeWidth="2"
                      />
                      <circle cx="873" cy="77" r="1.7" fill="#14212C" />
                    </g>

                    {/* Window glowing warm gold once parcel is taken inside */}
                    <rect
                      x="907"
                      y="58"
                      width="28"
                      height="21"
                      rx="2"
                      fill={arrival.safelyHome ? '#F2D88A' : 'none'}
                      fillOpacity={arrival.safelyHome ? '0.65' : '0'}
                      stroke="#14212C"
                      strokeWidth="2"
                    />
                    <line x1="921" y1="58" x2="921" y2="79" stroke="#14212C" strokeWidth="1.6" />
                    <line x1="907" y1="68.5" x2="935" y2="68.5" stroke="#14212C" strokeWidth="1.6" />

                    <g opacity={arrival.safelyHome ? '1' : '0'}>
                      <circle cx="848" cy="24" r="11" fill="#14212C" />
                      <path
                        d="M 843.5 24.4 L 846.8 27.6 L 853 20.8"
                        stroke="#F2D88A"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </g>
                  </g>
                )}

                {/* ── STEP 04 PERSON: Walks out -> Lifts sealed TO Box -> Carries it home ── */}
                {arrival.personOpacity > 0.01 && (
                  <g clipPath="url(#og-story-door-clip)">
                    <g
                      opacity={arrival.personOpacity.toFixed(3)}
                      transform={`translate(${arrival.personX.toFixed(1)}, ${arrival.walkBob.toFixed(1)}) scale(${arrival.facingRight ? -1 : 1}, 1)`}
                    >
                      <path
                        d={`M -3 78 L ${(-4 - arrival.stride).toFixed(1)} 95.5 M 3 78 L ${(4 + arrival.stride).toFixed(1)} 95.5`}
                        stroke="#14212C"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                      />
                      <g transform={`rotate(${arrival.bendDeg.toFixed(1)}, 0, 78)`}>
                        <path
                          d={
                            arrival.holdingBox
                              ? 'M -3 64 C -10 67 -16 69 -21 68'
                              : arrival.bendDeg < -2
                                ? 'M -3 64 C -12 69 -19 75 -23 80'
                                : `M 5 64 L ${(6.5 - arrival.stride * 0.7).toFixed(1)} 75`
                          }
                          stroke="#14212C"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                        />
                        <path
                          d="M -7 65 C -7 60.5 -4 58 0 58 C 4 58 7 60.5 7 65 L 5.8 78.5 H -5.8 Z"
                          fill="#FAF7F1"
                          stroke="#14212C"
                          strokeWidth="2.2"
                          strokeLinejoin="round"
                        />
                        <circle cx="0" cy="49.5" r="6.2" fill="#FFFFFF" stroke="#14212C" strokeWidth="2.2" />
                        <path
                          d="M -5.8 48.8 C -5 43.2 1.6 42 5.6 45.8"
                          stroke="#14212C"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                        />
                        <path
                          d={
                            arrival.holdingBox
                              ? 'M -5 64 C -11 69 -17 71.5 -23 70.5'
                              : arrival.bendDeg < -2
                                ? 'M -5 64 C -13 71 -20 77 -25 82'
                                : `M -5 64 L ${(-6.5 + arrival.stride * 0.7).toFixed(1)} 75`
                          }
                          stroke="#14212C"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                        />
                      </g>
                    </g>
                  </g>
                )}

                {/* ── STEP 03 -> 04 FRONT LAYER: TO Box Front Body + Smoothly Closing Flaps + Drawing Gold Tape ── */}
                {boxOpacity > 0.01 && (
                  <g
                    opacity={boxOpacity.toFixed(3)}
                    transform={`translate(${boxX.toFixed(1)}, ${boxY.toFixed(1)}) rotate(${boxTilt.toFixed(1)}) scale(${boxScale.toFixed(3)})`}
                  >
                    {/* Left & right flaps smoothly rotate from open (-48/+48 deg) to flat closed (0 deg) */}
                    {flapCloseU < 0.99 && (
                    <g opacity={(1 - clamp01((flapCloseU - 0.3) / 0.6)).toFixed(3)}>
                      <path
                        d="M -27 -38 L -37 -49 L -11 -51 L -2 -38"
                        fill="#FFFFFF"
                        stroke="#14212C"
                        strokeWidth="2.2"
                        strokeLinejoin="round"
                        transform={`rotate(${(flapCloseU * 42).toFixed(1)}, -27, -38)`}
                      />
                      <path
                        d="M 27 -38 L 37 -49 L 11 -51 L 2 -38"
                        fill="#FFFFFF"
                        stroke="#14212C"
                        strokeWidth="2.2"
                        strokeLinejoin="round"
                        transform={`rotate(${(-flapCloseU * 42).toFixed(1)}, 27, -38)`}
                      />
                    </g>
                    )}

                    {/* Closed sealed beveled lid fading in cleanly as flaps meet */}
                    {flapCloseU > 0.15 && (
                      <g opacity={clamp01((flapCloseU - 0.15) / 0.85).toFixed(3)}>
                        <path
                          d="M -27 -38 L -21 -46 H 21 L 27 -38 Z"
                          fill="#FAF7F1"
                          stroke="#14212C"
                          strokeWidth="2.2"
                          strokeLinejoin="round"
                        />
                        <line x1="0" y1="-46" x2="0" y2="-38" stroke="#14212C" strokeWidth="1.2" strokeOpacity="0.45" />
                      </g>
                    )}

                    {/* Box front face (covers pouch cleanly as pouch drops inside!) */}
                    <rect
                      x="-27"
                      y="-38"
                      width="54"
                      height="38"
                      rx="3"
                      fill="#FFFFFF"
                      stroke="#14212C"
                      strokeWidth="2.4"
                    />

                    {/* Gold packing tape smoothly drawing across top & front lip once lid closes */}
                    {tapeDrawU > 0.01 && (
                      <rect
                        x="-5.5"
                        y="-46"
                        width="11"
                        height={(17 * tapeDrawU).toFixed(2)}
                        rx="1"
                        fill="#C9A455"
                        stroke="#14212C"
                        strokeWidth="0.9"
                      />
                    )}

                    {/* Signature TO brand mark */}
                    <rect x="-14" y="-24" width="28" height="15" rx="2" fill="#14212C" />
                    <text
                      x="0"
                      y="-13"
                      textAnchor="middle"
                      fill="#F2D88A"
                      fontSize="11"
                      fontWeight="700"
                      letterSpacing="1.2"
                      fontFamily="var(--display, sans-serif)"
                    >
                      TO
                    </text>
                  </g>
                )}
              </svg>
              </div>

              {/* ── Tappable Bottom Step Index Bar ── */}
              <ol className="og-axis-bar" aria-label="Order steps">
                {HOW_TO_ORDER_CARDS.map((card, i) => {
                  const isCurrent = i === activeStep;
                  const isReached = i <= activeStep;
                  return (
                    <li key={card.id} className="og-axis-item">
                      <button
                        type="button"
                        className={`og-axis-btn${isReached ? ' is-reached' : ''}${isCurrent ? ' is-current' : ''}`}
                        aria-current={isCurrent ? 'step' : undefined}
                        onClick={() => jumpToStep(i)}
                      >
                        <span className="og-axis-num">0{card.index}</span>
                        <span className="og-axis-label">{card.tag}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
