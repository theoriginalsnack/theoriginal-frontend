import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

/** Plump roasted W180 cashew body centered at (0,0) for hide-and-seek behind THE ORIGINAL letters. */
const CASHEW_BODY =
  'M -15 36 C -38 22, -44 -6, -28 -30 C -14 -52, 20 -55, 36 -36 C 48 -22, 42 -4, 27 2 C 14 8, 10 16, 18 27 C 25 37, 12 49, -3 44 C -9 42, -12 39, -15 36 Z';
const CASHEW_BELLY =
  'M 10 -44 C 24 -42, 36 -30, 36 -16 C 36 -4, 24 2, 16 10 C 10 16, 12 26, 16 32 C 2 44, -12 38, -8 24 C -2 12, 14 2, 18 -14 C 21 -26, 16 -38, 10 -44 Z';
const CASHEW_GLOSS = 'M -22 -14 C -24 -28, -12 -40, 2 -40 C -6 -32, -14 -22, -16 -10 Z';

interface CheekyCashewProps {
  cx: number;
  cy: number;
  scale?: number;
  rot?: number;
  flipX?: boolean;
  lookDir?: 1 | -1;
  face?: boolean;
  className?: string;
}

function CheekyCashew({
  cx,
  cy,
  scale = 0.84,
  rot = 0,
  flipX = false,
  lookDir = 1,
  face = true,
  className,
}: CheekyCashewProps) {
  const sx = flipX ? -scale : scale;
  const strokeW = Number((3.4 / scale).toFixed(2));
  const smileW = Number((2.2 / scale).toFixed(2));
  return (
    <g className={className}>
      <g transform={`translate(${cx} ${cy}) rotate(${rot}) scale(${sx} ${scale})`}>
        <path
          d={CASHEW_BODY}
          fill="#FCF5E3"
          stroke="var(--navy-deep)"
          strokeWidth={strokeW}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d={CASHEW_BELLY} fill="#E4C47E" opacity="0.78" />
        <path d={CASHEW_GLOSS} fill="#FFFFFF" opacity="0.88" />
        {face && (
          <g>
            <ellipse cx="-10" cy="-18" rx="3.1" ry="3.8" fill="var(--navy-deep)" />
            <circle cx={-10 + 1.1 * lookDir} cy="-19.4" r="1.3" fill="#FFFFFF" />
            <ellipse cx="6" cy="-22" rx="3.1" ry="3.8" fill="var(--navy-deep)" />
            <circle cx={6 + 1.1 * lookDir} cy="-23.4" r="1.3" fill="#FFFFFF" />
            <path
              d="M -7 -10 Q -1 -4, 5 -11"
              fill="none"
              stroke="var(--navy-deep)"
              strokeWidth={smileW}
              strokeLinecap="round"
            />
          </g>
        )}
      </g>
    </g>
  );
}

/**
 * Seamless articulated sloth arm with 3 espresso claws, anchored at shoulder (0,0).
 * side = -1 points left in local space; side = +1 points right in local space.
 * CSS smoothly rotates & stretches it from crossed-chest idle to full outstretched catch lunges.
 */
function SlothArm({ side }: { side: -1 | 1 }) {
  const L = 56;
  const fillPath = `M ${-side * 8} -11 C ${side * L * 0.35} -14, ${side * L * 0.75} -12, ${side * L} -9 C ${side * (L + 11)} -6, ${side * (L + 11)} 8, ${side * L} 11 C ${side * L * 0.72} 13, ${side * L * 0.35} 14, ${-side * 8} 11 C ${-side * 16} 8, ${-side * 16} -8, ${-side * 8} -11 Z`;
  const strokePath = `M ${-side * 2} -12 C ${side * L * 0.35} -14, ${side * L * 0.75} -12, ${side * L} -9 C ${side * (L + 11)} -6, ${side * (L + 11)} 8, ${side * L} 11 C ${side * L * 0.72} 13, ${side * L * 0.35} 14, ${-side * 2} 12`;
  const claws = [
    `M ${side * (L + 4)} -7 Q ${side * (L + 18)} -12, ${side * (L + 24)} -4`,
    `M ${side * (L + 6)} 1 Q ${side * (L + 21)} -1, ${side * (L + 26)} 7`,
    `M ${side * (L + 3)} 8 Q ${side * (L + 16)} 10, ${side * (L + 21)} 16`,
  ];

  return (
    <g className={side === -1 ? 'wm-arm wm-arm-left' : 'wm-arm wm-arm-right'}>
      <path d={fillPath} fill={side === -1 ? 'url(#wm-sloth-fur)' : '#CE905A'} />
      <path
        d={strokePath}
        fill="none"
        stroke="var(--navy-deep)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* 3 curved sloth claws */}
      <g className="wm-claws" fill="none" strokeLinecap="round">
        {claws.map((d) => (
          <g key={d}>
            <path d={d} stroke="var(--navy-deep)" strokeWidth="6" />
            <path d={d} stroke="#4C2E1B" strokeWidth="3" />
          </g>
        ))}
      </g>
    </g>
  );
}

