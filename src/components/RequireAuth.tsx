import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { BrandLockup } from './Brand';
import { GlassCard } from './ui';

export function FullScreenLoader({ label }: { label: string }) {
  return (
    <div className="relative grid min-h-screen place-items-center px-4">
      <div className="app-bg" aria-hidden="true" />
      <div className="relative z-10 flex flex-col items-center gap-3 text-center">
        <div className="flex items-center gap-2.5">
          <BrandLockup />
        </div>
        <p className="text-[12.5px] text-[var(--muted)]" role="status">
          {label}
        </p>
      </div>
    </div>
  );
}

/**
 * Guards the app pages.
 * - No session: send to /login.
 * - Session without a finished shop setup: send to /app/setup.
 * - Session with a finished shop: show the page.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading, signOut } = useAuth();
  const { t, shopLoading, needsSetup, shopError, retryShopLoad } = useApp();
  const location = useLocation();

  if (loading) return <FullScreenLoader label={t('common.loading')} />;

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  if (shopLoading) return <FullScreenLoader label={t('auth.loadingShop')} />;

  if (shopError) {
    return (
      <div className="relative grid min-h-screen place-items-center px-4 py-10">
        <div className="app-bg" aria-hidden="true" />
        <GlassCard className="relative z-10 w-full max-w-md p-6 text-center">
          <h1 className="text-[18px] font-semibold">{t('auth.setupErrorTitle')}</h1>
          <p className="mt-2 text-[12.5px] text-[var(--muted)]">{t('auth.loadShopError')}</p>
          <p className="mt-1 break-words text-[11.5px] text-[var(--muted)]">{shopError}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button type="button" className="btn btn-primary btn-sm" onClick={retryShopLoad}>
              {t('common.retry')}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                void signOut();
              }}
            >
              {t('auth.signOut')}
            </button>
          </div>
        </GlassCard>
      </div>
    );
  }

  if (needsSetup && location.pathname !== '/app/setup') {
    return <Navigate to="/app/setup" replace />;
  }

  return <>{children}</>;
}
