import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  note: 'Sign in to collect them. They arrive when your order is delivered.',
  button: { label: 'See how TO Coins work', href: '/to-coins' },
  jarLabel: 'TO Coins',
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
  const sx = (t: number) =>
    (1 - 3 * p2x + 3 * p1x) * t * t * t + (3 * p2x - 6 * p1x) * t * t + 3 * p1x * t;
  const dx = (t: number) =>
    3 * (1 - 3 * p2x + 3 * p1x) * t * t + 2 * (3 * p2x - 6 * p1x) * t + 3 * p1x;
  const sy = (t: number) =>
    (1 - 3 * p2y + 3 * p1y) * t * t * t + (3 * p2y - 6 * p1y) * t * t + 3 * p1y * t;

  let t = c;
  for (let i = 0; i < 6; i++) {
    const deriv = dx(t);
    if (Math.abs(deriv) < 1e-6) break;
    t = Math.max(0, Math.min(1, t - (sx(t) - c) / deriv));
  }
  return sy(t);
}

/** C1-continuous roll easing: steady roll speed, then soft ease-out over the last 25%. */
function rollProgress(u: number): number {
  const c = Math.max(0, Math.min(1, u));
  if (c <= 0.75) return (8 / 7) * c;
  const s = (c - 0.75) / 0.25;
  return 6 / 7 + (1 / 7) * (2 * s - s * s);
}

const easeOutQuad = (u: number) => 1 - (1 - u) * (1 - u);
const easeInOutSine = (u: number) => 0.5 - Math.cos(Math.PI * u) / 2;

/** Ribs of the lid, closer together towards the sides because the lid is round. */
const LID_RIBS = Array.from({ length: 23 }, (_, i) => 60 + 58 * Math.sin(((i - 11) / 12) * (Math.PI / 2)));
/** Height of the lid's curved edge at x. */
const lidCurve = (x: number) => 8 * Math.sqrt(Math.max(0, 1 - ((x - 60) / 58) ** 2));

interface FlyingCoinSpec {
  id: number;
  mark: 'TO' | '₹1';
  delayMs: number;
  /** Final resting slot inside the jar as fractions of jar interior width/height. */
  slotXFrac: number; // -0.32 .. +0.32 of jarW from jarCenterX
  slotYFrac: number; // 0.14 .. 0.44 up from jar bottom
  restRotDeg: number;
  arcExtraPx: number;
}

const STANDARD_COINS: readonly FlyingCoinSpec[] = [
  { id: 0, mark: 'TO', delayMs: 0, slotXFrac: -0.22, slotYFrac: 0.27, restRotDeg: -14, arcExtraPx: 38 },
  { id: 1, mark: '₹1', delayMs: 170, slotXFrac: 0.21, slotYFrac: 0.28, restRotDeg: 18, arcExtraPx: 48 },
  { id: 2, mark: 'TO', delayMs: 340, slotXFrac: -0.01, slotYFrac: 0.34, restRotDeg: -6, arcExtraPx: 54 },
  { id: 3, mark: '₹1', delayMs: 510, slotXFrac: -0.17, slotYFrac: 0.42, restRotDeg: 12, arcExtraPx: 46 },
  { id: 4, mark: 'TO', delayMs: 680, slotXFrac: 0.16, slotYFrac: 0.43, restRotDeg: -11, arcExtraPx: 58 },
];

const LOW_END_COINS: readonly FlyingCoinSpec[] = [
  { id: 0, mark: 'TO', delayMs: 0, slotXFrac: -0.20, slotYFrac: 0.29, restRotDeg: -12, arcExtraPx: 36 },
  { id: 1, mark: '₹1', delayMs: 180, slotXFrac: 0.19, slotYFrac: 0.31, restRotDeg: 14, arcExtraPx: 46 },
  { id: 2, mark: 'TO', delayMs: 360, slotXFrac: 0.0, slotYFrac: 0.41, restRotDeg: -6, arcExtraPx: 50 },
];