/** Articulated vector Sloth torso & expressive head (eyes, lids, mouth all animate independently). */
function SlothBodyAndHead() {
  return (
    <g>
      {/* Plump furry sloth torso tucked inside the O portal */}
      <path
        d="M 419 228 C 413 190, 421 152, 439 138 C 457 128, 477 128, 495 138 C 513 152, 521 190, 515 228 Z"
        fill="url(#wm-sloth-fur)"
        stroke="var(--navy-deep)"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Warm lighter belly highlight */}
      <path
        d="M 441 224 C 439 178, 451 158, 467 158 C 483 158, 495 178, 493 224 Z"
        fill="#DAA16D"
        opacity="0.62"
      />
      {/* Subtle minimal chest fur tufts */}
      <g fill="none" stroke="#8F5329" strokeWidth="2.1" strokeLinecap="round" opacity="0.72">
        <path d="M 451 178 Q 456 183, 461 178" />
        <path d="M 473 182 Q 478 187, 483 182" />
        <path d="M 460 193 Q 465 198, 470 193" />
      </g>

      {/* Articulated fluffy sloth head */}
      <g className="wm-sloth-head">
        {/* Plump head with layered crown fur tufts */}
        <path
          d="M 424 130 C 417 106, 431 82, 452 77 C 455 70, 464 69, 468 74 C 473 69, 481 72, 482 77 C 503 81, 517 105, 510 130 C 506 148, 489 156, 467 156 C 445 156, 428 148, 424 130 Z"
          fill="url(#wm-sloth-fur)"
          stroke="var(--navy-deep)"
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Soft sunlit crown sheen */}
        <path
          d="M 440 96 C 453 82, 481 82, 494 96"
          fill="none"
          stroke="#E2AF7E"
          strokeWidth="2.8"
          strokeLinecap="round"
          opacity="0.85"
        />

        {/* Iconic cream heart-oval sloth face mask */}
        <path
          d="M 433 126 C 430 106, 447 95, 467 101 C 487 95, 504 106, 501 126 C 498 144, 483 150, 467 150 C 451 150, 436 144, 433 126 Z"
          fill="#F6E4C6"
        />

        {/* Signature slanted dark-espresso eye patches */}
        <path
          d="M 435 121 C 433 108, 450 104, 459 112 C 463 117, 459 128, 450 130 C 441 132, 436 128, 435 121 Z"
          fill="#3E2416"
        />
        <path
          d="M 499 121 C 501 108, 484 104, 475 112 C 471 117, 475 128, 484 130 C 493 132, 498 128, 499 121 Z"
          fill="#3E2416"
        />

        {/* Left & Right Eyes (clipped neatly to sclera so pupils track smoothly inside!) */}
        <g>
          {/* Left eye */}
          <ellipse cx="450" cy="118" rx="7.2" ry="6.2" fill="#FFF9EE" stroke="var(--navy-deep)" strokeWidth="1.5" />
          <g className="wm-sloth-pupils">
            <circle cx="450" cy="118" r="3.7" fill="var(--navy-deep)" />
            <circle cx="451.1" cy="116.8" r="1.25" fill="#FFFFFF" />
          </g>
          {/* Left grumpy eyelid (lifts up when alert catching cashews!) */}
          <g className="wm-sloth-lid wm-lid-left">
            <path d="M 441 110 L 459 110 L 459 119 Q 450 118, 441 116 Z" fill="#3E2416" />
            <path d="M 442 116 Q 450 118, 458 119" fill="none" stroke="var(--navy-deep)" strokeWidth="2.1" strokeLinecap="round" />
          </g>

          {/* Right eye */}
          <ellipse cx="484" cy="118" rx="7.2" ry="6.2" fill="#FFF9EE" stroke="var(--navy-deep)" strokeWidth="1.5" />
          <g className="wm-sloth-pupils">
            <circle cx="484" cy="118" r="3.7" fill="var(--navy-deep)" />
            <circle cx="485.1" cy="116.8" r="1.25" fill="#FFFFFF" />
          </g>
          {/* Right grumpy eyelid */}
          <g className="wm-sloth-lid wm-lid-right">
            <path d="M 475 110 L 493 110 L 493 116 Q 484 118, 475 119 Z" fill="#3E2416" />
            <path d="M 476 119 Q 484 118, 492 116" fill="none" stroke="var(--navy-deep)" strokeWidth="2.1" strokeLinecap="round" />
          </g>
        </g>

        {/* Shiny rounded button nose */}
        <path
          d="M 460 124 C 460 118, 474 118, 474 124 C 474 129, 470 131, 467 131 C 464 131, 460 129, 460 124 Z"
          fill="#23140D"
          stroke="var(--navy-deep)"
          strokeWidth="1.6"
        />
        <path d="M 464 122.5 Q 467 120.5, 470 122.5" fill="none" stroke="#85634C" strokeWidth="1.5" strokeLinecap="round" />

        {/* Grumpy deadpan mouth (visible at rest) */}
        <path
          className="wm-mouth-grumpy"
          d="M 457 141 Q 466 135, 478 139"
          fill="none"
          stroke="var(--navy-deep)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {/* Eager wide "gimme!" open mouth with tiny tongue (crossfades in while reaching for cashews!) */}
        <g className="wm-mouth-eager">
          <path
            d="M 457 137 Q 467 135, 477 137 C 476 146, 458 146, 457 137 Z"
            fill="#3E2416"
            stroke="var(--navy-deep)"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path d="M 462 143 Q 467 139, 472 143 Q 467 146, 462 143 Z" fill="#D67C65" />
        </g>
      </g>
    </g>
  );
}

