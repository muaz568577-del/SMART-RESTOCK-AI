import { Link } from 'react-router-dom';
import { ArrowUpRight, Mail, MapPin, MessageCircle } from 'lucide-react';
import { ScrollSection } from './ScrollSection';
import { KineticHeading } from './KineticHeading';
import { CONTACT } from '../data/demandiqContent';

const CHANNELS = [
  {
    label: 'WhatsApp business',
    value: CONTACT.whatsappLabel,
    href: CONTACT.whatsappUrl,
    note: 'Fastest way to reach us. Opens the business chat.',
  },
  {
    label: 'Email',
    value: CONTACT.email,
    href: `mailto:${CONTACT.email}`,
    note: 'For detailed questions and files.',
  },
  {
    label: 'LinkedIn',
    value: 'Muhtadi Alam Maaz',
    href: CONTACT.linkedin,
    note: 'Founder profile.',
  },
  {
    label: 'Instagram',
    value: '@global_synthetic_squad',
    href: CONTACT.instagram,
    note: 'Product updates.',
  },
  {
    label: 'X',
    value: '@gss2k26',
    href: CONTACT.x,
    note: 'Short updates.',
  },
];

export function ContactCTA() {
  return (
    <ScrollSection
      id="contact"
      index={6}
      className="flex min-h-screen items-center px-5 py-28 sm:px-8 lg:px-12"
    >
      <div className="mx-auto w-full max-w-7xl">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-stretch">
          {/* Headline and main contact */}
          <div className="rounded-2xl p-6 sm:p-10 glass-box lg:col-span-7">
            <p className="mb-4 text-xs font-medium uppercase tracking-[0.22em] text-[#e8a23d]">
              06 / Contact
            </p>
            <KineticHeading
              as="h2"
              text="LET'S BUILD SMARTER BUSINESS."
              className="headline-section text-[#f5f6fa]"
            />
            <p className="body-copy mt-6">
              Have a shop, a sales file or an inventory problem? Send a message on
              WhatsApp. Tell us your business type and what you sell.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href={CONTACT.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#f5f6fa] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#06070c] transition-colors hover:bg-[#e8a23d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ea8ff]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>Let&apos;s Talk</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <Link
                to="/app"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.04] px-6 py-3 text-xs font-medium uppercase tracking-[0.16em] text-[#f5f6fa] transition-colors hover:border-[#6ea8ff]/60 hover:text-[#6ea8ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ea8ff]"
              >
                <span>Open App</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/store"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/[0.04] px-6 py-3 text-xs font-medium uppercase tracking-[0.16em] text-[#f5f6fa] transition-colors hover:border-[#6ea8ff]/60 hover:text-[#6ea8ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ea8ff]"
              >
                <span>Open Store</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href={`mailto:${CONTACT.email}`}
                className="break-all text-sm text-[#f5f6fa]/75 underline decoration-white/25 underline-offset-4 transition-colors hover:text-[#e8a23d]"
              >
                {CONTACT.email}
              </a>
            </div>

            <div className="mt-10 grid gap-5 border-t border-white/[0.08] pt-7 sm:grid-cols-2">
              <div>
                <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#6ea8ff]">
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>WhatsApp business</span>
                </div>
                <a
                  href={CONTACT.whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-[#f5f6fa] underline decoration-white/25 underline-offset-4 transition-colors hover:text-[#e8a23d]"
                >
                  <span>{CONTACT.whatsappLabel}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>

              <div>
                <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#6ea8ff]">
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Email</span>
                </div>
                <a
                  href={`mailto:${CONTACT.email}`}
                  className="mt-2 inline-flex items-center gap-1.5 break-all text-sm font-medium text-[#f5f6fa] underline decoration-white/25 underline-offset-4 transition-colors hover:text-[#e8a23d]"
                >
                  <span>{CONTACT.email}</span>
                  <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
              </div>

              <div className="sm:col-span-2">
                <div className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-[#6ea8ff]">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Operations</span>
                </div>
                <p className="mt-2 text-sm text-[#f5f6fa]/75">
                  AI demand forecasting and inventory advisory, Bangladesh.
                </p>
              </div>
            </div>
          </div>

          {/* All channels */}
          <div className="rounded-2xl p-6 sm:p-8 glass-box lg:col-span-5">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#f5f6fa]/70">
              All contact channels
            </p>
            <ul className="mt-4 divide-y divide-white/[0.08]">
              {CHANNELS.map((channel) => (
                <li key={channel.label}>
                  <a
                    href={channel.href}
                    target={channel.href.startsWith('http') ? '_blank' : undefined}
                    rel={channel.href.startsWith('http') ? 'noreferrer' : undefined}
                    className="group flex items-center justify-between gap-3 rounded-sm py-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6ea8ff]"
                  >
                    <span className="min-w-0">
                      <span className="block text-[11px] uppercase tracking-[0.16em] text-[#6ea8ff]">
                        {channel.label}
                      </span>
                      <span className="mt-0.5 block truncate text-sm font-medium text-[#f5f6fa] group-hover:text-[#e8a23d]">
                        {channel.value}
                      </span>
                      <span className="mt-0.5 block text-[11.5px] text-[#f5f6fa]/50">
                        {channel.note}
                      </span>
                    </span>
                    <ArrowUpRight
                      className="h-4 w-4 shrink-0 text-white/35 transition-colors group-hover:text-[#e8a23d]"
                      aria-hidden="true"
                    />
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[11.5px] leading-relaxed text-[#f5f6fa]/45">
              The Let&apos;s Talk button opens the WhatsApp business chat directly.
            </p>
          </div>
        </div>
      </div>
    </ScrollSection>
  );
}
