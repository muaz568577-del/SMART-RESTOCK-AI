import { useEffect, useState } from 'react';

// Sale ends at the next midnight (device local time). No fake “time left”
// number is hard-coded — the countdown is computed from the real clock.
function msUntilMidnight(now: Date): number {
  const end = new Date(now);
  end.setHours(24, 0, 0, 0);
  return Math.max(0, end.getTime() - now.getTime());
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export function FlashSaleTimer({ lang }: { lang: 'bn' | 'en' }) {
  const [left, setLeft] = useState(() => msUntilMidnight(new Date()));

  useEffect(() => {
    const t = window.setInterval(() => setLeft(msUntilMidnight(new Date())), 1000);
    return () => window.clearInterval(t);
  }, []);

  const totalSeconds = Math.floor(left / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const cells: { value: string; label: string }[] = [
    { value: pad(hours), label: lang === 'bn' ? 'ঘণ্টা' : 'Hours' },
    { value: pad(minutes), label: lang === 'bn' ? 'মিনিট' : 'Min' },
    { value: pad(seconds), label: lang === 'bn' ? 'সেকেন্ড' : 'Sec' },
  ];

  return (
    <div className="flex items-center gap-1.5" aria-live="off">
      <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-[#e5484d]">
        ⏱ {lang === 'bn' ? 'শেষ হতে বাকি' : 'Ends in'}
      </span>
      {cells.map((c, i) => (
        <span key={c.label} className="flex items-center gap-1.5">
          <span className="flex flex-col items-center">
            <span className="min-w-9 rounded-md bg-[#1b1f23] px-1.5 py-1 text-center text-[13px] font-bold tabular-nums text-white">
              {c.value}
            </span>
            <span className="mt-0.5 text-[9px] text-[#8a929c]">{c.label}</span>
          </span>
          {i < cells.length - 1 ? <span className="pb-3 font-bold text-[#1b1f23]">:</span> : null}
        </span>
      ))}
    </div>
  );
}
