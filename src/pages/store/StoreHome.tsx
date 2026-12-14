import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Armchair,
  Bike,
  Car,
  CookingPot,
  Droplets,
  Flower2,
  Footprints,
  Frame,
  Glasses,
  Gem,
  House,
  Laptop,
  LayoutDashboard,
  Package,
  Shirt,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Tablet,
  TrendingUp,
  Trophy,
  Watch,
  Wheat,
  Zap,
} from 'lucide-react';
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

const CATEGORY_ICONS: Record<string, typeof Package> = {
  beauty: Sparkles,
  fragrances: Flower2,
  furniture: Armchair,
  groceries: Wheat,
  'home-decoration': Frame,
  'kitchen-accessories': CookingPot,
  laptops: Laptop,
  'mens-shirts': Shirt,
  'mens-shoes': Footprints,
  'mens-watches': Watch,
  'mobile-accessories': Smartphone,
  motorcycle: Bike,
  'skin-care': Droplets,
  smartphones: Smartphone,
  'sports-accessories': Trophy,
  sunglasses: Glasses,
  tablets: Tablet,
  tops: Shirt,
  vehicle: Car,
  'womens-bags': ShoppingBag,
  'womens-dresses': Shirt,
  'womens-jewellery': Gem,
  'womens-shoes': Footprints,
  'womens-watches': Watch,
};

type View = 'home' | 'flash' | 'trending';

