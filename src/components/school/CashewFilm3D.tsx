import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { PalasaCinemaEngine } from './cashew3d/PalasaCinemaEngine';
import '../../styles/cashew-film-3d.css';

export interface CashewFilm3DProps {
  reducedMotion: boolean;
}

interface FilmStation {
  id: number;
  shortName: string;
  eyebrow: string;
  title: string;
  desc: string;
  tone: 'light' | 'dark';
  align: 'left' | 'right' | 'center';
  fallbackImg: string;
}

const STATIONS: readonly FilmStation[] = [
  {
    id: 1,
    shortName: 'Tree',
    eyebrow: 'Palasa Orchard',
    title: 'Born on the Palasa tree.',
    desc: 'Every cashew hangs beneath the crimson-gold cashew apple, growing in its own shell until ripe enough to drop.',
    tone: 'light',
    align: 'left',
    fallbackImg: '/school/stage-01-tree.webp',
  },
  {
    id: 2,
    shortName: 'Harvest',
    eyebrow: 'Collected & Detached',
    title: 'Gathered ripe. Twisted free.',
    desc: 'Fallen fruits are collected into woven baskets, and each raw cashew nut is twisted cleanly off the apple by hand.',
    tone: 'light',
    align: 'right',
    fallbackImg: '/school/stage-02-harvest.webp',
  },
  {
    id: 3,
    shortName: 'Drying',
    eyebrow: 'Sun Drying',
    title: 'Cured under the Palasa sun.',
    desc: 'Spread in sunlit rows across terracotta yards, the raw nuts dry slowly from 18% down to 8% moisture.',
    tone: 'light',
    align: 'left',
    fallbackImg: '/school/stage-03-drying.webp',
  },
  {
    id: 4,
    shortName: 'Steaming',
    eyebrow: 'Gentle Steam',
    title: 'Steamed to soften the shell.',
    desc: 'Clean steam at 110°C loosens the tough outer shell without scorching the sweet creamy kernel inside.',
    tone: 'dark',
    align: 'right',
    fallbackImg: '/school/stage-04-steaming.webp',
  },
  {
    id: 5,
    shortName: 'Shelling',
    eyebrow: 'Precision Shelling',
    title: 'Cracked open, whole inside.',
    desc: 'Each shell is split cleanly along its seam so the intact whole kernel emerges still wrapped in its thin brown skin.',
    tone: 'dark',
    align: 'left',
    fallbackImg: '/school/stage-05-shelling.webp',
  },
  {
    id: 6,
    shortName: 'Peeling',
    eyebrow: 'Peeling',
    title: 'Papery skin off. Ivory revealed.',
    desc: 'Flaking off the thin reddish-brown skin unveils the creamy Palasa whole cashew—keep it on and you get Skinny.',
    tone: 'light',
    align: 'right',
    fallbackImg: '/school/stage-06-peeling.webp',
  },
  {
    id: 7,
    shortName: 'Grading',
    eyebrow: 'Strict Grading',
    title: 'One grade. Never mixed.',
    desc: 'Every kernel is sorted strictly by size and cut—smaller W number means a bigger, plumper Palasa cashew.',
    tone: 'light',
    align: 'center',
    fallbackImg: '/school/stage-07-grading.webp',
  },
  {
    id: 8,
    shortName: 'Pack & Enjoy',
    eyebrow: 'Quality Check & Packing',
    title: 'Checked. Sealed in THE ORIGINAL.',
    desc: 'Hand-inspected whole Palasa cashews drop straight into THE ORIGINAL pouch, then it is sealed fresh for your table.',
    tone: 'light',
    align: 'left',
    fallbackImg: '/school/stage-08-quality-pack.webp',
  },
];

const GRADE_BLOCKS = [
  { code: 'W180', tag: 'Jumbo', note: '~180 / 450 gm' },
  { code: 'W240', tag: 'Medium', note: '~240 / 450 gm' },
  { code: 'W320', tag: 'Regular', note: '~320 / 450 gm' },
  { code: 'Splits', tag: 'Halves', note: 'Clean split kernels' },
];

