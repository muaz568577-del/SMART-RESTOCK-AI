import { useEffect, useRef } from 'react';
import { X, ArrowUpRight } from 'lucide-react';
import { useSmoothScroll } from '../context/SmoothScrollProvider';

const OVERLAY_LINKS = [
  { label: 'Hero', href: '#hero', index: '01' },
  { label: 'Expertise', href: '#manifesto', index: '02' },
  { label: 'Solutions', href: '#solutions', index: '03' },
  { label: 'Services', href: '#services', index: '04' },
  { label: 'Showcase', href: '#showcase', index: '05' },
  { label: 'Our Work', href: '#work', index: '06' },
  { label: "Let's Talk", href: '#contact', index: '07' },
];

export function MenuOverlay({ open, onClose, returnFocusRef }) {
  const { scrollTo } = useSmoothScroll();
  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
        returnFocusRef?.current?.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose, returnFocusRef]);

  if (!open) return null;

  const handleSelect = (href) => {
    onClose();
    setTimeout(() => scrollTo(href), 60);
  };

  return (
    <div
      id="site-menu-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Site navigation overlay"
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#06070c]/95 backdrop-blur-xl px-6 py-6 sm:px-12 lg:px-20"
    >
      <div className="flex items-center justify-between border-b border-white/[0.08] pb-5">
        <span className="text-sm font-semibold uppercase tracking-[0.16em] text-[#f5f6fa]">
          Smart Restock AI
        </span>
        <button
          ref={closeBtnRef}
          type="button"
          onClick={() => {
            onClose();
            returnFocusRef?.current?.focus();
          }}
          aria-label="Close navigation menu"
          className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-xs font-medium uppercase tracking-[0.14em] text-[#f5f6fa] transition-colors hover:border-[#e8a23d] hover:text-[#e8a23d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ea8ff]"
        >
          <X className="h-4 w-4" />
          <span>Close</span>
        </button>
      </div>

      <nav aria-label="Full navigation" className="my-auto py-8">
        <ul className="grid gap-3 sm:gap-4">
          {OVERLAY_LINKS.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleSelect(item.href);
                }}
                className="group flex items-baseline justify-between border-b border-white/[0.06] py-2.5 sm:py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ea8ff] rounded-sm"
              >
                <div className="flex items-baseline gap-4 sm:gap-6">
                  <span className="font-mono text-xs text-[#6ea8ff]/80">{item.index}</span>
                  <span className="font-display text-3xl sm:text-5xl font-extrabold uppercase tracking-tight text-[#f5f6fa] transition-colors duration-200 group-hover:text-[#e8a23d]">
                    {item.label}
                  </span>
                </div>
                <ArrowUpRight className="h-5 w-5 text-white/30 transition-all duration-200 group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:text-[#e8a23d]" />
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="flex flex-col gap-2 border-t border-white/[0.08] pt-5 text-xs text-[#f5f6fa]/60 sm:flex-row sm:items-center sm:justify-between">
        <span>Intelligence That Keeps Business Moving.</span>
        <span>AI-Powered Demand Forecasting &amp; Inventory Optimization</span>
      </div>
    </div>
  );
}