/** Coins already sitting at the bottom of the jar when it slides in from the right. */
const BASE_JAR_COINS = [
  { id: 'b1', mark: 'TO' as const, leftPct: 16, bottomPct: 6, rot: -16 },
  { id: 'b2', mark: '₹1' as const, leftPct: 40, bottomPct: 5, rot: 10 },
  { id: 'b3', mark: 'TO' as const, leftPct: 63, bottomPct: 6, rot: -8 },
  { id: 'b4', mark: '₹1' as const, leftPct: 27, bottomPct: 17, rot: 14 },
  { id: 'b5', mark: 'TO' as const, leftPct: 53, bottomPct: 16, rot: -12 },
];

type SectionPhase = 'parked' | 'playing' | 'settled';

export default function ToCoinsSection() {
  const [reducedMotion, setReducedMotion] = useState<boolean>(getReducedMotion);
  const [lowEnd] = useState<boolean>(getIsLowEnd);
  const [logoFailed, setLogoFailed] = useState<boolean>(false);

  const [phase, setPhase] = useState<SectionPhase>(() => (getReducedMotion() ? 'settled' : 'parked'));
  const [isAnimating, setIsAnimating] = useState<boolean>(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const copyRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const jarBackRef = useRef<HTMLDivElement | null>(null);
  const jarFrontRef = useRef<HTMLButtonElement | null>(null);
  const jarShadowRef = useRef<HTMLSpanElement | null>(null);
  const coinRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const coinInnerRefs = useRef<Array<HTMLSpanElement | null>>([]);

  const hasTriggeredRef = useRef<boolean>(getReducedMotion());
  const replayRunningRef = useRef<boolean>(false);
  const rafIdsRef = useRef<{ intro: number; replay: number }>({ intro: 0, replay: 0 });

  const coins = useMemo(() => (lowEnd ? LOW_END_COINS : STANDARD_COINS), [lowEnd]);

  const getGeometry = useCallback(() => {
    const stage = stageRef.current;
    const stageW = stage?.clientWidth || 1000;
    const stageH = stage?.clientHeight || 320;
    const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 1024;

    const jarW = jarBackRef.current?.offsetWidth || (isDesktop ? 156 : 118);
    const jarH = jarBackRef.current?.offsetHeight || Math.round(jarW * 1.24);
    const coinD = coinRefs.current[0]?.offsetWidth || (isDesktop ? 38 : 30);
    const radius = coinD / 2;

    const floorY = stageH * (isDesktop ? 0.91 : 0.88);
    const jarCenterX = stageW * (isDesktop ? 0.78 : 0.73);
    const jarLeft = jarCenterX - jarW / 2;
    const jarBottomY = floorY;
    const jarTopY = jarBottomY - jarH;
    const jarMouthY = jarTopY + jarH * 0.14;
    const jarOffscreenDx = Math.max(180, stageW - jarLeft + 48);

    const startX = -radius - Math.max(40, stageW * 0.10);
    const launchX = Math.max(radius + 18, jarLeft - coinD * 1.15);

    return {
      stageW,
      stageH,
      isDesktop,
      jarW,
      jarH,
      coinD,
      radius,
      floorY,
      jarCenterX,
      jarLeft,
      jarBottomY,
      jarTopY,
      jarMouthY,
      jarOffscreenDx,
      startX,
      launchX,
    };
  }, []);

  // Drag the editorial text block in from the left right behind the lead rolling coin
  const applyCopyDrag = useCallback((dragProgress: number) => {
    const copy = copyRef.current;
    if (!copy) return;
    const p = Math.max(0, Math.min(1, dragProgress));
    if (p >= 0.999) {
      copy.style.transform = 'translate3d(0px, 0px, 0)';
      copy.style.opacity = '1';
      return;
    }
    const travelDist = Math.max(240, copy.offsetWidth + 48);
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

  // Position both synchronized jar layers (back interior + front glass/label) & floor shadow
  const applyJarPose = useCallback((dx: number, opacity: number) => {
    const tf = `translate3d(${dx.toFixed(2)}px, 0px, 0)`;
    const op = opacity.toFixed(3);
    if (jarBackRef.current) {
      jarBackRef.current.style.transform = tf;
      jarBackRef.current.style.opacity = op;
    }
    if (jarFrontRef.current) {
      jarFrontRef.current.style.transform = tf;
      jarFrontRef.current.style.opacity = op;
    }
    if (jarShadowRef.current) {
      jarShadowRef.current.style.transform = `translate3d(${dx.toFixed(2)}px, 0px, 0)`;
      jarShadowRef.current.style.opacity = (opacity * 0.55).toFixed(3);
    }
  }, []);

  // Position one rolling/flying/landed coin cleanly in stage coordinates
  const applyCoinPose = useCallback(
    (
      idx: number,
      cx: number,
      cy: number,
      rotZ: number,
      rotY: number,
      scale: number,
      opacity: number,
      radius: number,
    ) => {
      const outer = coinRefs.current[idx];
      const inner = coinInnerRefs.current[idx];
      if (outer) {
        outer.style.transform = `translate3d(${(cx - radius).toFixed(2)}px, ${(cy - radius).toFixed(2)}px, 0) scale(${scale.toFixed(3)})`;
        outer.style.opacity = opacity.toFixed(3);
      }
      if (inner) {
        inner.style.transform = `rotateY(${rotY.toFixed(1)}deg) rotateZ(${rotZ.toFixed(1)}deg)`;
      }
    },
    [],
  );

  // Snap to settled final state (jar resting on right with all coins neatly inside + text visible)
  const placeSettled = useCallback(() => {
    const g = getGeometry();
    applyJarPose(0, 1);
    applyCopyDrag(1);
    coins.forEach((spec, idx) => {
      const restX = g.jarCenterX + spec.slotXFrac * g.jarW;
      const restY = g.jarBottomY - spec.slotYFrac * g.jarH;
      applyCoinPose(idx, restX, restY, spec.restRotDeg, 0, 0.92, 1, g.radius);
    });
  }, [applyCoinPose, applyCopyDrag, applyJarPose, coins, getGeometry]);

  // Snap to parked pre-entrance state (coins off-left, jar off-right, text tucked off-left)
  const placeParked = useCallback(() => {
    const g = getGeometry();
    applyJarPose(g.jarOffscreenDx, 0);
    applyCopyDrag(0);
    coins.forEach((_, idx) => {
      applyCoinPose(idx, g.startX - idx * g.coinD * 1.3, g.floorY - g.radius, 0, 0, 1, 0, g.radius);
    });
  }, [applyCoinPose, applyCopyDrag, applyJarPose, coins, getGeometry]);

  // Keep live prefers-reduced-motion preference synced
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => {
      setReducedMotion(e.matches);
      if (e.matches) {
        window.cancelAnimationFrame(rafIdsRef.current.intro);
        window.cancelAnimationFrame(rafIdsRef.current.replay);
        replayRunningRef.current = false;
        hasTriggeredRef.current = true;
        setIsAnimating(false);
        setPhase('settled');
        placeSettled();
      }
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [placeSettled]);

  // Cancel all rAF loops on unmount
  useEffect(() => {
    const rafs = rafIdsRef.current;
    return () => {
      if (typeof window === 'undefined') return;
      window.cancelAnimationFrame(rafs.intro);
      window.cancelAnimationFrame(rafs.replay);
    };
  }, []);

  // Keep layout crisp on resize without restarting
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

  // Full entrance sequence:
  // 1) Coins roll from left (dragging text in behind the lead coin)
  // 2) Jar slides in from the right side with base coins already inside & "TO Coins" strip
  // 3) Each rolling coin launches in a smooth arc into the jar mouth and drops inside
  // 4) The lid comes down and closes the jar (CSS, once the phase is 'settled')
  const runSequence = useCallback(
    (skipTextDrag = false) => {
      if (typeof window === 'undefined') return;
      window.cancelAnimationFrame(rafIdsRef.current.intro);
      window.cancelAnimationFrame(rafIdsRef.current.replay);
      replayRunningRef.current = skipTextDrag;

      const rollDur = lowEnd ? 900 : 1250;
      const arcDur = lowEnd ? 560 : 720;
      const dropDur = lowEnd ? 260 : 320;
      const jarStartMs = skipTextDrag ? 0 : lowEnd ? 180 : 280;
      const jarDur = skipTextDrag ? 0 : lowEnd ? 750 : 1050;
      const maxDelay = coins[coins.length - 1]?.delayMs ?? 0;
      const totalDur = maxDelay + rollDur + arcDur + dropDur + 80;

      let elapsed = 0;
      let lastTs: number | null = null;

      setIsAnimating(true);
      setPhase('playing');

      // Measured once: reading the layout on every frame made the motion stutter
      const g = getGeometry();

      const tick = (ts: number) => {
        if (typeof document !== 'undefined' && document.hidden) {
          lastTs = null;
          const id = window.requestAnimationFrame(tick);
          if (skipTextDrag) rafIdsRef.current.replay = id;
          else rafIdsRef.current.intro = id;
          return;
        }
        if (lastTs !== null) {
          elapsed += Math.min(48, ts - lastTs);
        }
        lastTs = ts;

        // Jar slides cleanly from right side onto its floor resting spot
        let jarDx = 0;
        let jarOp = 1;
        if (!skipTextDrag) {
          const ju = Math.max(0, Math.min(1, (elapsed - jarStartMs) / Math.max(1, jarDur)));
          const je = easeSoft(ju);
          jarDx = g.jarOffscreenDx * (1 - je);
          jarOp = Math.min(1, ju * 3.2);
        }

        // Update each coin along Roll -> Arc Fly -> Drop Inside Jar
        coins.forEach((spec, idx) => {
          const localT = elapsed - spec.delayMs;
          const restX = g.jarCenterX + spec.slotXFrac * g.jarW;
          const restY = g.jarBottomY - spec.slotYFrac * g.jarH;

          if (localT <= 0) {
            applyCoinPose(idx, g.startX, g.floorY - g.radius, 0, 0, 1, 0, g.radius);
            return;
          }

          // One unbroken path: roll, hop, fall into the open jar, come to rest. Speeds match where the parts meet.
          const entryX = g.jarCenterX + spec.slotXFrac * g.jarW * 0.52;
          const airDist = entryX - g.launchX;
          const rollDist = g.launchX - g.startX;
          const floorCy = g.floorY - g.radius;
          const rollTurn = (rollDist / Math.max(1, g.radius)) * (180 / Math.PI);
          // Total turning, chosen so the coin stops exactly at its resting angle
          const endTurn = spec.restRotDeg + 360 * Math.ceil((rollTurn + 150 - spec.restRotDeg) / 360);

          if (localT <= rollDur) {
            // Stage A: Roll along the gold floor line, slowing to the speed of the hop
            const u = localT / rollDur;
            const m1 = (airDist / arcDur) * (rollDur / Math.max(1, rollDist));
            const pos = (u * u * u - 2 * u * u + u) * 1.7 + (3 - 2 * u) * u * u + (u - 1) * u * u * m1;
            const x = g.startX + pos * rollDist;
            const op = x < -g.radius * 0.4 ? 0 : 1;

            applyCoinPose(idx, x, floorCy, pos * rollTurn, 0, 1, op, g.radius);

            // Lead coin drags the text block smoothly onto the screen
            if (idx === 0 && !skipTextDrag) {
              const copyEl = copyRef.current;
              let dragU = pos;
              if (copyEl) {
                const copyW = Math.max(1, copyEl.offsetWidth);
                if (g.isDesktop) {
                  dragU = Math.max(0, Math.min(1, (x - g.radius) / (copyW + 24)));
                } else {
                  dragU = Math.max(0, Math.min(1, (x - g.startX) / Math.max(1, g.launchX - g.startX)));
                }
              }
              applyCopyDrag(dragU);
            }
          } else if (localT <= rollDur + arcDur) {
            // Stage B: hop up and over the rim, under steady gravity
            if (idx === 0 && !skipTextDrag) applyCopyDrag(1);

            const t = localT - rollDur;
            const u = t / arcDur;
            const apex = g.jarTopY - spec.arcExtraPx - g.coinD * 0.6;
            const up = floorCy - apex;
            const down = Math.max(1, g.jarMouthY - apex);
            const upDur = arcDur / (1 + Math.sqrt(down / up));
            const y = apex + up * Math.pow((t - upDur) / upDur, 2);
            const turn = rollTurn + (endTurn - rollTurn) * easeOutQuad(t / (arcDur + dropDur));

            applyCoinPose(idx, g.launchX + airDist * u, y, turn, easeInOutSine(u) * 360, 1 - 0.08 * u, 1, g.radius);
          } else if (localT <= rollDur + arcDur + dropDur) {
            // Stage C: keeps falling behind the glass and settles softly on the pile
            const t = localT - rollDur;
            const u = (t - arcDur) / dropDur;
            const turn = rollTurn + (endTurn - rollTurn) * easeOutQuad(t / (arcDur + dropDur));

            applyCoinPose(
              idx,
              entryX + (restX - entryX) * easeOutQuad(u),
              g.jarMouthY + (restY - g.jarMouthY) * easeOutQuad(u),
              turn,
              0,
              0.92,
              1,
              g.radius,
            );
          } else {
            applyCoinPose(idx, restX, restY, spec.restRotDeg, 0, 0.92, 1, g.radius);
          }
        });

        applyJarPose(jarDx, jarOp);

        if (elapsed >= totalDur) {
          placeSettled();
          replayRunningRef.current = false;
          setIsAnimating(false);
          setPhase('settled');
          return;
        }

        const id = window.requestAnimationFrame(tick);
        if (skipTextDrag) rafIdsRef.current.replay = id;
        else rafIdsRef.current.intro = id;
      };

      const startId = window.requestAnimationFrame(tick);
      if (skipTextDrag) rafIdsRef.current.replay = startId;
      else rafIdsRef.current.intro = startId;
    },
    [applyCoinPose, applyCopyDrag, applyJarPose, coins, getGeometry, lowEnd, placeSettled],
  );

  // Automatically replay every time the visitor scrolls into #to-coins; reset cleanly when scrolled off-screen
  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return;
    const node = sectionRef.current;
    if (!node) return;

    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.35) {
            if (!hasTriggeredRef.current && !reducedMotion) {
              hasTriggeredRef.current = true;
              runSequence(false);
            }
          } else if (!entry.isIntersecting) {
            if (hasTriggeredRef.current && !reducedMotion) {
              window.cancelAnimationFrame(rafIdsRef.current.intro);
              window.cancelAnimationFrame(rafIdsRef.current.replay);
              replayRunningRef.current = false;
              hasTriggeredRef.current = false;
              setIsAnimating(false);
              setPhase('parked');
              placeParked();
            }
          }
        }
      },
      { threshold: [0, 0.35] },
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [placeParked, reducedMotion, runSequence]);

  // Clicking / tapping / Enter / Space on the jar replays the coins flying into the jar (nothing moves on reduced motion)
  const handleJarReplay = useCallback(() => {
    if (typeof window === 'undefined') return;
    hasTriggeredRef.current = true;
    applyCopyDrag(1);

    if (reducedMotion) {
      setPhase('settled');
      placeSettled();
      return;
    }

    if (replayRunningRef.current) return;
    runSequence(true);
  }, [applyCopyDrag, placeSettled, reducedMotion, runSequence]);

  const isHashHref = COINS.button.href.startsWith('#');

  return (
    <section
      ref={sectionRef}
      id="to-coins"
      className={`tc-section${isAnimating ? ' is-animating' : ''}`}
      data-coin-phase={phase}
      aria-labelledby="tc-heading"
    >
      <div className="tc-wrap">
        <div className="tc-layout">
          {/* Left column on desktop, top block on mobile — dragged in behind the rolling coins */}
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

          {/* Stage: gold floor line + sliding glass jar (back layer, flying coins, front glass + "TO Coins" label strip) */}
          <div ref={stageRef} className="tc-stage">
            <span className="tc-floor-line" aria-hidden="true" />
            <span ref={jarShadowRef} className="tc-jar-shadow" aria-hidden="true" />

            {/* LAYER 1 (Back of Jar + pre-existing settled base coins inside) */}
            <div ref={jarBackRef} className="tc-jar tc-jar-back" aria-hidden="true">
              <span className="tc-jar-neck" />
              <span className="tc-jar-body">
                <span className="tc-jar-interior-glow" />
                {BASE_JAR_COINS.map((c) => (
                  <span
                    key={c.id}
                    className="tc-base-coin"
                    style={{
                      left: `${c.leftPct}%`,
                      bottom: `${c.bottomPct}%`,
                      transform: `rotate(${c.rot}deg)`,
                    }}
                  >
                    <span className="tc-small-coin-face">
                      <span className="tc-small-coin-ring" />
                      {c.mark === 'TO' && !logoFailed ? (
                        <img
                          src={COINS.monogramSrc}
                          alt=""
                          width={24}
                          height={14}
                          decoding="async"
                          className="tc-small-monogram"
                          onError={() => setLogoFailed(true)}
                        />
                      ) : (
                        <span className="tc-small-mark">{c.mark}</span>
                      )}
                    </span>
                  </span>
                ))}
              </span>
            </div>

            {/* LAYER 2 (5 Small Rolling -> Flying -> Dropping Gold Coins; drop cleanly behind front glass & label) */}
            {coins.map((spec, idx) => (
              <span
                key={spec.id}
                ref={(el) => {
                  coinRefs.current[idx] = el;
                }}
                className="tc-fly-coin"
                aria-hidden="true"
              >
                <span
                  ref={(el) => {
                    coinInnerRefs.current[idx] = el;
                  }}
                  className="tc-fly-coin-inner"
                >
                  <span className="tc-small-coin-face">
                    <span className="tc-small-coin-ring" />
                    {spec.mark === 'TO' && !logoFailed ? (
                      <img
                        src={COINS.monogramSrc}
                        alt=""
                        width={24}
                        height={14}
                        decoding="async"
                        className="tc-small-monogram"
                        onError={() => setLogoFailed(true)}
                      />
                    ) : (
                      <span className="tc-small-mark">{spec.mark}</span>
                    )}
                  </span>
                </span>
              </span>
            ))}

            {/* LAYER 3 (Front Glass Rim, Reflection & "TO Coins" Label Strip — interactive button to replay drop) */}
            <button
              ref={jarFrontRef}
              type="button"
              className="tc-jar tc-jar-front"
              aria-label="Replay TO Coins dropping into the jar"
              onClick={handleJarReplay}
            >
              <span className="tc-jar-neck-front" aria-hidden="true" />
              <span className="tc-jar-glass-front" aria-hidden="true">
                <span className="tc-jar-sheen-left" />
                <span className="tc-jar-sheen-right" />

                {/* Horizontal label strip across the front of the jar: "TO Coins" */}
                <span className="tc-jar-label-strip">
                  <span className="tc-jar-label-text">{COINS.jarLabel}</span>
                </span>

              </span>
              {/* Round screw lid: flat oval top, curved ribbed side */}
              <svg className="tc-jar-lid" viewBox="0 0 120 44" aria-hidden="true">
                <defs>
                  <linearGradient id="tc-lid-side">
                    <stop offset="0" stopColor="#7d5d1c" />
                    <stop offset="0.14" stopColor="#c0983f" />
                    <stop offset="0.34" stopColor="#f2d88a" />
                    <stop offset="0.58" stopColor="#d3b05a" />
                    <stop offset="0.84" stopColor="#a67f30" />
                    <stop offset="1" stopColor="#6f5217" />
                  </linearGradient>
                  <linearGradient id="tc-lid-top" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#e3c473" />
                    <stop offset="0.45" stopColor="#fbeebf" />
                    <stop offset="1" stopColor="#c39b42" />
                  </linearGradient>
                </defs>
                <path d="M2 10 V34 A58 8 0 0 0 118 34 V10 Z" fill="url(#tc-lid-side)" />
                {LID_RIBS.map((x) => (
                  <line key={x} x1={x} x2={x} y1={13 + lidCurve(x)} y2={31 + lidCurve(x)} stroke="#5c4414" strokeOpacity="0.38" strokeWidth="1" />
                ))}
                <path d="M2 33 A58 8 0 0 0 118 33" fill="none" stroke="#5c4414" strokeOpacity="0.55" strokeWidth="1.4" />
                <ellipse cx="60" cy="10" rx="58" ry="8" fill="url(#tc-lid-top)" />
                <ellipse cx="60" cy="10" rx="50" ry="6" fill="none" stroke="#8a6a24" strokeOpacity="0.45" strokeWidth="0.8" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
