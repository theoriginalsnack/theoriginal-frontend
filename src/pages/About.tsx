import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { PageShell } from '../components/content/Blocks';
import LazyDroneVideo from '../components/LazyDroneVideo';
import { PixelImage } from '../components/PixelImage';
import '../styles/about.css';

const FAMILY_MEDIA = {
  illustrated: '/about/chennuru-family-illustrated.webp',
  real: '/about/chennuru-family-real.webp',
};

const SLOTH_MASCOT_IMG = '/know-sizes/sloth.webp';
const PACK_BOWL_IMG = '/about/pack-bowl.jpg';
const SLOTH_TRUCK_VIDEO = '/about/sloth-truck.mp4';

/** Reusable viewport observer hook using a callback ref (React 19 compiler-safe). */
function useSectionInView<T extends HTMLElement>(threshold = 0.14) {
  const [node, setNode] = useState<T | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (!node || typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      return;
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const id = window.requestAnimationFrame(() => setInView(true));
      return () => window.cancelAnimationFrame(id);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setInView(entry.isIntersecting);
      },
      { threshold },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [node, threshold]);

  return [setNode, inView] as const;
}

/** Autoplaying silent looping video that respects visibility and prefers-reduced-motion. */
function DoorstepTruckVideo() {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || typeof window === 'undefined') return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      video.pause();
      return;
    }

    if (typeof IntersectionObserver === 'undefined') {
      video.play().catch(() => {});
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="ab-media-frame ab-media-frame-video">
      <video
        ref={videoRef}
        src={SLOTH_TRUCK_VIDEO}
        className="ab-media-video"
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        aria-label="Illustration of THE ORIGINAL sloth delivery truck bringing Palasa cashews"
      />
    </div>
  );
}

/**
 * Interactive cursor-lens portrait reveal:
 * Shows the warm Ghibli illustration on top. Hovering or moving the mouse
 * opens a smooth feathered spotlight revealing the real Chennuru family
 * photograph underneath wherever the pointer moves. Clicking or tapping
 * smoothly expands/collapses the full real photo (also works on touch & keyboard).
 */
