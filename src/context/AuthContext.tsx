import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
}

export interface AuthResult {
  error?: string;
}

export interface SignUpResult extends AuthResult {
  needsConfirm?: boolean;
}

interface AuthState {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  configured: boolean;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (email: string, password: string) => Promise<SignUpResult>;
  signInWithGoogle: () => Promise<AuthResult>;
  signOut: () => Promise<AuthResult>;
}

const AuthContext = createContext<AuthState | null>(null);

const NOT_CONFIGURED = 'not-configured';

/** Load the profile for this auth user. Create it once if the trigger has not run. */
async function loadProfile(user: User): Promise<Profile | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, avatar_url')
    .eq('id', user.id)
    .maybeSingle();
  if (error) return null;
  if (data) return data as Profile;

  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : null);
  const fallback: Profile = {
    id: user.id,
    email: user.email ?? null,
    full_name: text(meta.full_name) ?? text(meta.name),
    avatar_url: text(meta.avatar_url) ?? text(meta.picture),
  };
  // Primary key is the auth user id, so this can never create a second profile.
  const { error: insertError } = await supabase
    .from('profiles')
    .upsert(fallback, { onConflict: 'id', ignoreDuplicates: true });
  if (insertError) return fallback;
  const { data: again } = await supabase
    .from('profiles')
    .select('id, email, full_name, avatar_url')
    .eq('id', user.id)
    .maybeSingle();
  return (again as Profile | null) ?? fallback;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setLoading(false);
      return undefined;
    }
    let active = true;

    const applySession = (next: Session | null) => {
      setSession(next);
      setLoading(false);
      if (next?.user) {
        void loadProfile(next.user).then((p) => {
          if (active) setProfile(p);
        });
      } else {
        setProfile(null);
      }
    };

    client.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          applySession(null);
          return;
        }
        applySession(data.session ?? null);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    const { data: sub } = client.auth.onAuthStateChange((_event, next) => {
      if (!active) return;
      applySession(next);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    if (!supabase) return { error: NOT_CONFIGURED };
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) return { error: error.message };
    setSession(data.session);
    setLoading(false);
    return {};
  }, []);

  const signUp = useCallback(async (email: string, password: string): Promise<SignUpResult> => {
    if (!supabase) return { error: NOT_CONFIGURED };
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) return { error: error.message };
    if (data.session) {
      setSession(data.session);
      setLoading(false);
      return { needsConfirm: false };
    }
    return { needsConfirm: true };
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<AuthResult> => {
    if (!supabase) return { error: NOT_CONFIGURED };
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        // Works on localhost and on Vercel: the current origin + callback route.
        redirectTo: `${window.location.origin}/auth/callback`,
        queryParams: { prompt: 'select_account' },
      },
    });
    if (error) return { error: error.message };
    return {};
  }, []);

  const signOut = useCallback(async (): Promise<AuthResult> => {
    if (!supabase) return {};
    const { error } = await supabase.auth.signOut();
    if (error) return { error: error.message };
    setSession(null);
    setProfile(null);
    return {};
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      user: session?.user ?? null,
      session,
      profile,
      loading,
      configured: supabase !== null,
      signIn,
      signUp,
      signInWithGoogle,
      signOut,
    }),
    [session, profile, loading, signIn, signUp, signInWithGoogle, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
