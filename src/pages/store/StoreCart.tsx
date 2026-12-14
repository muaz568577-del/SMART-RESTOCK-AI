import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Minus, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useDummyCatalog } from '../../lib/hooks';
import { StoreLayout } from './StoreLayout';
import { ProductImage } from '../../components/ProductImage';

export default function StoreCart() {
  const { cart, setCartQty, placeOrder, t } = useApp();
  const { products } = useDummyCatalog();
  const [form, setForm] = useState({ name: '', phone: '', address: '' });
  const [done, setDone] = useState(false);
  const navigate = useNavigate();

  const lines = cart
    .map((line) => ({ line, product: products.find((p) => String(p.id) === line.productId) }))
    .filter((l): l is { line: typeof cart[number]; product: (typeof products)[number] } => Boolean(l.product));

  const total = lines.reduce((s, l) => s + l.product.price * l.line.qty, 0);

  if (done) {
    return (
      <StoreLayout>
        <div className="store-card mx-auto max-w-lg p-8 text-center">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#e8f7f4] text-[#0f9d8a]" aria-hidden="true">
            <Check size={26} strokeWidth={2.2} />
          </div>
          <h1 className="mt-3 text-[20px] font-bold text-[#1b1f23]">{t('store.orderPlaced')}</h1>
          <p className="mt-1.5 text-[12.5px] text-[#4a5560]">{t('store.orderPlacedNote')}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Link to="/store" className="btn btn-primary btn-sm">
              {t('store.keepShopping')}
            </Link>
            <Link to="/app" className="btn btn-secondary btn-sm">
              {t('store.dashboard')}
            </Link>
          </div>
        </div>
      </StoreLayout>
    );
  }

  return (
    <StoreLayout>
      <h1 className="text-[20px] font-bold text-[#1b1f23]">{t('store.cartTitle')}</h1>
      {lines.length === 0 ? (
        <div className="store-card mt-3 p-8 text-center">
          <p className="text-[14px] font-semibold text-[#1b1f23]">{t('store.empty')}</p>
          <Link to="/store" className="btn btn-primary btn-sm mt-3">
            {t('store.startShopping')}
          </Link>
        </div>
      ) : (
        <div className="mt-3 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <div className="store-card p-3 sm:p-4">
            {lines.map(({ line, product }) => (
              <div key={product.id} className="flex items-center gap-3 border-b border-[#eef1f5] py-3 last:border-0">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-[#eef7f5]">
                  <ProductImage src={product.thumbnail} fallback={product.images[0]} alt={product.title} className="h-full w-full object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium text-[#1b1f23]">{product.title}</p>
                  <p className="text-[11.5px] text-[#8a929c]">${product.price.toFixed(2)}</p>
                </div>
                <div className="inline-flex items-center rounded-lg border border-[#dfe3e8]">
                  <button
                    type="button"
                    className="grid h-8 w-8 place-items-center text-[#4a5560] transition hover:bg-[#f3f5f7]"
                    onClick={() => setCartQty(product.id.toString(), line.qty - 1)}
                    aria-label="-"
                  >
                    <Minus size={13} strokeWidth={2} aria-hidden="true" />
                  </button>
                  <span className="num w-8 text-center text-[12.5px] font-semibold text-[#1b1f23]">{line.qty}</span>
                  <button
                    type="button"
                    className="grid h-8 w-8 place-items-center text-[#4a5560] transition hover:bg-[#f3f5f7]"
                    onClick={() => setCartQty(product.id.toString(), Math.min(20, line.qty + 1))}
                    aria-label="+"
                  >
                    <Plus size={13} strokeWidth={2} aria-hidden="true" />
                  </button>
                </div>
                <p className="num w-20 text-right text-[13px] font-semibold text-[#1b1f23]">${(product.price * line.qty).toFixed(2)}</p>
              </div>
            ))}
          </div>

          <div className="store-card h-fit p-4">
            <h2 className="text-[14px] font-bold text-[#1b1f23]">{t('store.orderDetails')}</h2>
            <div className="mt-3 space-y-2.5">
              <input
                className="h-10 w-full rounded-lg border border-[#dfe3e8] px-3 text-[12.5px] text-[#1b1f23] outline-none focus:border-[#0f9d8a]"
                placeholder={t('store.name')}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                aria-label={t('store.name')}
              />
              <input
                className="h-10 w-full rounded-lg border border-[#dfe3e8] px-3 text-[12.5px] text-[#1b1f23] outline-none focus:border-[#0f9d8a]"
                placeholder={t('store.phone')}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                aria-label={t('store.phone')}
              />
              <textarea
                className="min-h-[76px] w-full rounded-lg border border-[#dfe3e8] px-3 py-2 text-[12.5px] text-[#1b1f23] outline-none focus:border-[#0f9d8a]"
                placeholder={t('store.address')}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                aria-label={t('store.address')}
              />
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-[#eef1f5] pt-3 text-[13px]">
              <span className="text-[#4a5560]">{t('store.total')}</span>
              <span className="num text-[16px] font-bold text-[#1b1f23]">${total.toFixed(2)}</span>
            </div>
            <button
              type="button"
              className="btn btn-primary mt-3 w-full"
              disabled={!form.name.trim() || !form.phone.trim()}
              onClick={() => {
                placeOrder(lines.map((l) => ({ productId: String(l.product.id), qty: l.line.qty })));
                setDone(true);
              }}
            >
              {t('store.checkout')}
            </button>
            <p className="mt-2 text-center text-[10.5px] text-[#8a929c]">{t('store.noSave')}</p>
            <button type="button" className="btn btn-ghost btn-sm mt-2 w-full" onClick={() => navigate('/app')}>
              {t('store.backToDashboard')}
            </button>
          </div>
        </div>
      )}
    </StoreLayout>
  );
}