function FamilyPortraitReveal() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);

  // Smoothed vs target lens coordinates & radius stored in refs for 60fps zero-re-render tracking
  const currentRef = useRef({ x: 240, y: 240, r: 0 });
  const targetRef = useRef({ x: 240, y: 240, r: 0 });
  const lastTimeRef = useRef(0);

  const [isHovering, setIsHovering] = useState(false);
  const [isFull, setIsFull] = useState(false);

  const applyVars = useCallback(() => {
    const el = stageRef.current;
    if (!el) return;
    const { x, y, r } = currentRef.current;
    el.style.setProperty('--lens-x', `${x.toFixed(1)}px`);
    el.style.setProperty('--lens-y', `${y.toFixed(1)}px`);
    el.style.setProperty('--lens-r', `${Math.max(0, r).toFixed(1)}px`);
  }, []);

  const ensureLoop = useCallback(() => {
    if (rafRef.current !== null || typeof window === 'undefined') return;
    lastTimeRef.current = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(48, Math.max(4, now - lastTimeRef.current));
      lastTimeRef.current = now;
      // Smooth exponential follow (snappy yet silky)
      const posAlpha = 1 - Math.exp(-dt * 0.022);
      const radAlpha = 1 - Math.exp(-dt * 0.015);

      const cur = currentRef.current;
      const tgt = targetRef.current;

      cur.x += (tgt.x - cur.x) * posAlpha;
      cur.y += (tgt.y - cur.y) * posAlpha;
      cur.r += (tgt.r - cur.r) * radAlpha;

      applyVars();

      const settled =
        Math.abs(tgt.x - cur.x) < 0.35 &&
        Math.abs(tgt.y - cur.y) < 0.35 &&
        Math.abs(tgt.r - cur.r) < 0.45;

      if (settled) {
        cur.x = tgt.x;
        cur.y = tgt.y;
        cur.r = tgt.r;
        applyVars();
        rafRef.current = null;
      } else {
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, [applyVars]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  const getLensRadius = (rect: DOMRect, full: boolean) => {
    if (full) return Math.hypot(rect.width, rect.height) * 1.15;
    return Math.min(185, Math.max(115, rect.width * 0.34));
  };

  const updatePointer = (clientX: number, clientY: number, snapPosition = false, full = isFull) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    targetRef.current.x = x;
    targetRef.current.y = y;
    targetRef.current.r = getLensRadius(rect, full);
    if (snapPosition) {
      currentRef.current.x = x;
      currentRef.current.y = y;
    }
    ensureLoop();
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    setIsHovering(true);
    updatePointer(e.clientX, e.clientY, true, isFull);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' && !isHovering) return;
    setIsHovering(true);
    updatePointer(e.clientX, e.clientY, false, isFull);
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    setIsHovering(false);
    if (!isFull) {
      targetRef.current.r = 0;
      ensureLoop();
    }
  };

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nextFull = !isFull;
    setIsFull(nextFull);

    // Center on click point (or center if triggered via keyboard)
    const x = e.clientX ? e.clientX - rect.left : rect.width / 2;
    const y = e.clientY ? e.clientY - rect.top : rect.height / 2;
    targetRef.current.x = x;
    targetRef.current.y = y;
    if (nextFull) {
      targetRef.current.r = getLensRadius(rect, true);
    } else {
      targetRef.current.r = isHovering ? getLensRadius(rect, false) : 0;
    }
    ensureLoop();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const el = stageRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const nextFull = !isFull;
      setIsFull(nextFull);
      targetRef.current.x = rect.width / 2;
      targetRef.current.y = rect.height / 2;
      currentRef.current.x = rect.width / 2;
      currentRef.current.y = rect.height / 2;
      targetRef.current.r = nextFull ? getLensRadius(rect, true) : 0;
      ensureLoop();
    }
  };

  return (
    <div className="ab-reveal-col">
      <div
        ref={stageRef}
        role="button"
        tabIndex={0}
        aria-pressed={isFull}
        aria-label="Chennuru family portrait. Hover to reveal the real photograph underneath, or press to toggle full photo."
        className={`ab-reveal-stage ${isHovering ? 'is-hovering' : ''} ${isFull ? 'is-full' : ''}`}
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
      >
        {/* Top visible portrait: Ghibli illustration */}
        <img
          src={FAMILY_MEDIA.illustrated}
          alt="Illustrated portrait of the Chennuru family from Palasa"
          width={840}
          height={860}
          className="ab-reveal-img"
          loading="eager"
          decoding="async"
        />

        {/* Backside original photograph revealed cleanly through cursor spotlight */}
        <div className="ab-reveal-layer-real" aria-hidden="true">
          <img
            src={FAMILY_MEDIA.real}
            alt=""
            width={840}
            height={860}
            className="ab-reveal-img"
            loading="eager"
            decoding="async"
          />
        </div>

        {/* Subtle gold lens ring */}
        <span className="ab-reveal-ring" aria-hidden="true" />
      </div>
    </div>
  );
}

type PillarItem = {
  id: string;
  label: string;
  reel: string[];
  suffix?: string;
  title: string;
  body: string;
  delayMs: number;
  durationMs: number;
};

const STANDARD_PILLARS: PillarItem[] = [
  {
    id: 'grade',
    label: '1',
    reel: ['0', '1'],
    title: 'One grade per pack',
    body: 'No mixing of sizes. Whole grades stay whole, and splits are sold honestly as splits.',
    delayMs: 180,
    durationMs: 1750,
  },
  {
    id: 'partners',
    label: '6+',
    reel: ['0', '1', '2', '3', '4', '5', '6'],
    suffix: '+',
    title: 'Palasa processing partners',
    body: 'Every partner in the Palasa belt holds GST and FSSAI registrations, so real stock is always ready.',
    delayMs: 340,
    durationMs: 2400,
  },
  {
    id: 'additives',
    label: '0',
    reel: ['5', '4', '3', '2', '1', '0'],
    title: 'Added colours or preservatives',
    body: 'Just pure Palasa cashews, packed properly and delivered directly to your door.',
    delayMs: 500,
    durationMs: 2200,
  },
];