export default function StoreHome() {
  const { lang, t } = useApp();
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

  const viewButton = (v: View, label: string, Icon: typeof House) => (
    <button
      type="button"
      className={`btn btn-sm ${view === v ? 'btn-primary' : 'btn-secondary'}`}
      onClick={() => setView(v)}
      aria-pressed={view === v}
    >
      <Icon size={15} strokeWidth={1.9} aria-hidden="true" />
      {label}
    </button>
  );

  return (
    <StoreLayout search={search} onSearch={setSearch}>
      {/* View tabs + category strip */}
      <div className="scroll-x -mx-1 flex items-center gap-2 pb-1">
        {viewButton('home', t('store.homeTab'), House)}
        {viewButton(
          'flash',
          `${t('store.flash')}${maxDiscount > 0 ? ` -${Math.round(maxDiscount)}%` : ''}`,
          Zap,
        )}
        {viewButton('trending', t('store.trending'), TrendingUp)}
        <span className="mx-1 hidden h-5 w-px bg-[#e2e6eb] sm:block" aria-hidden="true" />
        <button
          type="button"
          className={`shrink-0 rounded-full border px-3 py-1.5 text-[12px] transition ${category === 'all' ? 'border-[#0f9d8a] bg-[#e8f7f4] text-[#0b7a6b]' : 'border-[#e2e6eb] bg-white text-[#4a5560]'}`}
          onClick={() => setCategory('all')}
        >
          {t('store.all')}
        </button>
        {categories.map((c) => {
          const Icon = CATEGORY_ICONS[c.slug] ?? Package;
          return (
            <button
              key={c.slug}
              type="button"
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] transition ${category === c.slug ? 'border-[#0f9d8a] bg-[#e8f7f4] text-[#0b7a6b]' : 'border-[#e2e6eb] bg-white text-[#4a5560]'}`}
              onClick={() => setCategory(c.slug)}
            >
              <Icon size={14} strokeWidth={1.9} aria-hidden="true" />
              {c.name}
            </button>
          );
        })}
      </div>

      {/* Banner */}
      <section className="relative mt-4 overflow-hidden rounded-2xl bg-[#0f9d8a] px-5 py-8 text-white sm:px-8 sm:py-10">
        <div className="relative z-10 max-w-lg">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/80">{t('store.thisWeek')}</p>
          <h1 className="mt-1.5 text-[24px] font-bold leading-tight sm:text-[30px]">{t('store.bannerTitle')}</h1>
          <p className="mt-2 text-[12.5px] text-white/85">{t('store.bannerSub')}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="btn btn-sm bg-white text-[#0b7a6b] hover:bg-[#eef7f5]" onClick={() => setView('flash')}>
              <Zap size={15} strokeWidth={2} aria-hidden="true" />
              {t('store.shopFlash')}
            </button>
            <Link
              to="/app"
              className="btn btn-sm bg-transparent text-white ring-1 ring-white/50 hover:bg-white/15"
            >
              <LayoutDashboard size={15} strokeWidth={1.9} aria-hidden="true" />
              {t('store.seeDashboard')}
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
          <p className="text-[13px] font-semibold text-[#e5484d]">{t('store.loadError')}</p>
          <p className="mt-1 text-[11.5px] text-[#8a929c]">{error.message}</p>
          <button type="button" className="btn btn-primary btn-sm mt-3" onClick={() => refetch()}>
            {t('common.retry')}
          </button>
        </div>
      ) : (
        <>
          {/* ---------- Flash Sale section ---------- */}
          {showSections && flashSale.length > 0 ? (
            <section className="mt-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-[18px] font-extrabold text-[#1b1f23]">
                    <Zap size={18} strokeWidth={2} className="text-[#e5484d]" aria-hidden="true" />
                    {t('store.flash')}
                    {maxDiscount > 0 ? (
                      <span className="ml-1 rounded bg-[#e5484d] px-2 py-0.5 align-middle text-[11px] font-bold text-white">
                        {t('store.upTo')} -{Math.round(maxDiscount)}%
                      </span>
                    ) : null}
                  </h2>
                  <p className="mt-0.5 text-[11.5px] text-[#8a929c]">{t('store.flashMeta', { n: flashSale.length })}</p>
                </div>
                <div className="flex items-center gap-4">
                  <FlashSaleTimer lang={lang} />
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setView('flash')}>
                    {t('store.viewAll')}
                  </button>
                </div>
              </div>
              <div className="scroll-x mt-3 flex gap-3 pb-2">
                {flashSale.slice(0, 10).map((p) => (
                  <div key={p.id} className="w-44 shrink-0 sm:w-52">
                    <ProductCard product={p} lang={lang} badge={t('store.flashBadge')} />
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
                  <h2 className="flex items-center gap-2 text-[18px] font-extrabold text-[#1b1f23]">
                    <TrendingUp size={18} strokeWidth={2} className="text-[#0f9d8a]" aria-hidden="true" />
                    {t('store.trendingProducts')}
                  </h2>
                  <p className="mt-0.5 text-[11.5px] text-[#8a929c]">{t('store.trendingMeta')}</p>
                </div>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setView('trending')}>
                  {t('store.viewAll')}
                </button>
              </div>
              <div className="scroll-x mt-3 flex gap-3 pb-2">
                {trending.map((p, i) => (
                  <div key={p.id} className="w-44 shrink-0 sm:w-52">
                    <ProductCard product={p} lang={lang} badge={`#${i + 1} ${p.rating.toFixed(1)}`} />
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {/* ---------- Category cards ---------- */}
          {showSections ? (
            <section className="mt-8">
              <h2 className="flex items-center gap-2 text-[18px] font-extrabold text-[#1b1f23]">
                <ShoppingBag size={18} strokeWidth={2} className="text-[#0f9d8a]" aria-hidden="true" />
                {t('store.shopByCategory')}
              </h2>
              <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {categoryCards.map((c) => {
                  const Icon = CATEGORY_ICONS[c.slug] ?? Package;
                  return (
                    <button
                      key={c.slug}
                      type="button"
                      className="store-card group overflow-hidden text-left transition hover:-translate-y-0.5 hover:shadow-md"
                      onClick={() => setCategory(c.slug)}
                    >
                      <div className="h-20 w-full overflow-hidden bg-[#f6f7f9] sm:h-24">
                        {c.cover ? (
                          <ProductImage src={c.cover} alt={c.name} className="h-full w-full object-cover transition group-hover:scale-105" />
                        ) : (
                          <div className="grid h-full place-items-center text-[#8a929c]">
                            <Icon size={26} strokeWidth={1.6} aria-hidden="true" />
                          </div>
                        )}
                      </div>
                      <div className="p-2">
                        <p className="flex items-center gap-1 truncate text-[12px] font-semibold text-[#1b1f23]">
                          <Icon size={13} strokeWidth={1.9} className="shrink-0 text-[#0f9d8a]" aria-hidden="true" />
                          {c.name}
                        </p>
                        <p className="text-[10.5px] text-[#8a929c]">{t('store.productCount', { n: c.count })}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          ) : null}

          {/* ---------- Main grid ---------- */}
          <section className="mt-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#1b1f23]">
                  {view === 'flash' ? <Zap size={16} strokeWidth={2} className="text-[#e5484d]" aria-hidden="true" /> : null}
                  {view === 'trending' ? <TrendingUp size={16} strokeWidth={2} className="text-[#0f9d8a]" aria-hidden="true" /> : null}
                  {view === 'flash'
                    ? t('store.flash')
                    : view === 'trending'
                      ? t('store.trending')
                      : category === 'all'
                        ? t('store.allProducts')
                        : (categories.find((c) => c.slug === category)?.name ?? category)}
                </h2>
                <span className="text-[11.5px] text-[#8a929c]">{t('store.resultsMeta', { shown: filtered.length, total: products.length })}</span>
              </div>
              <label className="flex items-center gap-2 text-[11.5px] text-[#4a5560]">
                {t('restock.sort')}
                <select
                  className="h-8 rounded-lg border border-[#dfe3e8] bg-white px-2 text-[12px] text-[#1b1f23] outline-none focus:border-[#0f9d8a]"
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortKey)}
                >
                  <option value="featured">{t('store.sort.featured')}</option>
                  <option value="price-asc">{t('store.sort.priceAsc')}</option>
                  <option value="price-desc">{t('store.sort.priceDesc')}</option>
                  <option value="rating">{t('store.sort.rating')}</option>
                  <option value="discount">{t('store.sort.discount')}</option>
                </select>
              </label>
            </div>

            {filtered.length === 0 ? (
              <div className="mt-6 rounded-xl border border-[#e2e6eb] bg-white p-8 text-center">
                <p className="text-[13px] font-semibold text-[#1b1f23]">{t('store.noProducts')}</p>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm mt-3"
                  onClick={() => {
                    setSearch('');
                    setCategory('all');
                    setView('home');
                  }}
                >
                  {t('store.clearFilters')}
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
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      {t('store.prev')}
                    </button>
                    <span className="num text-[12px] text-[#4a5560]">
                      {safePage} / {totalPages}
                    </span>
                    {[safePage - 1, safePage, safePage + 1]
                      .filter((n) => n >= 1 && n <= totalPages && n !== safePage)
                      .map((n) => (
                        <button key={n} type="button" className="btn btn-secondary btn-sm" onClick={() => setPage(n)}>
                          {n}
                        </button>
                      ))}
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    >
                      {t('store.next')}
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
