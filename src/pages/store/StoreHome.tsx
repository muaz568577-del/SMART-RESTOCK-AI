import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useDummyCatalog } from '../../lib/hooks';
import {
  filterByCategory,
  filterBySearch,
  getFlashSaleProducts,
  getTrendingProducts,
  sortProducts,
  type SortKey,
} from '../../lib/dummyjson';
import { StoreLayout } from './StoreLayout';
import { ProductCard } from '../../components/ProductCard';
import { ProductImage } from '../../components/ProductImage';
import { FlashSaleTimer } from '../../components/FlashSaleTimer';

const PAGE_SIZE = 12;

const CATEGORY_EMOJI: Record<string, string> = {
  beauty: '💄',
  fragrances: '🌸',
  furniture: '🛋️',
  groceries: '🌾',
  'home-decoration': '🖼️',
  'kitchen-accessories': '🍳',
  laptops: '💻',
  'mens-shirts': '👔',
  'mens-shoes': '👟',
  'mens-watches': '⌚',
  'mobile-accessories': '📱',
  motorcycle: '🏍️',
  'skin-care': '🧴',
  smartphones: '📱',
  'sports-accessories': '🏃',
  sunglasses: '🕶️',
  tablets: '📟',
  tops: '👚',
  vehicle: '🚗',
  'womens-bags': '👜',
  'womens-dresses': '👗',
  'womens-jewellery': '💍',
  'womens-shoes': '👠',
  'womens-watches': '⌚',
};

type View = 'home' | 'flash' | 'trending';