function StandardPillars({ inView }: { inView: boolean }) {
  return (
    <ul className={`ab-pillars ${inView ? 'is-inview' : ''}`}>
      {STANDARD_PILLARS.map((item, idx) => {
        const finalOffset = item.reel.length - 1;
        return (
          <li
            key={item.id}
            className="ab-pillar ab-rise"
            style={{ ['--stagger' as string]: `${260 + idx * 160}ms` }}
          >
            <span className="ab-pillar-num" aria-label={item.label}>
              <span className="ab-odo-window" aria-hidden="true">
                <span
                  className="ab-odo-reel"
                  style={{
                    transform: inView ? `translate3d(0, -${finalOffset * 100}%, 0)` : 'translate3d(0, 0, 0)',
                    transitionDelay: inView ? `${item.delayMs}ms` : '0ms',
                    transitionDuration: inView ? `${item.durationMs}ms` : '0ms',
                  }}
                >
                  {item.reel.map((digit, dIdx) => (
                    <span key={`${item.id}-${dIdx}`} className="ab-odo-digit">
                      {digit}
                    </span>
                  ))}
                </span>
              </span>
              {item.suffix && (
                <span
                  className="ab-odo-suffix"
                  style={{
                    transitionDelay: inView ? `${item.delayMs + item.durationMs - 380}ms` : '0ms',
                  }}
                  aria-hidden="true"
                >
                  {item.suffix}
                </span>
              )}
            </span>
            <h3 className="ab-pillar-title">{item.title}</h3>
            <p className="ab-pillar-body">{item.body}</p>
          </li>
        );
      })}
    </ul>
  );
}

