import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useDummyCatalog } from '../../lib/hooks';
import { filterByCategory, filterBySearch } from '../../lib/dummyjson';
import { StoreLayout } from './StoreLayout';
import { ProductImage } from '../../components/ProductImage';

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

export default function StoreHome() {
  const { lang } = useApp();
  const { products, categories, isLoading, error, refetch } = useDummyCatalog();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('all');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [search, category]);

  const filtered = useMemo(() => {
    const byCategory = filterByCategory(products, category);
    return filterBySearch(byCategory, search);
  }, [products, category, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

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
            {lang === 'bn' ? 'এই সপ্তাহের অফার' : 'This week'}
          </p>
          <h1 className="mt-1.5 text-[24px] font-bold leading-tight sm:text-[30px]">
            {lang === 'bn' ? 'দরকারি সবকিছু, এক জায়গায়।' : 'Everything you need, in one place.'}
          </h1>
          <p className="mt-2 text-[12.5px] text-white/85">
            {lang === 'bn' ? 'পণ্য তালিকা DummyJSON API থেকে লাইভ আনা হচ্ছে।' : 'Product list is fetched live from the DummyJSON API.'}
          </p>
          <Link to="/app" className="mt-4 inline-flex rounded-lg bg-white px-4 py-2 text-[12.5px] font-semibold text-[#0b7a6b] no-underline">
            {lang === 'bn' ? 'ড্যাশবোর্ডে দেখুন' : 'See on Dashboard'}
          </Link>
        </div>
        <div className="pointer-events-none absolute -right-8 -top-10 h-56 w-56 rounded-full bg-white/15" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-16 right-16 h-44 w-44 rounded-full bg-white/10" aria-hidden="true" />
      </section>

      {/* Grid */}
      <section className="mt-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-bold text-[#1b1f23]">
            {category === 'all'
              ? lang === 'bn'
                ? 'সব পণ্য'
                : 'All products'
              : categories.find((c) => c.slug === category)?.name ?? category}
          </h2>
          <span className="text-[11.5px] text-[#8a929c]">
            {filtered.length} {lang === 'bn' ? 'টি পণ্য' : 'products'}
          </span>
        </div>

        {isLoading ? (
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="h-64 animate-pulse rounded-xl bg-[#eceff3]" />
            ))}
          </div>
        ) : error ? (
          <div className="mt-6 rounded-xl border border-[#f3d6d7] bg-[#fff5f5] p-6 text-center">
            <p className="text-[13px] font-semibold text-[#e5484d]">
              {lang === 'bn' ? 'পণ্য লোড করা যায়নি।' : 'Could not load products.'}
            </p>
            <p className="mt-1 text-[11.5px] text-[#8a929c]">{error.message}</p>
            <button
              className="mt-3 rounded-lg bg-[#0f9d8a] px-4 py-2 text-[12.5px] font-semibold text-white"
              onClick={() => refetch()}
            >
              {lang === 'bn' ? 'আবার চেষ্টা করুন' : 'Retry'}
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-6 rounded-xl border border-[#e2e6eb] bg-white p-8 text-center">
            <p className="text-[13px] font-semibold text-[#1b1f23]">
              {lang === 'bn' ? 'কোনো পণ্য পাওয়া যায়নি।' : 'No products found.'}
            </p>
          </div>
        ) : (
          <>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {pageItems.map((p) => (
                <Link
                  key={p.id}
                  to={`/store/product/${p.id}`}
                  className="group store-card overflow-hidden no-underline transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="relative h-36 w-full overflow-hidden bg-[#f6f7f9] sm:h-40">
                    <ProductImage
                      src={p.thumbnail}
                      fallback={p.images[0]}
                      alt={p.title}
                      className="h-full w-full object-cover transition group-hover:scale-105"
                    />
                    {p.discountPercentage > 0 ? (
                      <span className="absolute left-2 top-2 rounded bg-[#e5484d] px-1.5 py-0.5 text-[10px] font-bold text-white">
                        -{Math.round(p.discountPercentage)}%
                      </span>
                    ) : null}
                    {p.stock === 0 ? (
                      <span className="absolute inset-0 grid place-items-center bg-white/70 text-[12px] font-semibold text-[#1b1f23]">
                        {lang === 'bn' ? 'স্টক নেই' : 'Out of stock'}
                      </span>
                    ) : null}
                  </div>
                  <div className="p-2.5">
                    <p className="truncate text-[10px] uppercase tracking-wide text-[#0f9d8a]">{p.category}</p>
                    <p className="mt-0.5 line-clamp-2 min-h-[34px] text-[12.5px] font-medium leading-snug text-[#1b1f23]">{p.title}</p>
                    {p.brand ? (
                      <p className="mt-0.5 truncate text-[10.5px] text-[#8a929c]">{p.brand}</p>
                    ) : null}
                    <p className="mt-1 line-clamp-2 min-h-[28px] text-[10.5px] leading-snug text-[#8a929c]">{p.description}</p>
                    <p className="mt-1 flex items-baseline gap-1.5">
                      <span className="text-[14px] font-bold text-[#1b1f23]">${p.price.toFixed(2)}</span>
                      {p.discountPercentage > 0 ? (
                        <span className="text-[10.5px] text-[#8a929c] line-through">
                          ${(p.price / (1 - p.discountPercentage / 100)).toFixed(2)}
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-[10.5px] text-[#0f9d8a]">
                      <span aria-hidden="true">★</span>
                      {p.rating.toFixed(1)}
                      <span className="text-[#8a929c]">
                        · {p.stock > 0 ? (lang === 'bn' ? 'স্টকে আছে' : 'In stock') : lang === 'bn' ? 'স্টক নেই' : 'Out of stock'}
                      </span>
                    </p>
                  </div>
                </Link>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 ? (
              <div className="mt-6 flex items-center justify-center gap-2">
                <button
                  className="rounded-lg border border-[#dfe3e8] bg-white px-3 py-1.5 text-[12px] text-[#4a5560] disabled:opacity-40"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  {lang === 'bn' ? 'আগে' : 'Prev'}
                </button>
                <span className="text-[12px] text-[#4a5560]">
                  {safePage} / {totalPages}
                </span>
                <button
                  className="rounded-lg border border-[#dfe3e8] bg-white px-3 py-1.5 text-[12px] text-[#4a5560] disabled:opacity-40"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  {lang === 'bn' ? 'পরে' : 'Next'}
                </button>
              </div>
            ) : null}
          </>
        )}
      </section>
    </StoreLayout>
  );
}
