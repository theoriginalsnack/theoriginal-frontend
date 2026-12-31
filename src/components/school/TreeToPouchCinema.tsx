import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import '../../styles/tree-to-pouch.css';

export interface TreeToPouchCinemaProps {
  reducedMotion: boolean;
}

interface CinemaChapter {
  id: number;
  code: string;
  shortName: string;
  eyebrow: string;
  title: string;
  desc: string;
  image: string;
  alt: string;
  chips: string[];
}

const CHAPTERS: readonly CinemaChapter[] = [
  {
    id: 1,
    code: '01',
    shortName: 'Tree',
    eyebrow: '01 · Palasa Orchard',
    title: 'Born on the Palasa tree.',
    desc: 'Every cashew begins outside the vibrant cashew apple, hanging in its own hard grey-green shell under the coastal Andhra sun.',
    image: '/school/stage-01-tree.webp',
    alt: 'Sunlit cashew tree branch in Palasa laden with ripe golden and red cashew apples and raw hanging nuts',
    chips: ['Palasa, Andhra Pradesh', '1 Nut Per Fruit'],
  },
  {
    id: 2,
    code: '02',
    shortName: 'Harvest',
    eyebrow: '02 · Hand Harvested',
    title: 'Fallen ripe. Twisted free.',
    desc: 'Farmers wait for the fruit to drop naturally at peak ripeness, gather it from the orchard floor, and twist each raw nut free by hand.',
    image: '/school/stage-02-harvest.webp',
    alt: 'Farmer hands twisting a raw cashew nut cleanly off a ripe red cashew apple next to a woven bamboo basket',
    chips: ['Picked From Ground', 'Fruit Removed'],
  },
  {
    id: 3,
    code: '03',
    shortName: 'Drying',
    eyebrow: '03 · Sun Drying',
    title: 'Three days in the Palasa sun.',
    desc: 'Raw nuts are raked in even rows across warm terracotta yards, reducing moisture slowly so the kernel stays crisp and sweet.',
    image: '/school/stage-03-drying.webp',
    alt: 'Rows of raw cashew nuts drying in warm morning sunlight across a terracotta courtyard in Palasa',
    chips: ['Moisture 18% → 8%', 'Natural Sun Cure'],
  },
  {
    id: 4,
    code: '04',
    shortName: 'Steaming',
    eyebrow: '04 · Heat Treatment',
    title: 'Gentle steam softens the shell.',
    desc: 'Clean steam loosens the tough outer shell without scorching the delicate kernel inside, protecting Palasa’s signature creamy crunch.',
    image: '/school/stage-04-steaming.webp',
    alt: 'Raw sun-dried cashew nuts steaming gently in a stainless steel vessel with golden morning sunbeams',
    chips: ['110°C Gentle Steam', 'Shell Softened'],
  },
  {
    id: 5,
    code: '05',
    shortName: 'Shelling',
    eyebrow: '05 · Precision Shelling',
    title: 'Cracked open, kernel intact.',
    desc: 'Skilled hands crack each shell cleanly one by one, lifting out the whole cashew still wrapped in its thin papery brown testa skin.',
    image: '/school/stage-05-shelling.webp',
    alt: 'Artisan hands cracking open a roasted cashew shell to extract an intact whole kernel in its brown skin',
    chips: ['Hand Shelled', 'Whole Kernel Preserved'],
  },
  {
    id: 6,
    code: '06',
    shortName: 'Peeling',
    eyebrow: '06 · Peeling',
    title: 'Brown skin off—or left on.',
    desc: 'Peeling away the papery brown skin reveals the creamy ivory whole cashew. Leave that thin skin on, and you get our crunchy Skinny.',
    image: '/school/stage-06-peeling.webp',
    alt: 'Close-up of Palasa cashew kernels mid-peeling with thin reddish-brown skin flaking off creamy ivory kernels',
    chips: ['Skin Off → Whole W', 'Skin On → Skinny'],
  },
  {
    id: 7,
    code: '07',
    shortName: 'Grading',
    eyebrow: '07 · Strict Grading',
    title: 'One grade. Never mixed.',
    desc: 'Every kernel is sorted strictly by size into W180, W240, W320, or Splits—never padded with smaller nuts or hidden crumbs.',
    image: '/school/stage-07-grading.webp',
    alt: 'Four woven bamboo and brass sorting trays holding separated W180, W240, W320, and split Palasa cashews',
    chips: ['W180 · W240 · W320', 'Zero Mixing'],
  },
  {
    id: 8,
    code: '08',
    shortName: 'Pack & Enjoy',
    eyebrow: '08 · Quality Check & Packing',
    title: 'Checked. Sealed in THE ORIGINAL.',
    desc: 'After a final hand inspection for colour, crunch, and wholeness, pure single-grade Palasa cashews pour straight into our pouch—ready for your table.',
    image: '/school/stage-08-quality-pack.webp',
    alt: 'Hand-inspected whole Palasa cashews gleaming in warm studio light ready for packing into The Original pouch',
    chips: ['Quality Passed', '0 Added Colours', 'Packed in Palasa'],
  },
];

