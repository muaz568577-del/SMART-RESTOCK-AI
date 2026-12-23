import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

// Only the anon key belongs in the browser. The service_role key must never be here.
export const supabase: SupabaseClient | null =
  url && anonKey && !url.includes('your-project')
    ? createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true } })
    : null;

export const supabaseUrl = url && !url.includes('your-project') ? url.replace(/\/$/, '') : undefined;
export const supabaseAnonKey = anonKey;
export const hasSupabase = supabase !== null;
export const FORCE_DEMO = import.meta.env.VITE_DEMO_MODE === 'true';
