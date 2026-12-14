import { useRef, useEffect } from 'react';

export default function LazyDroneVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    const tryPlay = () => {
      const p = el.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    };

    tryPlay();

    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) tryPlay();
        else el.pause();
      },
      { rootMargin: '200px 0px', threshold: 0.05 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="about-drone-video-container">
      <video
        ref={videoRef}
        src="/assets/about_drone.mp4?v=3"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        className="about-drone-video is-ready"
      />
    </div>
  );
}