/** Scroll of the last chapter (2 of the 9 screens in .cf-track) that packs the pouch. */
const FILM_SHARE = 7 / 9;

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/**
 * Full-page continuous vertical 3D scroll gallery for /cashew-school.
 * All 8 uniform full-viewport sections flow naturally downward over a sticky
 * transparent Three.js WebGL camera panning in 1:1 vertical sync.
 */
export default function CashewFilm3D({ reducedMotion }: CashewFilm3DProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<PalasaCinemaEngine | null>(null);

  const targetPRef = useRef(0);
  const smoothPRef = useRef(0);

  const [webglFailed, setWebglFailed] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);

  const activeStation = STATIONS[activeIdx] ?? STATIONS[0];

  const computeScrollProgress = useCallback((): number => {
    const track = trackRef.current;
    const stage = stageRef.current;
    if (!track || !stage || typeof window === 'undefined') return 0;
    const rect = track.getBoundingClientRect();
    const stageH = stage.offsetHeight || window.innerHeight;
    const scrollable = Math.max(1, track.offsetHeight - stageH);
    const navOffset = stage.getBoundingClientRect().top - rect.top;
    const passed = Math.max(0, Math.min(scrollable, navOffset));
    return passed / scrollable;
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage || typeof window === 'undefined') return;

    let engine: PalasaCinemaEngine | null = null;
    try {
      const rect = stage.getBoundingClientRect();
      engine = new PalasaCinemaEngine(
        canvas,
        rect.width || window.innerWidth,
        rect.height || window.innerHeight,
      );
      engineRef.current = engine;
    } catch {
      const id = window.requestAnimationFrame(() => setWebglFailed(true));
      return () => window.cancelAnimationFrame(id);
    }

    const onResize = () => {
      if (!stageRef.current || !engineRef.current) return;
      const r = stageRef.current.getBoundingClientRect();
      engineRef.current.resize(r.width, r.height);
    };

    const onScroll = () => {
      targetPRef.current = computeScrollProgress();
    };

    const initP = computeScrollProgress();
    targetPRef.current = initP;
    smoothPRef.current = initP;

    let raf = 0;
    let lastNow = performance.now();
    const startTime = lastNow;
    let lastHudIdx = -1;

    const frame = (now: number) => {
      raf = window.requestAnimationFrame(frame);
      if (typeof document !== 'undefined' && document.hidden) {
        lastNow = now;
        return;
      }

      const dt = Math.min(48, Math.max(4, now - lastNow));
      lastNow = now;
      const alpha = 1 - Math.exp(-dt * 0.006);
      smoothPRef.current += (targetPRef.current - smoothPRef.current) * alpha;

      const scrolled = clamp01(smoothPRef.current);
      const p = clamp01(scrolled / FILM_SHARE);
      const packT = clamp01((scrolled - FILM_SHARE) / (1 - FILM_SHARE));
      const sFloat = p * (STATIONS.length - 1); // 0..7
      const timeSec = (now - startTime) * 0.001;

      const bgHex = engine?.update(p, packT, timeSec);
      if (bgHex && stageRef.current) {
        stageRef.current.style.backgroundColor = bgHex;
      }

      const nextIdx = Math.min(STATIONS.length - 1, Math.max(0, Math.round(sFloat)));
      if (nextIdx !== lastHudIdx) {
        lastHudIdx = nextIdx;
        setActiveIdx(nextIdx);
      }
    };

    raf = window.requestAnimationFrame(frame);
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      engine?.dispose();
      engineRef.current = null;
    };
  }, [computeScrollProgress, reducedMotion]);

  if (reducedMotion) {
    return (
      <section aria-label="Cashew School journey from Palasa tree to pouch">
        <ol className="cf-static-list">
          {STATIONS.map((st) => (
            <li key={st.id} className="cf-static-section" data-panel-tone={st.tone}>
              <div className="cf-static-inner">
                <img src={st.fallbackImg} alt={st.title} className="cf-static-img" loading="lazy" />
                <p className="cf-panel-eyebrow">{st.eyebrow}</p>
                {st.id === 1 ? (
                  <h1 className="cf-panel-title">{st.title}</h1>
                ) : (
                  <h2 className="cf-panel-title">{st.title}</h2>
                )}
                <p className="cf-panel-desc">{st.desc}</p>
                {st.id === 7 && (
                  <div className="cf-grade-labels">
                    {GRADE_BLOCKS.map((g) => (
                      <div key={g.code} className="cf-grade-block">
                        <strong className="cf-grade-code">{g.code}</strong>
                        <span className="cf-grade-meta">{g.tag}</span>
                        <span className="cf-grade-note">{g.note}</span>
                      </div>
                    ))}
                  </div>
                )}
                {st.id === 8 && (
                  <div className="cf-cta-row">
                    <Link to="/products" className="cf-btn-primary">
                      Shop cashews →
                    </Link>
                    <Link to="/to-box" className="cf-btn-ghost">
                      Build a TO Box
                    </Link>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>
    );
  }

  return (
    <section
      className="cf-section"
      aria-label="Cashew School interactive vertical 3D journey from Palasa tree to pouch"
    >
      <div ref={trackRef} className="cf-track">
        {/* Sticky Full-Viewport 3D WebGL Stage + Anchored Crossfading Text (ZERO overlap while scrolling!) */}
        <div
          ref={stageRef}
          className="cf-sticky"
          data-tone={activeStation.tone}
          data-align={activeStation.align}
        >
          {!webglFailed ? (
            <canvas ref={canvasRef} className="cf-canvas" aria-hidden="true" />
          ) : (
            <img
              src={activeStation.fallbackImg}
              alt={activeStation.title}
              className="cf-fallback-img"
            />
          )}

          {/* Top Minimal Floating Counter */}
          <div className="cf-hud-top">
            <div className="cf-counter" aria-live="polite">
              <span>{activeStation.shortName}</span>
              <strong>
                {activeStation.id} / {STATIONS.length}
              </strong>
            </div>
          </div>

          {/* Anchored Crossfading Panels (stay cleanly on left/right on desktop & bottom on mobile) */}
          <div className="cf-stage-panels">
            {STATIONS.map((st, idx) => {
              const isActive = idx === activeIdx;
              return (
                <article
                  key={st.id}
                  className="cf-panel"
                  data-panel-tone={st.tone}
                  data-align={st.align}
                  data-active={isActive ? 'true' : 'false'}
                  aria-hidden={!isActive}
                >
                  {st.id === 7 && (
                    <div className="cf-grade-labels">
                      {GRADE_BLOCKS.map((g) => (
                        <div key={g.code} className="cf-grade-block">
                          <strong className="cf-grade-code">{g.code}</strong>
                          <span className="cf-grade-meta">{g.tag}</span>
                          <span className="cf-grade-note">{g.note}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="cf-panel-copy">
                    <p className="cf-panel-eyebrow">{st.eyebrow}</p>
                    {st.id === 1 ? (
                      <h1 className="cf-panel-title">{st.title}</h1>
                    ) : (
                      <h2 className="cf-panel-title">{st.title}</h2>
                    )}
                    <p className="cf-panel-desc">{st.desc}</p>

                    {st.id === 1 && (
                      <p className="cf-scroll-hint">
                        <span>Scroll to follow the cashew</span>
                        <span className="cf-scroll-arrow" aria-hidden="true">
                          ↓
                        </span>
                      </p>
                    )}

                    {st.id === 8 && (
                      <div className="cf-cta-row">
                        <Link
                          to="/products"
                          className="cf-btn-primary"
                          tabIndex={isActive ? 0 : -1}
                        >
                          Shop cashews →
                        </Link>
                        <Link
                          to="/to-box"
                          className="cf-btn-ghost"
                          tabIndex={isActive ? 0 : -1}
                        >
                          Build a TO Box
                        </Link>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
