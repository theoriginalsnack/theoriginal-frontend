import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import '../styles/to-coins-section.css';

/**
 * Editable content config for the TO Coins section.
 * Toggle `comingSoon.enabled` to show a small outlined pill next to the eyebrow.
 * Swap the center monogram by replacing `public/brand/to-monogram.svg` (or update `monogramSrc`).
 */
// eslint-disable-next-line react-refresh/only-export-components -- editable config co-located at top of component
export const COINS = {
  eyebrow: 'TO COINS',
  title: 'Eat. Earn. Repeat.',
  body: 'Every order earns you TO Coins. 1 coin is worth ₹1 on your next order.',
  note: 'Final rules shown at launch.',
  button: { label: 'See how TO Coins work', href: '/to-coins' },
  frontRim: 'TO COINS',
  backCenter: '₹1',
  backSub: 'PER COIN',
  monogramSrc: '/brand/to-monogram.svg',
  comingSoon: { enabled: false, label: 'Launching soon' },
} as const;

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

/** Exact solver for cubic-bezier(0.22, 1, 0.36, 1) so JS motion matches CSS easing. */
function easeSoft(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  if (c === 0 || c === 1) return c;
  const p1x = 0.22;
  const p1y = 1.0;
  const p2x = 0.36;
  const p2y = 1.0;
  const sx = (t: number) => ((1 - 3 * p2x + 3 * p1x) * t * t * t) + ((3 * p2x - 6 * p1x) * t * t) + (3 * p1x * t);
  const dx = (t: number) => (3 * (1 - 3 * p2x + 3 * p1x) * t * t) + (2 * (3 * p2x - 6 * p1x) * t) + (3 * p1x);
  const sy = (t: number) => ((1 - 3 * p2y + 3 * p1y) * t * t * t) + ((3 * p2y - 6 * p1y) * t * t) + (3 * p1y * t);

  let t = c;
  for (let i = 0; i < 6; i++) {
    const deriv = dx(t);
    if (Math.abs(deriv) < 1e-6) break;
    t = Math.max(0, Math.min(1, t - (sx(t) - c) / deriv));
  }
  return sy(t);
}

/**
 * C1-continuous roll easing: constant velocity for the first 75% of the roll,
 * then smooth deceleration over the final 25% to rest.
 */
function rollProgress(u: number): number {
  const c = Math.max(0, Math.min(1, u));
  if (c <= 0.75) return (8 / 7) * c;
  const s = (c - 0.75) / 0.25;
  return (6 / 7) + (1 / 7) * (2 * s - s * s);
}

type CoinPhase = 'parked' | 'rolling' | 'spinning' | 'settling' | 'settled';

