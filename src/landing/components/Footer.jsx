import { Link } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import { ScrollSection } from './ScrollSection';
import { useSmoothScroll } from '../context/SmoothScrollProvider';
import { APP_LINKS, BRAND, CONTACT } from '../data/demandiqContent';

export function Footer() {
  const { scrollTo } = useSmoothScroll();

  return (
    <ScrollSection
      id="footer"
      index={7}
      as="footer"
      className="border-t border-white/[0.1] bg-white/[0.025] px-5 py-14 backdrop-blur-xl sm:px-8 lg:px-12"
    >
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-display text-3xl font-extrabold uppercase tracking-wider text-[#f5f6fa]">
              {BRAND.name}
            </p>
            <p className="mt-2 text-sm text-[#f5f6fa]/65">{BRAND.tagline}</p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs uppercase tracking-[0.16em] text-[#f5f6fa]/65">
            <a
              href="#solutions"
              onClick={(e) => {
                e.preventDefault();
                scrollTo('#solutions');
              }}
              className="rounded-sm transition-colors hover:text-[#6ea8ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ea8ff]"
            >
              Solutions
            </a>
            <a
              href="#work"
              onClick={(e) => {
                e.preventDefault();
                scrollTo('#work');
              }}
              className="rounded-sm transition-colors hover:text-[#6ea8ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ea8ff]"
            >
              Work
            </a>
            <a
              href="#contact"
              onClick={(e) => {
                e.preventDefault();
                scrollTo('#contact');
              }}
              className="rounded-sm transition-colors hover:text-[#6ea8ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ea8ff]"
            >
              Let&apos;s Talk
            </a>
          </div>
        </div>

        <nav aria-label="App pages" className="border-t border-white/[0.08] pt-6">
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#6ea8ff]">
            App pages
          </p>
          <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#f5f6fa]/70">
            {APP_LINKS.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className="rounded-sm transition-colors hover:text-[#6ea8ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ea8ff]"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex flex-col gap-4 border-t border-white/[0.08] pt-6 text-xs text-[#f5f6fa]/55 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; 2026 {BRAND.name}. All rights reserved.</p>

          <div className="flex flex-wrap items-center gap-6">
            <a
              href={CONTACT.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="rounded-sm transition-colors hover:text-[#f5f6fa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ea8ff]"
            >
              WhatsApp
            </a>
            <a
              href={CONTACT.linkedin}
              target="_blank"
              rel="noreferrer"
              className="rounded-sm transition-colors hover:text-[#f5f6fa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ea8ff]"
            >
              LinkedIn
            </a>
            <a
              href={CONTACT.instagram}
              target="_blank"
              rel="noreferrer"
              className="rounded-sm transition-colors hover:text-[#f5f6fa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ea8ff]"
            >
              Instagram
            </a>
            <a
              href={CONTACT.x}
              target="_blank"
              rel="noreferrer"
              className="rounded-sm transition-colors hover:text-[#f5f6fa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ea8ff]"
            >
              X
            </a>
            <button
              type="button"
              onClick={() => scrollTo(0)}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 text-[11px] uppercase tracking-[0.14em] text-[#f5f6fa] transition-colors hover:border-[#e8a23d]/60 hover:text-[#e8a23d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ea8ff]"
            >
              <span>Back to top</span>
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </ScrollSection>
  );
}
