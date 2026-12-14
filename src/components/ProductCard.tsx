import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import type { DummyProduct } from '../lib/dummyjson';
import { originalPrice } from '../lib/dummyjson';
import { ProductImage } from './ProductImage';
import { useApp } from '../context/AppContext';

interface ProductCardProps {
  product: DummyProduct;
  lang: 'bn' | 'en';
  badge?: string;
}

// One shared card for every shop section, so flash-sale, trending and the
// main grid always show the same real API fields.
export function ProductCard({ product: p, badge }: ProductCardProps) {
  const { t } = useApp();
  return (
    <Link
      to={`/store/product/${p.id}`}
      className="group store-card flex flex-col overflow-hidden no-underline transition hover:-translate-y-0.5 hover:shadow-md"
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
        {badge ? (
          <span className="absolute right-2 top-2 rounded bg-[#0f9d8a] px-1.5 py-0.5 text-[10px] font-bold text-white">{badge}</span>
        ) : null}
        {p.stock === 0 ? (
          <span className="absolute inset-0 grid place-items-center bg-white/70 text-[12px] font-semibold text-[#1b1f23]">
            {t('store.outOfStock')}
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col p-2.5">
        <p className="truncate text-[10px] uppercase tracking-wide text-[#0f9d8a]">{p.category}</p>
        <p className="mt-0.5 line-clamp-2 min-h-[34px] text-[12.5px] font-medium leading-snug text-[#1b1f23]">{p.title}</p>
        {p.brand ? <p className="mt-0.5 truncate text-[10.5px] text-[#8a929c]">{p.brand}</p> : null}
        <p className="mt-1 line-clamp-2 min-h-[28px] text-[10.5px] leading-snug text-[#8a929c]">{p.description}</p>
        <p className="mt-auto flex items-baseline gap-1.5 pt-1">
          <span className="text-[14px] font-bold text-[#1b1f23]">${p.price.toFixed(2)}</span>
          {p.discountPercentage > 0 ? (
            <span className="text-[10.5px] text-[#8a929c] line-through">${originalPrice(p).toFixed(2)}</span>
          ) : null}
        </p>
        <p className="mt-1 flex items-center gap-1 text-[10.5px] text-[#0f9d8a]">
          <Star size={11} strokeWidth={2} fill="#f5a623" className="text-[#f5a623]" aria-hidden="true" />
          {p.rating.toFixed(1)}
          <span className="text-[#8a929c]">· {p.stock > 0 ? t('store.inStock') : t('store.outOfStock')}</span>
        </p>
      </div>
    </Link>
  );
}
