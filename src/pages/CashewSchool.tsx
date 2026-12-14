import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import KnowYourSizes from '../components/KnowYourSizes';
import DeliveryRoute from '../components/DeliveryRoute';
import MediaSlot from '../components/school/MediaSlot';
import SlothQuote from '../components/school/SlothQuote';
import ComparisonSlider from '../components/school/ComparisonSlider';
import LessonPicker from '../components/school/LessonPicker';
import LessonTreeSteps from '../components/school/LessonTreeSteps';
import CheatSheetCard from '../components/school/CheatSheetCard';
import { SCHOOL, SCHOOL_META, isToConfirm } from '../config/school.content';
import { usePageMeta } from '../usePageMeta';
import '../styles/cashew-school.css';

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

const LESSON_COUNT = SCHOOL.lessons.length;

export default function CashewSchool() {
  usePageMeta(SCHOOL_META.title, SCHOOL_META.description, {
    title: SCHOOL_META.title,
    description: SCHOOL_META.description,
  });

  const [searchParams] = useSearchParams();
  const debugMode = searchParams.get('debug') === '1';

  const [reducedMotion, setReducedMotion] = useState<boolean>(getReducedMotion);
  const [lowEnd] = useState<boolean>(getIsLowEnd);

  const [activeLesson, setActiveLesson] = useState<number>(0); // 0 = hero/none, 1..7 = active lesson
  const [chipVisible, setChipVisible] = useState<boolean>(false);
  const [railLabelVisible, setRailLabelVisible] = useState<boolean>(false);
  const [revealedRooms, setRevealedRooms] = useState<Record<number, boolean>>((): Record<number, boolean> =>
    getReducedMotion() ? { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true, 8: true } : {},
  );

  const roomRefs = useRef<Array<HTMLElement | null>>([]);
  const mobileBarFillRef = useRef<HTMLSpanElement | null>(null);
  const scrollIdleTimerRef = useRef<number | null>(null);
  const railLabelTimerRef = useRef<number | null>(null);

  // Sync live OS reduced-motion preference
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => {
      setReducedMotion(e.matches);
      if (e.matches) {
        setRevealedRooms({ 1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true, 8: true });
      }
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Room entrance observer: runs once as each room enters the viewport (tall Lesson 3 is always visible)
  useEffect(() => {
    if (reducedMotion || typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const roomNum = Number((entry.target as HTMLElement).dataset.roomId || 0);
            if (roomNum > 0) {
              setRevealedRooms((prev) => (prev[roomNum] ? prev : { ...prev, [roomNum]: true }));
              obs.unobserve(entry.target);
            }
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0 },
    );

    roomRefs.current.forEach((node) => {
      if (node) obs.observe(node);
    });
    return () => obs.disconnect();
  }, [reducedMotion]);

  // Active lesson tracker using viewport probe (works accurately for both normal rooms and tall 600svh Lesson 3)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let raf = 0;

    const computeActiveLesson = () => {
      raf = 0;
      const vh = window.innerHeight || 800;
      const probeY = vh * 0.38;

      let nextId = 0;
      let bestOverlap = 0;

      for (let i = 0; i < LESSON_COUNT; i++) {
        const node = roomRefs.current[i];
        if (!node) continue;
        const rect = node.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom >= probeY) {
          nextId = i + 1;
          break;
        }
        const overlap = Math.max(0, Math.min(rect.bottom, vh) - Math.max(rect.top, 0));
        if (overlap > bestOverlap) {
          bestOverlap = overlap;
          nextId = i + 1;
        }
      }

      if (nextId > 0) {
        setActiveLesson((prev) => {
          if (prev === nextId) return prev;
          try {
            window.history.replaceState(window.history.state, '', `#lesson-${nextId}`);
          } catch {
            /* ignore history restrictions */
          }
          setRailLabelVisible(true);
          if (railLabelTimerRef.current !== null) window.clearTimeout(railLabelTimerRef.current);
          railLabelTimerRef.current = window.setTimeout(() => setRailLabelVisible(false), 2000);
          return nextId;
        });
      }
    };

    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(computeActiveLesson);
    };

    computeActiveLesson();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);

    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (raf) window.cancelAnimationFrame(raf);
      if (railLabelTimerRef.current !== null) window.clearTimeout(railLabelTimerRef.current);
    };
  }, []);

  // Mobile 2px top gold progress bar + scroll-triggered floating "Lesson X of 7" chip
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let raf = 0;

    const updateBar = () => {
      raf = 0;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const pct = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      if (mobileBarFillRef.current) {
        mobileBarFillRef.current.style.transform = `scaleX(${pct.toFixed(4)})`;
      }
      if (window.scrollY > 180) {
        setChipVisible(true);
        if (scrollIdleTimerRef.current !== null) window.clearTimeout(scrollIdleTimerRef.current);
        scrollIdleTimerRef.current = window.setTimeout(() => setChipVisible(false), 1800);
      } else {
        setChipVisible(false);
      }
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(updateBar);
    };

    updateBar();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
      if (scrollIdleTimerRef.current !== null) window.clearTimeout(scrollIdleTimerRef.current);
    };
  }, []);

  const scrollToLesson = useCallback(
    (lessonId: number) => {
      if (typeof document === 'undefined') return;
      const target = document.getElementById(`lesson-${lessonId}`);
      if (!target) return;
      target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    },
    [reducedMotion],
  );

  const l1 = SCHOOL.lessons[0];
  const l2 = SCHOOL.lessons[1];
  const l3 = SCHOOL.lessons[2];
  const l4 = SCHOOL.lessons[3];
  const l5 = SCHOOL.lessons[4];
  const l6 = SCHOOL.lessons[5];
  const l7 = SCHOOL.lessons[6];

  const l2BodyPending = isToConfirm(l2.body);
  const currentLessonNum = activeLesson > 0 ? activeLesson : 1;

  return (
    <>
      <Nav />

      {/* Mobile 2px gold progress bar under header + floating "Lesson X of 7" chip while scrolling */}
      <div className="cs-mobile-progress" aria-hidden="true">
        <span ref={mobileBarFillRef} className="cs-mobile-progress-fill" />
      </div>
      <div
        className={`cs-mobile-chip${chipVisible && activeLesson > 0 ? ' is-visible' : ''}`}
        aria-live="off"
        aria-hidden={!chipVisible || activeLesson === 0}
      >
        Lesson {currentLessonNum} of {LESSON_COUNT}
      </div>

      {/* Desktop slim fixed left rail with 7 dots + transient "Lesson X of 7" label */}
      <nav className="cs-rail" aria-label="Cashew School lesson progress">
        <ul className="cs-rail-dots">
          {SCHOOL.lessons.map((lesson) => {
            const isActive = activeLesson === lesson.id;
            return (
              <li key={lesson.id}>
                <button
                  type="button"
                  className={`cs-rail-dot${isActive ? ' is-active' : ''}`}
                  aria-label={`Go to lesson ${lesson.id}: ${lesson.title}`}
                  aria-current={isActive ? 'step' : undefined}
                  onClick={() => scrollToLesson(lesson.id)}
                />
              </li>
            );
          })}
        </ul>
        <span
          className={`cs-rail-label${railLabelVisible && activeLesson > 0 ? ' is-visible' : ''}`}
          aria-live="off"
        >
          Lesson {currentLessonNum} of {LESSON_COUNT}
        </span>
      </nav>

      <main className="cs-page">
        {/* ── HERO (Cream) ── */}
        <header className="cs-hero">
          <div className="cs-wrap cs-hero-inner">
            <p className="cs-eyebrow">{SCHOOL_META.eyebrow}</p>
            <h1 className="cs-h1">{SCHOOL.title}</h1>
            <p className="cs-subtitle">{SCHOOL.subtitle}</p>
            <p className="cs-read-meta">{SCHOOL_META.readMeta}</p>

            <a
              href="#lesson-1"
              className="cs-scroll-cue"
              onClick={(e) => {
                e.preventDefault();
                scrollToLesson(1);
              }}
            >
              <span>{SCHOOL_META.scrollCue}</span>
              <span className="cs-scroll-line" aria-hidden="true" />
            </a>
          </div>
        </header>

        {/* ── LESSON 01 (Navy): What does the W mean? ── */}
        <section
          id="lesson-1"
          ref={(el) => {
            roomRefs.current[0] = el;
          }}
          data-room-id="1"
          data-lesson-id="1"
          className={`cs-room cs-room-navy${revealedRooms[1] ? ' is-revealed' : ''}`}
          aria-labelledby="cs-h-1"
        >
          <div className="cs-wrap">
            <div className="cs-room-head cs-stagger-1">
              <span className="cs-numeral" aria-hidden="true">01</span>
              <div className="cs-head-text">
                <h2 id="cs-h-1" className="cs-h2">{l1.title}</h2>
                <p className="cs-body">{l1.body}</p>
              </div>
              <SlothQuote quote={l1.sloth} tone="navy" />
            </div>

            <div className="cs-interaction cs-stagger-2">
              <KnowYourSizes embedded embeddedHeadline={SCHOOL_META.lesson1Headline} />
            </div>
          </div>
        </section>

        {/* ── LESSON 02 (Cream): Which one should I buy? ── */}
        <section
          id="lesson-2"
          ref={(el) => {
            roomRefs.current[1] = el;
          }}
          data-room-id="2"
          data-lesson-id="2"
          className={`cs-room cs-room-cream${revealedRooms[2] ? ' is-revealed' : ''}`}
          aria-labelledby="cs-h-2"
        >
          <div className="cs-wrap">
            <div className="cs-room-head cs-stagger-1">
              <span className="cs-numeral" aria-hidden="true">02</span>
              <div className="cs-head-text">
                <h2 id="cs-h-2" className="cs-h2">{l2.title}</h2>
                {!l2BodyPending && <p className="cs-body">{l2.body}</p>}
                {l2BodyPending && debugMode && (
                  <p className="cs-debug-chip">TO CONFIRM — edit lessons[1].body in school.content.ts</p>
                )}
              </div>
              <SlothQuote quote={l2.sloth} tone="cream" />
            </div>

            <div className="cs-interaction cs-stagger-2">
              <LessonPicker debugMode={debugMode} />
            </div>
          </div>
        </section>

        {/* ── LESSON 03 (Navy): Tree to doorstep in 6 steps ── */}
        <section
          id="lesson-3"
          ref={(el) => {
            roomRefs.current[2] = el;
          }}
          data-room-id="3"
          data-lesson-id="3"
          className="cs-room cs-room-navy cs-room-tree is-revealed"
          aria-labelledby="cs-h-3"
        >
          <div className="cs-wrap">
            <div className="cs-room-head cs-stagger-1">
              <span className="cs-numeral" aria-hidden="true">03</span>
              <div className="cs-head-text">
                <h2 id="cs-h-3" className="cs-h2">{l3.title}</h2>
              </div>
              <SlothQuote quote={l3.sloth} tone="navy" />
            </div>

            <div className="cs-interaction cs-tree-interaction">
              <LessonTreeSteps steps={l3.steps} lowEnd={lowEnd} reducedMotion={reducedMotion} />
            </div>
          </div>
        </section>

        {/* ── LESSON 04 (Cream): Why Palasa? ── */}
        <section
          id="lesson-4"
          ref={(el) => {
            roomRefs.current[3] = el;
          }}
          data-room-id="4"
          data-lesson-id="4"
          className={`cs-room cs-room-cream${revealedRooms[4] ? ' is-revealed' : ''}`}
          aria-labelledby="cs-h-4"
        >
          <div className="cs-wrap">
            <div className="cs-room-head cs-stagger-1">
              <span className="cs-numeral" aria-hidden="true">04</span>
              <div className="cs-head-text">
                <h2 id="cs-h-4" className="cs-h2">{l4.title}</h2>
              </div>
              <SlothQuote quote={l4.sloth} tone="cream" />
            </div>
          </div>

          {/* Full-bleed Palasa hero MediaSlot with large pull quote over contrast-safe navy overlay */}
          <div className="cs-palasa-bleed cs-stagger-2">
            <MediaSlot
              basePath={l4.media.hero}
              alt="Palasa cashew farms and village in Andhra Pradesh"
              caption={l4.media.heroCaption}
              aspect="16/9"
              tone="navy"
              lowEnd={lowEnd}
              reducedMotion={reducedMotion}
              className="cs-palasa-hero-slot"
            />
            <div className="cs-palasa-overlay">
              <div className="cs-wrap">
                <blockquote className="cs-pull-quote">{l4.pull}</blockquote>
              </div>
            </div>
          </div>

          <div className="cs-wrap">
            <div className="cs-palasa-grid cs-stagger-3">
              <p className="cs-body cs-palasa-body">{l4.body}</p>

              <figure className="cs-founder-figure">
                <MediaSlot
                  basePath={l4.media.founder}
                  alt="Founder of The Original in Palasa"
                  caption={l4.media.founderCaption}
                  aspect="4/5"
                  tone="cream"
                  shape="arch"
                  lowEnd={lowEnd}
                  reducedMotion={reducedMotion}
                />
                <figcaption className="cs-founder-caption">{SCHOOL_META.founderCaption}</figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* ── LESSON 05 (Navy): How to spot a mixed pack ── */}
        <section
          id="lesson-5"
          ref={(el) => {
            roomRefs.current[4] = el;
          }}
          data-room-id="5"
          data-lesson-id="5"
          className={`cs-room cs-room-navy${revealedRooms[5] ? ' is-revealed' : ''}`}
          aria-labelledby="cs-h-5"
        >
          <div className="cs-wrap">
            <div className="cs-room-head cs-stagger-1">
              <span className="cs-numeral" aria-hidden="true">05</span>
              <div className="cs-head-text">
                <h2 id="cs-h-5" className="cs-h2">{l5.title}</h2>
              </div>
              <SlothQuote quote={l5.sloth} tone="navy" />
            </div>

            <div className="cs-interaction cs-stagger-2">
              <ComparisonSlider
                leftLabel="MIXED"
                rightLabel="GRADED"
                ariaLabel="Before and after comparison slider: mixed cashew pack versus single-grade pack"
                aspect="16/9"
                tone="navy"
                leftContent={
                  <MediaSlot
                    basePath={l5.media.mixed}
                    alt="Mixed cashew pack with uneven kernel sizes and crumbs"
                    caption={l5.media.mixedCaption}
                    aspect="16/9"
                    tone="navy"
                    placeholderKind="mixed"
                    lowEnd={lowEnd}
                    reducedMotion={reducedMotion}
                    className="cs-compare-media"
                  />
                }
                rightContent={
                  <MediaSlot
                    basePath={l5.media.graded}
                    alt="Single-grade cashew pack with uniform whole kernels"
                    caption={l5.media.gradedCaption}
                    aspect="16/9"
                    tone="navy"
                    placeholderKind="graded"
                    lowEnd={lowEnd}
                    reducedMotion={reducedMotion}
                    className="cs-compare-media"
                  />
                }
              />

              <ul className="cs-spot-list">
                {l5.points.map((point, idx) => (
                  <li
                    key={point}
                    className="cs-spot-item"
                    style={{ ['--cs-i' as string]: idx }}
                  >
                    <span className="cs-spot-mark" aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <p className="cs-spot-closing">{l5.closing}</p>
            </div>
          </div>
        </section>

        {/* ── LESSON 06 (Cream): How to store cashews ── */}
        <section
          id="lesson-6"
          ref={(el) => {
            roomRefs.current[5] = el;
          }}
          data-room-id="6"
          data-lesson-id="6"
          className={`cs-room cs-room-cream${revealedRooms[6] ? ' is-revealed' : ''}`}
          aria-labelledby="cs-h-6"
        >
          <div className="cs-wrap">
            <div className="cs-room-head cs-stagger-1">
              <span className="cs-numeral" aria-hidden="true">06</span>
              <div className="cs-head-text">
                <h2 id="cs-h-6" className="cs-h2">{l6.title}</h2>
              </div>
              <SlothQuote quote={l6.sloth} tone="cream" />
            </div>

            <div className="cs-interaction cs-stagger-2">
              <ul className="cs-store-list">
                {l6.points.map((point, idx) => (
                  <li
                    key={point}
                    className="cs-store-item"
                    style={{ ['--cs-i' as string]: idx }}
                  >
                    <svg
                      className="cs-store-tick"
                      viewBox="0 0 28 28"
                      width="28"
                      height="28"
                      fill="none"
                      aria-hidden="true"
                    >
                      <circle cx="14" cy="14" r="12.5" className="cs-tick-ring" />
                      <path
                        d="M8.5 14.5 L12.2 18.2 L19.5 10.2"
                        className="cs-tick-path"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span className="cs-store-text">{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ── LESSON 07 (Navy): How home delivery works ── */}
        <section
          id="lesson-7"
          ref={(el) => {
            roomRefs.current[6] = el;
          }}
          data-room-id="7"
          data-lesson-id="7"
          className={`cs-room cs-room-navy${revealedRooms[7] ? ' is-revealed' : ''}`}
          aria-labelledby="cs-h-7"
        >
          <div className="cs-wrap">
            <div className="cs-room-head cs-stagger-1">
              <span className="cs-numeral" aria-hidden="true">07</span>
              <div className="cs-head-text">
                <h2 id="cs-h-7" className="cs-h2">{l7.title}</h2>
                <p className="cs-body">{l7.body}</p>
              </div>
              <SlothQuote quote={l7.sloth} tone="navy" />
            </div>

            <div className="cs-interaction cs-stagger-2">
              <DeliveryRoute
                mode="scroll"
                origin="Palasa"
                destinationCity="Your city"
                showHub
                className="cs-delivery-route"
              />
            </div>
          </div>
        </section>

        {/* ── CHEAT SHEET + CTA + CLOSING (Cream) ── */}
        <section
          id="cheat-sheet"
          ref={(el) => {
            roomRefs.current[7] = el;
          }}
          data-room-id="8"
          className={`cs-room cs-room-cream cs-room-outro${revealedRooms[8] ? ' is-revealed' : ''}`}
          aria-labelledby="cs-cheatsheet-heading"
        >
          <div className="cs-wrap">
            <div className="cs-stagger-1">
              <CheatSheetCard />
            </div>

            <div className="cs-cta-block cs-stagger-2">
              <div className="cs-cta-actions">
                <Link to={SCHOOL.cta.href} className="cp-btn cp-btn-primary cs-cta-primary">
                  {SCHOOL.cta.label} <span aria-hidden="true">→</span>
                </Link>
                <a
                  href={SCHOOL.cta.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cs-cta-wa"
                >
                  Order on WhatsApp <span aria-hidden="true">→</span>
                </a>
              </div>

              <div className="cs-dismissed">
                <SlothQuote quote={SCHOOL.closing} tone="cream" allowFallbackEmoji />
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
