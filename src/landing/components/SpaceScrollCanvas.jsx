import { useEffect, useRef } from 'react';
import { scrollStore } from '../store/scrollStore';
import { usePrefersReducedMotion } from '../utils/deviceTier';

const TOTAL_FRAMES = 134;
const FRAME_PATH = '/frames/';

function getFrameSrc(index) {
  return `${FRAME_PATH}f${String(index + 1).padStart(3, '0')}.webp`;
}

/**
 * Full-bleed scroll-driven 134-frame machine sequence canvas
 * ported from machine-scroll-animation, synchronized with page scroll
 * and Lenis smooth scroll progress.
 */
export function SpaceScrollCanvas({ onReady }) {
  const canvasRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();
  const readyCalledRef = useRef(false);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return undefined;

    const ctx = cv.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    let target = 0;
    let current = 0;
    let rafId = 0;
    let disposed = false;

    const imgs = Array.from({ length: TOTAL_FRAMES }, (_, i) => {
      const im = new Image();
      im.decoding = 'async';
      im.onload = () => {
        if (disposed) return;
        if (i === 0 && !readyCalledRef.current) {
          readyCalledRef.current = true;
          if (onReady) onReady();
        }
        if (Math.round(current) === i) {
          draw();
        }
      };
      im.src = getFrameSrc(i);
      return im;
    });

    // Fallback ready signal so intro never stalls even on slow image decode
    const readyFallback = setTimeout(() => {
      if (!readyCalledRef.current) {
        readyCalledRef.current = true;
        if (onReady) onReady();
      }
    }, 800);

    function draw() {
      const idx = Math.max(0, Math.min(TOTAL_FRAMES - 1, Math.round(current)));
      const im = imgs[idx];
      if (!im || !im.naturalWidth) return;

      ctx.clearRect(0, 0, cv.width, cv.height);
      const scale = Math.max(cv.width / im.width, cv.height / im.height);
      const w = im.width * scale;
      const h = im.height * scale;
      ctx.drawImage(im, (cv.width - w) / 2, (cv.height - h) / 2, w, h);
    }

    function updateTargetFromScroll() {
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const nativeProgress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      const p =
        scrollStore.pageProgress > 0 || window.scrollY === 0
          ? Math.min(1, Math.max(0, scrollStore.pageProgress || nativeProgress))
          : nativeProgress;

      target = reducedMotion ? 0 : p * (TOTAL_FRAMES - 1);
      if (reducedMotion) {
        current = 0;
        draw();
      }
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.max(1, Math.floor(cv.clientWidth * dpr));
      cv.height = Math.max(1, Math.floor(cv.clientHeight * dpr));
      updateTargetFromScroll();
      draw();
    }

    function loop() {
      if (disposed) return;
      updateTargetFromScroll();
      if (Math.abs(target - current) > 0.05) {
        current += (target - current) * 0.18;
        draw();
      }
      rafId = requestAnimationFrame(loop);
    }

    window.addEventListener('scroll', updateTargetFromScroll, { passive: true });
    window.addEventListener('resize', resize, { passive: true });

    resize();
    rafId = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      clearTimeout(readyFallback);
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', updateTargetFromScroll);
      window.removeEventListener('resize', resize);
    };
  }, [onReady, reducedMotion]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#000000]"
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
      />
      {/* Subtle dark atmospheric vignette for crisp typography contrast */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(6, 7, 12, 0.12) 0%, rgba(6, 7, 12, 0.52) 100%)',
        }}
      />
    </div>
  );
}
