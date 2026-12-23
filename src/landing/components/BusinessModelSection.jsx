import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import './BusinessModelSection.css';

/* Billing rules: yearly means pay for 10 months and get 12. */
const BILLING_MONTHS_PAID = 10;
const BILLING_MONTHS_TOTAL = 12;
const YEARLY_SAVE_PERCENT = Math.round((1 - BILLING_MONTHS_PAID / BILLING_MONTHS_TOTAL) * 100);
const EXTRA_BRANCH_DISCOUNT = 0.2;
const ENTERPRISE_BRANCH_MIN = 10;

/* All plan data lives here. Prices are never hard-coded in the markup. */
const PLANS = [
  {
    id: 'free',
    name: 'Free',
    priceMonthly: 0,
    tagline: 'For very small shops trying it out.',
    features: ['1 store', 'Up to 50 products', 'Basic stock alerts', 'Bangla output'],
    cta: 'Get started free',
    href: '/app',
    popular: false,
  },
  {
    id: 'starter',
    name: 'Starter',
    priceMonthly: 499,
    tagline: 'For small shops and new online sellers.',
    features: ['1 store', 'Up to 500 products', 'Demand forecast', 'Reorder advice'],
    cta: 'Start Starter',
    href: '/app',
    popular: false,
  },
  {
    id: 'pro',
    name: 'Pro',
    priceMonthly: 1499,
    tagline: 'For growing shops, online sellers, supershops.',
    features: [
      '1 store',
      'Unlimited products',
      'Full forecast',
      '"Money at risk" report',
      'Trend data',
      'Report export',
    ],
    cta: 'Go Pro',
    href: '/app',
    popular: true,
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    priceMonthly: null,
    priceLabel: 'Custom quote',
    tagline: 'For supershop chains.',
    features: ['Multiple branches', 'Central dashboard', 'API access', 'Priority support'],
    cta: 'Contact us',
    href: '#contact',
    popular: false,
  },
];

const OTHER_SERVICES = ['Onboarding and data import for supershops', 'API access'];

function formatTaka(amount) {
  return `\u09F3${Math.round(amount).toLocaleString('en-US')}`;
}

function priceFor(plan, billing) {
  if (plan.priceMonthly === null) {
    return { amount: plan.priceLabel, period: null, note: null };
  }
  if (plan.priceMonthly === 0) {
    return { amount: formatTaka(0), period: 'free forever', note: null };
  }

  const yearly = billing === 'yearly';
  const perMonth = yearly
    ? (plan.priceMonthly * BILLING_MONTHS_PAID) / BILLING_MONTHS_TOTAL
    : plan.priceMonthly;

  return {
    amount: formatTaka(perMonth),
    period: 'per store / month',
    note: yearly
      ? `Billed ${formatTaka(plan.priceMonthly * BILLING_MONTHS_PAID)} per store / year`
      : null,
  };
}

export function BusinessModelSection() {
  const [billing, setBilling] = useState('monthly');

  const proPlan = PLANS.find((plan) => plan.id === 'pro');
  const exampleSecondPro = proPlan
    ? Math.round((proPlan.priceMonthly * (1 - EXTRA_BRANCH_DISCOUNT)) / 100) * 100
    : 0;

  return (
    <section
      id="business-model"
      aria-labelledby="business-model-title"
      className="bm-section"
    >
      <div className="bm-container">
        {/* ---------- Part A: Pricing ---------- */}
        <header className="bm-header">
          <p className="bm-eyebrow">Business Model</p>
          <h2 id="business-model-title" className="bm-title">
            Simple pricing that grows with your shop
          </h2>
          <p className="bm-subtitle">Priced per store, per month. Start free.</p>
        </header>

        <div className="bm-toggle-row">
          <div className="bm-toggle" role="group" aria-label="Billing period">
            <button
              type="button"
              className="bm-toggle-btn"
              aria-pressed={billing === 'monthly'}
              onClick={() => setBilling('monthly')}
            >
              Monthly
            </button>
            <button
              type="button"
              className="bm-toggle-btn"
              aria-pressed={billing === 'yearly'}
              onClick={() => setBilling('yearly')}
            >
              <span>Yearly</span>
              <span className="bm-save">Save {YEARLY_SAVE_PERCENT}%</span>
            </button>
          </div>
        </div>

        <ul className="bm-grid" aria-label="Pricing plans">
          {PLANS.map((plan) => {
            const price = priceFor(plan, billing);
            const planHeadingId = `bm-plan-${plan.id}`;

            return (
              <li key={plan.id} className="bm-grid-item">
                <article
                  className={`bm-card glass-box${plan.popular ? ' bm-card--pro' : ''}`}
                  aria-labelledby={planHeadingId}
                >
                  <div className="bm-card-top">
                    <h3 id={planHeadingId} className="bm-plan-name">
                      {plan.name}
                    </h3>
                    {plan.popular && <span className="bm-popular">Most popular</span>}
                  </div>

                  <p className="bm-tagline">{plan.tagline}</p>

                  <p className="bm-price">
                    <span className="bm-amount">{price.amount}</span>
                    {price.period && <span className="bm-period">{price.period}</span>}
                  </p>
                  {price.note && <p className="bm-billed">{price.note}</p>}

                  <ul className="bm-features">
                    {plan.features.map((feature) => (
                      <li key={feature} className="bm-feature">
                        <Check
                          className="bm-feature-icon"
                          size={16}
                          strokeWidth={2.5}
                          aria-hidden="true"
                        />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>

                  {plan.href.startsWith('#') ? (
                    <a
                      href={plan.href}
                      className={`bm-btn${plan.popular ? ' bm-btn--pro' : ''}${
                        plan.id === 'enterprise' ? ' bm-btn--ghost' : ''
                      }`}
                    >
                      {plan.cta}
                    </a>
                  ) : (
                    <Link
                      to={plan.href}
                      className={`bm-btn${plan.popular ? ' bm-btn--pro' : ''}${
                        plan.id === 'enterprise' ? ' bm-btn--ghost' : ''
                      }`}
                    >
                      {plan.cta}
                    </Link>
                  )}
                </article>
              </li>
            );
          })}
        </ul>

        <p className="bm-branch-note">
          Each extra branch costs {Math.round(EXTRA_BRANCH_DISCOUNT * 100)}% less than the first
          (example: second Pro store {formatTaka(exampleSecondPro)}). Chains with{' '}
          {ENTERPRISE_BRANCH_MIN}+ branches get a custom Enterprise deal.
        </p>

        <div className="bm-other">
          <span className="bm-other-label">Other services</span>
          <ul className="bm-other-list">
            {OTHER_SERVICES.map((service) => (
              <li key={service} className="bm-other-item">
                {service}
              </li>
            ))}
          </ul>
        </div>

        {/* ---------- Part B: Video ---------- */}
        <div className="bm-video-block glass-box">
          <h3 className="bm-video-title">See how DemandIQ makes money for shops</h3>

          <iframe
            className="bm-video"
            src="https://www.youtube.com/embed/vpkHdwsDw_8"
            title="See how DemandIQ makes money for shops"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
      </div>
    </section>
  );
}