type HoverZone = 'none' | 'sloth' | 't' | 'e' | 'r' | 'g' | 'l';
type SwipeAction = 'none' | 'left' | 'right' | 'up';

/**
 * Ribbit-inspired illustrative wordmark for THE ORIGINAL:
 * An articulated vector Sloth emerges from inside the dark circular portal of "O" and actively
 * reaches out with 3-claw paws & tracking eyes to try catching cheeky Palasa cashews hiding
 * behind T, E, R, G, and L (plus a flying cashew arcing overhead).
 */
export default function FooterWordmarkScene() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const swipeTimer = useRef<number | null>(null);
  const [live, setLive] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [hoverZone, setHoverZone] = useState<HoverZone>('none');
  const [swipe, setSwipe] = useState<SwipeAction>('none');

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setLive(true);
          } else if (entry.boundingClientRect.top > window.innerHeight + 80) {
            setLive(false);
          }
        }
      },
      { threshold: 0.16 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      if (swipeTimer.current !== null) window.clearTimeout(swipeTimer.current);
    };
  }, []);

  const triggerSwipe = (dir: Exclude<SwipeAction, 'none'>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setLive(true);
    setSwipe('none');
    requestAnimationFrame(() => {
      setSwipe(dir);
      if (swipeTimer.current !== null) window.clearTimeout(swipeTimer.current);
      swipeTimer.current = window.setTimeout(() => setSwipe('none'), dir === 'up' ? 1600 : 950);
    });
  };

  const onSlothKey = (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerSwipe('up');
    }
  };

  const cls = [
    'ft-wm-stage',
    live ? 'is-live' : '',
    hoverZone !== 'none' ? `is-hover-${hoverZone}` : '',
    swipe !== 'none' ? `is-swipe-${swipe}` : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      ref={wrapRef}
      className={cls}
      onMouseLeave={() => setHoverZone('none')}
    >
      <svg
        className="ft-wm-svg"
        viewBox="0 0 1244 268"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="THE ORIGINAL — interactive illustrated sloth peeking from inside O and reaching out to catch cheeky Palasa cashews hiding behind the letters"
      >
        <defs>
          {/* Deep shadowed burrow inside the letter O */}
          <radialGradient id="wm-o-portal" cx="50%" cy="46%" r="54%">
            <stop offset="0%" stopColor="#162736" />
            <stop offset="68%" stopColor="#0B151F" />
            <stop offset="100%" stopColor="#060C12" />
          </radialGradient>

          {/* Warm sunlit cinnamon-caramel fur gradient for the illustrated sloth */}
          <linearGradient id="wm-sloth-fur" x1="25%" y1="0%" x2="75%" y2="100%">
            <stop offset="0%" stopColor="#CE905A" />
            <stop offset="55%" stopColor="#BA7A45" />
            <stop offset="100%" stopColor="#9A5E31" />
          </linearGradient>

          {/* Portal clip for Sloth torso/head: curved to lower inner rim of O, open above y=156 */}
          <clipPath id="wm-clip-o-portal">
            <path d="M 380 -30 L 554 -30 L 554 156 L 522 156 A 55 57 0 0 1 412 156 L 380 156 Z" />
          </clipPath>

          {/* Keeps rising arms cleanly above the bottom edge of O while allowing full left/right/up reach */}
          <clipPath id="wm-clip-arms">
            <rect x="240" y="-40" width="460" height="270" />
          </clipPath>

          {/* Strict per-letter hide-and-seek clip zones so cashews vanish 100% cleanly behind each letter */}
          <clipPath id="wm-clip-t">
            <rect x="0" y="112" width="76" height="120" />
          </clipPath>
          <clipPath id="wm-clip-e">
            <rect x="236" y="0" width="114" height="106" />
          </clipPath>
          <clipPath id="wm-clip-r">
            <path d="M 574 0 L 704 0 L 704 156 L 640 156 L 640 110 L 574 110 Z" />
          </clipPath>
          <clipPath id="wm-clip-g">
            <rect x="768" y="106" width="98" height="72" />
          </clipPath>
          <clipPath id="wm-clip-l">
            <rect x="1158" y="94" width="86" height="110" />
          </clipPath>
        </defs>

        {/* ── LAYER 1: Back of hero O + dark navy interior portal burrow ── */}
        <ellipse cx="467" cy="156" rx="83" ry="83" fill="var(--navy-deep)" />
        <ellipse cx="467" cy="156" rx="55" ry="57" fill="url(#wm-o-portal)" />

        {/* ── LAYER 2: Hide-and-Seek Palasa Cashews (strictly BEHIND the solid navy letters!) ── */}
        <g clipPath="url(#wm-clip-t)">
          <CheekyCashew cx={50} cy={168} scale={0.84} rot={-36} lookDir={1} className="wm-cashew wm-c-t" />
        </g>

        <g clipPath="url(#wm-clip-e)">
          <CheekyCashew cx={298} cy={74} scale={0.84} rot={14} lookDir={1} className="wm-cashew wm-c-e" />
        </g>

        <g clipPath="url(#wm-clip-r)">
          <CheekyCashew cx={646} cy={82} scale={0.82} rot={24} flipX lookDir={-1} className="wm-cashew wm-c-r" />
        </g>

        <g clipPath="url(#wm-clip-g)">
          <CheekyCashew cx={828} cy={142} scale={0.7} rot={-16} flipX lookDir={-1} className="wm-cashew wm-c-g" />
        </g>

        <g clipPath="url(#wm-clip-l)">
          <CheekyCashew cx={1182} cy={166} scale={0.82} rot={34} flipX lookDir={-1} className="wm-cashew wm-c-l" />
        </g>

        {/* ── LAYER 3: Articulated Vector Sloth Torso + Head Emerging From Inside O ── */}
        <g clipPath="url(#wm-clip-o-portal)">
          <g className="wm-sloth-emerge">
            <g className="wm-sloth-live">
              <SlothBodyAndHead />
            </g>
          </g>
        </g>

        {/* ── LAYER 3B: Playful Flying Cashew Arcing Over O From Behind E Into R ── */}
        <g className="wm-tossed-wrap" aria-hidden="true">
          <CheekyCashew cx={0} cy={0} scale={0.56} rot={16} face={false} className="wm-tossed-nut" />
        </g>

        {/* ── LAYER 4: Front Sculpted Bold Letters (masking hiding cashews & sloth belly!) ── */}
        <g className="wm-letters" fill="var(--navy-deep)">
          <path
            className="wm-letter"
            d="M 26 84 L 122 84 L 122 112 L 89 112 L 89 228 L 59 228 L 59 112 L 26 112 Z"
            onMouseEnter={() => setHoverZone('t')}
            onClick={() => triggerSwipe('left')}
          />
          <path
            className="wm-letter"
            d="M 134 84 L 164 84 L 164 141 L 202 141 L 202 84 L 232 84 L 232 228 L 202 228 L 202 169 L 164 169 L 164 228 L 134 228 Z"
            onMouseEnter={() => setHoverZone('t')}
            onClick={() => triggerSwipe('left')}
          />
          <path
            className="wm-letter"
            d="M 248 84 L 334 84 L 334 111 L 278 111 L 278 141 L 326 141 L 326 167 L 278 167 L 278 201 L 336 201 L 336 228 L 248 228 Z"
            onMouseEnter={() => setHoverZone('e')}
            onClick={() => triggerSwipe('left')}
          />

          {/* Front LOWER crescent lip of O overlapping IN FRONT of the sloth's lower torso */}
          <path d="M 550 156 A 83 83 0 0 1 384 156 L 412 156 A 55 57 0 0 0 522 156 Z" />

          <path
            className="wm-letter"
            fillRule="evenodd"
            d="M 564 84 L 622 84 C 652 84, 668 100, 668 126 C 668 148, 656 162, 637 167 L 672 228 L 638 228 L 607 171 L 594 171 L 594 228 L 564 228 Z M 594 110 L 594 144 L 619 144 C 632 144, 639 138, 639 127 C 639 116, 632 110, 619 110 Z"
            onMouseEnter={() => setHoverZone('r')}
            onClick={() => triggerSwipe('right')}
          />
          <path
            className="wm-letter"
            d="M 684 84 L 714 84 L 714 228 L 684 228 Z"
            onMouseEnter={() => setHoverZone('r')}
            onClick={() => triggerSwipe('right')}
          />
          <path
            className="wm-letter"
            d="M 852 152 L 852 176 C 850 210, 824 232, 788 232 C 746 232, 722 200, 722 156 C 722 112, 748 80, 790 80 C 818 80, 839 93, 850 114 L 824 128 C 817 115, 805 108, 790 108 C 766 108, 752 127, 752 156 C 752 186, 766 204, 791 204 C 809 204, 821 195, 824 178 L 792 178 L 792 152 Z"
            onMouseEnter={() => setHoverZone('g')}
            onClick={() => triggerSwipe('right')}
          />
          <path
            className="wm-letter"
            d="M 868 84 L 898 84 L 898 228 L 868 228 Z"
            onMouseEnter={() => setHoverZone('g')}
            onClick={() => triggerSwipe('right')}
          />
          <path
            className="wm-letter"
            d="M 914 84 L 944 84 L 986 174 L 986 84 L 1014 84 L 1014 228 L 986 228 L 942 134 L 942 228 L 914 228 Z"
            onMouseEnter={() => setHoverZone('g')}
            onClick={() => triggerSwipe('right')}
          />
          <path
            className="wm-letter"
            fillRule="evenodd"
            d="M 1062 84 L 1092 84 L 1132 228 L 1101 228 L 1093 198 L 1059 198 L 1051 228 L 1021 228 Z M 1076 120 L 1065 172 L 1087 172 Z"
            onMouseEnter={() => setHoverZone('l')}
            onClick={() => triggerSwipe('right')}
          />
          <path
            className="wm-letter"
            d="M 1144 84 L 1174 84 L 1174 200 L 1214 200 L 1214 228 L 1144 228 Z"
            onMouseEnter={() => setHoverZone('l')}
            onClick={() => triggerSwipe('right')}
          />
        </g>

        {/* ── LAYER 5 (FRONTMOST): Articulated Reaching Arms & 3-Claw Paws!
            Synced identically to .wm-sloth-emerge + .wm-sloth-live so shoulders lock sub-pixel
            to the torso while arms freely reach OUT of O across E and R trying to catch cashews! ── */}
        <g clipPath="url(#wm-clip-arms)" pointerEvents="none">
          <g className="wm-sloth-emerge">
            <g className="wm-sloth-live">
              <g transform="translate(433 172)">
                <SlothArm side={-1} />
              </g>
              <g transform="translate(501 172)">
                <SlothArm side={1} />
              </g>
            </g>
          </g>
        </g>

        {/* Accessible interactive hotspot over O (hover = alert catch stance; click = jump & toss!) */}
        <g
          className="wm-sloth-hotspot"
          role="button"
          tabIndex={0}
          aria-label="Play with the sloth inside the O — hover letters to tempt him or click the sloth to toss a cashew"
          onMouseEnter={() => setHoverZone('sloth')}
          onClick={() => triggerSwipe('up')}
          onKeyDown={onSlothKey}
        >
          <circle cx="467" cy="152" r="84" fill="transparent" />
        </g>
      </svg>
    </div>
  );
}