export default function ToCoinsSection() {
  const rimId = useId();
  const topArcId = `${rimId}-top`;
  const bottomArcId = `${rimId}-bot`;

  const [reducedMotion, setReducedMotion] = useState<boolean>(getReducedMotion);
  const [lowEnd] = useState<boolean>(getIsLowEnd);
  const [logoFailed, setLogoFailed] = useState<boolean>(false);

  const [phase, setPhase] = useState<CoinPhase>(() => (getReducedMotion() ? 'settled' : 'parked'));
  const [textRevealed, setTextRevealed] = useState<boolean>(() => getReducedMotion());
  const [inViewport, setInViewport] = useState<boolean>(false);
  const [tabHidden, setTabHidden] = useState<boolean>(
    () => (typeof document !== 'undefined' ? document.hidden : false),
  );
  const [glintKey, setGlintKey] = useState<number>(0);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const copyRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const moverRef = useRef<HTMLDivElement | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLSpanElement | null>(null);

  const hasTriggeredRef = useRef<boolean>(getReducedMotion());
  const replayRunningRef = useRef<boolean>(false);
  const introRafRef = useRef<number>(0);
  const replayRafRef = useRef<number>(0);

  // Edge thickness layers: 12 on standard devices, 6 on low-end / Save-Data devices
  const edgeLayers = useMemo(() => {
    const count = lowEnd ? 6 : 12;
    return Array.from({ length: count }, (_, idx) => {
      const ratio = count > 1 ? idx / (count - 1) - 0.5 : 0; // -0.5 .. +0.5
      return { idx, ratio };
    });
  }, [lowEnd]);

  // Compute stage-relative coordinates cleanly from current measured box (percentage-based layout)
  const getGeometry = useCallback(() => {
    const stage = stageRef.current;
    const mover = moverRef.current;
    const stageW = stage?.clientWidth || 1000;
    const stageH = stage?.clientHeight || 320;
    const coinD = mover?.offsetWidth || Math.max(96, Math.min(220, stageW * 0.22));
    const radius = coinD / 2;
    const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 1024;

    // Settle x in percentage of stage: right column on desktop (~79%), right third on mobile (~74%)
    const settleX = stageW * (isDesktop ? 0.79 : 0.74);
    // Start cleanly off the left edge of the full-bleed floor track
    const startX = -radius - Math.max(48, stageW * 0.14);
    // Floor line sits at 92% height on desktop (below text) and 85% on mobile
    const floorY = stageH * (isDesktop ? 0.92 : 0.85);
    // Coin center rests right on top of the floor while rolling
    const rollCenterY = floorY - radius;
    // Settle hover center: vertically centered in right column on desktop, gently lifted on mobile
    const settleCenterY = isDesktop ? stageH * 0.48 : Math.max(radius + 14, floorY - radius - 22);

    return { stageW, stageH, coinD, radius, startX, settleX, floorY, rollCenterY, settleCenterY };
  }, []);

  const applyCoinPose = useCallback(
    (
      x: number,
      y: number,
      rotZ: number,
      rotY: number,
      rotX: number,
      shadowScaleX: number,
      shadowOpacity: number,
      floorY: number,
      radius: number,
    ) => {
      const mover = moverRef.current;
      const body = bodyRef.current;
      const shadow = shadowRef.current;
      if (mover) {
        mover.style.transform = `translate3d(${(x - radius).toFixed(2)}px, ${(y - radius).toFixed(2)}px, 0)`;
      }
      if (body) {
        body.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg)`;
      }
      if (shadow) {
        shadow.style.transform = `translate3d(${x.toFixed(2)}px, ${floorY.toFixed(2)}px, 0) translate(-50%, -50%) scaleX(${shadowScaleX.toFixed(3)})`;
        shadow.style.opacity = shadowOpacity.toFixed(3);
      }
    },
    [],
  );

  // Drag the text block horizontally in lockstep right behind the rolling coin (transform + opacity only)
  const applyCopyDrag = useCallback((dragProgress: number) => {
    const copy = copyRef.current;
    if (!copy) return;
    const p = Math.max(0, Math.min(1, dragProgress));
    if (p >= 0.999) {
      copy.style.transform = 'translate3d(0px, 0px, 0)';
      copy.style.opacity = '1';
      return;
    }
    const travelDist = Math.max(260, copy.offsetWidth + 48);
    if (p <= 0.001) {
      copy.style.transform = `translate3d(${(-travelDist).toFixed(2)}px, 0px, 0)`;
      copy.style.opacity = '0';
      return;
    }
    const eased = rollProgress(p);
    const tx = -travelDist * (1 - eased);
    const op = Math.min(1, p * 4.5);
    copy.style.transform = `translate3d(${tx.toFixed(2)}px, 0px, 0)`;
    copy.style.opacity = op.toFixed(3);
  }, []);

  // Snap to clean settled pose (used on reduced motion, completion, and resize once settled)
  const placeSettled = useCallback(() => {
    const g = getGeometry();
    applyCoinPose(g.settleX, g.settleCenterY, 0, 0, 0, 0.86, 0.22, g.floorY, g.radius);
    applyCopyDrag(1);
  }, [applyCoinPose, applyCopyDrag, getGeometry]);

  // Snap to parked offscreen-left pose before intersection triggers
  const placeParked = useCallback(() => {
    const g = getGeometry();
    applyCoinPose(g.startX, g.rollCenterY, 0, 0, 0, 0.9, 0, g.floorY, g.radius);
    applyCopyDrag(0);
  }, [applyCoinPose, applyCopyDrag, getGeometry]);

  // Keep live prefers-reduced-motion preference synced
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => {
      setReducedMotion(e.matches);
      if (e.matches) {
        window.cancelAnimationFrame(introRafRef.current);
        window.cancelAnimationFrame(replayRafRef.current);
        replayRunningRef.current = false;
        hasTriggeredRef.current = true;
        setIsAnimating(false);
        setPhase('settled');
        setTextRevealed(true);
        placeSettled();
      }
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [placeSettled]);

  // Track tab visibility so animations & idle shimmer pause when hidden
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // Cleanup any running rAF loops on unmount
  useEffect(() => {
    return () => {
      if (typeof window === 'undefined') return;
      window.cancelAnimationFrame(introRafRef.current);
      window.cancelAnimationFrame(replayRafRef.current);
    };
  }, []);

  // Place coin initially & keep settled/parked position crisp on resize without restarting
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (reducedMotion || phase === 'settled') {
      placeSettled();
    } else if (phase === 'parked') {
      placeParked();
    }

    const stage = stageRef.current;
    if (!stage) return;
    const onResize = () => {
      if (reducedMotion || phase === 'settled') {
        placeSettled();
      } else if (phase === 'parked') {
        placeParked();
      }
    };

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(onResize);
      ro.observe(stage);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [phase, placeParked, placeSettled, reducedMotion]);

  // Entrance timeline: runs whenever the section enters the viewport (resets cleanly when scrolled off-screen).
  const runEntranceTimeline = useCallback(() => {
    if (typeof window === 'undefined') return;
    window.cancelAnimationFrame(introRafRef.current);
    window.cancelAnimationFrame(replayRafRef.current);
    replayRunningRef.current = false;

    const rollEnd = lowEnd ? 1750 : 2600;
    const spinEnd = lowEnd ? 2400 : 3600;
    const settleEnd = lowEnd ? 2800 : 4200;

    let elapsed = 0;
    let lastTs: number | null = null;
    let triggeredSpin = false;
    let triggeredSettle = false;

    setIsAnimating(true);
    setPhase('rolling');

    const tick = (ts: number) => {
      if (typeof document !== 'undefined' && document.hidden) {
        lastTs = null;
        introRafRef.current = window.requestAnimationFrame(tick);
        return;
      }
      if (lastTs !== null) {
        elapsed += Math.min(48, ts - lastTs);
      }
      lastTs = ts;

      const g = getGeometry();
      const totalDist = g.settleX - g.startX;
      const finalRollDeg = (totalDist / Math.max(1, g.radius)) * (180 / Math.PI);
      const uprightRollDeg = Math.round(finalRollDeg / 360) * 360;

      if (elapsed <= rollEnd) {
        // Phase 1: Roll from left edge to settle column, angle = distance / radius,
        // dragging the text block smoothly out from behind the coin as it rolls across!
        const u = elapsed / rollEnd;
        const pos = rollProgress(u);
        const x = g.startX + pos * totalDist;
        const dist = x - g.startX;
        const angleRad = dist / Math.max(1, g.radius);
        const rotZ = angleRad * (180 / Math.PI);
        const slowFactor = u > 0.75 ? 1 - (u - 0.75) / 0.25 : 1;
        const bobY = -Math.abs(Math.sin(angleRad * 2)) * 1.8 * slowFactor;
        const shadowOpacity = x < -g.radius * 0.3 ? 0 : 0.24;
        const shadowScaleX = 0.96 + 0.14 * slowFactor;

        applyCoinPose(x, g.rollCenterY + bobY, rotZ, 0, 0, shadowScaleX, shadowOpacity, g.floorY, g.radius);

        // Compute horizontal drag progress so the text block enters from the left right behind the rolling coin
        const copyEl = copyRef.current;
        const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 1024;
        let dragU = pos;
        if (copyEl) {
          const copyW = Math.max(1, copyEl.offsetWidth);
          if (isDesktop) {
            // Keep the text's right edge trailing ~10px behind the coin's back rim (x - radius),
            // then softly brake into 0px as the coin clears into the right column.
            const coinBackX = x - g.radius;
            dragU = Math.max(0, Math.min(1, coinBackX / (copyW + 56)));
          } else {
            // Mobile: glide text block in from the left in lockstep with the coin's roll to settleX
            dragU = Math.max(0, Math.min(1, (x - g.startX) / Math.max(1, g.settleX - g.startX)));
          }
        }
        applyCopyDrag(dragU);
        if (dragU >= 0.999) {
          setTextRevealed(true);
        }
      } else if (elapsed <= spinEnd) {
        // Phase 2: Rise out of roll + decelerating 3-turn rotateY spin + damped 4deg wobble
        if (!triggeredSpin) {
          triggeredSpin = true;
          setPhase('spinning');
          applyCopyDrag(1);
          setTextRevealed(true);
        }
        const v = (elapsed - rollEnd) / (spinEnd - rollEnd);
        const e = easeSoft(v);
        const y = g.rollCenterY + (g.settleCenterY - g.rollCenterY) * e;
        const rotY = 1080 * e; // 3 full turns -> 1080deg ≡ 0deg (front face forward)
        const baseRotZ = finalRollDeg + (uprightRollDeg - finalRollDeg) * e;

        // One-time damped 4° wobble before settling (skipped on low-end devices)
        const wobbleAmp = lowEnd ? 0 : Math.sin(v * Math.PI * 2.5) * Math.exp(-3.4 * v) * 4;
        const rotX = wobbleAmp;
        const rotZ = baseRotZ + wobbleAmp * 0.85;

        // Shadow stretches/fades as coin lifts, then tightens cleanly as it settles
        const liftFactor = Math.sin(v * Math.PI);
        const shadowScaleX = 0.86 + 0.18 * (1 - e) - 0.12 * liftFactor;
        const shadowOpacity = 0.22 - 0.07 * liftFactor;

        applyCoinPose(g.settleX, y, rotZ, rotY, rotX, shadowScaleX, shadowOpacity, g.floorY, g.radius);
      } else if (elapsed <= settleEnd) {
        // Phase 3: Settle -> single glint sweep across the settled coin face
        if (!triggeredSettle) {
          triggeredSettle = true;
          setPhase('settling');
          setTextRevealed(true);
          setGlintKey((k) => k + 1);
          applyCoinPose(g.settleX, g.settleCenterY, 0, 0, 0, 0.86, 0.22, g.floorY, g.radius);
        }
      } else {
        applyCoinPose(g.settleX, g.settleCenterY, 0, 0, 0, 0.86, 0.22, g.floorY, g.radius);
        setPhase('settled');
        setTextRevealed(true);
        setIsAnimating(false);
        return;
      }

      introRafRef.current = window.requestAnimationFrame(tick);
    };

    introRafRef.current = window.requestAnimationFrame(tick);
  }, [applyCoinPose, applyCopyDrag, getGeometry, lowEnd]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return;
    const node = sectionRef.current;
    if (!node) return;

    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setInViewport(entry.isIntersecting);
          if (entry.isIntersecting && entry.intersectionRatio >= 0.35) {
            if (!hasTriggeredRef.current && !reducedMotion) {
              hasTriggeredRef.current = true;
              runEntranceTimeline();
            }
          } else if (!entry.isIntersecting) {
            if (hasTriggeredRef.current && !reducedMotion) {
              window.cancelAnimationFrame(introRafRef.current);
              window.cancelAnimationFrame(replayRafRef.current);
              replayRunningRef.current = false;
              hasTriggeredRef.current = false;
              setIsAnimating(false);
              setPhase('parked');
              setTextRevealed(false);
              placeParked();
            }
          }
        }
      },
      { threshold: [0, 0.35] },
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [placeParked, reducedMotion, runEntranceTimeline]);

  // Click / Tap / Enter / Space on coin: 1.4s full rotateY spin + glint (or 200ms glint on reduced motion)
  const handleCoinSpin = useCallback(() => {
    if (typeof window === 'undefined') return;

    // Ensure text is fully revealed if user triggers coin spin before initial roll finishes
    if (!hasTriggeredRef.current) {
      hasTriggeredRef.current = true;
    }
    applyCopyDrag(1);
    if (!textRevealed) {
      setTextRevealed(true);
    }

    if (reducedMotion) {
      setPhase('settled');
      placeSettled();
      setGlintKey((k) => k + 1);
      return;
    }

    if (replayRunningRef.current) return;

    // Cancel any ongoing entrance roll and spin cleanly in place at the settled position
    window.cancelAnimationFrame(introRafRef.current);
    replayRunningRef.current = true;
    setIsAnimating(true);
    setPhase('settled');

    const spinMs = 1400;
    let elapsed = 0;
    let lastTs: number | null = null;
    let firedGlint = false;

    const tick = (ts: number) => {
      if (typeof document !== 'undefined' && document.hidden) {
        lastTs = null;
        replayRafRef.current = window.requestAnimationFrame(tick);
        return;
      }
      if (lastTs !== null) {
        elapsed += Math.min(48, ts - lastTs);
      }
      lastTs = ts;

      const u = Math.min(1, elapsed / spinMs);
      const e = easeSoft(u);
      const g = getGeometry();
      const rotY = 360 * e;
      const liftY = -Math.sin(u * Math.PI) * 10;
      const shadowScaleX = 0.86 - Math.sin(u * Math.PI) * 0.14;
      const shadowOpacity = 0.22 - Math.sin(u * Math.PI) * 0.06;

      applyCoinPose(g.settleX, g.settleCenterY + liftY, 0, rotY, 0, shadowScaleX, shadowOpacity, g.floorY, g.radius);

      if (!firedGlint && u >= 0.65) {
        firedGlint = true;
        setGlintKey((k) => k + 1);
      }

      if (u >= 1) {
        applyCoinPose(g.settleX, g.settleCenterY, 0, 0, 0, 0.86, 0.22, g.floorY, g.radius);
        replayRunningRef.current = false;
        setIsAnimating(false);
        return;
      }
      replayRafRef.current = window.requestAnimationFrame(tick);
    };

    replayRafRef.current = window.requestAnimationFrame(tick);
  }, [applyCoinPose, applyCopyDrag, getGeometry, placeSettled, reducedMotion, textRevealed]);

  const shimmerActive = phase === 'settled' && !isAnimating && !reducedMotion && inViewport && !tabHidden;
  const isHashHref = COINS.button.href.startsWith('#');

  return (
    <section
      ref={sectionRef}
      id="to-coins"
      className={`tc-section${textRevealed ? ' is-revealed' : ''}${isAnimating ? ' is-animating' : ''}`}
      data-coin-phase={phase}
      aria-labelledby="tc-heading"
    >
      <div className="tc-wrap">
        <div className="tc-layout">
          {/* Left column on desktop, top block on mobile/tablet — dragged in right behind the rolling coin */}
          <div ref={copyRef} className="tc-copy">
            <div className="tc-eyebrow-row">
              <p className="cp-eyebrow tc-eyebrow">{COINS.eyebrow}</p>
              {COINS.comingSoon.enabled && (
                <span className="tc-soon-pill">{COINS.comingSoon.label}</span>
              )}
            </div>

            <h2 id="tc-heading" className="cp-h2 tc-title">
              {COINS.title}
            </h2>

            <p className="cp-lead tc-body">{COINS.body}</p>

            <p className="cp-small tc-note">{COINS.note}</p>

            <div className="cp-actions tc-actions">
              {isHashHref ? (
                <a href={COINS.button.href} className="cp-btn cp-btn-ghost tc-cta">
                  {COINS.button.label}
                </a>
              ) : (
                <Link to={COINS.button.href} className="cp-btn cp-btn-ghost tc-cta">
                  {COINS.button.label}
                </Link>
              )}
            </div>
          </div>

          {/* Right reserved visual space on desktop / full-width stage below text on mobile */}
          <div ref={stageRef} className="tc-stage">
            {/* Continuous 1px gold floor line (40% opacity) spanning full section width */}
            <span className="tc-floor-line" aria-hidden="true" />

            {/* Soft navy contact shadow on the floor line beneath the coin */}
            <span ref={shadowRef} className="tc-shadow" aria-hidden="true" />

            {/* Moving coin wrapper (position driven in JS; real <button> control) */}
            <div ref={moverRef} className="tc-coin-mover">
              <button
                type="button"
                className={`tc-coin-btn${shimmerActive ? ' is-shimmering' : ''}`}
                aria-label="Spin the TO Coin"
                onClick={handleCoinSpin}
              >
                <span ref={bodyRef} className="tc-coin-body" aria-hidden="true">
                  {/* Stacked metallic gold edge thickness layers */}
                  {edgeLayers.map((layer) => (
                    <span
                      key={layer.idx}
                      className="tc-coin-edge"
                      style={{ ['--tc-z' as string]: layer.ratio }}
                    />
                  ))}

                  {/* FRONT FACE: milled rim + curved "TO COINS" rim text + official TO monogram */}
                  <span className="tc-coin-face tc-coin-face-front">
                    <span className="tc-coin-milling" />
                    <span className="tc-coin-inner-ring" />

                    <svg className="tc-rim-svg" viewBox="0 0 200 200" aria-hidden="true">
                      <defs>
                        {/* Top arc (baseline r=68 -> letters occupy r=68..81, dead center in rim band) */}
                        <path id={topArcId} d="M 32,100 A 68,68 0 0,1 168,100" />
                        {/* Bottom arc (baseline r=81 -> letters occupy r=68..81, radially symmetric with top) */}
                        <path id={bottomArcId} d="M 19,100 A 81,81 0 0,0 181,100" />
                      </defs>

                      {/* Side accent dots at 9 o'clock & 3 o'clock */}
                      <circle cx="25" cy="100" r="2.2" className="tc-rim-dot" />
                      <circle cx="175" cy="100" r="2.2" className="tc-rim-dot" />

                      <text className="tc-rim-text">
                        <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
                          {COINS.frontRim}
                        </textPath>
                      </text>
                      <text className="tc-rim-text tc-rim-text-bottom">
                        <textPath href={`#${bottomArcId}`} startOffset="50%" textAnchor="middle">
                          {COINS.frontRim}
                        </textPath>
                      </text>
                    </svg>

                    <span className="tc-center-medallion">
                      {!logoFailed && (
                        <img
                          src={COINS.monogramSrc}
                          alt=""
                          width={88}
                          height={48}
                          decoding="async"
                          className="tc-monogram-img"
                          onError={() => setLogoFailed(true)}
                        />
                      )}
                    </span>

                    {/* Clipped glint sweep + subtle idle shimmer */}
                    {glintKey > 0 && (
                      <span
                        key={glintKey}
                        className={`tc-coin-glint${reducedMotion ? ' is-reduced' : ''}`}
                      />
                    )}
                    <span className="tc-coin-shimmer" />
                  </span>

                  {/* BACK FACE: matching milled rim + "₹1" / "PER COIN" */}
                  <span className="tc-coin-face tc-coin-face-back">
                    <span className="tc-coin-milling" />
                    <span className="tc-coin-inner-ring" />
                    <span className="tc-back-content">
                      <span className="tc-back-value">{COINS.backCenter}</span>
                      <span className="tc-back-sub">{COINS.backSub}</span>
                    </span>
                  </span>
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
