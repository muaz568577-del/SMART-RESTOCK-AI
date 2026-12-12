import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useDummyCatalog } from '../../lib/hooks';
import { StoreLayout } from './StoreLayout';
import { ProductImage } from '../../components/ProductImage';

export default function StoreCart() {
  const { lang, cart, setCartQty, placeOrder } = useApp();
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
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#e8f7f4] text-[26px]" aria-hidden="true">
            ✓
          </div>
          <h1 className="mt-3 text-[20px] font-bold text-[#1b1f23]">{lang === 'bn' ? 'অর্ডার হয়েছে!' : 'Order placed!'}</h1>
          <p className="mt-1.5 text-[12.5px] text-[#4a5560]">
            {lang === 'bn' ? 'এটি ডেমো অর্ডার। কোনো আসল অর্ডার পাঠানো হয়নি।' : 'This is a demo order. No real order was sent.'}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Link to="/store" className="rounded-lg bg-[#0f9d8a] px-4 py-2.5 text-[12.5px] font-semibold text-white no-underline">
              {lang === 'bn' ? 'আরও কিনুন' : 'Keep shopping'}
            </Link>
            <Link to="/app" className="rounded-lg border border-[#dfe3e8] px-4 py-2.5 text-[12.5px] font-semibold text-[#4a5560] no-underline">
              {lang === 'bn' ? 'ড্যাশবোর্ড' : 'Dashboard'}
            </Link>
          </div>
        </div>
      </StoreLayout>
    );
  }

  return (
    <StoreLayout>
      <h1 className="text-[20px] font-bold text-[#1b1f23]">{lang === 'bn' ? 'কার্ট ও চেকআউট' : 'Cart and checkout'}</h1>
      {lines.length === 0 ? (
        <div className="store-card mt-3 p-8 text-center">
          <p className="text-[14px] font-semibold text-[#1b1f23]">{lang === 'bn' ? 'কার্ট খালি।' : 'Your cart is empty.'}</p>
          <Link to="/store" className="mt-3 inline-flex rounded-lg bg-[#0f9d8a] px-4 py-2 text-[12.5px] font-semibold text-white no-underline">
            {lang === 'bn' ? 'কেনাকাটা করুন' : 'Start shopping'}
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
                  <button className="h-8 w-8 text-[#4a5560]" onClick={() => setCartQty(product.id.toString(), line.qty - 1)} aria-label="−">
                    −
                  </button>
                  <span className="num w-8 text-center text-[12.5px] font-semibold text-[#1b1f23]">{line.qty}</span>
                  <button className="h-8 w-8 text-[#4a5560]" onClick={() => setCartQty(product.id.toString(), Math.min(20, line.qty + 1))} aria-label="+">
                    +
                  </button>
                </div>
                <p className="num w-20 text-right text-[13px] font-semibold text-[#1b1f23]">${(product.price * line.qty).toFixed(2)}</p>
              </div>
            ))}
          </div>

          <div className="store-card h-fit p-4">
            <h2 className="text-[14px] font-bold text-[#1b1f23]">{lang === 'bn' ? 'অর্ডারের তথ্য' : 'Order details'}</h2>
            <div className="mt-3 space-y-2.5">
              <input
                className="h-10 w-full rounded-lg border border-[#dfe3e8] px-3 text-[12.5px] text-[#1b1f23] outline-none focus:border-[#0f9d8a]"
                placeholder={lang === 'bn' ? 'নাম' : 'Name'}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <input
                className="h-10 w-full rounded-lg border border-[#dfe3e8] px-3 text-[12.5px] text-[#1b1f23] outline-none focus:border-[#0f9d8a]"
                placeholder={lang === 'bn' ? 'ফোন' : 'Phone'}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
              <textarea
                className="min-h-[76px] w-full rounded-lg border border-[#dfe3e8] px-3 py-2 text-[12.5px] text-[#1b1f23] outline-none focus:border-[#0f9d8a]"
                placeholder={lang === 'bn' ? 'ঠিকানা' : 'Address'}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-[#eef1f5] pt-3 text-[13px]">
              <span className="text-[#4a5560]">{lang === 'bn' ? 'মোট' : 'Total'}</span>
              <span className="num text-[16px] font-bold text-[#1b1f23]">${total.toFixed(2)}</span>
            </div>
            <button
              className="mt-3 w-full rounded-lg bg-[#0f9d8a] py-2.5 text-[13px] font-semibold text-white disabled:opacity-50"
              disabled={!form.name.trim() || !form.phone.trim()}
              onClick={() => {
                placeOrder(lines.map((l) => ({ productId: String(l.product.id), qty: l.line.qty })));
                setDone(true);
              }}
            >
              {lang === 'bn' ? 'অর্ডার করুন' : 'Place order'}
            </button>
            <p className="mt-2 text-center text-[10.5px] text-[#8a929c]">{lang === 'bn' ? 'তথ্য সংরক্ষণ করা হয় না। এটি ডেমো।' : 'Data is not saved. This is a demo.'}</p>
            <button className="mt-2 w-full text-[11.5px] text-[#0f9d8a]" onClick={() => navigate('/app')}>
              {lang === 'bn' ? 'ড্যাশবোর্ডে ফিরুন' : 'Back to dashboard'}
            </button>
          </div>
        </div>
      )}
    </StoreLayout>
  );
}
