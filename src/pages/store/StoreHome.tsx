import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useStoreData } from '../../lib/hooks';
import { taka } from '../../lib/format';
import { StoreLayout, CATEGORY_EMOJI } from './StoreLayout';

export default function StoreHome() {
  const { lang } = useApp();
  const { dataset, isLoading } = useStoreData();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('all');
  const [seconds, setSeconds] = useState(2 * 3600 + 15 * 60 + 30);

  useEffect(() => {
    const id = window.setInterval(() => setSeconds((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => window.clearInterval(id);
  }, []);

  const products = dataset?.products ?? [];
  const categories = useMemo(() => {
    const seen = new Map<string, string>();
    for (const p of products) seen.set(p.category, lang === 'bn' ? p.category_bn : p.category);
    return [...seen.entries()];
  }, [products, lang]);

  const filtered = products.filter((p) => {
    const name = (lang === 'bn' ? p.name_bn : p.name).toLowerCase();
    return (category === 'all' || p.category === category) && name.includes(search.toLowerCase());
  });

  const flash = products.slice(0, 6);
  const hh = String(Math.floor(seconds / 3600)).padStart(2, '0');
  const mm = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');

  return (
    <StoreLayout search={search} onSearch={setSearch}>
      {/* Category strip */}
      <div className="scroll-x -mx-1 flex gap-2 pb-1">
        <button
          className={`shrink-0 rounded-full border px-3 py-1.5 text-[12px] transition ${category === 'all' ? 'border-[#0f9d8a] bg-[#e8f7f4] text-[#0b7a6b]' : 'border-[#e2e6eb] bg-white text-[#4a5560]'}`}
          onClick={() => setCategory('all')}
        >
          {lang === 'bn' ? 'সব' : 'All'}
        </button>
        {categories.map(([key, label]) => (
          <button
            key={key}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-[12px] transition ${category === key ? 'border-[#0f9d8a] bg-[#e8f7f4] text-[#0b7a6b]' : 'border-[#e2e6eb] bg-white text-[#4a5560]'}`}
            onClick={() => setCategory(key)}
          >
            <span aria-hidden="true">{CATEGORY_EMOJI[key] ?? '📦'}</span> {label}
          </button>
        ))}
      </div>

      {/* Banner */}
      <section className="relative mt-4 overflow-hidden rounded-2xl bg-gradient-to-r from-[#0f9d8a] via-[#12a894] to-[#7ad6c8] px-5 py-8 text-white sm:px-8 sm:py-10">
        <div className="relative z-10 max-w-lg">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/80">{lang === 'bn' ? 'এই সপ্তাহের অফার' : 'This week'}</p>
          <h1 className="mt-1.5 text-[24px] font-bold leading-tight sm:text-[30px]">
            {lang === 'bn' ? 'এই ঈদে দরকারি সবকিছু, এক জায়গায়।' : 'Everything for Eid, in one place.'}
          </h1>
          <p className="mt-2 text-[12.5px] text-white/85">{lang === 'bn' ? 'ডেমো অর্ডার দিলে ড্যাশবোর্ডে স্টক কমতে দেখবেন।' : 'Place a demo order and watch stock fall on the dashboard.'}</p>
          <Link to="/app" className="mt-4 inline-flex rounded-lg bg-white px-4 py-2 text-[12.5px] font-semibold text-[#0b7a6b] no-underline">
            {lang === 'bn' ? 'ড্যাশবোর্ডে দেখুন' : 'See on Dashboard'}
          </Link>
        </div>
        <div className="pointer-events-none absolute -right-8 -top-10 h-56 w-56 rounded-full bg-white/15" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-16 right-16 h-44 w-44 rounded-full bg-white/10" aria-hidden="true" />
      </section>

      {/* Flash sale */}
      <section className="mt-5 rounded-xl border border-[#ffe0e1] bg-[#fff5f5] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-[13px] font-bold text-[#e5484d]">
            <span aria-hidden="true">⚡</span> {lang === 'bn' ? 'ফ্ল্যাশ সেল' : 'Flash Sale'}
            <span className="num rounded bg-[#e5484d] px-2 py-0.5 text-[11.5px] text-white">{hh}:{mm}:{ss}</span>
          </p>
          <span className="text-[11.5px] text-[#8a929c]">{lang === 'bn' ? 'সীমিত সময়' : 'Limited time'}</span>
        </div>
        <div className="scroll-x mt-2 flex gap-2">
          {flash.map((p) => (
            <Link key={p.id} to={`/store/product/${p.id}`} className="flex w-[150px] shrink-0 items-center gap-2 rounded-lg border border-[#f3d6d7] bg-white p-2 no-underline">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#f6f7f9] text-[18px]" aria-hidden="true">{CATEGORY_EMOJI[p.category] ?? '📦'}</span>
              <span className="min-w-0">
                <span className="block truncate text-[11.5px] font-medium text-[#1b1f23]">{lang === 'bn' ? p.name_bn : p.name}</span>
                <span className="block text-[11px] text-[#e5484d]">{taka(p.price, lang)} <span className="text-[10px] text-[#8a929c] line-through">{taka(p.price * 1.15, lang)}</span></span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Grid */}
      <section className="mt-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-bold text-[#1b1f23]">{category === 'all' ? (lang === 'bn' ? 'সব পণ্য' : 'All products') : categories.find(([k]) => k === category)?.[1]}</h2>
          <span className="text-[11.5px] text-[#8a929c]">{filtered.length} {lang === 'bn' ? 'টি পণ্য' : 'products'}</span>
        </div>
        {isLoading ? (
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-56 animate-pulse rounded-xl bg-[#eceff3]" />
            ))}
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {filtered.map((p) => (
              <Link key={p.id} to={`/store/product/${p.id}`} className="group store-card overflow-hidden no-underline transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="relative grid h-32 place-items-center bg-gradient-to-br from-[#eef7f5] to-[#e3f1ee] text-[42px] sm:h-36">
                  <span aria-hidden="true">{CATEGORY_EMOJI[p.category] ?? '📦'}</span>
                  <span className="absolute left-2 top-2 rounded bg-[#e5484d] px-1.5 py-0.5 text-[10px] font-bold text-white">-15%</span>
                  {p.stock === 0 ? <span className="absolute inset-0 grid place-items-center bg-white/70 text-[12px] font-semibold text-[#1b1f23]">{lang === 'bn' ? 'স্টক নেই' : 'Out of stock'}</span> : null}
                </div>
                <div className="p-2.5">
                  <p className="line-clamp-2 min-h-[34px] text-[12.5px] font-medium leading-snug text-[#1b1f23]">{lang === 'bn' ? p.name_bn : p.name}</p>
                  <p className="mt-1 flex items-baseline gap-1.5">
                    <span className="text-[14px] font-bold text-[#1b1f23]">{taka(p.price, lang)}</span>
                    <span className="text-[10.5px] text-[#8a929c] line-through">{taka(p.price * 1.15, lang)}</span>
                  </p>
                  <p className="text-[10.5px] text-[#0f9d8a]">{p.stock > 0 ? (lang === 'bn' ? 'স্টকে আছে' : 'In stock') : lang === 'bn' ? 'স্টক নেই' : 'Out of stock'}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </StoreLayout>
  );
}
