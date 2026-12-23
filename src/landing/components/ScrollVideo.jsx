import { useEffect, useRef } from 'react';

const FRAME_COUNT = 160;

/**
 * Fixed full-screen frame animation, scrubbed by the whole page scroll
 * (adapted from the supplied ScrollVideo).
 *
 * The page scroll progress, from the top of the page (0) to the bottom (1),
 * picks the frame (f_0001.webp ... f_0160.webp). The canvas is fixed behind
 * the landing content, so the animation runs for the whole scroll, not only
 * the first screen. It draws the nearest loaded frame, so the canvas never
 * flashes blank. With reduced motion it shows one still frame.
 */
export default function ScrollVideo({
  frames = FRAME_COUNT,
  path = '/frames/',
  onReady,
}) {
  const canvasRef = useRef(null);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const images = [];
    let wanted = 0;
    let raf = 0;
    let readySignalled = false;

    const signalReady = () => {
      if (readySignalled) return;
      readySignalled = true;
      if (onReadyRef.current) onReadyRef.current();
    };

    const draw = () => {
      raf = 0;
      // Nearest loaded frame, so the canvas never flashes blank
      let img;
      for (let d = 0; d < frames && !img; d++) {
        img = [images[wanted - d], images[wanted + d]].find(
          (i) => i?.complete && i.naturalWidth
        );
      }
      if (!img) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      const cover = Math.max(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
      const contain = Math.min(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
      // Portrait phones: crop less so the subject stays visible
      const s = w >= h ? cover : Math.min(cover, contain * 1.8);
      const dw = img.naturalWidth * s;
      const dh = img.naturalHeight * s;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };

    const load = (i) => {
      if (images[i]) return;
      const img = new window.Image();
      img.onload = () => {
        if (i === 0) signalReady();
        schedule();
      };
      img.src = `${path}f_${String(i + 1).padStart(4, '0')}.webp`;
      images[i] = img;
    };

    const update = () => {
      // Whole page scroll progress: top of the page = 0, bottom = 1
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      wanted = still ? Math.floor(frames / 2) : Math.round(p * (frames - 1));
      load(wanted);
      schedule();
    };

    if (!still) {
      for (let i = 0; i < frames; i++) load(i);
      window.addEventListener('scroll', update, { passive: true });
    }
    window.addEventListener('resize', update);
    update();

    // Keep the intro from stalling if the first frame loads slowly.
    const readyFallback = setTimeout(signalReady, 900);

    return () => {
      clearTimeout(readyFallback);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      cancelAnimationFrame(raf);
      images.forEach((img) => img && (img.onload = null));
    };
  }, [frames, path]);

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        overflow: 'hidden',
        background: '#000',
        pointerEvents: 'none',
      }}
    >
      <canvas
        ref={canvasRef}
        style={{ display: 'block', width: '100%', height: '100%' }}
      />
      {/* Subtle dark vignette for crisp typography contrast */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 50% 50%, rgba(6, 7, 12, 0.12) 0%, rgba(6, 7, 12, 0.52) 100%)',
        }}
      />
    </div>
  );
}
