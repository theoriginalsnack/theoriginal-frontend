import { useEffect, useRef, useState } from 'react';

export interface MediaSlotProps {
  /** Base path without extension, e.g. "/school/step-1-tree". */
  basePath: string;
  /** Descriptive alt text for resolved images. */
  alt: string;
  /** Intentional placeholder caption shown before media files are added, e.g. "Photo: shelling the cashew". */
  caption: string;
  /** Aspect ratio to prevent layout shift (CLS = 0). */
  aspect?: '4/5' | '16/9' | '4/3' | '1/1';
  /** Room tone so placeholder harmonizes with surrounding section. */
  tone?: 'cream' | 'navy';
  /** Optional visual framing crop (e.g. arch or circle for portraits). */
  shape?: 'rect' | 'arch' | 'circle';
  /** Disable video probing & playback on low-end / Save-Data devices. */
  lowEnd?: boolean;
  /** Disable video autoplay under prefers-reduced-motion. */
  reducedMotion?: boolean;
  /** Optional subtle schematic accent variant for comparison placeholders. */
  placeholderKind?: 'default' | 'mixed' | 'graded';
  className?: string;
}

type ResolvedMedia =
  | { kind: 'video'; webm: string | null; mp4: string | null; poster: string | null }
  | { kind: 'image'; src: string }
  | { kind: 'placeholder' };

const probeCache = new Map<string, ResolvedMedia>();

async function headMatches(url: string, prefix: 'video/' | 'image/'): Promise<boolean> {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    if (!res.ok) return false;
    const ct = (res.headers.get('content-type') ?? '').toLowerCase();
    return ct.startsWith(prefix);
  } catch {
    return false;
  }
}

async function resolveMedia(basePath: string, allowVideo: boolean): Promise<ResolvedMedia> {
  const cacheKey = `${basePath}|${allowVideo ? 'v' : 'i'}`;
  const cached = probeCache.get(cacheKey);
  if (cached) return cached;

  // Check images first if video disabled, or video first (.webm, .mp4) when allowed
  let resolved: ResolvedMedia = { kind: 'placeholder' };

  if (allowVideo) {
    const [hasWebm, hasMp4] = await Promise.all([
      headMatches(`${basePath}.webm`, 'video/'),
      headMatches(`${basePath}.mp4`, 'video/'),
    ]);
    if (hasWebm || hasMp4) {
      const hasPoster = await headMatches(`${basePath}.webp`, 'image/');
      resolved = {
        kind: 'video',
        webm: hasWebm ? `${basePath}.webm` : null,
        mp4: hasMp4 ? `${basePath}.mp4` : null,
        poster: hasPoster ? `${basePath}.webp` : null,
      };
      probeCache.set(cacheKey, resolved);
      return resolved;
    }
  }

  for (const ext of ['webp', 'jpg', 'png', 'gif'] as const) {
    const candidate = `${basePath}.${ext}`;
    if (await headMatches(candidate, 'image/')) {
      resolved = { kind: 'image', src: candidate };
      probeCache.set(cacheKey, resolved);
      return resolved;
    }
  }

  probeCache.set(cacheKey, resolved);
  return resolved;
}

/**
 * Reusable media slot for Cashew School.
 * Resolves .webm/.mp4 video first (skipped on low-end/reduced-motion), then .webp/.jpg/.png/.gif.
 * Renders a designed gold-hairline placeholder with corner ticks when media has not been uploaded yet.
 */
