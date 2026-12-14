import { useEffect, useState } from 'react';

export function getPrefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(getPrefersReducedMotion);

  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

export function getParticleTier() {
  if (typeof window === 'undefined') return 5500;
  const width = window.innerWidth;
  const cores = navigator.hardwareConcurrency || 4;
  if (width < 640 || cores <= 2) return 3200;
  if (width < 1024 || cores <= 4) return 5500;
  return 8500;
}
