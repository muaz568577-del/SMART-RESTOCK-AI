import { useState } from 'react';
import { ArrowUpRight, CheckCircle2, MapPin, Mail } from 'lucide-react';
import { ScrollSection } from './ScrollSection';
import { KineticHeading } from './KineticHeading';
import { BRAND } from '../data/demandiqContent';

export function ContactCTA() {
  const [submitted, setSubmitted] = useState(false);
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !message.trim()) return;
    setSubmitted(true);
  };

  return (
    <ScrollSection
      id="contact"
      index={6}
      className="flex min-h-screen items-center px-5 py-28 sm:px-8 lg:px-12"
    >
      <div className="mx-auto w-full max-w-7xl">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
          {/* Left: Headline + Office/Location layout */}
          <div className="lg:col-span-7 rounded-2xl p-6 sm:p-10 glass-box">
            <p className="mb-4 text-xs font-medium uppercase tracking-[0.22em] text-[#e8a23d]">
              06 / Contact
            </p>
            <KineticHeading
              as="h2"
              text="LET'S BUILD SMARTER BUSINESS."
              className="headline-section text-[#f5f6fa]"
            />
            <p className="body-copy mt-6">
              Have a business challenge? Let&apos;s explore how intelligent inventory
              management can help.
            </p>

            <div className="mt-10 grid gap-6 border-t border-white/[0.08] pt-8 sm:grid-cols-2">
              <div>
                <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#6ea8ff]">
                  <Mail className="h-3.5 w-3.5" />
                  <span>Direct Contact</span>
                </div>
                {BRAND.contactEmail ? (
                  <a
                    href={`mailto:${BRAND.contactEmail}`}
                    className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-[#f5f6fa] underline decoration-white/25 underline-offset-4 transition-colors hover:text-[#e8a23d]"
                  >
                    <span>{BRAND.contactEmail}</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                ) : (
                  <p className="mt-2 text-sm text-[#f5f6fa]/75">
                    Use the inquiry brief to connect with the Smart Restock AI team.
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#6ea8ff]">
                  <MapPin className="h-3.5 w-3.5" />
                  <span>Operations</span>
                </div>
                <p className="mt-2 text-sm text-[#f5f6fa]/75">
                  AI Demand Forecasting &amp; Inventory Advisory
                </p>
              </div>
            </div>
          </div>

          {/* Right: Interactive Inquiry Card */}
          <div className="lg:col-span-5 rounded-2xl p-6 sm:p-8 glass-box">
            {submitted ? (
              <div className="flex flex-col items-start gap-4 py-6">
                <CheckCircle2 className="h-8 w-8 text-[#6ea8ff]" />
                <h3 className="font-display text-3xl font-bold uppercase tracking-tight text-[#f5f6fa]">
                  Inquiry Prepared
                </h3>
                <p className="body-copy text-sm">
                  Thank you, {name}. Your Smart Restock AI challenge brief has been captured for
                  review.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setName('');
                    setCompany('');
                    setMessage('');
                  }}
                  className="mt-2 rounded-full border border-white/15 px-5 py-2 text-xs uppercase tracking-[0.14em] text-[#f5f6fa] transition-colors hover:border-[#6ea8ff] hover:text-[#6ea8ff]"
                >
                  Send Another Note
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#f5f6fa]/70">
                  Start a Conversation
                </p>
                <div>
                  <label
                    htmlFor="contact-name"
                    className="mb-1.5 block text-xs text-[#f5f6fa]/65"
                  >
                    Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="glass-input w-full rounded-lg px-3.5 py-2.5 text-sm text-[#f5f6fa] placeholder:text-white/35 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="contact-company"
                    className="mb-1.5 block text-xs text-[#f5f6fa]/65"
                  >
                    Organization
                  </label>
                  <input
                    id="contact-company"
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Company or team"
                    className="glass-input w-full rounded-lg px-3.5 py-2.5 text-sm text-[#f5f6fa] placeholder:text-white/35 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="contact-challenge"
                    className="mb-1.5 block text-xs text-[#f5f6fa]/65"
                  >
                    Inventory or Demand Challenge
                  </label>
                  <textarea
                    id="contact-challenge"
                    rows={3}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us about your forecasting or restocking goals..."
                    className="glass-input w-full resize-none rounded-lg px-3.5 py-2.5 text-sm text-[#f5f6fa] placeholder:text-white/35 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#f5f6fa] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#06070c] transition-colors hover:bg-[#e8a23d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ea8ff]"
                >
                  <span>Let&apos;s Talk</span>
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </ScrollSection>
  );
}