// Deterministic kernel cascade specs for the Stage 08 pouch-fill finale
const POUR_KERNELS = [
  { id: 0, startX: -14, endX: -5, delay: 0.0, rot: -26, src: '/know-sizes/cashew_w180.webp', scale: 1.05 },
  { id: 1, startX: 11, endX: 4, delay: 0.06, rot: 22, src: '/know-sizes/cashew_w240.webp', scale: 0.96 },
  { id: 2, startX: -6, endX: 0, delay: 0.12, rot: 14, src: '/know-sizes/cashew_w180.webp', scale: 1.02 },
  { id: 3, startX: 16, endX: 6, delay: 0.18, rot: -18, src: '/know-sizes/cashew_w180.webp', scale: 1.08 },
  { id: 4, startX: -18, endX: -6, delay: 0.24, rot: 34, src: '/know-sizes/cashew_w240.webp', scale: 0.94 },
  { id: 5, startX: 5, endX: -2, delay: 0.30, rot: -12, src: '/know-sizes/cashew_w180.webp', scale: 1.04 },
  { id: 6, startX: -10, endX: 3, delay: 0.36, rot: 28, src: '/know-sizes/cashew_w240.webp', scale: 0.98 },
  { id: 7, startX: 14, endX: 2, delay: 0.42, rot: -30, src: '/know-sizes/cashew_w180.webp', scale: 1.0 },
  { id: 8, startX: -4, endX: -3, delay: 0.48, rot: 18, src: '/know-sizes/cashew_w180.webp', scale: 1.06 },
  { id: 9, startX: 9, endX: 5, delay: 0.54, rot: -22, src: '/know-sizes/cashew_w240.webp', scale: 0.95 },
];

const GRADE_TRAYS = [
  { code: 'W180', tag: 'Jumbo' },
  { code: 'W240', tag: 'Medium' },
  { code: 'W320', tag: 'Regular' },
  { code: 'Splits', tag: 'Halves' },
];

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

/**
 * Scroll-driven 8-chapter "Tree to Pouch" cinema modeled after BR-AAM's
 * real-time chapter storytelling, tailored cleanly to THE ORIGINAL's Palasa
 * cashew process and brand palette.
 */
