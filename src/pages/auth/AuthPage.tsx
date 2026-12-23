import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { BrandLockup } from '../../components/Brand';
import { GlassCard } from '../../components/ui';

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

export default function AuthPage({ mode }: { mode: 'signin' | 'signup' }) {
  const { t } = useApp();
  const { user, loading, configured, signIn, signUp, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState<'email' | 'google' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const from = (location.state as { from?: string } | null)?.from;
  const target = from && from.startsWith('/app') ? from : '/app';

  // Already signed in: RequireAuth sends new users to setup and others to the dashboard.
  if (!loading && user && !busy) {
    return <Navigate to={target} replace />;
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!email.trim()) {
      setError(t('auth.email'));
      return;
    }
    if (password.length < 6) {
      setError(t('auth.passwordHint'));
      return;
    }
    setBusy('email');
    try {
      if (mode === 'signin') {
        const res = await signIn(email, password);
        if (res.error) {
          setError(res.error === 'not-configured' ? t('auth.unavailableBody') : res.error);
        } else {
          navigate(target, { replace: true });
        }
      } else {
        const res = await signUp(email, password);
        if (res.error) {
          setError(res.error === 'not-configured' ? t('auth.unavailableBody') : res.error);
        } else if (res.needsConfirm) {
          setNotice(t('auth.confirmEmail'));
        } else {
          navigate('/app', { replace: true });
        }
      }
    } catch {
      setError(t('auth.error.generic'));
    } finally {
      setBusy(null);
    }
  };

  const google = async () => {
    setError(null);
    setNotice(null);
    setBusy('google');
    try {
      const res = await signInWithGoogle();
      if (res.error) {
        setBusy(null);
        setError(
          res.error === 'not-configured'
            ? t('auth.unavailableBody')
            : `${t('auth.googleError')} (${res.error})`,
        );
      }
      // On success the browser goes to Google, then back to /auth/callback.
    } catch {
      setBusy(null);
      setError(t('auth.googleError'));
    }
  };

  const isSignIn = mode === 'signin';

  return (
    <div className="relative grid min-h-screen place-items-center px-4 py-10">
      <div className="app-bg" aria-hidden="true" />
      <div className="relative z-10 w-full max-w-md space-y-4">
        <div className="flex justify-center">
          <Link to="/" className="flex items-center gap-2.5 no-underline">
            <BrandLockup />
          </Link>
        </div>

        <GlassCard className="p-6 sm:p-7">
          <h1 className="text-[22px] font-semibold leading-tight tracking-tight">
            {isSignIn ? t('auth.signinTitle') : t('auth.signupTitle')}
          </h1>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--muted)]">
            {isSignIn ? t('auth.signinSub') : t('auth.signupSub')}
          </p>

          {!configured ? (
            <div className="mt-5 rounded-xl border border-[rgba(245,166,35,0.35)] bg-[rgba(245,166,35,0.08)] p-4">
              <p className="text-[13px] font-semibold">{t('auth.unavailableTitle')}</p>
              <p className="mt-1 text-[12px] text-[var(--muted)]">{t('auth.unavailableBody')}</p>
            </div>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-secondary mt-5 w-full justify-center"
                onClick={google}
                disabled={busy !== null}
              >
                {busy === 'google' ? (
                  t('auth.working')
                ) : (
                  <>
                    <GoogleIcon />
                    {t('auth.continueGoogle')}
                  </>
                )}
              </button>

              <div className="my-4 flex items-center gap-3 text-[11px] uppercase tracking-wider text-[var(--muted)]">
                <span className="h-px flex-1 bg-white/10" aria-hidden="true" />
                {t('auth.or')}
                <span className="h-px flex-1 bg-white/10" aria-hidden="true" />
              </div>

              <form className="space-y-3" onSubmit={submit} noValidate>
                <div>
                  <label className="mb-1 block text-[11.5px] text-[var(--muted)]" htmlFor="auth-email">
                    {t('auth.email')}
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    className="input"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11.5px] text-[var(--muted)]" htmlFor="auth-password">
                    {t('auth.password')}
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    className="input"
                    autoComplete={isSignIn ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={6}
                    required
                  />
                  {!isSignIn ? (
                    <p className="mt-1 text-[11px] text-[var(--muted)]">{t('auth.passwordHint')}</p>
                  ) : null}
                </div>

                {error ? (
                  <p
                    role="alert"
                    className="flex items-start gap-1.5 rounded-xl border border-[rgba(240,82,79,0.3)] bg-[rgba(240,82,79,0.08)] p-3 text-[12px]"
                  >
                    <AlertCircle size={14} strokeWidth={2.2} className="mt-0.5 shrink-0 text-[var(--danger)]" aria-hidden="true" />
                    <span className="break-words">{error}</span>
                  </p>
                ) : null}

                {notice ? (
                  <p
                    role="status"
                    className="flex items-start gap-1.5 rounded-xl border border-[rgba(61,214,140,0.3)] bg-[rgba(61,214,140,0.08)] p-3 text-[12px]"
                  >
                    <CheckCircle2 size={14} strokeWidth={2.2} className="mt-0.5 shrink-0 text-[var(--ok)]" aria-hidden="true" />
                    <span>{notice}</span>
                  </p>
                ) : null}

                <button type="submit" className="btn btn-primary w-full justify-center" disabled={busy !== null}>
                  {busy === 'email'
                    ? t('auth.working')
                    : isSignIn
                      ? t('auth.signIn')
                      : t('auth.createAccount')}
                </button>
              </form>
            </>
          )}

          <p className="mt-5 text-center text-[12px] text-[var(--muted)]">
            {isSignIn ? t('auth.noAccount') : t('auth.hasAccount')}{' '}
            <Link
              to={isSignIn ? '/signup' : '/login'}
              className="font-medium text-[var(--accent-2)] underline-offset-2 hover:underline"
            >
              {isSignIn ? t('auth.signUp') : t('auth.signIn')}
            </Link>
          </p>
        </GlassCard>

        <p className="text-center text-[12px]">
          <Link to="/" className="text-[var(--muted)] underline-offset-2 hover:text-white hover:underline">
            ← {t('auth.backHome')}
          </Link>
        </p>
      </div>
    </div>
  );
}
