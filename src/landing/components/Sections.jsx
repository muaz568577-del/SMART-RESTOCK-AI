import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight, ArrowUpRight, Plus, Sparkles } from 'lucide-react';
import { ScrollSection } from './ScrollSection';
import { KineticHeading } from './KineticHeading';
import {
  CAPABILITIES,
  PROBLEMS,
  SERVICES_CARDS,
  SOLUTIONS_PITCH,
  WORK_SHOWCASE,
  WORKFLOW,
} from '../data/demandiqContent';
import { useSmoothScroll } from '../context/SmoothScrollProvider';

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
            <Link
              to="/app"
              className="inline-flex items-center gap-2 rounded-full bg-[#f5f6fa] px-6 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-[#06070c] transition-colors hover:bg-[#6ea8ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ea8ff]"
            >
              <span>Open App</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              to="/store"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.04] px-6 py-3 text-xs font-medium uppercase tracking-[0.15em] text-[#f5f6fa] backdrop-blur-md transition-colors hover:border-[#6ea8ff]/60 hover:bg-white/[0.08] hover:text-[#6ea8ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ea8ff]"
            >
              <span>Open Store</span>
            </Link>
            <a
              href="#solutions"
              onClick={(e) => {
                e.preventDefault();
                scrollTo('#solutions');
              }}
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.04] px-6 py-3 text-xs font-medium uppercase tracking-[0.15em] text-[#f5f6fa] backdrop-blur-md transition-colors hover:border-[#e8a23d]/60 hover:bg-white/[0.08] hover:text-[#e8a23d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ea8ff]"
            >
              <span>Explore Solutions</span>
            </a>
            <a
              href="#work"
              onClick={(e) => {
                e.preventDefault();
                scrollTo('#work');
              }}
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.04] px-6 py-3 text-xs font-medium uppercase tracking-[0.15em] text-[#f5f6fa] backdrop-blur-md transition-colors hover:border-[#e8a23d]/60 hover:bg-white/[0.08] hover:text-[#e8a23d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ea8ff]"
            >
              <span>Work</span>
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
        {/* Intro */}
        <div className="max-w-4xl rounded-2xl p-6 sm:p-10 glass-box">
          <p className="mb-4 text-xs font-medium uppercase tracking-[0.22em] text-[#6ea8ff]">
            02 / Solutions
          </p>
          <KineticHeading
            as="h2"
            text="SOLUTIONS"
            className="headline-hero text-[#f5f6fa]"
          />
          <p className="body-copy mt-6 max-w-none">{SOLUTIONS_PITCH}</p>
          <p className="mt-5 text-sm font-medium text-[#e8a23d]">
            DemandIQ Smart Restock — don&apos;t guess your stock. Make data-driven decisions.
          </p>
        </div>

        {/* Problem and solution */}
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <article className="rounded-2xl p-6 sm:p-8 glass-box">
            <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#6ea8ff]">
              The problem
            </p>
            <h3 className="mt-2 font-display text-2xl font-bold uppercase tracking-tight text-[#f5f6fa] sm:text-3xl">
              Two ways a shop loses money
            </h3>
            <ol className="mt-6 space-y-5">
              {PROBLEMS.map((problem, i) => (
                <li key={problem.title} className="flex gap-4">
                  <span className="pt-0.5 font-mono text-xs text-[#6ea8ff]">
                    0{i + 1}
                  </span>
                  <div>
                    <h4 className="text-base font-semibold text-[#f5f6fa]">
                      {problem.title}
                    </h4>
                    <p className="mt-1 text-sm leading-relaxed text-[#f5f6fa]/70">
                      {problem.text}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </article>

          <article className="rounded-2xl p-6 sm:p-8 glass-box">
            <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#e8a23d]">
              Our solution
            </p>
            <h3 className="mt-2 font-display text-2xl font-bold uppercase tracking-tight text-[#f5f6fa] sm:text-3xl">
              From sales data to restock decisions
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-[#f5f6fa]/70">
              DemandIQ is an AI-powered inventory forecasting and decision-support
              platform for small retailers, neighbourhood shops and Facebook-based
              sellers. It turns sales and stock records into clear actions.
            </p>
            <ul className="mt-6 grid gap-x-5 gap-y-4 sm:grid-cols-2">
              {CAPABILITIES.map((cap) => (
                <li key={cap.title} className="border-t border-white/10 pt-3">
                  <h4 className="text-[13.5px] font-semibold text-[#f5f6fa]">
                    {cap.title}
                  </h4>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-[#f5f6fa]/65">
                    {cap.text}
                  </p>
                </li>
              ))}
            </ul>
          </article>
        </div>

        {/* Flowchart */}
        <div className="mt-6 rounded-2xl p-6 sm:p-8 glass-box">
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#6ea8ff]">
            How it works
          </p>
          <h3 className="mt-2 font-display text-2xl font-bold uppercase tracking-tight text-[#f5f6fa] sm:text-3xl">
            From a sales CSV to a restock decision
          </h3>
          <ol className="mt-7 grid gap-7 lg:grid-cols-4 lg:gap-8" aria-label="DemandIQ workflow">
            {WORKFLOW.map((step, i) => (
              <li
                key={step.step}
                className="relative rounded-xl border border-white/10 bg-white/[0.03] p-5"
              >
                <span className="inline-flex rounded-full border border-[#6ea8ff]/40 bg-[#6ea8ff]/10 px-2.5 py-1 font-mono text-[11px] text-[#6ea8ff]">
                  STEP {step.step}
                </span>
                <h4 className="mt-3 font-display text-xl font-bold uppercase tracking-tight text-[#f5f6fa]">
                  {step.title}
                </h4>
                <ul className="mt-2.5 space-y-1.5 text-[12.5px] leading-relaxed text-[#f5f6fa]/65">
                  {step.points.map((point) => (
                    <li key={point} className="flex gap-2">
                      <span
                        className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-[#e8a23d]"
                        aria-hidden="true"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
                {i < WORKFLOW.length - 1 ? (
                  <>
                    <ArrowDown
                      className="absolute -bottom-[22px] left-1/2 h-4 w-4 -translate-x-1/2 text-[#6ea8ff]/60 lg:hidden"
                      aria-hidden="true"
                    />
                    <ArrowRight
                      className="absolute -right-[26px] top-1/2 hidden h-4 w-4 -translate-y-1/2 text-[#6ea8ff]/70 lg:block"
                      aria-hidden="true"
                    />
                  </>
                ) : null}
              </li>
            ))}
          </ol>
          <p className="mt-6 text-xs leading-relaxed text-[#f5f6fa]/50">
            Result: fewer stockouts, less dead stock and better use of limited working
            capital.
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
  const [openId, setOpenId] = useState(null);

  return (
    <ScrollSection
      id="work"
      index={5}
      className="flex min-h-screen items-center px-5 py-28 sm:px-8 lg:px-12"
    >
      <div className="mx-auto w-full max-w-7xl">
        <div className="mb-10 max-w-3xl text-scrim">
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.22em] text-[#6ea8ff]">
            05 / Work
          </p>
          <KineticHeading
            as="h2"
            text="INTELLIGENCE IN ACTION."
            className="headline-section text-[#f5f6fa]"
          />
          <p className="body-copy mt-5">
            Three parts of DemandIQ that run on your own shop data. Open any item to
            see the full details.
          </p>
        </div>

        <div className="max-w-4xl divide-y divide-white/[0.1] overflow-hidden rounded-2xl glass-box">
          {WORK_SHOWCASE.map((item) => {
            const isOpen = openId === item.id;
            const panelId = `work-panel-${item.id}`;
            return (
              <div key={item.id}>
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  className="group flex w-full items-center justify-between gap-4 px-4 py-6 text-left transition-colors hover:bg-white/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#6ea8ff] sm:px-6 sm:py-8"
                >
                  <div className="flex items-baseline gap-4 sm:gap-6">
                    <span
                      className={`font-mono text-xs transition-colors ${
                        isOpen ? 'text-[#e8a23d]' : 'text-[#6ea8ff]/70'
                      }`}
                    >
                      {item.index}
                    </span>
                    <span>
                      <span
                        className={`block font-display text-3xl font-extrabold uppercase tracking-tight transition-colors sm:text-5xl ${
                          isOpen
                            ? 'text-[#f5f6fa]'
                            : 'text-[#f5f6fa]/65 group-hover:text-[#f5f6fa]'
                        }`}
                      >
                        {item.title}
                      </span>
                      <span className="mt-1 block text-xs uppercase tracking-[0.18em] text-[#f5f6fa]/50">
                        {item.category}
                      </span>
                    </span>
                  </div>
                  <span className="flex shrink-0 items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-[#f5f6fa]/55">
                    <span className="hidden sm:inline">{isOpen ? 'Close' : 'Details'}</span>
                    <span
                      className={`grid h-9 w-9 place-items-center rounded-full border transition-colors ${
                        isOpen
                          ? 'border-[#e8a23d]/60 text-[#e8a23d]'
                          : 'border-white/15 text-[#6ea8ff] group-hover:border-[#6ea8ff]/60'
                      }`}
                      aria-hidden="true"
                    >
                      <Plus
                        className={`h-4 w-4 transition-transform duration-300 ${
                          isOpen ? 'rotate-45' : ''
                        }`}
                      />
                    </span>
                  </span>
                </button>

                {isOpen ? (
                  <div id={panelId} className="px-4 pb-7 sm:px-6 sm:pb-9 sm:pl-[4.9rem]">
                    <p className="max-w-3xl text-sm leading-relaxed text-[#f5f6fa]/80 sm:text-[15px]">
                      {item.preview}
                    </p>
                    <ul className="mt-4 max-w-3xl space-y-2.5">
                      {item.details.map((line) => (
                        <li
                          key={line}
                          className="flex gap-3 text-sm leading-relaxed text-[#f5f6fa]/65"
                        >
                          <span
                            className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-gradient-to-r from-[#6ea8ff] to-[#e8a23d]"
                            aria-hidden="true"
                          />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>

        <p className="mt-5 max-w-3xl text-xs text-[#f5f6fa]/45">
          Details open only when you click an item. Click again to close it.
        </p>
      </div>
    </ScrollSection>
  );
}
