import { useEffect, useRef, useState } from 'react';
import type { SchoolStep } from '../../config/school.content';
import ComparisonSlider from './ComparisonSlider';
import MediaSlot from './MediaSlot';

export interface LessonTreeStepsProps {
  steps: readonly SchoolStep[];
  lowEnd: boolean;
  reducedMotion: boolean;
}

function SkinnyStepSlider() {
  const [failedSkinny, setFailedSkinny] = useState(false);
  const [failedPeeled, setFailedPeeled] = useState(false);

  return (
    <div className="cs-step-slider-wrap">
      <ComparisonSlider
        leftLabel="WITH SKIN"
        rightLabel="PEELED"
        ariaLabel="Reveal slider comparing skin-on cashew and peeled whole cashew"
        aspect="4/3"
        tone="navy"
        leftContent={
          <div className="cs-cashew-slide-pane">
            {!failedSkinny && (
              <img
                src="/know-sizes/cashew_skinny.webp"
                alt="Skin-on cashew kernel with its thin brown skin intact"
                width={320}
                height={420}
                loading="lazy"
                decoding="async"
                className="cs-cashew-slide-img"
                onError={() => setFailedSkinny(true)}
              />
            )}
          </div>
        }
        rightContent={
          <div className="cs-cashew-slide-pane">
            {!failedPeeled && (
              <img
                src="/know-sizes/cashew_w180.webp"
                alt="Peeled whole cashew kernel"
                width={320}
                height={420}
                loading="lazy"
                decoding="async"
                className="cs-cashew-slide-img"
                onError={() => setFailedPeeled(true)}
              />
            )}
          </div>
        }
      />
    </div>
  );
}

/**
 * Lesson 3: "Tree to doorstep in 6 steps".
 * - Desktop (>= 1024px, standard device, motion allowed): pinned sticky stage inside a
 *   6 * 100svh scroll track; thin gold vertical line grows with scroll progress (scaleY),
 *   cross-fading step text (left) and MediaSlot / Skinny slider (right) over 400 ms.
 * - Mobile (< 1024px), low-end devices, and prefers-reduced-motion: stacked vertical timeline
 *   with a gold progress line (no pinning).
 */
