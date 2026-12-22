import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { supabaseAnonKey, supabaseUrl } from '../lib/supabase';
import { emptyAnalytics, getDocsSessionId, summarizeEvents } from './analytics';
import { createDefaultContent, normalizeContent } from './defaultContent';
import { createDefaultSettings, getAccess, normalizeSettings } from './time';
import type {
  AdminAccount,
  AdminRole,
  AdminSession,
  AdminSnapshot,
  AnalyticsEvent,
  DocsBackend,
  DocsContent,
  DocsSettings,
  DocsVersion,
  PublishedDocs,
} from './types';

const LOCAL_KEY = 'demandiq.docs.v1';
const LOCAL_SESSION_KEY = 'demandiq.docs.owner.session';
export const CLOUD_AUTH_KEY = 'demandiq.docs.auth';

const PBKDF2_ITERATIONS = 150_000;

// ------------------------------------------------------------------ Clients
let cloudClient: SupabaseClient | null = null;

export function isCloudConfigured(): boolean {
  return Boolean(supabaseUrl && supabaseAnonKey);
}

function cloud(): SupabaseClient | null {
  if (!isCloudConfigured()) return null;
  if (!cloudClient) {
    cloudClient = createClient(supabaseUrl as string, supabaseAnonKey as string, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        storageKey: CLOUD_AUTH_KEY,
      },
    });
  }
  return cloudClient;
}

let backendPromise: Promise<DocsBackend> | null = null;

/**
 * Cloud mode is used only when the Supabase docs tables exist and are readable.
 * Otherwise the module runs in a clearly labelled browser-local preview mode.
 */
export function detectBackend(): Promise<DocsBackend> {
  if (!backendPromise) {
    backendPromise = (async (): Promise<DocsBackend> => {
      const sb = cloud();
      if (!sb) return 'local';
      try {
        const { error } = await sb.from('docs_settings').select('id').eq('id', 'main').limit(1);
        return error ? 'local' : 'cloud';
      } catch {
        return 'local';
      }
    })();
  }
  return backendPromise;
}

export function localBackendHint(): string {
  return 'Browser-local preview mode: data stays in this browser only.';
}

// ------------------------------------------------------------------ Local store
interface LocalOwner {
  email: string;
  salt: string;
  hash: string;
  iterations: number;
  createdAt: string;
}

interface LocalStore {
  owner: LocalOwner | null;
  settings: DocsSettings;
  draft: DocsContent | null;
  draftUpdatedAt: string | null;
  draftUpdatedBy: string | null;
  published: DocsContent | null;
  version: number;
  publishedAt: string | null;
  publishedBy: string | null;
  versions: DocsVersion[];
  analytics: AnalyticsEvent[];
}

function freshLocal(): LocalStore {
  return {
    owner: null,
    settings: createDefaultSettings(),
    draft: null,
    draftUpdatedAt: null,
    draftUpdatedBy: null,
    published: null,
    version: 0,
    publishedAt: null,
    publishedBy: null,
    versions: [],
    analytics: [],
  };
}

