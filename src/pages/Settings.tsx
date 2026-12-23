import { useEffect, useState, type FormEvent } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SHOP_TYPES, SHOP_TYPE_KEYS, sanitizeSettings, type ShopSettings } from '../lib/shopTypes';
import { GlassCard, PageHeader, SectionTitle } from '../components/ui';
import type { StoreKey } from '../types';

export default function Settings() {
  const { shop, updateShop, t, lang } = useApp();
  const [name, setName] = useState(shop.name);
  const [shopType, setShopType] = useState<StoreKey>(shop.shop_type);
  const [categories, setCategories] = useState<string[]>(shop.categories);
  const [newCategory, setNewCategory] = useState('');
  const [settings, setSettings] = useState<ShopSettings>(shop.settings);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    setName(shop.name);
    setShopType(shop.shop_type);
    setCategories(shop.categories);
    setSettings(shop.settings);
  }, [shop]);

  const changeType = (key: StoreKey) => {
    if (key === shopType) return;
    setShopType(key);
    setCategories([...SHOP_TYPES[key].categories]);
    setSettings({ ...SHOP_TYPES[key].settings });
    setSaved(false);
  };

  const addCategory = () => {
    const value = newCategory.trim();
    if (!value) return;
    if (categories.some((c) => c.toLowerCase() === value.toLowerCase())) {
      setNewCategory('');
      return;
    }
    setCategories((prev) => [...prev, value]);
    setNewCategory('');
    setSaved(false);
  };

  const removeCategory = (cat: string) => {
    if (categories.length <= 1) return;
    setCategories((prev) => prev.filter((c) => c !== cat));
    setSaved(false);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaved(false);
    setSaveError(null);
    setSaving(true);
    const res = await updateShop({
      name: name.trim() || 'Your shop',
      shopType,
      settings: sanitizeSettings(settings, SHOP_TYPES[shopType].settings),
      categories,
    });
    setSaving(false);
    if (res.ok) setSaved(true);
    else setSaveError(t('settings.saveFailed'));
  };

  const numField = (
    key: keyof ShopSettings,
    label: string,
    min: number,
    max: number,
    step = 1,
  ) => (
    <div>
      <label className="mb-1 block text-[11.5px] text-[var(--muted)]" htmlFor={`set-${key}`}>
        {label}
      </label>
      <input
        id={`set-${key}`}
        type="number"
        className="input"
        min={min}
        max={max}
        step={step}
        value={settings[key]}
        onChange={(e) => {
          const value = Number(e.target.value);
          setSettings((prev) => ({ ...prev, [key]: Number.isFinite(value) ? value : prev[key] }));
          setSaved(false);
        }}
      />
    </div>
  );

  return (
    <div className="space-y-4 fade-up">
      <PageHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />

      <form className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]" onSubmit={submit}>
        <div className="space-y-4">
          <GlassCard className="p-4 sm:p-5">
            <SectionTitle title={t('settings.shopTitle')} hint={t('settings.shopHint')} />
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11.5px] text-[var(--muted)]" htmlFor="set-name">
                  {t('auth.shopName')}
                </label>
                <input
                  id="set-name"
                  className="input"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setSaved(false);
                  }}
                  maxLength={120}
                  required
                />
              </div>
              <div>
                <p className="mb-1 text-[11.5px] text-[var(--muted)]">{t('auth.shopType')}</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {SHOP_TYPE_KEYS.map((key) => {
                    const active = shopType === key;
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
                        onClick={() => changeType(key)}
                      >
                        {lang === 'bn' ? SHOP_TYPES[key].labelBn : SHOP_TYPES[key].labelEn}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1 text-[11px] text-[var(--muted)]">{t('settings.typeHint')}</p>
              </div>
            </div>
          </GlassCard>

          <GlassCard className="p-4 sm:p-5">
            <SectionTitle title={t('settings.categories')} hint={t('settings.categoriesHint')} />
            <div className="mt-3 flex flex-wrap gap-2">
              {categories.map((cat) => (
                <span key={cat} className="tag tag-neutral gap-1.5">
                  {cat}
                  <button
                    type="button"
                    className="grid h-4 w-4 place-items-center rounded-full text-[var(--muted)] hover:text-white disabled:opacity-30"
                    onClick={() => removeCategory(cat)}
                    disabled={categories.length <= 1}
                    aria-label={`${t('settings.remove')} ${cat}`}
                  >
                    <Trash2 size={11} strokeWidth={2} aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <input
                className="input"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder={t('settings.addCategoryPlaceholder')}
                maxLength={80}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCategory();
                  }
                }}
              />
              <button type="button" className="btn btn-secondary btn-sm shrink-0" onClick={addCategory}>
                <Plus size={14} strokeWidth={2} aria-hidden="true" />
                {t('settings.addCategory')}
              </button>
            </div>
          </GlassCard>
        </div>

        <div className="space-y-4">
          <GlassCard className="p-4 sm:p-5">
            <SectionTitle title={t('settings.planning')} hint={t('settings.planningHint')} />
            <div className="mt-3 grid grid-cols-2 gap-3">
              {numField('lead_time_days', t('settings.leadTime'), 0, 60)}
              {numField('review_days', t('settings.reviewDays'), 1, 30)}
              {numField('cover_days', t('settings.coverDays'), 7, 180)}
              {numField('horizon_days', t('settings.horizon'), 7, 90)}
              <div className="col-span-2">
                {numField('service_level', t('settings.serviceLevel'), 0.5, 0.999, 0.01)}
                <p className="mt-1 text-[11px] text-[var(--muted)]">{t('settings.serviceHint')}</p>
              </div>
            </div>
          </GlassCard>

          <GlassCard className="p-4 sm:p-5">
            {saved ? (
              <p className="mb-3 flex items-center gap-1.5 rounded-xl border border-[rgba(61,214,140,0.3)] bg-[rgba(61,214,140,0.08)] p-3 text-[12px]">
                <Check size={14} strokeWidth={2.4} className="text-[var(--ok)]" aria-hidden="true" />
                {t('settings.saved')}
              </p>
            ) : null}
            {saveError ? (
              <p role="alert" className="mb-3 rounded-xl border border-[rgba(240,82,79,0.3)] bg-[rgba(240,82,79,0.08)] p-3 text-[12px]">
                {saveError}
              </p>
            ) : null}
            <button type="submit" className="btn btn-primary w-full" disabled={saving}>
              {saving ? t('auth.working') : t('settings.save')}
            </button>
          </GlassCard>
        </div>
      </form>
    </div>
  );
}
