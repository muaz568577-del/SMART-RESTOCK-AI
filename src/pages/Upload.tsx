import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Download, UploadCloud, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  MAX_BYTES,
  MIN_HISTORY_DAYS,
  WARN_HISTORY_DAYS,
  downloadSampleCsv,
  parseCsv,
  sampleUrl,
  type ParseResult,
  type UploadRow,
} from '../lib/csv';
import { buildDatasetFromRows } from '../lib/engine';
import { STORE_META } from '../lib/derive';
import { formatDate, number } from '../lib/format';
import { GlassCard, PageHeader } from '../components/ui';
import type { Lang, StoreKey } from '../types';

const LABEL: Record<Lang, (key: StoreKey) => string> = {
  bn: (key) => STORE_META[key].labelBn,
  en: (key) => STORE_META[key].labelEn,
};

export default function Upload() {
  const { t, lang, storeType, setUploaded } = useApp();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [filename, setFilename] = useState<string | null>(null);
  const [result, setResult] = useState<ParseResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sample, setSample] = useState<UploadRow[] | null>(null);
  const [sampleError, setSampleError] = useState(false);

  const typeLabel = LABEL[lang](storeType);

  // A new category means a new template and a new file. Drop the old analysis
  // and show the first rows of the template that matches the category.
  useEffect(() => {
    let alive = true;
    setResult(null);
    setFilename(null);
    setError(null);
    setSample(null);
    setSampleError(false);
    fetch(sampleUrl(storeType))
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error('sample'))))
      .then((text) => {
        if (alive) setSample(parseCsv(text, storeType).rows.slice(0, 5));
      })
      .catch(() => {
        if (alive) setSampleError(true);
      });
    return () => {
      alive = false;
    };
  }, [storeType]);

  const handleFile = async (file: File) => {
    setError(null);
    setResult(null);
    if (file.size > MAX_BYTES) {
      setError(t('upload.fileTooBig'));
      return;
    }
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError(t('upload.badFile'));
      return;
    }
    try {
      const text = await file.text();
      const parsed = parseCsv(text, storeType);
      setFilename(file.name);
      setResult(parsed);
      if (!parsed.rows.length) setError(t('upload.allBad'));
    } catch {
      setError(t('upload.badFile'));
    }
  };

  const blocked = !result || result.missing.length > 0 || result.days < MIN_HISTORY_DAYS || !result.rows.length;

  const analyze = () => {
    if (blocked || !result) return;
    setBusy(true);
    window.setTimeout(() => {
      setUploaded(buildDatasetFromRows(result.rows, storeType));
      setBusy(false);
      navigate('/app');
    }, 450);
  };

  const historyDays = result?.days ?? 0;
  const productCount = result ? new Set(result.rows.map((r) => r.product)).size : 0;
  const dates = result?.rows.map((r) => r.date).sort() ?? [];
  const issues = result?.issues ?? [];
  const otherType: StoreKey | null = result?.hint ?? null;

  return (
    <div className="space-y-4 fade-up">
      <PageHeader
        title={t('upload.title')}
        subtitle={t('upload.subtitle')}
        actions={
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => downloadSampleCsv(storeType)}>
            <Download size={15} strokeWidth={1.9} aria-hidden="true" />
            {t('upload.sampleNamed', { type: typeLabel })}
          </button>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
        <GlassCard className="p-4 sm:p-5">
          <div
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void handleFile(file);
            }}
            className="grid place-items-center rounded-2xl border border-dashed px-4 py-10 text-center transition"
            style={{
              borderColor: dragging ? 'rgba(232,180,212,0.7)' : 'rgba(255,255,255,0.18)',
              background: dragging ? 'rgba(197,139,176,0.1)' : 'rgba(255,255,255,0.02)',
            }}
          >
            <span className="mb-3 grid h-12 w-12 place-items-center rounded-[12px] bg-white/5 text-[var(--muted)]" aria-hidden="true">
              <UploadCloud size={22} strokeWidth={1.8} />
            </span>
            <p className="text-[14px] font-medium">{filename ?? t('upload.drop')}</p>
            <p className="mt-1 text-[12px] text-[var(--muted)]">{t('upload.dropHint')}</p>
            <p className="mt-3 text-[11px] text-[var(--muted)]">date, product, qty, price, cost, stock, category</p>
            <input
              ref={inputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
              }}
            />
          </div>

          {error ? <p className="mt-3 rounded-xl border border-[rgba(240,82,79,0.3)] bg-[rgba(240,82,79,0.08)] p-3 text-[12.5px] text-[#ffb3b1]">{error}</p> : null}

          {result && result.missing.length ? (
            <p className="mt-3 rounded-xl border border-[rgba(240,82,79,0.3)] bg-[rgba(240,82,79,0.08)] p-3 text-[12.5px] text-[#ffb3b1]">
              {t('upload.missingColumns', { cols: result.missing.join(', ') })}
            </p>
          ) : null}

          {result && !result.missing.length && result.days < MIN_HISTORY_DAYS ? (
            <p className="mt-3 rounded-xl border border-[rgba(240,82,79,0.3)] bg-[rgba(240,82,79,0.08)] p-3 text-[12px]">
              {t('upload.needDays', { n: number(result.days, lang) })}
            </p>
          ) : null}

          {otherType ? (
            <p className="mt-3 rounded-xl border border-[rgba(197,139,176,0.3)] bg-[rgba(197,139,176,0.08)] p-3 text-[12px]">
              {t('upload.hintOther', { type: LABEL[lang](otherType), selected: typeLabel })}
            </p>
          ) : null}

          {result ? (
            <>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="tag tag-ok"><Check size={12} strokeWidth={2.4} aria-hidden="true" /> {number(result.rows.length, lang)} {t('upload.accepted')}</span>
                <span className={`tag ${issues.length ? 'tag-warn' : 'tag-neutral'}`}><X size={12} strokeWidth={2.4} aria-hidden="true" /> {number(issues.length, lang)} {t('upload.rejected')}</span>
                <span className="tag tag-neutral">{t('upload.totalRows', { n: number(result.total, lang) })}</span>
                <button type="button" className="btn btn-primary btn-sm ml-auto" onClick={analyze} disabled={busy || blocked}>
                  {busy ? <span className="btn-spinner" aria-hidden="true" /> : null}
                  {busy ? t('upload.analyzing') : t('upload.analyze')}
                </button>
              </div>

              {blocked ? <p className="mt-2 text-[11.5px] text-[var(--muted)]">{t('upload.blocked')}</p> : null}

              {issues.length ? (
                <div className="scroll-x mt-3 max-h-40 overflow-y-auto rounded-xl border border-[rgba(245,184,61,0.25)] bg-[rgba(245,184,61,0.05)] p-3">
                  <p className="mb-1 text-[11.5px] font-semibold text-[var(--warn)]">{t('upload.issuesTitle', { n: number(issues.length, lang) })}</p>
                  <ul className="space-y-1 text-[11.5px]">
                    {issues.slice(0, 5).map((e, i) => (
                      <li key={`${e.row}-${e.field}-${i}`}>
                        {t('upload.rowError')} {number(e.row, lang)} — <span className="font-semibold">{t(`upload.field.${e.field}`)}</span> {t(`upload.issue.${e.code}`)}
                      </li>
                    ))}
                  </ul>
                  {issues.length > 5 ? <p className="mt-1 text-[11px] text-[var(--muted)]">{t('upload.issuesMore', { n: number(issues.length - 5, lang) })}</p> : null}
                </div>
              ) : null}

              {historyDays > 0 && historyDays < WARN_HISTORY_DAYS && historyDays >= MIN_HISTORY_DAYS ? (
                <p className="mt-3 rounded-xl border border-[rgba(245,184,61,0.3)] bg-[rgba(245,184,61,0.08)] p-3 text-[12px]">{t('upload.shortHistory')}</p>
              ) : null}

              <div className="mt-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">{t('upload.preview')}</p>
                <div className="scroll-x mt-2 rounded-xl border border-white/[0.07]">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>{t('common.date')}</th>
                        <th>{t('common.product')}</th>
                        <th className="text-right">{t('common.qty')}</th>
                        <th className="text-right">{t('common.price')}</th>
                        <th className="text-right">{t('common.stock')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.rows.slice(0, 5).map((r) => (
                        <tr key={`${r.row}-${r.product}`}>
                          <td className="whitespace-nowrap">{r.date}</td>
                          <td>{r.product}</td>
                          <td className="num text-right">{number(r.qty, lang, Number.isInteger(r.qty) ? 0 : 2)}</td>
                          <td className="num text-right">{number(r.price, lang)}</td>
                          <td className="num text-right">{number(r.stock, lang)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : null}
        </GlassCard>

        <div className="space-y-4">
          <GlassCard className="p-4 sm:p-5">
            <h2 className="text-[15px] font-semibold">{t('upload.samplePreview')}</h2>
            <p className="mt-1 text-[12px] text-[var(--muted)]">{t('upload.samplePreviewHint', { type: typeLabel })}</p>
            {sampleError ? (
              <p className="mt-2 text-[11.5px] text-[var(--muted)]">{t('upload.sampleFailed')}</p>
            ) : sample === null ? (
              <p className="mt-2 text-[11.5px] text-[var(--muted)]">{t('common.loading')}</p>
            ) : (
              <div className="scroll-x mt-2 rounded-xl border border-white/[0.07]">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>{t('common.date')}</th>
                      <th>{t('common.product')}</th>
                      <th className="text-right">{t('common.qty')}</th>
                      <th className="text-right">{t('common.stock')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sample.map((r) => (
                      <tr key={`${r.row}-${r.product}`}>
                        <td className="whitespace-nowrap">{r.date}</td>
                        <td className="max-w-[160px] truncate">{r.product}</td>
                        <td className="num text-right">{number(r.qty, lang)}</td>
                        <td className="num text-right">{number(r.stock, lang)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </GlassCard>

          <GlassCard className="p-4 sm:p-5">
            <h2 className="text-[15px] font-semibold">{t('upload.quality')}</h2>
            <div className="mt-3 space-y-2.5 text-[12.5px]">
              <Quality label={t('upload.accepted')} value={result ? number(result.rows.length, lang) : '—'} />
              <Quality label={t('upload.rejected')} value={result ? number(issues.length, lang) : '—'} />
              <Quality label={t('upload.products')} value={result ? number(productCount, lang) : '—'} />
              <Quality label={t('upload.history')} value={result ? t('upload.daysCount', { n: number(historyDays, lang) }) : '—'} />
              <Quality
                label={t('upload.range')}
                value={dates.length ? `${formatDate(dates[0], lang)} – ${formatDate(dates[dates.length - 1], lang)}` : '—'}
              />
            </div>
            {result?.rows.length ? (
              <p className="mt-3 flex items-center gap-1.5 rounded-xl border border-[rgba(61,214,140,0.25)] bg-[rgba(61,214,140,0.07)] p-3 text-[12px]">
                <Check size={13} strokeWidth={2.4} className="text-[var(--ok)]" aria-hidden="true" />
                {number(result.rows.length, lang)} {t('upload.success')}
              </p>
            ) : null}
          </GlassCard>

          <GlassCard className="p-4 sm:p-5">
            <h2 className="text-[15px] font-semibold">{t('upload.columnsTitle')}</h2>
            <ul className="mt-2 space-y-2 text-[12px] text-[var(--muted)]">
              <li><b className="text-[var(--text)]">date</b> — {t('upload.col.date')}</li>
              <li><b className="text-[var(--text)]">product</b> — {t('upload.col.product')}</li>
              <li><b className="text-[var(--text)]">qty</b> — {t('upload.col.qty')}</li>
              <li><b className="text-[var(--text)]">price, cost, stock</b> — {t('upload.col.required')}</li>
              <li><b className="text-[var(--text)]">category</b> — {t('upload.col.product')}</li>
            </ul>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}

function Quality({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-white/[0.06] pb-2">
      <span className="text-[var(--muted)]">{label}</span>
      <span className="num font-semibold">{value}</span>
    </div>
  );
}
