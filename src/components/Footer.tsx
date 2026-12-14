import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router';
import { BRAND } from '../content/site';
import { useCatalog } from '../data/catalog';
import FooterWordmarkScene from './FooterWordmarkScene';
import '../styles/footer.css';

type FooterLink = { label: string; to: string };

const NAVIGATION: FooterLink[] = [
  { label: 'About', to: '/about' },
  { label: 'Cashew School', to: '/cashew-school' },
  { label: 'Pack Calculator', to: '/pack-calculator' },
  { label: 'TO Coins', to: '/to-coins' },
  { label: 'Bulk Orders', to: '/bulk-orders' },
  { label: 'Privacy Policy', to: '/privacy-policy' },
];

const HELP: FooterLink[] = [
  { label: 'Delivery', to: '/delivery' },
  { label: 'Returns & Support', to: '/refund-policy' },
  { label: 'FAQ', to: '/faq' },
  { label: 'Contact', to: '/contact' },
];

const LEGAL: FooterLink[] = [
  { label: 'Privacy', to: '/privacy-policy' },
  { label: 'Terms', to: '/terms-conditions' },
  { label: 'Shipping', to: '/shipping-policy' },
];

/** Iconic W180 cashew unit path centered at (0,0) for sculptural side-rim clusters. */
const CASHEW_SILHOUETTE =
  'M -18 52 C -48 36, -58 -4, -40 -38 C -22 -70, 22 -76, 46 -52 C 62 -36, 56 -12, 38 -4 C 22 4, 16 16, 26 30 C 34 44, 20 62, -2 58 C -10 57, -14 55, -18 52 Z';
const CASHEW_CREASE = 'M -22 8 C -25 -22, -4 -48, 25 -40';

interface SideCashewProps {
  cx: number;
  cy: number;
  scale: number;
  rot: number;
  flipX?: boolean;
  slot?: 1 | 2 | 3;
}