export default function TreeToPouchCinema({ reducedMotion }: TreeToPouchCinemaProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const railFillRef = useRef<HTMLSpanElement | null>(null);

  // Smoothly interpolated continuous scroll progress: 0..7 (8 chapters)
  const targetPRef = useRef(0);
  const smoothPRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef(0);

  // State rendered at 60fps only while actively scrolling inside the cinema section
  const [phase, setPhase] = useState(0);

  const activeIdx = Math.min(CHAPTERS.length - 1, Math.max(0, Math.round(phase)));
  const activeChapter = CHAPTERS[activeIdx] ?? CHAPTERS[0];

  const computeTargetProgress = useCallback(() => {
    const track = trackRef.current;
    if (!track || typeof window === 'undefined') return 0;
    const rect = track.getBoundingClientRect();
    const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
    const passed = Math.max(0, Math.min(scrollable, -rect.top));
    return (passed / scrollable) * (CHAPTERS.length - 1);
  }, []);

  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined') return;
    const track = trackRef.current;
    if (!track) return;

    let inRange = true;

    const tick = (now: number) => {
      if (typeof document !== 'undefined' && document.hidden) {
        rafRef.current = null;
        return;
      }

      const dt = Math.min(50, Math.max(4, now - lastTimeRef.current));
      lastTimeRef.current = now;
      // Smooth exponential damping for silky scroll inertia
      const alpha = 1 - Math.exp(-dt * 0.014);
      const diff = targetPRef.current - smoothPRef.current;

      if (Math.abs(diff) < 0.0012) {
        smoothPRef.current = targetPRef.current;
        rafRef.current = null;
      } else {
        smoothPRef.current += diff * alpha;
        rafRef.current = window.requestAnimationFrame(tick);
      }

      const p = smoothPRef.current;
      setPhase(p);
      if (railFillRef.current) {
        const frac = clamp01(p / (CHAPTERS.length - 1));
        railFillRef.current.style.transform = `scaleX(${Math.max(0.03, frac).toFixed(4)})`;
      }
    };

    const kick = () => {
      if (!inRange) return;
      targetPRef.current = computeTargetProgress();
      if (rafRef.current === null) {
        lastTimeRef.current = performance.now();
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        inRange = entries.some((e) => e.isIntersecting);
        if (inRange) kick();
      },
      { rootMargin: '250px 0px' },
    );
    io.observe(track);

    // Sync initial position immediately
    const initial = computeTargetProgress();
    targetPRef.current = initial;
    smoothPRef.current = initial;
    const initFrame = window.requestAnimationFrame(() => {
      setPhase(initial);
      if (railFillRef.current) {
        const frac = clamp01(initial / (CHAPTERS.length - 1));
        railFillRef.current.style.transform = `scaleX(${Math.max(0.03, frac).toFixed(4)})`;
      }
    });

    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', kick);
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', kick);
      window.removeEventListener('resize', kick);
      window.cancelAnimationFrame(initFrame);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [computeTargetProgress, reducedMotion]);

  const jumpToChapter = (idx: number) => {
    const track = trackRef.current;
    if (!track || typeof window === 'undefined') return;
    const trackTop = track.getBoundingClientRect().top + window.scrollY;
    const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
    const targetY = trackTop + (idx / (CHAPTERS.length - 1)) * scrollable;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  };

  // Reduced-motion fallback: calm editorial 8-chapter gallery (no pinning)
  if (reducedMotion) {
    return (
      <section className="ttp-section" aria-label="From Palasa tree to pouch">
        <div className="ttp-static-wrap">
          <div className="ttp-static-head">
            <p className="ttp-brand-kicker">
              <span className="ttp-kicker-dot" aria-hidden="true" />
              Cashew School · Tree to Pouch
            </p>
            <h1 className="ttp-stage-title" style={{ marginTop: 12 }}>
              From Palasa&apos;s trees to your pouch.
            </h1>
            <p className="ttp-stage-desc">
              Every step a real Palasa cashew travels—from hanging beneath the apple to quality
              inspection and sealing inside THE ORIGINAL pouch.
            </p>
          </div>

          <ol className="ttp-static-list">
            {CHAPTERS.map((ch) => (
              <li key={ch.id} className="ttp-static-card">
                <div className="ttp-static-media">
                  <img src={ch.image} alt={ch.alt} width={1280} height={720} loading="lazy" />
                  {ch.id === 8 && (
                    <div className="ttp-fx-pouch-stage" style={{ opacity: 1 }}>
                      <div className="ttp-pouch-glow" />
                      <div className="ttp-pouch-wrap">
                        <img
                          src="/assets/pouch-cutout.webp"
                          alt="The Original Palasa Cashews pouch"
                          className="ttp-pouch-img"
                        />
                      </div>
                    </div>
                  )}
                </div>
                <div>
                  <p className="ttp-stage-eyebrow">{ch.eyebrow}</p>
                  <h2 className="ttp-stage-title">{ch.title}</h2>
                  <p className="ttp-stage-desc">{ch.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    );
  }

  // ── Continuous chapter-local scroll physics values ──
  // Chapter 01 (phase 0 -> 1): Real cashew fruit detaches and falls downward toward ground
  const fallT = clamp01((phase - 0.12) / 0.78);
  const fallOpacity = phase < 1.05 ? clamp01((phase - 0.04) * 4) * clamp01((1.05 - phase) * 3.5) : 0;
  const fallY = easeOutCubic(fallT) * 72; // % drop downward
  const fallRot = -6 + fallT * 24;

  // Chapter 02 (phase 0.7 -> 1.9): Real apple and raw nut physically twist & separate apart
  const detachVis = clamp01(1 - Math.abs(phase - 1.05) / 0.65);
  const detachT = clamp01((phase - 0.75) / 0.65);
  const detachEase = easeOutCubic(detachT);

  // Chapter 03 (phase 1.65 -> 2.55): Sun drying live moisture 18% -> 8%
  const dryVis = clamp01(1 - Math.abs(phase - 2.0) / 0.6);
  const dryT = clamp01((phase - 1.65) / 0.75);
  const moistureVal = Math.round(18 - easeOutCubic(dryT) * 10);

  // Chapter 04 (phase 2.65 -> 3.55): Steaming live temperature 68°C -> 110°C + rising wisps
  const steamVis = clamp01(1 - Math.abs(phase - 3.0) / 0.6);
  const steamT = clamp01((phase - 2.65) / 0.75);
  const steamTemp = Math.round(68 + easeOutCubic(steamT) * 42);

  // Chapter 06 (phase 4.65 -> 5.55): Skinny vs Peeled overlay card
  const peelVis = clamp01(1 - Math.abs(phase - 5.0) / 0.58);

  // Chapter 07 (phase 5.65 -> 6.55): 4 bamboo trays sequential grade highlight
  const gradeVis = clamp01(1 - Math.abs(phase - 6.0) / 0.58);
  const gradeLocal = clamp01((phase - 5.62) / 0.78);
  const litGradeIdx = Math.min(3, Math.floor(gradeLocal * 4));

  // Chapter 08 (phase 6.35 -> 7.0): GRAND FINALE — QC badge + real cashews pouring into pouch!
  const finaleT = clamp01((phase - 6.32) / 0.68);
  const pouchRise = easeOutCubic(clamp01(finaleT / 0.55));
  const pourPhase = clamp01((finaleT - 0.16) / 0.84);
  const qcBadgeVis = clamp01((finaleT - 0.25) / 0.35);

  return (
    <section
      className="ttp-section"
      aria-label="Cashew School interactive story: from Palasa tree to pouch"
    >
      <div ref={trackRef} className="ttp-track">
        <div className="ttp-sticky">
          {/* Top Bar */}
          <div className="ttp-topbar">
            <p className="ttp-brand-kicker">
              <span className="ttp-kicker-dot" aria-hidden="true" />
              Cashew School · Tree to Pouch
            </p>
            <div className="ttp-counter-pill" aria-live="polite">
              <span>{activeChapter.shortName}</span>
              <strong>
                {activeChapter.code} / 0{CHAPTERS.length}
              </strong>
            </div>
          </div>

          {/* Main 2-Column Stage */}
          <div className="ttp-stage-grid">
            {/* Left Column: Kinetic Chapter Copy */}
            <div className="ttp-copy-col">
              <p className="ttp-giant-bg-num" aria-hidden="true">
                {activeChapter.code}
              </p>
              <p className="ttp-stage-eyebrow">{activeChapter.eyebrow}</p>
              {activeChapter.id === 1 ? (
                <h1 className="ttp-stage-title">{activeChapter.title}</h1>
              ) : (
                <h2 className="ttp-stage-title">{activeChapter.title}</h2>
              )}
              <p className="ttp-stage-desc">{activeChapter.desc}</p>

              {activeChapter.id === 8 ? (
                <div className="ttp-finale-ctas">
                  <Link to="/products" className="ttp-btn-gold">
                    Shop cashews →
                  </Link>
                  <Link to="/to-box" className="ttp-btn-ghost">
                    Build a TO Box
                  </Link>
                </div>
              ) : (
                <>
                  <div className="ttp-telemetry-row">
                    {activeChapter.chips.map((chip) => (
                      <span key={chip} className="ttp-telemetry-chip">
                        {chip}
                      </span>
                    ))}
                  </div>
                  <p className="ttp-scroll-prompt">
                    <span>Scroll to follow the cashew</span>
                    <span className="ttp-scroll-arrow" aria-hidden="true">
                      ↓
                    </span>
                  </p>
                </>
              )}
            </div>

            {/* Right Column: Widescreen Cinema Viewport */}
            <div className="ttp-visual-col">
              <div className="ttp-viewport">
                {/* Crossfading Photorealistic Palasa Chapters */}
                {CHAPTERS.map((ch, idx) => {
                  const dist = Math.abs(phase - idx);
                  const opacity = clamp01(1 - dist * 1.15);
                  // Subtle Ken Burns zoom as you travel through each stage
                  const localDrift = clamp01((phase - idx + 0.5) / 1.0);
                  const scale = 1.02 + localDrift * 0.065;
                  return (
                    <div
                      key={ch.id}
                      className="ttp-scene-layer"
                      style={{
                        opacity: Number(opacity.toFixed(3)),
                        transform: `scale(${scale.toFixed(4)})`,
                        zIndex: idx === activeIdx ? 2 : 1,
                      }}
                      aria-hidden={idx !== activeIdx}
                    >
                      <img
                        src={ch.image}
                        alt={ch.alt}
                        width={1280}
                        height={720}
                        loading={idx <= 1 ? 'eager' : 'lazy'}
                        decoding="async"
                        className="ttp-scene-img"
                      />
                    </div>
                  );
                })}

                <div className="ttp-stage-vignette" aria-hidden="true" />

                {/* FX 01: Real cashew fruit & nut falling downward from the branch */}
                {fallOpacity > 0.01 && (
                  <div
                    className="ttp-fx-fall"
                    aria-hidden="true"
                    style={{
                      opacity: Number(fallOpacity.toFixed(3)),
                      transform: `translate3d(-50%, ${fallY.toFixed(1)}%, 0) rotate(${fallRot.toFixed(1)}deg)`,
                    }}
                  >
                    <img
                      src="/school/cashew-fruit-whole.webp"
                      alt=""
                      width={353}
                      height={640}
                      decoding="async"
                    />
                  </div>
                )}

                {/* FX 02: Crisp editorial callout showing apple separated from raw nut */}
                {detachVis > 0.02 && (
                  <div
                    className="ttp-fx-peel-card"
                    aria-hidden="true"
                    style={{
                      opacity: Number(detachVis.toFixed(3)),
                      transform: `translate3d(0, ${((1 - detachVis) * 16).toFixed(1)}px, 0)`,
                    }}
                  >
                    <div className="ttp-peel-side">
                      <img src="/school/cashew-apple-only.webp" alt="" width={120} height={150} />
                      <div>
                        <strong>Apple Detached</strong>
                        <span>Twisted by hand</span>
                      </div>
                    </div>
                    <span className="ttp-peel-arrow">→</span>
                    <div className="ttp-peel-side">
                      <img
                        src="/school/raw-cashew-nut-only.webp"
                        alt=""
                        width={120}
                        height={90}
                        style={{
                          transform: `rotate(${(detachEase * 18).toFixed(1)}deg) scale(${(0.95 + detachEase * 0.1).toFixed(3)})`,
                        }}
                      />
                      <div>
                        <strong>Raw Nut Kept</strong>
                        <span>Ready to sun-dry</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* FX 03: Sun Drying live moisture counter */}
                {dryVis > 0.02 && (
                  <div
                    className="ttp-fx-metric"
                    aria-hidden="true"
                    style={{
                      opacity: Number(dryVis.toFixed(3)),
                      transform: `translate3d(0, ${((1 - dryVis) * 14).toFixed(1)}px, 0)`,
                    }}
                  >
                    <span className="ttp-metric-big">{moistureVal}%</span>
                    <span className="ttp-metric-label">Moisture · Sun-Cured</span>
                  </div>
                )}

                {/* FX 04: Gentle steam plumes + live 110°C readout */}
                {steamVis > 0.02 && (
                  <>
                    <div
                      className="ttp-fx-steam"
                      aria-hidden="true"
                      style={{ opacity: Number(steamVis.toFixed(3)) }}
                    >
                      <span
                        className="ttp-steam-wisp"
                        style={{
                          left: '18%',
                          transform: `translate3d(0, ${(-steamT * 46).toFixed(1)}%, 0) scale(${(0.95 + steamT * 0.35).toFixed(3)})`,
                          opacity: Number((0.45 + steamT * 0.45).toFixed(3)),
                        }}
                      />
                      <span
                        className="ttp-steam-wisp"
                        style={{
                          left: '46%',
                          transform: `translate3d(0, ${(-steamT * 62).toFixed(1)}%, 0) scale(${(1.0 + steamT * 0.4).toFixed(3)})`,
                          opacity: Number((0.35 + steamT * 0.5).toFixed(3)),
                        }}
                      />
                    </div>
                    <div
                      className="ttp-fx-metric"
                      aria-hidden="true"
                      style={{
                        opacity: Number(steamVis.toFixed(3)),
                        transform: `translate3d(0, ${((1 - steamVis) * 14).toFixed(1)}px, 0)`,
                      }}
                    >
                      <span className="ttp-metric-big">{steamTemp}°C</span>
                      <span className="ttp-metric-label">Gentle Steam</span>
                    </div>
                  </>
                )}

                {/* FX 06: Peeling comparison (Skinny vs Peeled whole kernel) */}
                {peelVis > 0.02 && (
                  <div
                    className="ttp-fx-peel-card"
                    aria-hidden="true"
                    style={{
                      opacity: Number(peelVis.toFixed(3)),
                      transform: `translate3d(0, ${((1 - peelVis) * 16).toFixed(1)}px, 0)`,
                    }}
                  >
                    <div className="ttp-peel-side">
                      <img src="/know-sizes/cashew_skinny.webp" alt="" width={120} height={150} />
                      <div>
                        <strong>Skin On</strong>
                        <span>Crunchy Skinny</span>
                      </div>
                    </div>
                    <span className="ttp-peel-arrow">→</span>
                    <div className="ttp-peel-side">
                      <img src="/know-sizes/cashew_w180.webp" alt="" width={120} height={150} />
                      <div>
                        <strong>Peeled Ivory</strong>
                        <span>Whole W Grades</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* FX 07: 4 aligned grade labels directly over the 4 sorting trays */}
                {gradeVis > 0.02 && (
                  <div
                    className="ttp-fx-grades"
                    aria-hidden="true"
                    style={{ opacity: Number(gradeVis.toFixed(3)) }}
                  >
                    {GRADE_TRAYS.map((g, gIdx) => (
                      <div
                        key={g.code}
                        className={`ttp-grade-tag ${gIdx === litGradeIdx ? 'is-lit' : ''}`}
                      >
                        <strong>{g.code}</strong>
                        <span>{g.tag}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* FX 08: GRAND FINALE — Quality Passed + Real Cashews Cascading Into THE ORIGINAL Pouch */}
                {finaleT > 0.01 && (
                  <div
                    className="ttp-fx-pouch-stage"
                    aria-hidden="true"
                    style={{ opacity: Number(clamp01(finaleT * 2.2).toFixed(3)) }}
                  >
                    <div
                      className="ttp-qc-badge"
                      style={{
                        opacity: Number(qcBadgeVis.toFixed(3)),
                        transform: `translate3d(-50%, ${((1 - qcBadgeVis) * -10).toFixed(1)}px, 0)`,
                      }}
                    >
                      <span>Quality Passed · Packed in Palasa</span>
                    </div>

                    <div
                      className="ttp-pouch-glow"
                      style={{
                        opacity: Number((0.45 + pourPhase * 0.55).toFixed(3)),
                        transform: `translateX(-50%) scale(${(0.85 + pourPhase * 0.25).toFixed(3)})`,
                      }}
                    />

                    {/* Real Palasa cashews pouring smoothly into the open pouch mouth */}
                    <div
                      className="ttp-pour-stream"
                      style={{ opacity: Number(clamp01((finaleT - 0.12) * 3).toFixed(3)) }}
                    >
                      {POUR_KERNELS.slice(0, 7).map((k, idx) => (
                        <img
                          key={k.id}
                          src={k.src}
                          alt=""
                          width={120}
                          height={150}
                          className="ttp-pour-kernel"
                          style={{
                            ['--kx-start' as string]: `${(k.startX * 0.72).toFixed(1)}cqw`,
                            ['--kx-end' as string]: `${(k.endX * 0.72).toFixed(1)}cqw`,
                            ['--k-rot' as string]: `${k.rot}deg`,
                            ['--k-scale' as string]: String(k.scale),
                            animationDelay: `${(-idx * 0.42).toFixed(2)}s`,
                          }}
                        />
                      ))}
                    </div>

                    {/* Real THE ORIGINAL Pouch */}
                    <div
                      className="ttp-pouch-wrap"
                      style={{
                        opacity: Number(pouchRise.toFixed(3)),
                        transform: `translate3d(0, ${((1 - pouchRise) * 26).toFixed(1)}%, 0) scale(${(0.9 + pouchRise * 0.1).toFixed(3)})`,
                      }}
                    >
                      <img
                        src="/assets/pouch-cutout.webp"
                        alt="The Original Palasa Cashews 500gm pouch"
                        width={420}
                        height={600}
                        className="ttp-pouch-img"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Bottom Interactive Chapter Rail */}
          <div className="ttp-bottom-rail">
            <div className="ttp-rail-track" aria-hidden="true">
              <span ref={railFillRef} className="ttp-rail-fill" style={{ transform: 'scaleX(0.03)' }} />
            </div>
            <div className="ttp-chapter-tabs" role="tablist" aria-label="Palasa cashew journey chapters">
              {CHAPTERS.map((ch, idx) => (
                <button
                  key={ch.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeIdx}
                  aria-label={`Jump to step ${ch.id}: ${ch.shortName}`}
                  className={`ttp-chapter-btn ${idx === activeIdx ? 'is-active' : ''} ${idx < activeIdx ? 'is-passed' : ''}`}
                  onClick={() => jumpToChapter(idx)}
                >
                  <span className="ttp-chapter-num">{ch.code}</span>
                  <span className="ttp-chapter-name">{ch.shortName}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
