import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, LogOut } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { SHOP_TYPES, SHOP_TYPE_KEYS } from '../lib/shopTypes';
import { BrandLockup } from '../components/Brand';
import { GlassCard } from '../components/ui';
import type { StoreKey } from '../types';

/** First screen for a new user: pick a shop name and shop type, then save. */
export default function ShopSetup() {
  const { t, lang, shop, needsSetup, shopLoading, shopError, completeSetup } = useApp();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(shop.name);
  const [type, setType] = useState<StoreKey>(shop.shop_type);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setName(shop.name);
    setType(shop.shop_type);
  }, [shop.name, shop.shop_type]);

  // Setup already done: go to the dashboard.
  useEffect(() => {
    if (!shopLoading && !shopError && !needsSetup) {
      navigate('/app', { replace: true });
    }
  }, [shopLoading, shopError, needsSetup, navigate]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);
    const cleanName = name.trim() || 'Your shop';
    if (!cleanName) {
      setError(t('auth.shopName'));
      return;
    }
    setBusy(true);
    const res = await completeSetup({
      name: cleanName,
      shopType: type,
      settings: { ...SHOP_TYPES[type].settings },
      categories: [...SHOP_TYPES[type].categories],
    });
    setBusy(false);
    if (res.ok) {
      navigate('/app', { replace: true });
    } else {
      setError(t('auth.setupFailed'));
    }
  };

  return (
    <div className="relative grid min-h-screen place-items-center px-4 py-10">
      <div className="app-bg" aria-hidden="true" />
      <div className="relative z-10 w-full max-w-lg space-y-4">
        <div className="flex justify-center">
          <BrandLockup />
        </div>

        <GlassCard className="p-6 sm:p-7">
          <h1 className="text-[22px] font-semibold leading-tight tracking-tight">{t('auth.setupTitle')}</h1>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--muted)]">{t('auth.setupSub')}</p>
          {user?.email ? (
            <p className="mt-2 truncate text-[11.5px] text-[var(--muted)]">
              {t('auth.signedInAs')}: {user.email}
            </p>
          ) : null}

          <form className="mt-5 space-y-4" onSubmit={submit}>
            <div>
              <label className="mb-1 block text-[11.5px] text-[var(--muted)]" htmlFor="setup-name">
                {t('auth.shopName')}
              </label>
              <input
                id="setup-name"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('auth.shopNamePlaceholder')}
                maxLength={120}
                required
              />
            </div>

            <div>
              <p className="mb-1 text-[11.5px] text-[var(--muted)]">{t('auth.shopType')}</p>
              <div className="grid grid-cols-2 gap-1.5">
                {SHOP_TYPE_KEYS.map((key) => {
                  const active = type === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      className="rounded-lg border px-2.5 py-2 text-[12px] transition"
                      style={{
                        background: active ? 'rgba(197,139,176,0.2)' : 'rgba(255,255,255,0.03)',
                        borderColor: active ? 'rgba(232,180,212,0.5)' : 'rgba(255,255,255,0.09)',
                        color: active ? 'var(--text)' : 'var(--muted)',
                      }}
                      aria-pressed={active}
                      onClick={() => setType(key)}
                    >
                      {lang === 'bn' ? SHOP_TYPES[key].labelBn : SHOP_TYPES[key].labelEn}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="mb-1 text-[11.5px] text-[var(--muted)]">{t('auth.categoriesTitle')}</p>
              <div className="flex flex-wrap gap-1.5">
                {SHOP_TYPES[type].categories.map((cat) => (
                  <span key={cat} className="tag tag-neutral">
                    {cat}
                  </span>
                ))}
              </div>
              <p className="mt-1.5 text-[11px] text-[var(--muted)]">{t('auth.categoriesNote')}</p>
            </div>

            {error ? (
              <p
                role="alert"
                className="flex items-start gap-1.5 rounded-xl border border-[rgba(240,82,79,0.3)] bg-[rgba(240,82,79,0.08)] p-3 text-[12px]"
              >
                <AlertCircle size={14} strokeWidth={2.2} className="mt-0.5 shrink-0 text-[var(--danger)]" aria-hidden="true" />
                <span>{error}</span>
              </p>
            ) : null}

            <div className="flex flex-wrap items-center gap-2">
              <button type="submit" className="btn btn-primary flex-1 justify-center" disabled={busy}>
                {busy ? t('auth.setupSaving') : t('auth.setupSave')}
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  void signOut();
                }}
              >
                <LogOut size={15} strokeWidth={1.9} aria-hidden="true" />
                {t('auth.signOut')}
              </button>
            </div>
          </form>
        </GlassCard>
      </div>
    </div>
  );
}