function readLocal(): LocalStore {
  const base = freshLocal();
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return base;
    const obj = JSON.parse(raw) as Partial<LocalStore>;
    return {
      owner: obj.owner && typeof obj.owner === 'object' ? (obj.owner as LocalOwner) : null,
      settings: normalizeSettings(obj.settings),
      draft: obj.draft ? normalizeContent(obj.draft) : null,
      draftUpdatedAt: typeof obj.draftUpdatedAt === 'string' ? obj.draftUpdatedAt : null,
      draftUpdatedBy: typeof obj.draftUpdatedBy === 'string' ? obj.draftUpdatedBy : null,
      published: obj.published ? normalizeContent(obj.published) : null,
      version: Number.isFinite(Number(obj.version)) ? Number(obj.version) : 0,
      publishedAt: typeof obj.publishedAt === 'string' ? obj.publishedAt : null,
      publishedBy: typeof obj.publishedBy === 'string' ? obj.publishedBy : null,
      versions: Array.isArray(obj.versions)
        ? obj.versions
            .filter((v) => v && typeof v === 'object')
            .map((v) => ({
              id: (v as DocsVersion).id,
              version: Number((v as DocsVersion).version) || 0,
              content: normalizeContent((v as DocsVersion).content),
              note: typeof (v as DocsVersion).note === 'string' ? (v as DocsVersion).note : '',
              publishedAt: typeof (v as DocsVersion).publishedAt === 'string' ? (v as DocsVersion).publishedAt : new Date().toISOString(),
              publishedBy: typeof (v as DocsVersion).publishedBy === 'string' ? (v as DocsVersion).publishedBy : '',
            }))
        : [],
      analytics: Array.isArray(obj.analytics)
        ? obj.analytics
            .filter((e) => e && typeof e === 'object' && typeof (e as AnalyticsEvent).event === 'string')
            .map((e) => ({
              event: (e as AnalyticsEvent).event,
              sectionId: typeof (e as AnalyticsEvent).sectionId === 'string' ? (e as AnalyticsEvent).sectionId : null,
              path: typeof (e as AnalyticsEvent).path === 'string' ? (e as AnalyticsEvent).path : null,
              sessionId: typeof (e as AnalyticsEvent).sessionId === 'string' ? (e as AnalyticsEvent).sessionId : 'anonymous',
              createdAt: typeof (e as AnalyticsEvent).createdAt === 'string' ? (e as AnalyticsEvent).createdAt : new Date().toISOString(),
            }))
        : [],
    };
  } catch {
    return base;
  }
}

function writeLocal(store: LocalStore) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(store));
  } catch {
    throw new Error('Browser storage is full or blocked. Remove some team photos and try again.');
  }
}

// ------------------------------------------------------------------ Passcode hashing
function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

async function derivePasscode(passcode: string, salt: Uint8Array, iterations: number): Promise<string> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('This browser cannot hash the passcode. Use a modern browser on HTTPS or localhost.');
  }
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(passcode), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, key, 256);
  return bytesToBase64(new Uint8Array(bits));
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// ------------------------------------------------------------------ Local admin auth
export function localHasOwner(): boolean {
  return readLocal().owner !== null;
}

function setLocalSession(email: string) {
  try {
    sessionStorage.setItem(LOCAL_SESSION_KEY, email);
  } catch {
    /* session storage blocked: the session lasts for this page only */
  }
  localSessionEmail = email;
}

let localSessionEmail: string | null = null;

export async function setupLocalOwner(email: string, passcode: string): Promise<AdminSession> {
  const cleanEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw new Error('Enter a valid email address.');
  if (passcode.length < 8) throw new Error('Use a passcode of at least 8 characters.');
  const store = readLocal();
  if (store.owner) throw new Error('An owner already exists. Sign in instead.');
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derivePasscode(passcode, salt, PBKDF2_ITERATIONS);
  store.owner = {
    email: cleanEmail,
    salt: bytesToBase64(salt),
    hash,
    iterations: PBKDF2_ITERATIONS,
    createdAt: new Date().toISOString(),
  };
  store.settings = { ...store.settings, updatedBy: cleanEmail };
  writeLocal(store);
  setLocalSession(cleanEmail);
  return { backend: 'local', email: cleanEmail, role: 'super_admin', userId: 'local-owner' };
}

export async function signInLocal(email: string, passcode: string): Promise<AdminSession> {
  const cleanEmail = email.trim().toLowerCase();
  const store = readLocal();
  if (!store.owner) throw new Error('No owner exists yet. Create the owner account first.');
  if (store.owner.email !== cleanEmail) throw new Error('Email or passcode is not correct.');
  const hash = await derivePasscode(passcode, base64ToBytes(store.owner.salt), store.owner.iterations);
  if (!constantTimeEqual(hash, store.owner.hash)) throw new Error('Email or passcode is not correct.');
  setLocalSession(cleanEmail);
  return { backend: 'local', email: cleanEmail, role: 'super_admin', userId: 'local-owner' };
}

