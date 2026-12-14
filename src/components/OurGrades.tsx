import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { HOW_TO_ORDER_CARDS, HOW_TO_ORDER_COPY } from '../config/grades.config';
import DeliveryRoute from './DeliveryRoute';
import '../styles/our-grades.css';

/** How much each covered card shrinks and dims per card stacked on top of it. */
const SCALE_STEP = 0.045;
const DIM_STEP = 0.14;
const MAX_DEPTH = 3;

/**
 * "How to Order" stacking cards (From Palasa to your door).
 * Each card is position: sticky with a stepped top offset so scrolling slides each card
 * smoothly over the previous one while covered cards scale down and dim (transform + opacity only).
 */
export default function OurGrades() {
  const stackRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const innerRefs = useRef<Array<HTMLDivElement | null>>([]);
  const dimRefs = useRef<Array<HTMLSpanElement | null>>([]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;
    let active = false;

    const reset = () => {
      innerRefs.current.forEach((el) => el && (el.style.transform = ''));
      dimRefs.current.forEach((el) => el && (el.style.opacity = '0'));
    };

    const update = () => {
      raf = 0;
      if (mq.matches) return reset();
      const cards = cardRefs.current.filter((c): c is HTMLElement => Boolean(c));
      if (cards.length === 0) return;
      const tops = cards.map((c) => c.getBoundingClientRect().top);
      const stickyTops = cards.map((c) => parseFloat(getComputedStyle(c).top) || 0);

      // p[j]: how far card j has slid over card j-1 (0 = just below it, 1 = fully stacked).
      const p = cards.map((_, j) => {
        if (j === 0) return 0;
        const start = stickyTops[j - 1] + cards[j - 1].offsetHeight;
        const end = stickyTops[j];
        const span = Math.max(1, start - end);
        return Math.min(1, Math.max(0, (start - tops[j]) / span));
      });

      cards.forEach((_, i) => {
        let depth = 0;
        for (let j = i + 1; j < cards.length; j++) depth += p[j];
        depth = Math.min(depth, MAX_DEPTH);
        const inner = innerRefs.current[i];
        const dim = dimRefs.current[i];
        if (inner) inner.style.transform = depth > 0 ? `scale(${(1 - depth * SCALE_STEP).toFixed(4)})` : '';
        if (dim) dim.style.opacity = (depth * DIM_STEP).toFixed(3);
      });
    };

    const schedule = () => {
      if (active && !raf) raf = window.requestAnimationFrame(update);
    };

    // Only track scroll while the stack is near the viewport.
    const io = new IntersectionObserver(
      (entries) => {
        active = entries.some((e) => e.isIntersecting);
        if (active) schedule();
      },
      { rootMargin: '200px 0px' },
    );
    if (stackRef.current) io.observe(stackRef.current);

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    mq.addEventListener('change', schedule);
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      mq.removeEventListener('change', schedule);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section id="how-to-order" className="og-section" aria-labelledby="og-heading">
      <div className="og-container">
        <header className="og-header">
          <p className="og-eyebrow">{HOW_TO_ORDER_COPY.eyebrow}</p>
          <h2 id="og-heading" className="og-heading">
            {HOW_TO_ORDER_COPY.heading}
          </h2>
        </header>

        <div ref={stackRef} className="og-stack">
          {HOW_TO_ORDER_CARDS.map((card, i) => (
            <article
              key={card.id}
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              className={`og-card og-tone-${card.tone}`}
              style={{ ['--og-i' as string]: i }}
              aria-labelledby={`og-title-${card.id}`}
            >
              <div
                ref={(el) => {
                  innerRefs.current[i] = el;
                }}
                className="og-card-inner"
              >
                <div className="og-copy">
                  <div className="og-meta">
                    <span className="og-index">({card.index})</span>
                    <span className="og-tag">{card.tag}</span>
                  </div>

                  <div className="og-bottom">
                    <div className="og-title-block">
                      <h3 id={`og-title-${card.id}`} className="og-name">
                        {card.title}
                      </h3>
                    </div>

                    <div className="og-desc">
                      <p className="og-body">
                        {card.body}
                        {card.bulkLink && (
                          <>
                            {' '}
                            {card.bulkLink.prefix}{' '}
                            <a
                              href={card.bulkLink.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="og-inline-link"
                            >
                              {card.bulkLink.label}
                            </a>
                            .
                          </>
                        )}
                      </p>

                      {card.subBody && <p className="og-subbody">{card.subBody}</p>}

                      {card.link &&
                        (card.link.isHash ? (
                          <a href={card.link.to} className="og-cta">
                            {card.link.label} <span aria-hidden="true">→</span>
                          </a>
                        ) : (
                          <Link to={card.link.to} className="og-cta">
                            {card.link.label} <span aria-hidden="true">→</span>
                          </Link>
                        ))}
                    </div>
                  </div>
                </div>

                <div className={`og-media${card.visual.kind === 'route' ? ' og-media-route' : ''}`}>
                  {card.visual.kind === 'cutout' && (
                    <>
                      <span className="og-media-glow" aria-hidden="true" />
                      <img
                        src={card.visual.src}
                        alt={card.visual.alt}
                        width={card.visual.width}
                        height={card.visual.height}
                        loading="lazy"
                        decoding="async"
                        className="og-img"
                      />
                    </>
                  )}
                  {card.visual.kind === 'photo' && (
                    <img
                      src={card.visual.src}
                      alt={card.visual.alt}
                      width={card.visual.width}
                      height={card.visual.height}
                      loading="lazy"
                      decoding="async"
                      className="og-photo"
                    />
                  )}
                  {card.visual.kind === 'route' && (
                    <DeliveryRoute
                      mode="scroll"
                      origin={card.visual.origin}
                      destinationCity={card.visual.destinationCity}
                      showHub={card.visual.showHub}
                      className="og-route-widget"
                    />
                  )}
                </div>

                <span
                  ref={(el) => {
                    dimRefs.current[i] = el;
                  }}
                  className="og-dim"
                  aria-hidden="true"
                />
              </div>
            </article>
          ))}
        </div>

        <div className="og-footer">
          <Link to={HOW_TO_ORDER_COPY.ctaHref} className="og-footer-btn">
            {HOW_TO_ORDER_COPY.ctaLabel} <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