function SideCashew({ cx, cy, scale, rot, flipX = false, slot = 1 }: SideCashewProps) {
  const sx = flipX ? -scale : scale;
  const outlineWidth = Number((6 / scale).toFixed(2));
  const creaseWidth = Number((3.8 / scale).toFixed(2));
  return (
    <g className={`ft-side-cashew ft-sc-${slot}`}>
      <g transform={`translate(${cx} ${cy}) rotate(${rot}) scale(${sx} ${scale})`}>
        <path
          d={CASHEW_SILHOUETTE}
          fill="var(--gold)"
          stroke="var(--navy-deep)"
          strokeWidth={outlineWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={CASHEW_CREASE}
          fill="none"
          stroke="var(--navy-deep)"
          strokeWidth={creaseWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </g>
  );
}

/**
 * Full-width navy-to-gold transition stage featuring sculptural golden cashew side clusters
 * and our centered bold-outlined peeking Palasa cashew mascot that rises from behind the
 * bottom gold overlay, grips the rim, and breaks into a joyful living chuckle.
 */
function FooterCashewStage() {
  const stageRef = useRef<HTMLDivElement>(null);
  const tickleTimer = useRef<number | null>(null);
  const [awake, setAwake] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [tickled, setTickled] = useState(false);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setAwake(true);
          } else if (entry.boundingClientRect.top > window.innerHeight + 80) {
            // Reset only once scrolled well above the footer so coming back replays the peek-up.
            setAwake(false);
          }
        }
      },
      { threshold: 0.14 },
    );

    io.observe(el);
    return () => {
      io.disconnect();
      if (tickleTimer.current !== null) window.clearTimeout(tickleTimer.current);
    };
  }, []);

  const triggerLaugh = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setAwake(true);
    setTickled(false);
    // Restart the burst class on the next frame so repeated clicks laugh immediately.
    requestAnimationFrame(() => {
      setTickled(true);
      if (tickleTimer.current !== null) window.clearTimeout(tickleTimer.current);
      tickleTimer.current = window.setTimeout(() => setTickled(false), 1250);
    });
  };

  const onMascotKeyDown = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerLaugh();
    }
  };

  return (
    <div
      ref={stageRef}
      className={`ft-stage${awake ? ' is-awake' : ''}${tickled ? ' is-tickled' : ''}`}
    >
      {/* Continuous full-width gold rim band seamlessly joining the footer body */}
      <div className="ft-rim-bar" aria-hidden="true" />

      {/* Left asymmetric golden cashew cluster */}
      <svg
        className="ft-cluster ft-cluster-left"
        viewBox="0 0 290 260"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <clipPath id="ft-left-clip">
            <rect x="-10" y="0" width="310" height="226" />
          </clipPath>
        </defs>
        <g clipPath="url(#ft-left-clip)">
          <g className="ft-cluster-desk">
            <SideCashew cx={38} cy={166} scale={1.24} rot={8} slot={1} />
            <SideCashew cx={132} cy={188} scale={0.96} rot={-16} slot={2} />
            <SideCashew cx={222} cy={206} scale={0.72} rot={18} flipX slot={3} />
          </g>
          <g className="ft-cluster-mob">
            <SideCashew cx={18} cy={176} scale={1.04} rot={10} slot={1} />
            <SideCashew cx={72} cy={208} scale={0.62} rot={-18} slot={2} />
          </g>
        </g>
        <rect x="-4" y="224" width="298" height="40" fill="var(--gold)" />
      </svg>

      {/* Right asymmetric golden cashew cluster */}
      <svg
        className="ft-cluster ft-cluster-right"
        viewBox="910 0 290 260"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <clipPath id="ft-right-clip">
            <rect x="900" y="0" width="310" height="226" />
          </clipPath>
        </defs>
        <g clipPath="url(#ft-right-clip)">
          <g className="ft-cluster-desk">
            <SideCashew cx={1162} cy={158} scale={1.32} rot={-10} flipX slot={1} />
            <SideCashew cx={1062} cy={184} scale={0.98} rot={14} flipX slot={2} />
            <SideCashew cx={970} cy={202} scale={0.76} rot={-20} slot={3} />
          </g>
          <g className="ft-cluster-mob">
            <SideCashew cx={1184} cy={168} scale={1.1} rot={-12} flipX slot={1} />
            <SideCashew cx={1128} cy={206} scale={0.66} rot={20} flipX slot={2} />
          </g>
        </g>
        <rect x="906" y="224" width="298" height="40" fill="var(--gold)" />
      </svg>

      {/* Centered Peeking & Laughing Cashew Mascot */}
      <svg
        className="ft-mascot"
        viewBox="56 0 296 260"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="button"
        tabIndex={0}
        aria-label="Playful peeking Palasa cashew — activate to make it chuckle"
        onClick={triggerLaugh}
        onKeyDown={onMascotKeyDown}
      >
        <defs>
          {/* Clips everything below the gold horizon (y=228) so the cashew emerges cleanly from behind the bottom overlay */}
          <clipPath id="ft-mascot-clip">
            <rect x="44" y="-36" width="320" height="264" />
          </clipPath>
        </defs>

        <g clipPath="url(#ft-mascot-clip)">
          {/* Outer group: one-shot entrance rising from behind the gold overlay to the top */}
          <g className="ft-mascot-rise">
            {/* Inner group: living breathing + periodic joyful laugh cycle */}
            <g className="ft-mascot-live">
              {/* Plump Palasa W180 cashew body (base extends cleanly past y=224 so bounces never expose a gap) */}
              <path
                d="M 118 242 C 92 184, 88 118, 118 72 C 146 30, 202 26, 240 52 C 264 68, 264 102, 240 117 C 222 128, 222 146, 246 158 C 272 171, 286 196, 284 242 Z"
                fill="var(--navy-deep)"
                stroke="var(--gold)"
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Natural cashew inner kernel crease */}
              <path
                d="M 138 126 C 144 82, 188 64, 220 80"
                fill="none"
                stroke="var(--gold)"
                strokeWidth="4.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Joyful squinting crescent eyes that crinkle happily during every laugh */}
              <g className="ft-mascot-eyes">
                <path
                  d="M 154 185 C 162 169, 180 169, 188 185 C 179 178, 163 178, 154 185 Z"
                  fill="var(--gold)"
                />
                <path
                  d="M 218 185 C 226 169, 244 169, 252 185 C 243 178, 227 178, 218 185 Z"
                  fill="var(--gold)"
                />
              </g>

              {/* Wide cheerful laughing mouth pulsing rhythmically during chuckles */}
              <g className="ft-mascot-mouth">
                <path
                  d="M 168 197 C 186 203, 218 203, 236 197 C 231 221, 218 228, 202 228 C 186 228, 173 221, 168 197 Z"
                  fill="var(--gold)"
                />
              </g>

              {/* Minimal golden laugh sparks popping above the crown in sync with each chuckle */}
              <g className="ft-laugh-sparks" stroke="var(--gold)" strokeWidth="5.2" strokeLinecap="round">
                <path d="M 88 68 L 74 58" />
                <path d="M 98 48 L 90 33" />
                <path d="M 116 36 L 113 21" />
              </g>

              {/* Bold tilted exclamation mark popping out after the rise and dancing with the laugh */}
              <g className="ft-mascot-excl-enter">
                <g className="ft-mascot-excl">
                  <path
                    d="M 288 28 L 322 42 C 327 44, 328 49, 326 54 L 297 107 C 295 111, 290 112, 285 110 L 272 104 C 268 102, 267 98, 268 93 L 280 33 C 281 28, 284 26, 288 28 Z"
                    fill="var(--navy-deep)"
                    stroke="var(--gold)"
                    strokeWidth="6.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle
                    cx="271"
                    cy="128"
                    r="13.5"
                    fill="var(--navy-deep)"
                    stroke="var(--gold)"
                    strokeWidth="6.5"
                  />
                </g>
              </g>
            </g>
          </g>
        </g>

        {/* Gold rim edge under the torso (stationary so paws always grip cleanly over it) */}
        <rect x="56" y="224" width="296" height="40" fill="var(--gold)" />

        {/* Two chunky paws slapping onto the gold edge first, then flexing slightly during laughs */}
        <g className="ft-mascot-paws">
          <g className="ft-paw ft-paw-left">
            <path
              d="M 101 212 L 136 206 C 142 205, 146 209, 145 216 L 141 236 C 140 242, 135 245, 129 245 L 108 245 C 102 245, 98 241, 97 235 L 96 219 C 96 215, 98 212, 101 212 Z"
              fill="var(--navy-deep)"
              stroke="var(--gold)"
              strokeWidth="6.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
          <g className="ft-paw ft-paw-right">
            <path
              d="M 269 206 L 304 212 C 308 213, 310 216, 310 220 L 308 235 C 307 241, 303 245, 297 245 L 276 245 C 270 245, 266 242, 265 236 L 261 216 C 260 209, 264 205, 269 206 Z"
              fill="var(--navy-deep)"
              stroke="var(--gold)"
              strokeWidth="6.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </g>
      </svg>
    </div>
  );
}