function getLocalSessionEmail(): string | null {
  if (localSessionEmail) return localSessionEmail;
  try {
    const saved = sessionStorage.getItem(LOCAL_SESSION_KEY);
    if (saved) localSessionEmail = saved;
  } catch {
    /* ignore */
  }
  return localSessionEmail;
}

// ------------------------------------------------------------------ Cloud auth
export async function getCloudAuthEmail(): Promise<string | null> {
  const sb = cloud();
  if (!sb) return null;
  try {
    const { data } = await sb.auth.getUser();
    return data.user?.email ?? null;
  } catch {
    return null;
  }
}

export async function signInCloud(email: string, password: string): Promise<void> {
  const sb = cloud();
  if (!sb) throw new Error('Supabase is not configured.');
  const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw new Error(error.message);
}

export async function signUpCloud(email: string, password: string): Promise<string> {
  const sb = cloud();
  if (!sb) throw new Error('Supabase is not configured.');
  if (password.length < 8) throw new Error('Use a password of at least 8 characters.');
  const { data, error } = await sb.auth.signUp({ email: email.trim(), password });
  if (error) throw new Error(error.message);
  if (data.session) return 'Account created and signed in.';
  return 'Account created. Open the confirmation email, then sign in here.';
}

export async function claimCloudAdmin(): Promise<AdminRole> {
  const sb = cloud();
  if (!sb) throw new Error('Supabase is not configured.');
  const { data, error } = await sb.rpc('docs_claim_admin');
  if (error) throw new Error(error.message);
  return (data === 'super_admin' ? 'super_admin' : 'admin') as AdminRole;
}

