import { useEffect, useState } from 'react';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import CashewFilm3D from '../components/school/CashewFilm3D';
import { SCHOOL_META } from '../config/school.content';
import { usePageMeta } from '../usePageMeta';

function getReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Cashew School (/cashew-school):
 * Dedicated full-page real-time 3D scroll-driven film tracing a Palasa cashew
 * from tree to harvest, drying, steaming, shelling, peeling, grading, and packing
 * straight into THE ORIGINAL pouch.
 */
export default function CashewSchool() {
  usePageMeta(SCHOOL_META.title, SCHOOL_META.description, {
    title: SCHOOL_META.title,
    description: SCHOOL_META.description,
  });

  const [reducedMotion, setReducedMotion] = useState<boolean>(getReducedMotion);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return (
    <>
      <Nav />
      <main className="cf-page">
        <CashewFilm3D reducedMotion={reducedMotion} />
      </main>
      <Footer />
    </>
  );
}
