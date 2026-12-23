import { useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { BrandLockup } from '../../components/Brand';
import { GlassCard } from '../../components/ui';
import { FullScreenLoader } from '../../components/RequireAuth';

/**
 * OAuth / email-link return page.
 * Supabase puts the session in the URL (query or hash); supabase-js reads it here.
 * A canceled Google sign-in comes back with error=access_denied.
 */
export default function AuthCallback() {
  const { t, shopLoading, needsSetup, shopError, retryShopLoad } = useApp();
  const { user, loading, signOut } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const errorCode = params.get('error') ?? hashParams.get('error');
  const errorDesc = params.get('error_description') ?? hashParams.get('error_description');

  useEffect(() => {
    if (errorCode) return;
    if (loading || shopLoading || shopError) return;
    if (!user) {
      navigate('/login', { replace: true });
      return;
    }
    navigate(needsSetup ? '/app/setup' : '/app', { replace: true });
  }, [errorCode, loading, shopLoading, shopError, user, needsSetup, navigate]);

  if (errorCode) {
    return (
      <div className="relative grid min-h-screen place-items-center px-4 py-10">
        <div className="app-bg" aria-hidden="true" />
        <div className="relative z-10 w-full max-w-md space-y-4">
          <div className="flex justify-center">
            <BrandLockup />
          </div>
          <GlassCard className="p-6 text-center">
            <h1 className="text-[18px] font-semibold">
              {errorCode === 'access_denied' ? t('auth.googleCanceled') : t('auth.googleFailed')}
            </h1>
            {errorDesc ? (
              <p className="mt-2 break-words text-[12px] text-[var(--muted)]">{errorDesc}</p>
            ) : null}
            <Link to="/login" replace className="btn btn-primary mt-4">
              {t('auth.backToSignIn')}
            </Link>
          </GlassCard>
        </div>
      </div>
    );
  }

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
                void signOut().then(() => navigate('/login', { replace: true }));
              }}
            >
              {t('auth.signOut')}
            </button>
          </div>
        </GlassCard>
      </div>
    );
  }

  return <FullScreenLoader label={t('auth.callbackWorking')} />;
}
