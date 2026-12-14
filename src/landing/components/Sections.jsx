import { useState } from 'react';
import { ArrowDown, ArrowUpRight, Sparkles } from 'lucide-react';
import { ScrollSection } from './ScrollSection';
import { KineticHeading } from './KineticHeading';
import { SERVICES_CARDS, WORK_SHOWCASE } from '../data/demandiqContent';
import { useSmoothScroll } from '../context/SmoothScrollProvider';
import { scrollStore } from '../store/scrollStore';

export function HeroSection() {
  const { scrollTo } = useSmoothScroll();

  return (
    <ScrollSection
      id="hero"
      index={0}
      className="flex min-h-screen flex-col justify-between px-5 pt-28 pb-10 sm:px-8 lg:px-12"
    >
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center">
        <div className="max-w-4xl rounded-2xl p-6 sm:p-10 glass-box">
          <p className="mb-4 text-xs font-medium uppercase tracking-[0.22em] text-[#6ea8ff]">
            Smart Restock AI — Predictive Intelligence
          </p>
          <KineticHeading
            as="h1"
            immediate
            text="INTELLIGENCE THAT MOVES BUSINESS."
            className="headline-hero text-[#f5f6fa]"
          />
          <p className="body-copy mt-6 sm:mt-8">
            Predict demand. Optimize inventory. Make smarter decisions.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a
              href="#solutions"
              onClick={(e) => {
                e.preventDefault();
                scrollTo('#solutions');
              }}
              className="inline-flex items-center gap-2 rounded-full bg-[#f5f6fa] px-6 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-[#06070c] transition-colors hover:bg-[#6ea8ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ea8ff]"
            >
              <span>Explore Solutions</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>
            <a
              href="#work"
              onClick={(e) => {
                e.preventDefault();
                scrollTo('#work');
              }}
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.04] px-6 py-3 text-xs font-medium uppercase tracking-[0.15em] text-[#f5f6fa] backdrop-blur-md transition-colors hover:border-[#e8a23d]/60 hover:bg-white/[0.08] hover:text-[#e8a23d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ea8ff]"
            >
              <span>Our Work</span>
            </a>
          </div>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-7xl items-center justify-between border-t border-white/[0.08] pt-5 text-xs uppercase tracking-[0.18em] text-[#f5f6fa]/55">
        <span>AI-Powered Demand Forecasting</span>
        <button
          type="button"
          onClick={() => scrollTo('#manifesto')}
          className="inline-flex items-center gap-2 text-[#f5f6fa]/75 transition-colors hover:text-[#6ea8ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ea8ff] rounded-sm px-1 py-0.5"
        >
          <span>Scroll</span>
          <ArrowDown className="h-3.5 w-3.5" />
        </button>
      </div>
    </ScrollSection>
  );
}

export function ManifestoSection() {
  return (
    <ScrollSection
      id="manifesto"
      index={1}
      className="flex min-h-[92vh] items-center px-5 py-24 sm:px-8 lg:px-12"
    >
      <div className="mx-auto w-full max-w-7xl">
        <div className="ml-auto max-w-3xl rounded-2xl p-6 sm:p-10 glass-box">
          <p className="mb-4 text-xs font-medium uppercase tracking-[0.22em] text-[#e8a23d]">
            01 / Manifesto
          </p>
          <KineticHeading
            as="h2"
            text="TURNING BUSINESS DATA INTO INTELLIGENT DECISIONS."
            className="headline-section text-[#f5f6fa]"
          />
          <p className="body-copy mt-6">
            We combine artificial intelligence, predictive analytics, and smart
            inventory intelligence to help businesses anticipate demand and optimize
            every restocking decision.
          </p>
        </div>
      </div>
    </ScrollSection>
  );
}

export function SolutionsSection() {
  return (
    <ScrollSection
      id="solutions"
      index={2}
      className="flex min-h-[92vh] items-center px-5 py-24 sm:px-8 lg:px-12"
    >
      <div className="mx-auto w-full max-w-7xl">
        <div className="max-w-2xl rounded-2xl p-6 sm:p-10 glass-box">
          <p className="mb-4 text-xs font-medium uppercase tracking-[0.22em] text-[#6ea8ff]">
            02 / Platform Core
          </p>
          <KineticHeading
            as="h2"
            text="SOLUTIONS"
            className="headline-hero text-[#f5f6fa]"
          />
          <p className="body-copy mt-6">
            Intelligent solutions for smarter inventory management and demand-driven
            businesses.
          </p>
        </div>
      </div>
    </ScrollSection>
  );
}

export function ServicesSection() {
  return (
    <ScrollSection
      id="services"
      index={3}
      className="flex min-h-screen items-center px-5 py-28 sm:px-8 lg:px-12"
    >
      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-12 max-w-4xl rounded-xl p-2 text-scrim">
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.22em] text-[#6ea8ff]">
            03 / Capabilities
          </p>
          <KineticHeading
            as="h2"
            text="INTELLIGENCE FOR EVERY INVENTORY DECISION."
            className="headline-section text-[#f5f6fa]"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:gap-6">
          {SERVICES_CARDS.map((card) => (
            <article
              key={card.id}
              className="group relative flex flex-col justify-between rounded-2xl p-6 sm:p-8 glass-box glass-box-interactive"
            >
              <div>
                <div className="mb-5 flex items-center justify-between">
                  <span className="font-mono text-xs text-[#6ea8ff]">{card.index}</span>
                  <Sparkles className="h-4 w-4 text-white/25 transition-colors duration-300 group-hover:text-[#e8a23d]" />
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-tight text-[#f5f6fa]">
                  {card.title}
                </h3>
                <p className="body-copy mt-3 text-sm sm:text-base">{card.summary}</p>
              </div>
              <div className="mt-6 h-px w-full bg-white/[0.06] transition-colors duration-300 group-hover:bg-gradient-to-r group-hover:from-[#6ea8ff]/60 group-hover:to-[#e8a23d]/60" />
            </article>
          ))}
        </div>
      </div>
    </ScrollSection>
  );
}

export function ShowcaseSection() {
  return (
    <ScrollSection
      id="showcase"
      index={4}
      className="flex min-h-[92vh] items-center px-5 py-24 sm:px-8 lg:px-12"
    >
      <div className="mx-auto w-full max-w-7xl text-left lg:text-center">
        <div className="mx-auto max-w-4xl rounded-2xl p-6 sm:p-12 glass-box">
          <p className="mb-4 text-xs font-medium uppercase tracking-[0.22em] text-[#e8a23d]">
            04 / Architecture
          </p>
          <KineticHeading
            as="h2"
            text="OUR SMART INVENTELLIGENCE."
            className="headline-section text-[#f5f6fa]"
          />
          <p className="body-copy mt-6 lg:mx-auto">
            From understanding demand patterns to predicting tomorrow&apos;s inventory
            needs, discover a smarter way to manage business operations.
          </p>
        </div>
      </div>
    </ScrollSection>
  );
}

export function WorkSection() {
  const [activeIndex, setActiveIndex] = useState(0);

  const handleActivate = (idx) => {
    setActiveIndex(idx);
    scrollStore.hoveredWorkIndex = idx;
  };

  const handleLeave = () => {
    scrollStore.hoveredWorkIndex = -1;
  };

  const activeItem = WORK_SHOWCASE[activeIndex];

  return (
    <ScrollSection
      id="work"
      index={5}
      className="flex min-h-screen items-center px-5 py-28 sm:px-8 lg:px-12"
    >
      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-12 max-w-3xl text-scrim">
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.22em] text-[#6ea8ff]">
            05 / Our Work
          </p>
          <KineticHeading
            as="h2"
            text="INTELLIGENCE IN ACTION."
            className="headline-section text-[#f5f6fa]"
          />
        </div>

        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Interactive Showcase List */}
          <div
            className="lg:col-span-7 divide-y divide-white/[0.1] rounded-2xl glass-box overflow-hidden"
            onMouseLeave={handleLeave}
          >
            {WORK_SHOWCASE.map((item, idx) => {
              const isActive = activeIndex === idx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => handleActivate(idx)}
                  onFocus={() => handleActivate(idx)}
                  onClick={() => handleActivate(idx)}
                  className="group flex w-full items-center justify-between gap-4 px-4 py-6 text-left transition-colors hover:bg-white/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#6ea8ff] sm:px-6 sm:py-8"
                >
                  <div className="flex items-baseline gap-4 sm:gap-6">
                    <span
                      className={`font-mono text-xs transition-colors ${
                        isActive ? 'text-[#e8a23d]' : 'text-[#6ea8ff]/70'
                      }`}
                    >
                      {item.index}
                    </span>
                    <div>
                      <h3
                        className={`font-display text-3xl sm:text-5xl font-extrabold uppercase tracking-tight transition-colors ${
                          isActive
                            ? 'text-[#f5f6fa]'
                            : 'text-[#f5f6fa]/65 group-hover:text-[#f5f6fa]'
                        }`}
                      >
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs uppercase tracking-[0.18em] text-[#f5f6fa]/50">
                        {item.category}
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight
                    className={`h-6 w-6 shrink-0 transition-transform duration-300 ${
                      isActive
                        ? 'translate-x-1 -translate-y-1 text-[#e8a23d]'
                        : 'text-white/30 group-hover:text-[#6ea8ff]'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Hover Preview Panel */}
          <div className="lg:col-span-5 rounded-2xl p-6 sm:p-8 glass-box">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-[0.18em] text-[#e8a23d]">
                Preview {activeItem.index}
              </span>
              <span className="rounded-full border border-white/10 px-3 py-1 text-[11px] uppercase tracking-[0.14em] text-[#6ea8ff]">
                {activeItem.category}
              </span>
            </div>
            <h4 className="font-display text-3xl font-bold uppercase tracking-tight text-[#f5f6fa]">
              {activeItem.title}
            </h4>
            <p className="body-copy mt-4">{activeItem.preview}</p>
            <div className="mt-8 grid grid-cols-3 gap-2 pt-5 border-t border-white/[0.08]">
              {WORK_SHOWCASE.map((dot, i) => (
                <div
                  key={dot.id}
                  className={`h-1 rounded-full transition-all duration-300 ${
                    i === activeIndex
                      ? 'bg-gradient-to-r from-[#6ea8ff] to-[#e8a23d]'
                      : 'bg-white/10'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </ScrollSection>
  );
}
