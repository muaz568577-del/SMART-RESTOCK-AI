import { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useStoreData } from '../lib/hooks';
import { formatDate, number, percent } from '../lib/format';
import type { FestivalEvent } from '../types';
import { CardSkeleton, EmptyState, ErrorState, GlassCard, PageHeader } from '../components/ui';

export default function Events() {
  const { t, lang, storeType } = useApp();
  const { dataset, isLoading, error, refetch } = useStoreData();
  const storageKey = `demandiq.events.${storeType}`;
  const [local, setLocal] = useState<FestivalEvent[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey) ?? '[]') as FestivalEvent[];
    } catch {
      return [];
    }
  });
  const [form, setForm] = useState({ name: '', name_bn: '', start_date: '', end_date: '' });
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const events = useMemo(() => {
    const base = dataset?.events ?? [];
    const known = new Set(base.map((e) => e.id));
    return [...base, ...local.filter((e) => !known.has(e.id))].sort((a, b) => a.start_date.localeCompare(b.start_date));
  }, [dataset, local]);

  if (isLoading) return <div className="space-y-4"><CardSkeleton lines={5} /></div>;
  if (error) return <GlassCard><ErrorState message={error.message} onRetry={refetch} /></GlassCard>;
  if (!dataset) return <GlassCard><EmptyState title={t('common.empty.noData')} /></GlassCard>;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!form.name.trim() || !form.start_date || !form.end_date) {
      setFormError(t('evt.required'));
      return;
    }
    if (form.end_date < form.start_date) {
      setFormError(t('evt.errorDate'));
      return;
    }
    const entry: FestivalEvent = {
      id: `local-${Date.now()}`,
      name: form.name.trim(),
      name_bn: form.name_bn.trim() || form.name.trim(),
      start_date: form.start_date,
      end_date: form.end_date,
      uplift_pct: null,
      n_observations: 0,
      is_upcoming: form.start_date > (dataset.meta?.history_end ?? ''),
    };
    const next = [...local, entry];
    setLocal(next);
    localStorage.setItem(storageKey, JSON.stringify(next));
    setForm({ name: '', name_bn: '', start_date: '', end_date: '' });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-4 fade-up">
      <PageHeader title={t('evt.title')} subtitle={t('evt.subtitle')} />

      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <GlassCard className="p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold">{t('evt.calendar')}</h2>
            <span className="tag tag-neutral">{number(events.length, lang)}</span>
          </div>
          <div className="mt-3 space-y-2">
            {events.map((ev) => (
              <div key={ev.id} className="glass-soft flex flex-wrap items-center justify-between gap-2 p-3">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 text-[13px] font-medium">
                    {lang === 'bn' ? ev.name_bn : ev.name}
                    {ev.is_upcoming || ev.start_date > (dataset.meta?.history_end ?? '') ? <span className="tag tag-accent">{t('evt.upcoming')}</span> : null}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-[var(--muted)]">
                    {formatDate(ev.start_date, lang, true)} – {formatDate(ev.end_date, lang, true)}
                  </p>
                </div>
                <div className="text-right">
                  {ev.uplift_pct === null ? (
                    <span className="tag tag-neutral">{t('evt.noUplift')}</span>
                  ) : (
                    <>
                      <p className="num text-[14px] font-semibold text-[var(--accent-2)]">{percent(ev.uplift_pct, lang, 0)}</p>
                      <p className="text-[10.5px] text-[var(--muted)]">
                        {t('evt.pastEvents', { n: number(ev.n_observations, lang) })}
                      </p>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard className="h-fit p-4 sm:p-5">
          <h2 className="text-[15px] font-semibold">{t('evt.add')}</h2>
          <p className="mt-0.5 text-[11.5px] text-[var(--muted)]">{t('evt.addHint')}</p>
          <form className="mt-3 space-y-2.5" onSubmit={submit}>
            <div>
              <label className="mb-1 block text-[11.5px] text-[var(--muted)]" htmlFor="evt-name">{t('evt.name')}</label>
              <input id="evt-name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t('evt.namePlaceholder')} />
            </div>
            <div>
              <label className="mb-1 block text-[11.5px] text-[var(--muted)]" htmlFor="evt-name-bn">{t('evt.banglaName')}</label>
              <input id="evt-name-bn" className="input" value={form.name_bn} onChange={(e) => setForm({ ...form, name_bn: e.target.value })} placeholder={t('evt.banglaPlaceholder')} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11.5px] text-[var(--muted)]" htmlFor="evt-start">{t('evt.start')}</label>
                <input id="evt-start" type="date" className="input" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-[11.5px] text-[var(--muted)]" htmlFor="evt-end">{t('evt.end')}</label>
                <input id="evt-end" type="date" className="input" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
              </div>
            </div>
            {formError ? <p className="text-[11.5px] text-[var(--warn)]">{formError}</p> : null}
            {saved ? (
              <p className="flex items-center gap-1 text-[11.5px] text-[var(--ok)]">
                <Check size={13} strokeWidth={2.4} aria-hidden="true" />
                {t('evt.saved')}
              </p>
            ) : null}
            <button type="submit" className="btn btn-primary w-full">{t('evt.save')}</button>
          </form>
          <p className="mt-3 text-[11px] leading-relaxed text-[var(--muted)]">{t('evt.noUpliftNote')}</p>
        </GlassCard>
      </div>
    </div>
  );
}
