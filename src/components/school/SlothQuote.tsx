import { useEffect, useState } from 'react';
import { SCHOOL } from '../../config/school.content';

let slothProbeResult: boolean | null = null;
let slothProbePromise: Promise<boolean> | null = null;

function probeSloth(): Promise<boolean> {
  if (slothProbeResult !== null) return Promise.resolve(slothProbeResult);
  if (slothProbePromise) return slothProbePromise;
  if (typeof window === 'undefined') return Promise.resolve(false);

  slothProbePromise = fetch(SCHOOL.slothSrc, { method: 'HEAD' })
    .then((res) => {
      const ok = res.ok && (res.headers.get('content-type') ?? '').toLowerCase().startsWith('image/');
      slothProbeResult = ok;
      return ok;
    })
    .catch(() => {
      slothProbeResult = false;
      return false;
    });
  return slothProbePromise;
}

export interface SlothQuoteProps {
  quote: string;
  tone: 'cream' | 'navy';
  /** Allow the single fallback sloth emoji on the page ONLY on one designated instance. */
  allowFallbackEmoji?: boolean;
  className?: string;
}

/**
 * Companion sloth quote near each lesson heading.
 * Uses /school/sloth.webp (96px mobile / 140px desktop, feathered) when uploaded.
 * If missing, renders only the light quote (with at most one gold 🦥 fallback emoji on the entire page).
 */
export default function SlothQuote({
  quote,
  tone,
  allowFallbackEmoji = false,
  className = '',
}: SlothQuoteProps) {
  const [hasPhoto, setHasPhoto] = useState<boolean>(() => slothProbeResult === true);
  const [imgFailed, setImgFailed] = useState<boolean>(false);

  useEffect(() => {
    if (slothProbeResult !== null) return;
    let alive = true;
    void probeSloth().then((ok) => {
      if (alive) setHasPhoto(ok);
    });
    return () => {
      alive = false;
    };
  }, []);

  const showImg = hasPhoto && !imgFailed;

  return (
    <div className={`cs-sloth cs-sloth-${tone}${showImg ? ' has-photo' : ''}${className ? ` ${className}` : ''}`}>
      {showImg ? (
        <img
          src={SCHOOL.slothSrc}
          alt="Sloth relaxing beside Cashew School note"
          width={140}
          height={140}
          loading="lazy"
          decoding="async"
          className="cs-sloth-img"
          onError={() => setImgFailed(true)}
        />
      ) : allowFallbackEmoji ? (
        <span className="cs-sloth-emoji" aria-hidden="true">
          🦥
        </span>
      ) : (
        <span className="cs-sloth-rule" aria-hidden="true" />
      )}
      <p className="cs-sloth-quote">{quote}</p>
    </div>
  );
}
