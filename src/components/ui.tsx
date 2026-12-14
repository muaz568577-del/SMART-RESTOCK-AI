import type { CSSProperties, ReactNode } from 'react';
import { AlertCircle, AlertTriangle, Archive, CheckCircle2, Clock, FolderOpen, Snail, Zap } from 'lucide-react';
import type { RiskStatus, StockClass } from '../types';
import { useApp } from '../context/AppContext';

export function GlassCard({
  children,
  className = '',
  hover = false,
  style,
}: {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  style?: CSSProperties;
}) {
  return (
    <div className={`glass relative ${hover ? 'glass-hover' : ''} ${className}`} style={style}>
      {children}
    </div>
  );
}

export function SectionTitle({ title, hint, right }: { title: string; hint?: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-[15px] font-semibold tracking-tight text-[var(--text)]">{title}</h2>
        {hint ? <p className="mt-0.5 text-[12px] leading-relaxed text-[var(--muted)]">{hint}</p> : null}
      </div>
      {right}
    </div>
  );
}

const STATUS_ICON = {
  urgent: AlertCircle,
  warn: AlertTriangle,
  ok: CheckCircle2,
} as const;

const CLASS_ICON = {
  fast: Zap,
  healthy: CheckCircle2,
  slow: Snail,
  dead: Archive,
} as const;

export function StatusBadge({ status }: { status: RiskStatus }) {
  const { t } = useApp();
  const Icon = STATUS_ICON[status];
  const cls = status === 'urgent' ? 'tag-danger' : status === 'warn' ? 'tag-warn' : 'tag-ok';
  return (
    <span className={`tag ${cls}`}>
      <Icon size={13} strokeWidth={2} aria-hidden="true" />
      {t(`status.${status}`)}
    </span>
  );
}

export function ClassBadge({ cls }: { cls: StockClass }) {
  const { t } = useApp();
  const Icon = CLASS_ICON[cls];
  const tone = cls === 'fast' ? 'tag-accent' : cls === 'healthy' ? 'tag-ok' : cls === 'slow' ? 'tag-warn' : 'tag-danger';
  return (
    <span className={`tag ${tone}`}>
      <Icon size={13} strokeWidth={2} aria-hidden="true" />
      {t(`class.${cls}`)}
    </span>
  );
}

export function KpiCard({
  label,
  value,
  sub,
  icon,
  tone = 'default',
  loading = false,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  icon: ReactNode;
  tone?: 'default' | 'danger' | 'warn' | 'ok';
  loading?: boolean;
}) {
  const accent =
    tone === 'danger' ? 'var(--danger)' : tone === 'warn' ? 'var(--warn)' : tone === 'ok' ? 'var(--ok)' : 'var(--accent-2)';
  return (
    <GlassCard hover className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[12px] font-medium text-[var(--muted)]">{label}</p>
        <span
          className="grid h-8 w-8 place-items-center rounded-[8px] text-[var(--muted)]"
          style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)', color: accent }}
          aria-hidden="true"
        >
          {icon}
        </span>
      </div>
      {loading ? (
        <div className="skeleton mt-3 h-8 w-28" />
      ) : (
        <p className="num mt-2 text-[26px] font-semibold leading-none tracking-tight sm:text-[30px]">{value}</p>
      )}
      <p className="mt-2 text-[11.5px] leading-snug text-[var(--muted)]" style={{ color: tone === 'default' ? undefined : accent }}>
        {sub}
      </p>
    </GlassCard>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />;
}

export function CardSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <GlassCard className="p-5">
      <Skeleton className="h-4 w-32" />
      <div className="mt-4 space-y-3">
        {Array.from({ length: lines }).map((_, i) => (
          <Skeleton key={i} className="h-9 w-full" />
        ))}
      </div>
    </GlassCard>
  );
}

export function EmptyState({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="grid place-items-center px-6 py-14 text-center">
      <div className="mb-3 grid h-12 w-12 place-items-center rounded-[12px] bg-white/5 text-[var(--muted)]" aria-hidden="true">
        <FolderOpen size={22} strokeWidth={1.8} />
      </div>
      <p className="text-[14px] font-medium">{title}</p>
      {hint ? <p className="mt-1 max-w-sm text-[12.5px] text-[var(--muted)]">{hint}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { t } = useApp();
  return (
    <div className="grid place-items-center px-6 py-14 text-center">
      <div className="mb-3 grid h-12 w-12 place-items-center rounded-[12px] bg-[rgba(240,82,79,0.12)] text-[var(--danger)]" aria-hidden="true">
        <AlertTriangle size={22} strokeWidth={1.8} />
      </div>
      <p className="text-[14px] font-medium">{t('common.error.fetch')}</p>
      <p className="mt-1 max-w-sm text-[12px] text-[var(--muted)]">{message}</p>
      {onRetry ? (
        <button type="button" className="btn btn-primary btn-sm mt-4" onClick={onRetry}>
          {t('common.retry')}
        </button>
      ) : null}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-[24px] font-semibold leading-tight tracking-tight sm:text-[28px]">{title}</h1>
        {subtitle ? <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-[var(--muted)]">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className="chip border-0 bg-transparent px-3 py-1"
          data-active={value === o.value}
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function InfoDot({ text, label }: { text: string; label?: string }) {
  return (
    <span className="group relative inline-flex">
      <button
        type="button"
        aria-label={label ?? text}
        className="grid h-5 w-5 place-items-center rounded-full border border-white/15 bg-white/5 text-[10px] text-[var(--muted)] transition hover:text-white focus-visible:text-white"
      >
        i
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute left-1/2 top-7 z-30 w-56 -translate-x-1/2 rounded-xl border border-white/15 bg-[#1b1219]/95 p-3 text-[11.5px] leading-relaxed text-[var(--text)] opacity-0 shadow-xl backdrop-blur transition group-hover:opacity-100 group-focus-within:opacity-100"
      >
        {text}
      </span>
    </span>
  );
}

export function DemoBadge({ source }: { source: 'live' | 'demo' }) {
  const { t } = useApp();
  return (
    <span className={`tag ${source === 'demo' ? 'tag-accent' : 'tag-ok'}`}>
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {source === 'demo' ? t('app.synthetic') : t('app.liveBadge')}
    </span>
  );
}

export function Progress({ value, max = 100, tone = 'var(--accent)' }: { value: number; max?: number; tone?: string }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(max, 0.0001)) * 100));
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/8" aria-hidden="true">
      <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, background: tone }} />
    </div>
  );
}

// Kept for callers that only need the class icon shape.
export function StockClassIcon({ cls, size = 14 }: { cls: StockClass; size?: number }) {
  const Icon = CLASS_ICON[cls] ?? Clock;
  return <Icon size={size} strokeWidth={2} aria-hidden="true" />;
}
