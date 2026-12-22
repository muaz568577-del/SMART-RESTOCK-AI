import { Link } from 'react-router-dom';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { useSmoothScroll } from '../context/SmoothScrollProvider';
import { CONTACT } from '../data/demandiqContent';

const NAV_LINK_CLASS =
  'rounded-sm px-1 py-1 text-xs font-medium uppercase tracking-[0.16em] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ea8ff]';

export function NavBar({ menuOpen, onToggleMenu, menuButtonRef }) {
  const { scrollTo, activeSectionIndex } = useSmoothScroll();
  const workActive = activeSectionIndex === 5;

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-white/[0.1] bg-white/[0.03] backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-5 sm:px-8 lg:px-12">
        {/* Brand */}
        <a
          href="#hero"
          onClick={(e) => {
            e.preventDefault();
            scrollTo('#hero');
          }}
          className="group flex items-center gap-2.5 rounded-sm px-1 py-0.5 text-sm font-semibold tracking-[0.12em] text-[#f5f6fa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ea8ff]"
        >
          <img
            src="/logo.png"
            alt=""
            width={26}
            height={26}
            className="h-[26px] w-[26px] shrink-0 rounded-[7px] object-contain"
          />
          <span className="whitespace-nowrap">Smart Restock AI</span>
        </a>

        <div className="flex items-center gap-2 sm:gap-4">
          {/* Desktop minimal nav: landing sections, app pages and contact */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-6 lg:flex">
            <a
              href="#solutions"
              onClick={(e) => {
                e.preventDefault();
                scrollTo('#solutions');
              }}
              className={`${NAV_LINK_CLASS} ${
                activeSectionIndex === 2
                  ? 'text-[#6ea8ff]'
                  : 'text-[#f5f6fa]/75 hover:text-[#f5f6fa]'
              }`}
            >
              Solutions
            </a>

            <a
              href="#work"
              onClick={(e) => {
                e.preventDefault();
                scrollTo('#work');
              }}
              aria-current={workActive ? 'true' : undefined}
              className={`${NAV_LINK_CLASS} ${
                workActive ? 'text-[#6ea8ff]' : 'text-[#f5f6fa]/75 hover:text-[#f5f6fa]'
              }`}
            >
              Work
            </a>

            <Link
              to="/app"
              className={`${NAV_LINK_CLASS} text-[#f5f6fa]/75 hover:text-[#f5f6fa]`}
            >
              Dashboard
            </Link>

            <Link
              to="/store"
              className={`${NAV_LINK_CLASS} text-[#f5f6fa]/75 hover:text-[#f5f6fa]`}
            >
              Store
            </Link>

            <Link
              to="/docs"
              className={`${NAV_LINK_CLASS} text-[#f5f6fa]/75 hover:text-[#f5f6fa]`}
            >
              Docs
            </Link>

            <a
              href={CONTACT.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className={`${NAV_LINK_CLASS} text-[#f5f6fa]/75 hover:text-[#f5f6fa]`}
            >
              Let&apos;s Talk
            </a>
          </nav>

          {/* Open the app */}
          <Link
            to="/app"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#f5f6fa] px-4 py-2 text-[12.5px] font-semibold text-[#06070c] transition-colors hover:bg-[#6ea8ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ea8ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#06070c]"
          >
            <span>Open App</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>

          {/* Hamburger for the mobile menu overlay */}
          <button
            ref={menuButtonRef}
            type="button"
            onClick={onToggleMenu}
            aria-expanded={menuOpen}
            aria-controls="site-menu-overlay"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex items-center justify-center rounded-full border border-white/15 bg-white/[0.04] p-2.5 text-[#f5f6fa] transition-colors hover:border-[#6ea8ff]/60 hover:text-[#6ea8ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ea8ff] lg:hidden"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>

          {/* Desktop section index trigger */}
          <button
            type="button"
            onClick={onToggleMenu}
            aria-expanded={menuOpen}
            aria-controls="site-menu-overlay"
            aria-label={menuOpen ? 'Close menu overlay' : 'Open menu overlay'}
            className="hidden items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-[#f5f6fa]/70 transition-colors hover:border-white/25 hover:text-[#f5f6fa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ea8ff] lg:inline-flex"
          >
            {menuOpen ? <X className="h-3.5 w-3.5" /> : <Menu className="h-3.5 w-3.5" />}
            <span>{menuOpen ? 'Close' : 'Index'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export const NAV_ITEMS = [
  { label: 'Solutions', href: '#solutions', sectionIndex: 2 },
  { label: 'Work', href: '#work', sectionIndex: 5 },
  { label: 'Dashboard', to: '/app' },
  { label: 'Store', to: '/store' },
  { label: 'Docs', to: '/docs' },
  { label: "Let's Talk", href: CONTACT.whatsappUrl, sectionIndex: 6 },
  { label: 'Open App', to: '/app' },
];