export default function MediaSlot({
  basePath,
  alt,
  caption,
  aspect = '4/5',
  tone = 'navy',
  shape = 'rect',
  lowEnd = false,
  reducedMotion = false,
  placeholderKind = 'default',
  className = '',
}: MediaSlotProps) {
  const allowVideo = !lowEnd && !reducedMotion;
  const cacheKey = `${basePath}|${allowVideo ? 'v' : 'i'}`;

  const [resolved, setResolved] = useState<ResolvedMedia>(() => probeCache.get(cacheKey) ?? { kind: 'placeholder' });
  const [nearViewport, setNearViewport] = useState<boolean>(false);
  const [inViewport, setInViewport] = useState<boolean>(false);
  const [failed, setFailed] = useState<boolean>(false);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Lazy-probe once slot nears the viewport, and track live visibility for video play/pause
  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      const raf = typeof window !== 'undefined' ? window.requestAnimationFrame(() => {
        setNearViewport(true);
        setInViewport(true);
      }) : 0;
      return () => {
        if (raf) window.cancelAnimationFrame(raf);
      };
    }

    const node = rootRef.current;
    if (!node) return;

    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setNearViewport(true);
          setInViewport(entry.isIntersecting);
        }
      },
      { rootMargin: '220px 0px', threshold: 0.01 },
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!nearViewport || typeof window === 'undefined') return;
    let alive = true;
    void resolveMedia(basePath, allowVideo).then((res) => {
      if (alive) {
        setFailed(false);
        setResolved(res);
      }
    });
    return () => {
      alive = false;
    };
  }, [allowVideo, basePath, nearViewport]);

  // Play video only while visible and tab is active; pause immediately when off-screen or hidden
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || resolved.kind !== 'video') return;

    const syncPlay = () => {
      const hidden = typeof document !== 'undefined' && document.hidden;
      if (inViewport && !hidden && !reducedMotion && !lowEnd) {
        const p = vid.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } else {
        vid.pause();
      }
    };

    syncPlay();
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', syncPlay);
    }
    return () => {
      vid.pause();
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', syncPlay);
      }
    };
  }, [inViewport, lowEnd, reducedMotion, resolved.kind]);

  const showPlaceholder = failed || resolved.kind === 'placeholder';

  return (
    <div
      ref={rootRef}
      className={`cs-media cs-media-tone-${tone} cs-media-shape-${shape}${className ? ` ${className}` : ''}`}
      style={{ aspectRatio: aspect }}
      data-media-state={showPlaceholder ? 'placeholder' : resolved.kind}
    >
      {!showPlaceholder && resolved.kind === 'video' && (
        <video
          ref={videoRef}
          className="cs-media-el"
          muted
          loop
          playsInline
          preload="metadata"
          poster={resolved.poster ?? undefined}
          aria-label={alt}
          onError={() => setFailed(true)}
        >
          {resolved.webm && <source src={resolved.webm} type="video/webm" />}
          {resolved.mp4 && <source src={resolved.mp4} type="video/mp4" />}
        </video>
      )}

      {!showPlaceholder && resolved.kind === 'image' && (
        <img
          src={resolved.src}
          alt={alt}
          loading="lazy"
          decoding="async"
          className="cs-media-el"
          onError={() => setFailed(true)}
        />
      )}

      {showPlaceholder && (
        <div className={`cs-placeholder cs-placeholder-${placeholderKind}`} role="img" aria-label={alt}>
          <span className="cs-placeholder-frame" aria-hidden="true">
            {placeholderKind === 'mixed' && (
              <span className="cs-pattern-mixed">
                <span className="cs-dot cs-dot-lg" />
                <span className="cs-dot cs-dot-xs" />
                <span className="cs-dot cs-dot-sm" />
                <span className="cs-dot cs-dot-md" />
                <span className="cs-dot cs-dot-xs" />
                <span className="cs-dot cs-dot-lg" />
                <span className="cs-dot cs-dot-xs" />
                <span className="cs-dot cs-dot-sm" />
                <span className="cs-dot cs-dot-xs" />
              </span>
            )}
            {placeholderKind === 'graded' && (
              <span className="cs-pattern-graded">
                <span className="cs-dot cs-dot-uniform" />
                <span className="cs-dot cs-dot-uniform" />
                <span className="cs-dot cs-dot-uniform" />
                <span className="cs-dot cs-dot-uniform" />
                <span className="cs-dot cs-dot-uniform" />
                <span className="cs-dot cs-dot-uniform" />
              </span>
            )}
            {placeholderKind === 'default' && <span className="cs-placeholder-mark">TO</span>}
            <span className="cs-placeholder-caption">{caption}</span>
          </span>
        </div>
      )}
    </div>
  );
}