export default function AboutPage() {
  const [heroReady, setHeroReady] = useState(false);
  const [familyRef, familyInView] = useSectionInView<HTMLElement>(0.12);
  const [standardRef, standardInView] = useSectionInView<HTMLElement>(0.14);
  const [notesRef, notesInView] = useSectionInView<HTMLElement>(0.14);
  const [packRef, packInView] = useSectionInView<HTMLElement>(0.14);
  const [doorstepRef, doorstepInView] = useSectionInView<HTMLElement>(0.14);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const id = window.requestAnimationFrame(() => setHeroReady(true));
    return () => window.cancelAnimationFrame(id);
  }, []);

  return (
    <PageShell
      title="About The Original | The Chennuru Family & Palasa Cashews"
      description="We are the Chennuru family from Palasa, India's cashew capital. Carrying our father's dry fruits legacy forward to share real Palasa cashews with the world."
    >
      <div className="ab-page">
        {/* 1. Hero — Drone shot video first */}
        <section className={`ab-hero ${heroReady ? 'is-inview' : ''}`}>
          <div className="cp-wrap">
            <div className="ab-hero-kicker ab-rise" style={{ ['--stagger' as string]: '0ms' }}>
              <span className="ab-kicker-line" aria-hidden="true" />
              <span className="ab-kicker-text">Palasa · Andhra Pradesh</span>
              <span className="ab-kicker-line" aria-hidden="true" />
            </div>

            <div className="about-drone-card ab-drone-frame ab-scale-in" style={{ ['--stagger' as string]: '120ms' }}>
              <LazyDroneVideo />
            </div>

            <div className="ab-hero-copy">
              <h1 className="ab-hero-title ab-rise" style={{ ['--stagger' as string]: '280ms' }}>
                We are from Palasa.
              </h1>
              <p className="ab-hero-poetic ab-rise" style={{ ['--stagger' as string]: '420ms' }}>
                Few towns hold a single harvest up to the morning sun. Ours does.
              </p>
              <p className="ab-hero-sub ab-rise" style={{ ['--stagger' as string]: '560ms' }}>
                A small coastal town in Andhra Pradesh where cashew is not a product—it is a
                generational way of life.
              </p>

              <ul
                className="ab-hero-marks ab-rise"
                style={{ ['--stagger' as string]: '700ms' }}
                aria-label="Palasa heritage highlights"
              >
                <li>India&apos;s Cashew Capital</li>
                <li>Generations of Craft</li>
                <li>Direct From Origin</li>
              </ul>
            </div>
          </div>
        </section>

        {/* 2. Who we are — Chennuru family portrait hover reveal + minimal story */}
        <section
          ref={familyRef}
          className={`ab-family ${familyInView ? 'is-inview' : ''}`}
          aria-labelledby="ab-who-heading"
        >
          <div className="cp-wrap">
            <div className="ab-family-grid">
              <div className="ab-scale-in" style={{ ['--stagger' as string]: '60ms' }}>
                <FamilyPortraitReveal />
              </div>

              <div className="ab-story-col">
                <p className="cp-eyebrow ab-rise" style={{ ['--stagger' as string]: '120ms' }}>
                  Who we are
                </p>
                <h2
                  id="ab-who-heading"
                  className="ab-story-heading ab-rise"
                  style={{ ['--stagger' as string]: '240ms' }}
                >
                  The Chennuru family, from Palasa.
                </h2>
                <p className="ab-story-body ab-rise" style={{ ['--stagger' as string]: '360ms' }}>
                  We are the Chennuru family from Palasa. Our father spent years deep in the dry
                  fruits trade, knowing every harvest, grade, and crunch firsthand.
                </p>
                <p className="ab-story-body ab-rise" style={{ ['--stagger' as string]: '480ms' }}>
                  As a son, I wanted to carry his experience forward—and bring real Palasa cashews
                  to people around the world through retail and online visibility.
                </p>
                <blockquote
                  className="ab-story-quote ab-rise"
                  style={{ ['--stagger' as string]: '600ms' }}
                >
                  These are not ordinary everyday cashews. These are Palasa cashews—try them once,
                  and you will know what makes them special.
                </blockquote>
                <p className="ab-story-sig ab-rise" style={{ ['--stagger' as string]: '720ms' }}>
                  — Chennuru Dhanavardhana, Founder
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Our standard — concise Palasa commitment */}
        <section
          ref={standardRef}
          className={`ab-standard ${standardInView ? 'is-inview' : ''}`}
          aria-labelledby="ab-standard-heading"
        >
          <div className="cp-wrap">
            <div className="ab-standard-head">
              <p className="cp-eyebrow ab-rise" style={{ ['--stagger' as string]: '0ms' }}>
                Our standard
              </p>
              <h2
                id="ab-standard-heading"
                className="cp-h2 ab-rise"
                style={{ ['--stagger' as string]: '110ms' }}
              >
                One grade. Zero shortcuts.
              </h2>
              <p className="cp-lead ab-rise" style={{ ['--stagger' as string]: '220ms' }}>
                Palasa is known across India as the cashew capital—yet outside town, real kernels
                get mixed, broken, and packed without care. We built The Original to keep it honest.
              </p>
            </div>

            <StandardPillars inView={standardInView} />
          </div>
        </section>

        {/* 4. Our Brand Mascot — The Sloth of THE ORIGINAL */}
        <section
          ref={notesRef}
          className={`ab-mascot ${notesInView ? 'is-inview' : ''}`}
          aria-labelledby="ab-mascot-heading"
        >
          <div className="cp-wrap">
            <div className="ab-mascot-grid">
              <div className="ab-mascot-copy">
                <p className="cp-eyebrow ab-rise" style={{ ['--stagger' as string]: '0ms' }}>
                  OUR BRAND MASCOT
                </p>
                <h2
                  id="ab-mascot-heading"
                  className="ab-mascot-title ab-rise"
                  style={{ ['--stagger' as string]: '110ms' }}
                >
                  Meet the Sloth of THE ORIGINAL
                </h2>
                <p className="ab-mascot-intro ab-rise" style={{ ['--stagger' as string]: '220ms' }}>
                  The sloth is the brand mascot of THE ORIGINAL, a premium cashew brand from Palasa,
                  Andhra Pradesh. It stands for one simple idea: snacking the easy way.
                </p>

                <div className="ab-mascot-points">
                  <div
                    className="ab-mascot-point ab-rise"
                    style={{ ['--stagger' as string]: '330ms' }}
                  >
                    <h3 className="ab-mascot-subhead">Why a sloth?</h3>
                    <p className="ab-mascot-body">
                      Sloths love to take it slow. So do most of us at snack time. No cooking, no
                      prep. Just open the pack and enjoy whole Palasa cashews, a source of plant
                      protein.
                    </p>
                  </div>

                  <div
                    className="ab-mascot-point ab-rise"
                    style={{ ['--stagger' as string]: '450ms' }}
                  >
                    <h3 className="ab-mascot-subhead">Slow sloth, serious quality</h3>
                    <p className="ab-mascot-body">
                      Our sloth may be relaxed, but we are not. Every pack is properly graded, with
                      no mixed grades and no broken pieces in our whole cashews.
                    </p>
                  </div>
                </div>

                <p
                  className="ab-mascot-closing ab-rise"
                  style={{ ['--stagger' as string]: '560ms' }}
                >
                  You relax. We bring Palasa to your door.
                </p>
              </div>

              <div
                className="ab-mascot-visual ab-scale-in"
                style={{ ['--stagger' as string]: '180ms' }}
              >
                <div className="ab-mascot-stage">
                  <PixelImage
                    src={SLOTH_MASCOT_IMG}
                    alt="The Sloth mascot of THE ORIGINAL holding a pouch of Palasa cashews"
                    width={413}
                    height={635}
                    customGrid={{ rows: 4, cols: 6 }}
                    grayscaleAnimation
                    className="ab-mascot-pixel"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. From Palasa to you — pack & bowl photo LEFT, text RIGHT (image first on mobile too) */}
        <section
          ref={packRef}
          className={`ab-split ab-split-pack ${packInView ? 'is-inview' : ''}`}
          aria-labelledby="ab-pack-heading"
        >
          <div className="cp-wrap">
            <div className="ab-split-grid ab-split-grid-pack">
              <div
                className="ab-split-media ab-scale-in"
                style={{ ['--stagger' as string]: '100ms' }}
              >
                <div className="ab-media-frame ab-media-frame-dark">
                  <PixelImage
                    src={PACK_BOWL_IMG}
                    alt="THE ORIGINAL Palasa cashew pack beside a glass bowl of whole cashews"
                    width={952}
                    height={1269}
                    customGrid={{ rows: 4, cols: 6 }}
                    grayscaleAnimation
                  />
                </div>
              </div>

              <div className="ab-split-copy">
                <p className="cp-eyebrow ab-rise" style={{ ['--stagger' as string]: '0ms' }}>
                  FROM PALASA TO YOU
                </p>
                <h2
                  id="ab-pack-heading"
                  className="ab-split-title ab-rise"
                  style={{ ['--stagger' as string]: '110ms' }}
                >
                  This is THE ORIGINAL
                </h2>
                <p className="ab-split-body ab-rise" style={{ ['--stagger' as string]: '220ms' }}>
                  Whole cashews from Palasa, sorted by grade and packed with care. No mixed grades,
                  no broken pieces.
                </p>
                <p
                  className="ab-split-closing ab-rise"
                  style={{ ['--stagger' as string]: '330ms' }}
                >
                  Grown in Palasa. Graded with care.
                </p>
                <div className="ab-split-action ab-rise" style={{ ['--stagger' as string]: '430ms' }}>
                  <Link to="/products" className="cp-btn cp-btn-primary">
                    See grades and prices
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 6. At your doorstep — centered sloth truck video with centered editorial copy below */}
        <section
          ref={doorstepRef}
          className={`ab-doorstep ${doorstepInView ? 'is-inview' : ''}`}
          aria-labelledby="ab-doorstep-heading"
        >
          <div className="cp-wrap">
            <div className="ab-doorstep-stack">
              <div
                className="ab-doorstep-media ab-scale-in"
                style={{ ['--stagger' as string]: '60ms' }}
              >
                <DoorstepTruckVideo />
                <p className="ab-doorstep-note">AI-generated illustration.</p>
              </div>

              <div className="ab-doorstep-copy">
                <p className="cp-eyebrow ab-rise" style={{ ['--stagger' as string]: '180ms' }}>
                  AT YOUR DOORSTEP
                </p>
                <h2
                  id="ab-doorstep-heading"
                  className="ab-split-title ab-rise"
                  style={{ ['--stagger' as string]: '290ms' }}
                >
                  Palasa is on the way
                </h2>
                <p className="ab-doorstep-body ab-rise" style={{ ['--stagger' as string]: '400ms' }}>
                  You don&apos;t have to visit Palasa to taste its cashews. Order from home and we
                  deliver across India.
                </p>
                <div
                  className="ab-doorstep-action ab-rise"
                  style={{ ['--stagger' as string]: '510ms' }}
                >
                  <Link to="/products" className="ab-btn-shop">
                    Shop Now
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </PageShell>
  );
}
