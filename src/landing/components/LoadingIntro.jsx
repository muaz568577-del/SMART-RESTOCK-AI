import { useEffect, useState } from 'react';
import { usePrefersReducedMotion } from '../utils/deviceTier';

/**
 * Lightweight intro state that fades cleanly once the WebGL particle field mounts
 * or after a short ceiling timeout so content is never blocked.
 */
export function LoadingIntro({ ready }) {
  const reducedMotion = usePrefersReducedMotion();
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (reducedMotion) {
      setDismissed(true);
      return undefined;
    }
    const timer = setTimeout(
      () => setDismissed(true),
      ready ? 320 : 1200
    );
    return () => clearTimeout(timer);
  }, [ready, reducedMotion]);

  if (dismissed) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-[#06070c] transition-opacity duration-500 ${
        ready ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center gap-3">
        <span className="font-display text-2xl font-bold uppercase tracking-[0.22em] text-[#f5f6fa]">
          Smart Restock AI
        </span>
        <div className="h-px w-28 overflow-hidden bg-white/10">
          <div className="h-full w-1/2 animate-pulse bg-gradient-to-r from-[#6ea8ff] to-[#e8a23d]" />
        </div>
      </div>
    </div>
  );
}
