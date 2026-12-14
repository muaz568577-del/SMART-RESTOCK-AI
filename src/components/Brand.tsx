import { useApp } from '../context/AppContext';

/** Brand lockup: the Smart Restock AI mark plus the name and tagline. */
export function BrandLockup({
  size = 36,
  nameClassName = '',
  tagClassName = '',
}: {
  size?: number;
  nameClassName?: string;
  tagClassName?: string;
}) {
  const { t } = useApp();
  return (
    <>
      <img
        src="/logo.png"
        alt=""
        width={size}
        height={size}
        className="shrink-0 rounded-[9px] object-contain"
        style={{ width: size, height: size }}
      />
      <span className="leading-tight">
        <span className={`block text-[15px] font-semibold tracking-tight ${nameClassName}`}>{t('app.name')}</span>
        <span className={`block text-[10px] uppercase tracking-[0.16em] text-[var(--muted)] ${tagClassName}`}>
          {t('app.tagline')}
        </span>
      </span>
    </>
  );
}
