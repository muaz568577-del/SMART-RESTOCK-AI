import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useDummyProduct, useDummyCatalog } from '../../lib/hooks';
import { StoreLayout } from './StoreLayout';
import { ProductImage } from '../../components/ProductImage';

export default function StoreProduct() {
  const { id } = useParams();
  const { lang, addToCart } = useApp();
  const { product, isLoading, error } = useDummyProduct(id);
  const { products: all } = useDummyCatalog();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const navigate = useNavigate();

  const related = product
    ? all.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4)
    : [];

  const bn = lang === 'bn';

  if (isLoading) {
    return (
      <StoreLayout>
        <div className="h-80 animate-pulse rounded-xl bg-[#eceff3]" />
      </StoreLayout>
    );
  }

  if (error || !product) {
    return (
      <StoreLayout>
        <div className="store-card p-8 text-center">
          <p className="text-[14px] font-semibold">{lang === 'bn' ? 'পণ্য পাওয়া যায়নি।' : 'Product not found.'}</p>
          <p className="mt-1 text-[11.5px] text-[#8a929c]">{error?.message}</p>
          <Link to="/store" className="mt-3 inline-flex text-[12.5px] text-[#0f9d8a]">
            {lang === 'bn' ? 'স্টোরে ফিরুন' : 'Back to store'}
          </Link>
        </div>
      </StoreLayout>
    );
  }

  const gallery = product.images.length ? product.images : [product.thumbnail].filter(Boolean);

  return (
    <StoreLayout>
      <nav className="mb-3 flex items-center gap-1.5 text-[11.5px] text-[#8a929c]">
        <Link to="/store" className="text-[#0f9d8a] no-underline">
          {lang === 'bn' ? 'হোম' : 'Home'}
        </Link>
        <span>/</span>
        <span>{product.category}</span>
        <span>/</span>
        <span className="truncate text-[#4a5560]">{product.title}</span>
      </nav>

      <div className="store-card grid gap-4 p-4 sm:grid-cols-2 sm:p-6">
        <div>
          <div className="overflow-hidden rounded-xl bg-[#f6f7f9]">
            <ProductImage
              src={gallery[activeImage] ?? product.thumbnail}
              fallback={product.thumbnail}
              alt={product.title}
              className="h-64 w-full object-cover sm:h-80"
            />
          </div>
          {gallery.length > 1 ? (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {gallery.map((img, i) => (
                <button
                  key={i}
                  onClick={() => setActiveImage(i)}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border ${i === activeImage ? 'border-[#0f9d8a]' : 'border-[#e2e6eb]'}`}
                  aria-label={`Image ${i + 1}`}
                >
                  <ProductImage src={img} fallback={product.thumbnail} alt={`${product.title} ${i + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div>
          <p className="text-[11px] uppercase tracking-wider text-[#8a929c]">{product.sku}</p>
          <h1 className="mt-1 text-[22px] font-bold leading-tight text-[#1b1f23]">{product.title}</h1>
          {product.brand ? (
            <p className="mt-1 text-[12px] text-[#4a5560]">
              {lang === 'bn' ? 'ব্র্যান্ড' : 'Brand'}: {product.brand}
            </p>
          ) : null}
          <p className="mt-2 flex items-baseline gap-2">
            <span className="text-[26px] font-bold text-[#1b1f23]">${product.price.toFixed(2)}</span>
            {product.discountPercentage > 0 ? (
              <>
                <span className="text-[13px] text-[#8a929c] line-through">
                  ${(product.price / (1 - product.discountPercentage / 100)).toFixed(2)}
                </span>
                <span className="rounded bg-[#ffe6e7] px-1.5 py-0.5 text-[11px] font-semibold text-[#e5484d]">
                  -{Math.round(product.discountPercentage)}%
                </span>
              </>
            ) : null}
          </p>
          <p className="mt-1 flex items-center gap-1 text-[12px] text-[#0f9d8a]">
            <span aria-hidden="true">★</span>
            {product.rating.toFixed(1)}
            <span className="text-[#8a929c]">
              · {product.stock > 0
                ? `${lang === 'bn' ? 'স্টকে আছে' : 'In stock'} (${product.stock})`
                : lang === 'bn'
                ? 'স্টক নেই'
                : 'Out of stock'}
            </span>
          </p>

          <p className="mt-4 text-[13px] leading-relaxed text-[#4a5560]">{product.description}</p>

          {product.tags.length ? (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {product.tags.map((tag) => (
                <span key={tag} className="rounded-full bg-[#eef7f5] px-2 py-0.5 text-[10.5px] font-medium text-[#0b7a6b]">
                  #{tag}
                </span>
              ))}
            </div>
          ) : null}

          <div className="mt-4 flex items-center gap-3">
            <span className="text-[12px] text-[#4a5560]">{lang === 'bn' ? 'সংখ্যা' : 'Qty'}</span>
            <div className="inline-flex items-center rounded-lg border border-[#dfe3e8]">
              <button className="h-9 w-9 text-[16px] text-[#4a5560]" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="−">
                −
              </button>
              <span className="num w-10 text-center text-[13px] font-semibold text-[#1b1f23]">{qty}</span>
              <button className="h-9 w-9 text-[16px] text-[#4a5560]" onClick={() => setQty((q) => Math.min(20, q + 1))} aria-label="+">
                +
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              className="rounded-lg bg-[#0f9d8a] px-5 py-2.5 text-[13px] font-semibold text-white disabled:opacity-50"
              disabled={product.stock === 0}
              onClick={() => {
                addToCart(String(product.id), qty);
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
            {product.availabilityStatus ? <li>• {product.availabilityStatus}</li> : null}
            {product.warrantyInformation ? (
              <li>• {bn ? 'ওয়ারেন্টি' : 'Warranty'}: {product.warrantyInformation}</li>
            ) : null}
            {product.shippingInformation ? (
              <li>• {bn ? 'ডেলিভারি' : 'Shipping'}: {product.shippingInformation}</li>
            ) : null}
            {product.returnPolicy ? <li>• {product.returnPolicy}</li> : null}
            <li>• {bn ? 'ডেমো স্টোর, ডেলিভারি হয় না' : 'Demo store, no delivery'}</li>
            <li>• {bn ? 'পণ্য তথ্য DummyJSON API থেকে আনা হয়েছে' : 'Product data comes from the DummyJSON API'}</li>
          </ul>
        </div>
      </div>

      {product.reviews.length ? (
        <section className="mt-6">
          <h2 className="text-[15px] font-bold text-[#1b1f23]">
            {bn ? 'ক্রেতাদের মতামত' : 'Customer reviews'} ({product.reviews.length})
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {product.reviews.slice(0, 6).map((r, i) => (
              <div key={i} className="store-card p-3">
                <p className="text-[12px] text-[#f5a623]" aria-label={`${r.rating}/5`}>
                  {'★'.repeat(Math.max(0, Math.min(5, Math.round(r.rating))))}
                  <span className="ml-1 text-[10.5px] text-[#8a929c]">{r.rating.toFixed(1)}</span>
                </p>
                <p className="mt-1.5 line-clamp-3 text-[12px] leading-snug text-[#4a5560]">“{r.comment}”</p>
                <p className="mt-2 truncate text-[10.5px] text-[#8a929c]">
                  {r.reviewerName} · {r.date ? r.date.slice(0, 10) : ''}
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {related.length ? (
        <section className="mt-6">
          <h2 className="text-[15px] font-bold text-[#1b1f23]">{lang === 'bn' ? 'একই ধরনের পণ্য' : 'Similar products'}</h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {related.map((p) => (
              <Link key={p.id} to={`/store/product/${p.id}`} className="store-card overflow-hidden no-underline">
                <div className="h-24 w-full overflow-hidden bg-[#eef7f5]">
                  <ProductImage src={p.thumbnail} fallback={p.images[0]} alt={p.title} className="h-full w-full object-cover" />
                </div>
                <div className="p-2">
                  <p className="truncate text-[12px] font-medium text-[#1b1f23]">{p.title}</p>
                  <p className="text-[12.5px] font-bold text-[#1b1f23]">${p.price.toFixed(2)}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </StoreLayout>
  );
}