export default function LessonTreeSteps({ steps, lowEnd, reducedMotion }: LessonTreeStepsProps) {
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : false,
  );
  const [activeIdx, setActiveIdx] = useState<number>(0);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const lineFillRef = useRef<HTMLSpanElement | null>(null);
  const mobileTrackRef = useRef<HTMLDivElement | null>(null);
  const mobileLineRef = useRef<HTMLSpanElement | null>(null);

  const usePinned = isDesktop && !lowEnd && !reducedMotion;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // rAF-throttled scroll tracking for pinned desktop stage (transform only)
  useEffect(() => {
    if (!usePinned || typeof window === 'undefined') return;
    const track = trackRef.current;
    if (!track) return;

    let raf = 0;
    let inRange = true;

    const update = () => {
      raf = 0;
      if (typeof document !== 'undefined' && document.hidden) return;
      const rect = track.getBoundingClientRect();
      const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
      const passed = Math.max(0, Math.min(scrollable, -rect.top));
      const progress = passed / scrollable;

      if (lineFillRef.current) {
        lineFillRef.current.style.transform = `scaleY(${Math.max(0.05, progress).toFixed(4)})`;
      }

      const nextIdx = Math.min(steps.length - 1, Math.floor(progress * steps.length));
      setActiveIdx((prev) => (prev === nextIdx ? prev : nextIdx));
    };

    const schedule = () => {
      if (inRange && !raf) raf = window.requestAnimationFrame(update);
    };

    const io = new IntersectionObserver(
      (entries) => {
        inRange = entries.some((e) => e.isIntersecting);
        if (inRange) schedule();
      },
      { rootMargin: '200px 0px' },
    );
    io.observe(track);

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [steps.length, usePinned]);

  // rAF-throttled vertical timeline gold line on mobile / stacked mode
  useEffect(() => {
    if (usePinned || typeof window === 'undefined') return;
    const line = mobileLineRef.current;
    const track = mobileTrackRef.current;
    if (!line || !track) return;

    if (reducedMotion) {
      line.style.transform = 'scaleY(1)';
      return;
    }

    let raf = 0;
    let inRange = true;

    const update = () => {
      raf = 0;
      if (typeof document !== 'undefined' && document.hidden) return;
      const rect = track.getBoundingClientRect();
      const triggerY = window.innerHeight * 0.65;
      const progress = Math.max(0, Math.min(1, (triggerY - rect.top) / Math.max(1, rect.height)));
      line.style.transform = `scaleY(${progress.toFixed(4)})`;
    };

    const schedule = () => {
      if (inRange && !raf) raf = window.requestAnimationFrame(update);
    };

    const io = new IntersectionObserver(
      (entries) => {
        inRange = entries.some((e) => e.isIntersecting);
        if (inRange) schedule();
      },
      { rootMargin: '160px 0px' },
    );
    io.observe(track);

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [reducedMotion, usePinned]);

  // Allow keyboard/click jump to any step inside the pinned track
  const jumpToStep = (idx: number) => {
    setActiveIdx(idx);
    if (!usePinned || !trackRef.current || typeof window === 'undefined') return;
    const trackTop = trackRef.current.getBoundingClientRect().top + window.scrollY;
    const scrollable = Math.max(1, trackRef.current.offsetHeight - window.innerHeight);
    const targetY = trackTop + ((idx + 0.5) / steps.length) * scrollable;
    window.scrollTo({ top: targetY, behavior: 'auto' });
  };

  if (usePinned) {
    const activeStep = steps[activeIdx] ?? steps[0];
    return (
      <div
        ref={trackRef}
        className="cs-steps-pinned-track"
        style={{ ['--cs-step-count' as string]: steps.length }}
        data-tree-layout="pinned"
      >
        <div className="cs-steps-sticky">
          <div className="cs-steps-pinned-grid">
            {/* Left column: growing gold line + step list + active cross-fading text */}
            <div className="cs-steps-left">
              <div className="cs-steps-progress-rail" aria-hidden="true">
                <span className="cs-steps-progress-bg" />
                <span ref={lineFillRef} className="cs-steps-progress-fill" />
              </div>

              <div className="cs-steps-left-body">
                <div className="cs-steps-nav" role="tablist" aria-label="Six steps from tree to doorstep">
                  {steps.map((s, idx) => (
                    <button
                      key={s.n}
                      type="button"
                      role="tab"
                      aria-selected={idx === activeIdx}
                      className={`cs-step-tab${idx === activeIdx ? ' is-active' : ''}${idx < activeIdx ? ' is-passed' : ''}`}
                      onClick={() => jumpToStep(idx)}
                    >
                      <span className="cs-step-tab-num">0{s.n}</span>
                      <span className="cs-step-tab-label">{s.title}</span>
                    </button>
                  ))}
                </div>

                <div className="cs-step-active-copy" aria-live="polite">
                  <div key={activeStep.n} className="cs-step-fade-pane">
                    <p className="cs-step-counter">
                      Step {activeStep.n} of {steps.length}
                    </p>
                    <h3 className="cs-step-heading">{activeStep.title}</h3>
                    <p className="cs-step-text">{activeStep.text}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right column: active step MediaSlot (+ Skinny slider on step 4) */}
            <div className="cs-steps-right">
              <div key={activeStep.n} className="cs-step-media-fade">
                {activeStep.extra === 'skinny-slider' ? (
                  <div className="cs-step-peeling-stage">
                    <SkinnyStepSlider />
                    <MediaSlot
                      basePath={activeStep.media}
                      alt={activeStep.title}
                      caption={activeStep.caption}
                      aspect="16/9"
                      tone="navy"
                      lowEnd={lowEnd}
                      reducedMotion={reducedMotion}
                    />
                  </div>
                ) : (
                  <MediaSlot
                    basePath={activeStep.media}
                    alt={activeStep.title}
                    caption={activeStep.caption}
                    aspect="4/5"
                    tone="navy"
                    lowEnd={lowEnd}
                    reducedMotion={reducedMotion}
                    className="cs-step-media-tall"
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Stacked vertical timeline (mobile, low-end devices, and prefers-reduced-motion)
  return (
    <div ref={mobileTrackRef} className="cs-timeline" data-tree-layout="stacked">
      <div className="cs-timeline-rail" aria-hidden="true">
        <span className="cs-timeline-bg" />
        <span ref={mobileLineRef} className="cs-timeline-fill" />
      </div>

      <ol className="cs-timeline-list">
        {steps.map((step) => (
          <li key={step.n} className="cs-timeline-item">
            <span className="cs-timeline-dot" aria-hidden="true">
              {step.n}
            </span>

            <article className="cs-timeline-card">
              <MediaSlot
                basePath={step.media}
                alt={step.title}
                caption={step.caption}
                aspect="4/5"
                tone="navy"
                lowEnd={lowEnd}
                reducedMotion={reducedMotion}
                className="cs-timeline-media"
              />

              <div className="cs-timeline-copy">
                <p className="cs-step-counter">
                  Step {step.n} of {steps.length}
                </p>
                <h3 className="cs-step-heading">{step.title}</h3>
                <p className="cs-step-text">{step.text}</p>
              </div>

              {step.extra === 'skinny-slider' && <SkinnyStepSlider />}
            </article>
          </li>
        ))}
      </ol>
    </div>
  );
}