function Column({
  heading,
  links,
  className,
}: {
  heading: string;
  links: FooterLink[];
  className?: string;
}) {
  return (
    <nav className={className ? `ft-col ${className}` : 'ft-col'} aria-label={heading}>
      <h2 className="ft-heading">{heading}</h2>
      <ul>
        {links.map((l) => (
          <li key={l.to}>
            <Link to={l.to}>{l.label}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default function Footer() {
  const { products } = useCatalog();
  // Shop column lists whatever is published in Admin → Products, with a clean fallback when offline.
  const shop: FooterLink[] =
    products.length > 0
      ? [
          ...products.slice(0, 6).map((p) => ({ label: p.shortName, to: `/products/${p.id}` })),
          ...(products.length > 6 ? [{ label: 'Shop all', to: '/products' }] : []),
          { label: 'TO Box', to: '/to-box' },
        ]
      : [
          { label: 'Shop all', to: '/products' },
          { label: 'TO Box', to: '/to-box' },
          { label: 'Bulk Orders', to: '/bulk-orders' },
        ];

  return (
    <footer className="site-footer">
      <FooterCashewStage />

      <div className="ft-body">
        <div className="ft-wrap">
          <div className="ft-grid">
            <Column heading="Navigation" links={NAVIGATION} className="ft-col-nav" />

            <div className="ft-cta-block">
              <h2 className="ft-heading">Say Hi!</h2>
              <p className="ft-cta-sub">
                Craving pure Palasa cashews or planning a bulk order?
              </p>
              <Link to="/contact" className="ft-cta" data-magnetic>
                Let&apos;s Chat!
              </Link>
              <ul className="ft-quick-contact">
                <li>
                  <a href={BRAND.whatsapp()} target="_blank" rel="noopener noreferrer">
                    WhatsApp
                  </a>
                </li>
                <li>
                  <a href={`tel:${BRAND.phoneE164}`}>{BRAND.phoneDisplay}</a>
                </li>
                <li>
                  <a href={`mailto:${BRAND.email}`}>{BRAND.email}</a>
                </li>
                <li>
                  <a href={BRAND.instagramUrl} target="_blank" rel="noopener noreferrer">
                    @{BRAND.instagram}
                  </a>
                </li>
              </ul>
            </div>

            <Column heading="Shop" links={shop} className="ft-col-shop" />
            <Column heading="Help" links={HELP} className="ft-col-help" />
          </div>

          <div className="ft-wordmark-row">
            <FooterWordmarkScene />
            <p className="ft-tagline">
              Pure Palasa cashews, one grade per pack — packed fresh at origin and sent to your door.
            </p>
          </div>

          <div className="ft-bottom">
            <p>
              © {new Date().getFullYear()} The Original · {BRAND.signOff}
            </p>
            <p className="ft-meta">
              FSSAI Lic. No. {BRAND.fssai} · GSTIN {BRAND.gstin} · {BRAND.address}
            </p>
            <ul className="ft-legal">
              {LEGAL.map((l) => (
                <li key={l.to}>
                  <Link to={l.to}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