export async function signOutAdmin(): Promise<void> {
  const backend = await detectBackend();
  if (backend === 'cloud') {
    const sb = cloud();
    if (sb) await sb.auth.signOut();
  } else {
    localSessionEmail = null;
    try {
      sessionStorage.removeItem(LOCAL_SESSION_KEY);
    } catch {
      /* ignore */
    }
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const backend = await detectBackend();
  if (backend === 'local') {
    const store = readLocal();
    const email = getLocalSessionEmail();
    if (!store.owner || !email || store.owner.email !== email) return null;
    return { backend: 'local', email, role: 'super_admin', userId: 'local-owner' };
  }
  const sb = cloud();
  if (!sb) return null;
  try {
    const { data } = await sb.auth.getUser();
    const user = data.user;
    if (!user) return null;
    const { data: role, error } = await sb.rpc('docs_admin_role');
    if (error || (role !== 'admin' && role !== 'super_admin')) return null;
    return { backend: 'cloud', email: user.email ?? 'admin', role: role as AdminRole, userId: user.id };
  } catch {
    return null;
  }
}

// ------------------------------------------------------------------ Public reads
function localPublished(): PublishedDocs {
  const store = readLocal();
  const settings = store.settings;
  const access = getAccess(settings);
  const content = access.isOpen ? (store.published ? normalizeContent(store.published) : createDefaultContent()) : null;
  return {
    backend: 'local',
    settings,
    access,
    content,
    version: store.version,
    publishedAt: store.publishedAt,
    publishedBy: store.publishedBy,
    schemaReady: true,
  };
}

export async function loadPublicDocs(): Promise<PublishedDocs> {
  const backend = await detectBackend();
  if (backend === 'local') return localPublished();
  const sb = cloud();
  if (!sb) return localPublished();
  try {
    const { data, error } = await sb
      .from('docs_settings')
      .select('mode,start_at,end_at,updated_at,updated_by')
      .eq('id', 'main')
      .maybeSingle();
    if (error) throw error;
    const settings = data
      ? normalizeSettings({
          mode: (data as Record<string, unknown>).mode,
          startAt: (data as Record<string, unknown>).start_at,
          endAt: (data as Record<string, unknown>).end_at,
          updatedAt: (data as Record<string, unknown>).updated_at,
          updatedBy: (data as Record<string, unknown>).updated_by,
        })
      : createDefaultSettings();
    const access = getAccess(settings);
    let content: DocsContent | null = null;
    let version = 0;
    let publishedAt: string | null = null;
    let publishedBy: string | null = null;
    if (access.isOpen) {
      const res = await sb
        .from('docs_content')
        .select('published,version,published_at,published_by')
        .eq('id', 'main')
        .maybeSingle();
      if (!res.error && res.data) {
        const row = res.data as Record<string, unknown>;
        version = Number(row.version) || 0;
        publishedAt = typeof row.published_at === 'string' ? row.published_at : null;
        publishedBy = typeof row.published_by === 'string' ? row.published_by : null;
        content = row.published ? normalizeContent(row.published) : createDefaultContent();
      } else {
        content = createDefaultContent();
      }
    }
    return { backend: 'cloud', settings, access, content, version, publishedAt, publishedBy, schemaReady: true };
  } catch (err) {
    console.warn('[docs] cloud read failed, using browser-local mode:', err instanceof Error ? err.message : err);
    backendPromise = Promise.resolve('local');
    return localPublished();
  }
}

export async function getPublicStats(): Promise<{ views: number; sessions: number; exports: number }> {
  const backend = await detectBackend();
  if (backend === 'local') {
    const events = readLocal().analytics;
    return {
      views: events.filter((e) => e.event === 'page_view').length,
      sessions: new Set(events.map((e) => e.sessionId)).size,
      exports: events.filter((e) => e.event === 'export_md' || e.event === 'export_pdf').length,
    };
  }
  const sb = cloud();
  if (!sb) return { views: 0, sessions: 0, exports: 0 };
  try {
    const { data, error } = await sb.rpc('docs_public_stats');
    if (error) return { views: 0, sessions: 0, exports: 0 };
    const rows = Array.isArray(data) ? data : data ? [data] : [];
    const row = (rows[0] ?? {}) as Record<string, unknown>;
    return {
      views: Number(row.view_count) || 0,
      sessions: Number(row.session_count) || 0,
      exports: Number(row.export_count) || 0,
    };
  } catch {
    return { views: 0, sessions: 0, exports: 0 };
  }
}

export async function trackEvent(
  event: AnalyticsEvent['event'],
  sectionId: string | null = null,
  path: string | null = null,
): Promise<void> {
  const record: AnalyticsEvent = {
    event,
    sectionId,
    path: path ?? (typeof location !== 'undefined' ? location.pathname : '/docs'),
    sessionId: getDocsSessionId(),
    createdAt: new Date().toISOString(),
  };
  try {
    const backend = await detectBackend();
    if (backend === 'local') {
      const store = readLocal();
      store.analytics.push(record);
      if (store.analytics.length > 5000) store.analytics = store.analytics.slice(-5000);
      writeLocal(store);
      return;
    }
    const sb = cloud();
    if (!sb) return;
    const { error } = await sb.from('docs_analytics').insert({
      event: record.event,
      section_id: record.sectionId,
      path: record.path,
      session_id: record.sessionId,
    });
    if (error) console.warn('[docs] analytics insert failed:', error.message);
  } catch {
    /* analytics must never block the page */
  }
}

// ------------------------------------------------------------------ Admin snapshot and writes
function requireSession(): Promise<AdminSession> {
  return getAdminSession().then((session) => {
    if (!session) throw new Error('Admin sign-in is required.');
    return session;
  });
}

function localSnapshot(session: AdminSession): AdminSnapshot {
  const store = readLocal();
  const defaultContent = createDefaultContent();
  const draft = store.draft ?? (store.published ? normalizeContent(store.published) : defaultContent);
  const admins: AdminAccount[] = store.owner
    ? [{ userId: 'local-owner', email: store.owner.email, role: 'super_admin', createdAt: store.owner.createdAt }]
    : [];
  return {
    backend: 'local',
    session,
    settings: store.settings,
    draft,
    published: store.published ? normalizeContent(store.published) : null,
    version: store.version,
    publishedAt: store.publishedAt,
    publishedBy: store.publishedBy,
    draftUpdatedAt: store.draftUpdatedAt,
    versions: store.versions.slice().sort((a, b) => b.version - a.version),
    analytics: store.analytics.length ? summarizeEvents(store.analytics, 'local') : emptyAnalytics('local'),
    admins,
  };
}

export async function loadAdminSnapshot(): Promise<AdminSnapshot> {
  const session = await requireSession();
  if (session.backend === 'local') return localSnapshot(session);
  const sb = cloud();
  if (!sb) throw new Error('Supabase is not configured.');
  const [settingsRes, contentRes, versionsRes, analyticsRes, adminsRes] = await Promise.all([
    sb.from('docs_settings').select('mode,start_at,end_at,updated_at,updated_by').eq('id', 'main').maybeSingle(),
    sb
      .from('docs_content')
      .select('draft,published,version,draft_updated_at,draft_updated_by,published_at,published_by')
      .eq('id', 'main')
      .maybeSingle(),
    sb.from('docs_versions').select('id,version,content,note,published_at,published_by').eq('doc_id', 'main').order('version', { ascending: false }).limit(50),
    sb.from('docs_analytics').select('id,event,section_id,path,session_id,created_at').order('created_at', { ascending: false }).limit(5000),
    sb.rpc('docs_list_admins'),
  ]);
  if (settingsRes.error) throw new Error(settingsRes.error.message);
  if (contentRes.error) throw new Error(contentRes.error.message);
  if (versionsRes.error) throw new Error(versionsRes.error.message);
  if (analyticsRes.error) throw new Error(analyticsRes.error.message);
  if (adminsRes.error) throw new Error(adminsRes.error.message);

  const sRow = (settingsRes.data ?? null) as Record<string, unknown> | null;
  const settings = sRow
    ? normalizeSettings({
        mode: sRow.mode,
        startAt: sRow.start_at,
        endAt: sRow.end_at,
        updatedAt: sRow.updated_at,
        updatedBy: sRow.updated_by,
      })
    : createDefaultSettings();
  const cRow = (contentRes.data ?? null) as Record<string, unknown> | null;
  const published = cRow?.published ? normalizeContent(cRow.published) : null;
  const draft = cRow?.draft ? normalizeContent(cRow.draft) : published ?? createDefaultContent();

  const versions: DocsVersion[] = ((versionsRes.data ?? []) as Record<string, unknown>[]).map((r) => ({
    id: r.id as number,
    version: Number(r.version) || 0,
    content: normalizeContent(r.content),
    note: typeof r.note === 'string' ? r.note : '',
    publishedAt: typeof r.published_at === 'string' ? r.published_at : '',
    publishedBy: typeof r.published_by === 'string' ? r.published_by : '',
  }));

  const events: AnalyticsEvent[] = ((analyticsRes.data ?? []) as Record<string, unknown>[]).map((r) => ({
    id: Number(r.id) || undefined,
    event: r.event as AnalyticsEvent['event'],
    sectionId: typeof r.section_id === 'string' ? r.section_id : null,
    path: typeof r.path === 'string' ? r.path : null,
    sessionId: typeof r.session_id === 'string' ? r.session_id : 'anonymous',
    createdAt: typeof r.created_at === 'string' ? r.created_at : '',
  }));

  const admins: AdminAccount[] = ((adminsRes.data ?? []) as Record<string, unknown>[]).map((r) => ({
    userId: String(r.admin_user_id ?? ''),
    email: String(r.admin_email ?? ''),
    role: (r.admin_role === 'super_admin' ? 'super_admin' : 'admin') as AdminRole,
    createdAt: typeof r.admin_created_at === 'string' ? r.admin_created_at : undefined,
  }));

  return {
    backend: 'cloud',
    session,
    settings,
    draft,
    published,
    version: cRow ? Number(cRow.version) || 0 : 0,
    publishedAt: cRow && typeof cRow.published_at === 'string' ? cRow.published_at : null,
    publishedBy: cRow && typeof cRow.published_by === 'string' ? cRow.published_by : null,
    draftUpdatedAt: cRow && typeof cRow.draft_updated_at === 'string' ? cRow.draft_updated_at : null,
    versions,
    analytics: summarizeEvents(events, 'cloud'),
    admins,
  };
}

export async function saveDraft(content: DocsContent): Promise<string> {
  const session = await requireSession();
  const clean = normalizeContent(content);
  const now = new Date().toISOString();
  if (session.backend === 'local') {
    const store = readLocal();
    store.draft = clean;
    store.draftUpdatedAt = now;
    store.draftUpdatedBy = session.email;
    writeLocal(store);
    return now;
  }
  const sb = cloud();
  if (!sb) throw new Error('Supabase is not configured.');
  const { error } = await sb.from('docs_content').upsert({
    id: 'main',
    draft: clean,
    draft_updated_at: now,
    draft_updated_by: session.email,
    updated_at: now,
  });
  if (error) throw new Error(error.message);
  return now;
}

export async function publishDocs(content: DocsContent, note: string): Promise<{ version: number; publishedAt: string }> {
  const session = await requireSession();
  const clean = normalizeContent(content);
  const now = new Date().toISOString();
  if (session.backend === 'local') {
    const store = readLocal();
    const version = store.version + 1;
    store.draft = clean;
    store.draftUpdatedAt = now;
    store.draftUpdatedBy = session.email;
    store.published = clean;
    store.version = version;
    store.publishedAt = now;
    store.publishedBy = session.email;
    store.versions.push({
      id: version,
      version,
      content: clean,
      note: note.trim() || `Version ${version}`,
      publishedAt: now,
      publishedBy: session.email,
    });
    writeLocal(store);
    return { version, publishedAt: now };
  }
  const sb = cloud();
  if (!sb) throw new Error('Supabase is not configured.');
  const current = await sb.from('docs_content').select('version').eq('id', 'main').maybeSingle();
  if (current.error) throw new Error(current.error.message);
  const version = (Number((current.data as Record<string, unknown> | null)?.version) || 0) + 1;
  const { error } = await sb.from('docs_content').upsert({
    id: 'main',
    draft: clean,
    published: clean,
    version,
    draft_updated_at: now,
    draft_updated_by: session.email,
    published_at: now,
    published_by: session.email,
    updated_at: now,
  });
  if (error) throw new Error(error.message);
  const inserted = await sb.from('docs_versions').insert({
    doc_id: 'main',
    version,
    content: clean,
    note: note.trim() || `Version ${version}`,
    published_at: now,
    published_by: session.email,
  });
  if (inserted.error) throw new Error(`Published, but the version record failed: ${inserted.error.message}`);
  return { version, publishedAt: now };
}

export async function saveSettings(settings: DocsSettings): Promise<DocsSettings> {
  const session = await requireSession();
  const clean = normalizeSettings({ ...settings, updatedAt: new Date().toISOString(), updatedBy: session.email });
  if (session.backend === 'local') {
    const store = readLocal();
    store.settings = clean;
    writeLocal(store);
    return clean;
  }
  const sb = cloud();
  if (!sb) throw new Error('Supabase is not configured.');
  const { error } = await sb.from('docs_settings').upsert({
    id: 'main',
    mode: clean.mode,
    start_at: clean.startAt,
    end_at: clean.endAt,
    updated_at: clean.updatedAt,
    updated_by: clean.updatedBy,
  });
  if (error) throw new Error(error.message);
  return clean;
}

export async function grantCloudAdmin(email: string, role: AdminRole): Promise<void> {
  const sb = cloud();
  if (!sb) throw new Error('Supabase is not configured.');
  const { error } = await sb.rpc('docs_grant_admin', { target_email: email.trim(), new_role: role });
  if (error) throw new Error(error.message);
}

export async function revokeCloudAdmin(userId: string): Promise<void> {
  const sb = cloud();
  if (!sb) throw new Error('Supabase is not configured.');
  const { error } = await sb.rpc('docs_revoke_admin', { target_user_id: userId });
  if (error) throw new Error(error.message);
}
