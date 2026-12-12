// Bangla / English advisory templates. Numbers always come from structured fields.
// An LLM is never allowed to invent a number (PRD 10.11).

const nf = (n) => Math.round(n).toLocaleString('en-IN');
const BN_MONTHS = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];

function bnDate(iso) {
  const [, m, d] = String(iso).split('-');
  return `${Number(d)} ${BN_MONTHS[Number(m) - 1] ?? ''}`.trim();
}

export function formatOrderBy(daysUntilOrder, isoDate, lang = 'bn') {
  if (daysUntilOrder <= 0) return lang === 'bn' ? 'আজই' : 'today';
  return lang === 'bn' ? `${bnDate(isoDate)}-এর মধ্যে` : `by ${isoDate}`;
}

// Bangla possessive: words ending in a vowel take "র", others take "ের".
function possessive(word, lang = 'bn') {
  if (lang !== 'bn') return `${word}'s`;
  return /[িীােোৌ]$/.test(word) ? `${word}র` : `${word}ের`;
}

function bnDigits(text) {
  return String(text).replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);
}

export function buildAdvisory(args) {
  const text = buildAdvisoryText(args);
  return args.lang === 'bn' ? bnDigits(text) : text;
}

function buildAdvisoryText({ name, nameBn, unit, unitBn, status, stockClass, daysOfCover, reorderQty, reorderBy, daysUntilOrder = 0, lostSalesExposure, excessCash, lastSaleAge, horizon = 14, lang = 'bn', insufficient = false }) {
  const label = lang === 'bn' ? nameBn || name : name;
  const u = lang === 'bn' ? unitBn || unit : unit;
  const dOut = daysOfCover.toFixed(1);
  const by = formatOrderBy(daysUntilOrder, reorderBy, lang);

  if (insufficient) {
    return lang === 'bn'
      ? `${possessive(label)} জন্য কমপক্ষে ৫৬ দিনের বিক্রির ডেটা লাগবে, তাই নির্ভরযোগ্য পরামর্শ দেওয়া যাচ্ছে না।`
      : `${label} needs at least 56 days of sales data, so we do not give a reliable advice yet.`;
  }

  if (stockClass === 'dead') {
    return lang === 'bn'
      ? `${label} গত ${lastSaleAge} দিনে বিক্রি হয়নি। প্রায় ৳ ${nf(excessCash)} আটকে আছে। ছাড়ে বিক্রির চেষ্টা করুন।`
      : `${label} did not sell in ${lastSaleAge} days. About ৳ ${nf(excessCash)} is stuck. Try a discount.`;
  }
  if (stockClass === 'slow') {
    return lang === 'bn'
      ? `${label} ধীরে বিক্রি হচ্ছে, প্রায় ৳ ${nf(excessCash)} আটকে আছে। নতুন অর্ডার বন্ধ রাখুন, ছাড় দেওয়ার কথা ভাবুন।`
      : `${label} sells slowly and about ৳ ${nf(excessCash)} is stuck. Pause new orders and think about a discount.`;
  }
  if (status === 'urgent') {
    return lang === 'bn'
      ? `${label} প্রায় ${dOut} দিনে শেষ হবে। ${by} ${nf(reorderQty)} ${u} অর্ডার দিন। না দিলে ${horizon} দিনে প্রায় ৳ ${nf(lostSalesExposure)} বিক্রি হারাতে পারেন।`
      : `${label} runs out in about ${dOut} days. Order ${nf(reorderQty)} ${u} ${by}. Skipping it may cost about ৳ ${nf(lostSalesExposure)} in sales over ${horizon} days.`;
  }
  if (status === 'warn') {
    return lang === 'bn'
      ? `${possessive(label)} ${dOut} দিনের স্টক আছে। ${by} ${nf(reorderQty)} ${u} অর্ডার করলে নিরাপদ থাকবেন।`
      : `${label} has ${dOut} days of stock. Order ${nf(reorderQty)} ${u} ${by} to stay safe.`;
  }
  return lang === 'bn'
    ? `${possessive(label)} স্টক ঠিক আছে (${dOut} দিনের মতো)। এখন অর্ডার দরকার নেই।`
    : `${label} stock is fine (about ${dOut} days). No order needed now.`;
}

export function buildEventNote({ nameBn, upliftPct, observations, lang = 'bn' }) {
  if (upliftPct === null || upliftPct === undefined) {
    return lang === 'bn' ? 'যথেষ্ট ঐতিহাসিক ডেটা নেই।' : 'Not enough historical data.';
  }
  return lang === 'bn'
    ? `${nameBn}-এর আগে চাহিদা প্রায় ${Math.round(upliftPct)}% বাড়তে পারে (${observations} টা আগের ঘটনার ভিত্তিতে)।`
    : `Demand may rise about ${Math.round(upliftPct)}% before ${nameBn} (based on ${observations} past events).`;
}