export default function StoreHome() {
  const { lang } = useApp();
  const bn = lang === 'bn';
  const { products, categories, isLoading, error, refetch } = useDummyCatalog();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('all');
  const [sort, setSort] = useState<SortKey>('featured');
  const [page, setPage] = useState(1);
  const [view, setView] = useState<View>('home');

  useEffect(() => {
    setPage(1);
  }, [search, category, sort, view]);

  const flashSale = useMemo(() => getFlashSaleProducts(products), [products]);
  const trending = useMemo(() => getTrendingProducts(products, 10), [products]);

  const maxDiscount = flashSale[0]?.discountPercentage ?? 0;

  // Category cards with real counts and a real cover image from the API data.
  const categoryCards = useMemo(() => {
    return categories.map((c) => {
      const items = products.filter((p) => p.category === c.slug);
      const cover = items.find((p) => p.thumbnail)?.thumbnail ?? '';
      return { ...c, count: items.length, cover };
    });
  }, [categories, products]);

  const filteredBase = useMemo(() => {
    let list = filterByCategory(products, category);
    if (view === 'flash') list = getFlashSaleProducts(list, 8);
    if (view === 'trending') list = getTrendingProducts(list, list.length);
    list = filterBySearch(list, search);
    return sortProducts(list, sort);
  }, [products, category, search, view, sort]);

  const filtered = filteredBase;

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const showSections = view === 'home' && category === 'all' && !search.trim();

  const viewButton = (v: View, label: string) => (
    <button
      className={`shrink-0 rounded-full border px-3.5 py-1.5 text-[12px] font-semibold transition ${
        view === v
          ? v === 'flash'
            ? 'border-[#e5484d] bg-[#ffe6e7] text-[#c81e1e]'
            : 'border-[#0f9d8a] bg-[#e8f7f4] text-[#0b7a6b]'
          : 'border-[#e2e6eb] bg-white text-[#4a5560]'
      }`}
      onClick={() => setView(v)}
    >
      {label}
    </button>
  );

  return (
    <StoreLayout search={search} onSearch={setSearch}>
      {/* View tabs + category strip */}
      <div className="scroll-x -mx-1 flex items-center gap-2 pb-1">
        {viewButton('home', bn ? '🏠 হোম' : '🏠 Home')}
        {viewButton('flash', `⚡ ${bn ? 'ফ্ল্যাশ সেল' : 'Flash Sale'}${maxDiscount > 0 ? ` -${Math.round(maxDiscount)}%` : ''}`)}
        {viewButton('trending', bn ? '🔥 ট্রেন্ডিং' : '🔥 Trending')}
        <span className="mx-1 hidden h-5 w-px bg-[#e2e6eb] sm:block" aria-hidden="true" />
        <button
          className={`shrink-0 rounded-full border px-3 py-1.5 text-[12px] transition ${category === 'all' ? 'border-[#0f9d8a] bg-[#e8f7f4] text-[#0b7a6b]' : 'border-[#e2e6eb] bg-white text-[#4a5560]'}`}
          onClick={() => setCategory('all')}
        >
          {bn ? 'সব' : 'All'}
        </button>
        {categories.map((c) => (
          <button
            key={c.slug}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-[12px] transition ${category === c.slug ? 'border-[#0f9d8a] bg-[#e8f7f4] text-[#0b7a6b]' : 'border-[#e2e6eb] bg-white text-[#4a5560]'}`}
            onClick={() => setCategory(c.slug)}
          >
            <span aria-hidden="true">{CATEGORY_EMOJI[c.slug] ?? '📦'}</span> {c.name}
          </button>
        ))}
      </div>

      {/* Banner */}
      <section className="relative mt-4 overflow-hidden rounded-2xl bg-gradient-to-r from-[#0f9d8a] via-[#12a894] to-[#7ad6c8] px-5 py-8 text-white sm:px-8 sm:py-10">
        <div className="relative z-10 max-w-lg">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/80">
            {bn ? 'এই সপ্তাহের অফার' : 'This week'}
          </p>
          <h1 className="mt-1.5 text-[24px] font-bold leading-tight sm:text-[30px]">
            {bn ? 'দরকারি সবকিছু, এক জায়গায়।' : 'Everything you need, in one place.'}
          </h1>
          <p className="mt-2 text-[12.5px] text-white/85">
            {bn ? 'পণ্য তালিকা DummyJSON API থেকে লাইভ আনা হচ্ছে।' : 'Product list is fetched live from the DummyJSON API.'}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              className="rounded-lg bg-white px-4 py-2 text-[12.5px] font-semibold text-[#0b7a6b]"
              onClick={() => setView('flash')}
            >
              ⚡ {bn ? 'ফ্ল্যাশ সেল দেখুন' : 'Shop flash sale'}
            </button>
            <Link to="/app" className="inline-flex rounded-lg bg-white/15 px-4 py-2 text-[12.5px] font-semibold text-white no-underline ring-1 ring-white/40">
              {bn ? 'ড্যাশবোর্ডে দেখুন' : 'See on Dashboard'}
            </Link>
          </div>
        </div>
        <div className="pointer-events-none absolute -right-8 -top-10 h-56 w-56 rounded-full bg-white/15" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-16 right-16 h-44 w-44 rounded-full bg-white/10" aria-hidden="true" />
      </section>

      {isLoading ? (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="h-64 animate-pulse rounded-xl bg-[#eceff3]" />
          ))}
        </div>
      ) : error ? (
        <div className="mt-6 rounded-xl border border-[#f3d6d7] bg-[#fff5f5] p-6 text-center">
          <p className="text-[13px] font-semibold text-[#e5484d]">{bn ? 'পণ্য লোড করা যায়নি।' : 'Could not load products.'}</p>
          <p className="mt-1 text-[11.5px] text-[#8a929c]">{error.message}</p>
          <button className="mt-3 rounded-lg bg-[#0f9d8a] px-4 py-2 text-[12.5px] font-semibold text-white" onClick={() => refetch()}>
            {bn ? 'আবার চেষ্টা করুন' : 'Retry'}
          </button>
        </div>
      ) : (
        <>
          {/* ---------- Flash Sale section ---------- */}
          {showSections && flashSale.length > 0 ? (
            <section className="mt-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-[18px] font-extrabold text-[#1b1f23]">
                    ⚡ {bn ? 'ফ্ল্যাশ সেল' : 'Flash Sale'}
                    {maxDiscount > 0 ? (
                      <span className="ml-2 rounded bg-[#e5484d] px-2 py-0.5 align-middle text-[11px] font-bold text-white">
                        {bn ? 'সর্বোচ্চ' : 'Up to'} -{Math.round(maxDiscount)}%
                      </span>
                    ) : null}
                  </h2>
                  <p className="mt-0.5 text-[11.5px] text-[#8a929c]">
                    {flashSale.length} {bn ? 'টি পণ্যে আসল ছাড় (API)' : 'products with a real API discount'}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <FlashSaleTimer lang={lang} />
                  <button className="text-[12px] font-semibold text-[#e5484d] hover:underline" onClick={() => setView('flash')}>
                    {bn ? 'সব দেখুন →' : 'View all →'}
                  </button>
                </div>
              </div>
              <div className="scroll-x mt-3 flex gap-3 pb-2">
                {flashSale.slice(0, 10).map((p) => (
                  <div key={p.id} className="w-44 shrink-0 sm:w-52">
                    <ProductCard product={p} lang={lang} badge={bn ? '⚡ ফ্ল্যাশ' : '⚡ Flash'} />
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {/* ---------- Trending / growing section ---------- */}
          {showSections && trending.length > 0 ? (
            <section className="mt-8">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <h2 className="text-[18px] font-extrabold text-[#1b1f23]">🔥 {bn ? 'ট্রেন্ডিং পণ্য' : 'Trending products'}</h2>
                  <p className="mt-0.5 text-[11.5px] text-[#8a929c]">
                    {bn ? 'সর্বোচ্চ রেটিং অনুযায়ী (API rating)' : 'Ranked by highest API rating'}
                  </p>
                </div>
                <button className="text-[12px] font-semibold text-[#0f9d8a] hover:underline" onClick={() => setView('trending')}>
                  {bn ? 'সব দেখুন →' : 'View all →'}
                </button>
              </div>
              <div className="scroll-x mt-3 flex gap-3 pb-2">
                {trending.map((p, i) => (
                  <div key={p.id} className="w-44 shrink-0 sm:w-52">
                    <ProductCard product={p} lang={lang} badge={`#${i + 1} ★${p.rating.toFixed(1)}`} />
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {/* ---------- Category cards ---------- */}
          {showSections ? (
            <section className="mt-8">
              <h2 className="text-[18px] font-extrabold text-[#1b1f23]">🛍️ {bn ? 'ক্যাটাগরি অনুযায়ী কিনুন' : 'Shop by category'}</h2>
              <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {categoryCards.map((c) => (
                  <button
                    key={c.slug}
                    className="store-card group overflow-hidden text-left transition hover:-translate-y-0.5 hover:shadow-md"
                    onClick={() => setCategory(c.slug)}
                  >
                    <div className="h-20 w-full overflow-hidden bg-[#f6f7f9] sm:h-24">
                      {c.cover ? (
                        <ProductImage src={c.cover} alt={c.name} className="h-full w-full object-cover transition group-hover:scale-105" />
                      ) : (
                        <div className="grid h-full place-items-center text-[28px]">{CATEGORY_EMOJI[c.slug] ?? '📦'}</div>
                      )}
                    </div>
                    <div className="p-2">
                      <p className="truncate text-[12px] font-semibold text-[#1b1f23]">
                        <span aria-hidden="true">{CATEGORY_EMOJI[c.slug] ?? '📦'}</span> {c.name}
                      </p>
                      <p className="text-[10.5px] text-[#8a929c]">
                        {c.count} {bn ? 'টি পণ্য' : 'products'}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          {/* ---------- Main grid ---------- */}
          <section className="mt-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-bold text-[#1b1f23]">
                  {view === 'flash'
                    ? `⚡ ${bn ? 'ফ্ল্যাশ সেল' : 'Flash Sale'}`
                    : view === 'trending'
                      ? `🔥 ${bn ? 'ট্রেন্ডিং' : 'Trending'}`
                      : category === 'all'
                        ? bn
                          ? 'সব পণ্য'
                          : 'All products'
                        : (categories.find((c) => c.slug === category)?.name ?? category)}
                </h2>
                <span className="text-[11.5px] text-[#8a929c]">
                  {filtered.length} {bn ? 'টি পণ্য' : 'products'} · {products.length} {bn ? 'টি API থেকে (মোট)' : 'total from API'}
                </span>
              </div>
              <label className="flex items-center gap-2 text-[11.5px] text-[#4a5560]">
                {bn ? 'সাজান' : 'Sort'}
                <select
                  className="h-8 rounded-lg border border-[#dfe3e8] bg-white px-2 text-[12px] text-[#1b1f23] outline-none focus:border-[#0f9d8a]"
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortKey)}
                >
                  <option value="featured">{bn ? 'ফিচার্ড' : 'Featured'}</option>
                  <option value="price-asc">{bn ? 'দাম: কম থেকে বেশি' : 'Price: low to high'}</option>
                  <option value="price-desc">{bn ? 'দাম: বেশি থেকে কম' : 'Price: high to low'}</option>
                  <option value="rating">{bn ? 'রেটিং' : 'Rating'}</option>
                  <option value="discount">{bn ? 'ছাড় %' : 'Discount %'}</option>
                </select>
              </label>
            </div>

            {filtered.length === 0 ? (
              <div className="mt-6 rounded-xl border border-[#e2e6eb] bg-white p-8 text-center">
                <p className="text-[13px] font-semibold text-[#1b1f23]">{bn ? 'কোনো পণ্য পাওয়া যায়নি।' : 'No products found.'}</p>
                <button
                  className="mt-3 rounded-lg border border-[#0f9d8a] px-4 py-2 text-[12.5px] font-semibold text-[#0f9d8a]"
                  onClick={() => {
                    setSearch('');
                    setCategory('all');
                    setView('home');
                  }}
                >
                  {bn ? 'ফিল্টার পরিষ্কার করুন' : 'Clear filters'}
                </button>
              </div>
            ) : (
              <>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                  {pageItems.map((p) => (
                    <ProductCard key={p.id} product={p} lang={lang} />
                  ))}
                </div>

                {totalPages > 1 ? (
                  <div className="mt-6 flex items-center justify-center gap-2">
                    <button
                      className="rounded-lg border border-[#dfe3e8] bg-white px-3 py-1.5 text-[12px] text-[#4a5560] disabled:opacity-40"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      {bn ? 'আগে' : 'Prev'}
                    </button>
                    <span className="text-[12px] text-[#4a5560]">
                      {safePage} / {totalPages}
                    </span>
                    {[safePage - 1, safePage, safePage + 1]
                      .filter((n) => n >= 1 && n <= totalPages && n !== safePage)
                      .map((n) => (
                        <button
                          key={n}
                          className="rounded-lg border border-[#dfe3e8] bg-white px-3 py-1.5 text-[12px] text-[#4a5560] hover:border-[#0f9d8a]"
                          onClick={() => setPage(n)}
                        >
                          {n}
                        </button>
                      ))}
                    <button
                      className="rounded-lg border border-[#dfe3e8] bg-white px-3 py-1.5 text-[12px] text-[#4a5560] disabled:opacity-40"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    >
                      {bn ? 'পরে' : 'Next'}
                    </button>
                  </div>
                ) : null}
              </>
            )}
          </section>
        </>
      )}
    </StoreLayout>
  );
}
