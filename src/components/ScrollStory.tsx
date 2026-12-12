import { useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';

// Scroll-story (adapted from the attached index.html): a 500vh sticky
// canvas section whose frame follows scroll progress with lerp smoothing.
// The attached file expected 135 WebP frames (frames/f001.webp ...)
// which were not included, so the scene is drawn procedurally on canvas
// with the same structure: spark -> expansion -> quiet -> world appears.

type Lang = 'bn' | 'en';

const STEPS: { title: Record<Lang, string>; body: Record<Lang, string> }[] = [
  { title: { bn: 'একটি স্ফুলিঙ্গ দিয়ে শুরু', en: 'It starts with a spark' }, body: { bn: 'স্ক্রল করুন।', en: 'Scroll to begin.' } },
  { title: { bn: 'সবকিছু ছড়িয়ে পড়ে', en: 'Everything expands' }, body: { bn: 'এক মুহূর্ত পরিণত হয় মহাবিশ্বে।', en: 'One moment becomes a universe.' } },
  { title: { bn: 'শান্তির গভীরে', en: 'Into the quiet' }, body: { bn: 'শব্দ মিলিয়ে যায়, অন্ধকার খুলে যায়।', en: 'The noise fades and the dark opens up.' } },
  { title: { bn: 'একটি নতুন জগৎ দেখা দেয়', en: 'A world appears' }, body: { bn: 'আলো ওঠে নতুন দিগন্তের ওপর।', en: 'Light rises over a new horizon.' } },
];

function mulberry32(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20261212);
const STARS = Array.from({ length: 240 }, () => ({
  angle: rand() * Math.PI * 2,
  dist: Math.pow(rand(), 0.7),
  size: 0.6 + rand() * 1.8,
  tw: rand() * Math.PI * 2,
}));
const NEBULAE = [
  { x: 0.32, y: 0.38, c: '197,139,176' },
  { x: 0.68, y: 0.3, c: '139,92,246' },
  { x: 0.55, y: 0.62, c: '232,180,212' },
  { x: 0.2, y: 0.7, c: '120,96,200' },
  { x: 0.8, y: 0.66, c: '197,139,176' },
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => { const t = clamp01(v); return t * t * (3 - 2 * t); };

function drawScene(ctx: CanvasRenderingContext2D, w: number, h: number, p: number) {
  const cx = w / 2;
  const cy = h * 0.5;
  const diag = Math.hypot(w, h);

  // Background
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#07040a');
  bg.addColorStop(0.55, '#0b0709');
  bg.addColorStop(1, '#0d0810');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const expand = smooth((p - 0.04) / 0.5); // spark -> universe
  const quiet = smooth((p - 0.5) / 0.25); // noise fades
  const world = smooth((p - 0.72) / 0.28); // horizon appears

  // Nebula clouds grow with expansion, then calm down
  const nebAlpha = (0.12 + 0.3 * expand) * (1 - 0.45 * quiet);
  for (const n of NEBULAE) {
    const r = diag * (0.1 + 0.32 * expand);
    const g = ctx.createRadialGradient(n.x * w, n.y * h, 0, n.x * w, n.y * h, r);
    g.addColorStop(0, `rgba(${n.c},${nebAlpha})`);
    g.addColorStop(1, `rgba(${n.c},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  // Expanding rings (phase 2)
  if (expand > 0 && p < 0.75) {
    for (let i = 0; i < 3; i++) {
      const rp = clamp01(expand * 1.4 - i * 0.18);
      ctx.beginPath();
      ctx.arc(cx, cy, rp * diag * 0.42, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(232,180,212,${0.16 * (1 - rp) * (1 - quiet)})`;
      ctx.lineWidth = Math.max(1, rp * 2);
      ctx.stroke();
    }
  }

  // Starfield: bursts outward from the centre as you scroll
  const starAlpha = smooth((p - 0.02) / 0.2) * (1 - 0.35 * quiet);
  if (starAlpha > 0) {
    for (const s of STARS) {
      const d = (0.04 + 0.96 * expand) * s.dist * diag * 0.52;
      const x = cx + Math.cos(s.angle + expand * 0.35) * d;
      const y = cy + Math.sin(s.angle + expand * 0.35) * d * (h / Math.max(w, 1)) * 0.9;
      const tw = 0.75 + 0.25 * Math.sin(s.tw + p * 6);
      ctx.globalAlpha = starAlpha * tw;
      ctx.fillStyle = s.size > 2 ? '#f4cfe4' : '#e9e2ee';
      ctx.beginPath();
      ctx.arc(x, y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // The spark: bright core at the start, blooms, then fades into the quiet
  const spark = 1 - smooth((p - 0.18) / 0.3);
  if (spark > 0) {
    const sr = (4 + 26 * expand) * (diag / 1400 + 0.4);
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, sr * 6);
    glow.addColorStop(0, `rgba(255,240,248,${0.95 * spark})`);
    glow.addColorStop(0.25, `rgba(232,180,212,${0.55 * spark})`);
    glow.addColorStop(1, 'rgba(197,139,176,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, sr * 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // A world appears: planet arc + sunrise glow rising at the end
  if (world > 0) {
    const horizonY = h * (1.28 - 0.42 * world);
    // sunrise glow just above the horizon line
    const sg = ctx.createRadialGradient(cx, horizonY, 0, cx, horizonY, diag * 0.5);
    sg.addColorStop(0, `rgba(232,180,212,${0.5 * world})`);
    sg.addColorStop(0.4, `rgba(197,139,176,${0.22 * world})`);
    sg.addColorStop(1, 'rgba(197,139,176,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, w, h);

    const pr = w * 0.85;
    const pg = ctx.createLinearGradient(0, horizonY - pr * 0.2, 0, horizonY + pr);
    pg.addColorStop(0, '#3a2438');
    pg.addColorStop(0.25, '#241423');
    pg.addColorStop(1, '#120a12');
    ctx.beginPath();
    ctx.arc(cx, horizonY + pr * 0.92, pr, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = pg;
    ctx.fill();
    // glowing rim along the horizon
    ctx.beginPath();
    ctx.arc(cx, horizonY + pr * 0.92, pr, Math.PI, Math.PI * 2);
    ctx.strokeStyle = `rgba(244,207,228,${0.85 * world})`;
    ctx.lineWidth = Math.max(1.5, diag * 0.002);
    ctx.shadowColor = 'rgba(232,180,212,0.9)';
    ctx.shadowBlur = 24 * world;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
}

export default function ScrollStory() {
  const { lang } = useApp();
  const secRef = useRef<HTMLElement | null>(null);
  const cvRef = useRef<HTMLCanvasElement | null>(null);
  const textRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const sec = secRef.current;
    const cv = cvRef.current;
    if (!sec || !cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let target = 0;
    let current = 0;
    let raf = 0;
    let drawn = -1;

    const step = () => Math.min(3, Math.floor(target * 4));
    const syncTexts = () => {
      const s = step();
      textRefs.current.forEach((el, i) => el?.classList.toggle('on', i === s));
    };

    const render = () => {
      const frame = Math.round(current * 135);
      if (frame === drawn) return;
      drawn = frame;
      drawScene(ctx, cv.width, cv.height, current / 135);
    };

    const onScroll = () => {
      const r = sec.getBoundingClientRect();
      const vh = cv.clientHeight || window.innerHeight;
      const p = clamp01(-r.top / Math.max(1, r.height - vh));
      target = p * 135;
      if (reduced) current = target;
      syncTexts();
    };

    const size = () => {
      const d = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.max(2, Math.round(cv.clientWidth * d));
      cv.height = Math.max(2, Math.round(cv.clientHeight * d));
      drawn = -1;
      onScroll();
      render();
    };

    const loop = () => {
      if (!reduced && Math.abs(target - current) > 0.05) {
        current += (target - current) * 0.18; // same lerp as the attached file
        render();
      }
      raf = requestAnimationFrame(loop);
    };

    size();
    syncTexts();
    render();
    raf = requestAnimationFrame(loop);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', size);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', size);
    };
  }, []);

  return (
    <section ref={secRef} className="grind" aria-label={lang === 'bn' ? 'স্ক্রল গল্প' : 'Scroll story'}>
      <div className="grind-stage">
        <canvas ref={cvRef} role="img" aria-label={lang === 'bn' ? 'মহাবিশ্বের অ্যানিমেশন' : 'Space animation'} />
        {STEPS.map((s, i) => (
          <div
            key={s.title.en}
            ref={(el) => { textRefs.current[i] = el; }}
            className={`grind-text${i === 0 ? ' on' : ''}`}
          >
            <h2>{lang === 'bn' ? s.title.bn : s.title.en}</h2>
            <p>{lang === 'bn' ? s.body.bn : s.body.en}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
