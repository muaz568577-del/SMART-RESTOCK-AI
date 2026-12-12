import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useStoreData } from '../../lib/hooks';
import { taka } from '../../lib/format';
import { StoreLayout, CATEGORY_EMOJI } from './StoreLayout';

export default function StoreProduct() {
  const { id } = useParams();
  const { lang, addToCart } = useApp();
  const { dataset, isLoading } = useStoreData();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const navigate = useNavigate();

  const product = dataset?.products.find((p) => p.id === id);
  const related = dataset?.products.filter((p) => p.category === product?.category && p.id !== product?.id).slice(0, 4) ?? [];

  return (
    <StoreLayout>
      {isLoading ? (
        <div className="h-80 animate-pulse rounded-xl bg-[#eceff3]" />
      ) : !product ? (
        <div className="store-card p-8 text-center">
          <p className="text-[14px] font-semibold">{lang === 'bn' ? 'পণ্য পাওয়া যায়নি।' : 'Product not found.'}</p>
          <Link to="/store" className="mt-3 inline-flex text-[12.5px] text-[#0f9d8a]">{lang === 'bn' ? 'স্টোরে ফিরুন' : 'Back to store'}</Link>
        </div>
      ) : (
        <>
          <nav className="mb-3 flex items-center gap-1.5 text-[11.5px] text-[#8a929c]">
            <Link to="/store" className="text-[#0f9d8a] no-underline">{lang === 'bn' ? 'হোম' : 'Home'}</Link>
            <span>/</span>
            <span>{lang === 'bn' ? product.category_bn : product.category}</span>
            <span>/</span>
            <span className="truncate text-[#4a5560]">{lang === 'bn' ? product.name_bn : product.name}</span>
          </nav>

          <div className="store-card grid gap-4 p-4 sm:grid-cols-2 sm:p-6">
            <div className="grid h-64 place-items-center rounded-xl bg-gradient-to-br from-[#eef7f5] to-[#e3f1ee] text-[86px] sm:h-80">
              <span aria-hidden="true">{CATEGORY_EMOJI[product.category] ?? '📦'}</span>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#8a929c]">{product.sku}</p>
              <h1 className="mt-1 text-[22px] font-bold leading-tight text-[#1b1f23]">{lang === 'bn' ? product.name_bn : product.name}</h1>
              <p className="mt-2 flex items-baseline gap-2">
                <span className="text-[26px] font-bold text-[#1b1f23]">{taka(product.price, lang)}</span>
                <span className="text-[13px] text-[#8a929c] line-through">{taka(product.price * 1.15, lang)}</span>
                <span className="rounded bg-[#ffe6e7] px-1.5 py-0.5 text-[11px] font-semibold text-[#e5484d]">-15%</span>
              </p>
              <p className="mt-1 text-[12px] text-[#0f9d8a]">
                {product.stock > 0 ? `${lang === 'bn' ? 'স্টকে আছে' : 'In stock'} (${product.stock} ${lang === 'bn' ? product.unit_bn : product.unit})` : lang === 'bn' ? 'স্টক নেই' : 'Out of stock'}
              </p>

              <div className="mt-4 flex items-center gap-3">
                <span className="text-[12px] text-[#4a5560]">{lang === 'bn' ? 'সংখ্যা' : 'Qty'}</span>
                <div className="inline-flex items-center rounded-lg border border-[#dfe3e8]">
                  <button className="h-9 w-9 text-[16px] text-[#4a5560]" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="−">−</button>
                  <span className="num w-10 text-center text-[13px] font-semibold text-[#1b1f23]">{qty}</span>
                  <button className="h-9 w-9 text-[16px] text-[#4a5560]" onClick={() => setQty((q) => Math.min(20, q + 1))} aria-label="+">+</button>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  className="rounded-lg bg-[#0f9d8a] px-5 py-2.5 text-[13px] font-semibold text-white disabled:opacity-50"
                  disabled={product.stock === 0}
                  onClick={() => {
                    addToCart(product.id, qty);
                    setAdded(true);
                  }}
                >
                  {added ? (lang === 'bn' ? '✓ কার্টে যোগ হয়েছে' : '✓ Added to cart') : lang === 'bn' ? 'কার্টে যোগ করুন' : 'Add to cart'}
                </button>
                <button className="rounded-lg border border-[#0f9d8a] px-4 py-2.5 text-[13px] font-semibold text-[#0f9d8a]" onClick={() => navigate('/store/cart')}>
                  {lang === 'bn' ? 'কার্টে যান' : 'Go to cart'}
                </button>
              </div>

              <ul className="mt-5 space-y-1.5 border-t border-[#eef1f5] pt-4 text-[12px] text-[#4a5560]">
                <li>• {lang === 'bn' ? 'ডেমো স্টোর, ডেলিভারি হয় না' : 'Demo store, no delivery'}</li>
                <li>• {lang === 'bn' ? 'অর্ডার দিলে ড্যাশবোর্ডের স্টক কমে' : 'An order lowers stock on the dashboard'}</li>
              </ul>
            </div>
          </div>

          {related.length ? (
            <section className="mt-6">
              <h2 className="text-[15px] font-bold text-[#1b1f23]">{lang === 'bn' ? 'একই ধরনের পণ্য' : 'Similar products'}</h2>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {related.map((p) => (
                  <Link key={p.id} to={`/store/product/${p.id}`} className="store-card overflow-hidden no-underline">
                    <div className="grid h-24 place-items-center bg-[#eef7f5] text-[32px]"><span aria-hidden="true">{CATEGORY_EMOJI[p.category] ?? '📦'}</span></div>
                    <div className="p-2">
                      <p className="truncate text-[12px] font-medium text-[#1b1f23]">{lang === 'bn' ? p.name_bn : p.name}</p>
                      <p className="text-[12.5px] font-bold text-[#1b1f23]">{taka(p.price, lang)}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
        </>
      )}
    </StoreLayout>
  );
}
