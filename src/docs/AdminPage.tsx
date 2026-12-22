import { useCallback, useEffect, useMemo, useState, type DragEvent } from 'react';
import { Link } from 'react-router-dom';
import { RichTextEditor } from './RichTextEditor';
import { FEATURE_GROUP_ORDER, FEATURE_STATUS_LABEL, METRIC_OPTIONS } from './features';
import {
  claimCloudAdmin,
  detectBackend,
  getAdminSession,
  getCloudAuthEmail,
  grantCloudAdmin,
  loadAdminSnapshot,
  localBackendHint,
  localHasOwner,
  publishDocs,
  revokeCloudAdmin,
  saveDraft,
  saveSettings,
  setupLocalOwner,
  signInCloud,
  signInLocal,
  signOutAdmin,
  signUpCloud,
} from './persistence';
import { accessLabel, formatDateTime, formatRelative, fromDhakaInput, getAccess, toDhakaInput } from './time';
import type {
  AdminSession,
  AdminSnapshot,
  ChangelogEntry,
  DiagramConfig,
  DiagramTone,
  DocsBackend,
  DocsContent,
  DocsSettings,
  FeatureConfig,
  FeatureStatus,
  TeamMember,
} from './types';
import './docs.css';

type Tab = 'content' | 'team' | 'features' | 'diagrams' | 'changelog' | 'visibility' | 'versions' | 'analytics' | 'admins';

const TABS: { id: Tab; label: string }[] = [
  { id: 'content', label: 'Content' },
  { id: 'team', label: 'Team' },
  { id: 'features', label: 'Features' },
  { id: 'diagrams', label: 'Diagrams' },
  { id: 'changelog', label: 'Changelog' },
  { id: 'visibility', label: 'Visibility' },
  { id: 'versions', label: 'Versions' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'admins', label: 'Admins' },
];

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function errText(err: unknown, fallback = 'Something went wrong.'): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

// ------------------------------------------------------------------ Photo resize
async function resizePhoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file (PNG, JPEG or WebP).');
  if (file.size > 8 * 1024 * 1024) throw new Error('Image is larger than 8 MB. Choose a smaller photo.');
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Could not read the image file.'));
    reader.readAsDataURL(file);
  });
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('This image could not be decoded.'));
    image.src = dataUrl;
  });
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available in this browser.');
  const side = Math.min(img.naturalWidth, img.naturalHeight);
  const sx = (img.naturalWidth - side) / 2;
  const sy = (img.naturalHeight - side) / 2;
  ctx.fillStyle = '#1a1418';
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
  const out = canvas.toDataURL('image/jpeg', 0.82);
  if (out.length > 350_000) {
    return canvas.toDataURL('image/jpeg', 0.68);
  }
  return out;
}

// ------------------------------------------------------------------ Auth panel
interface AuthInfo {
  backend: DocsBackend;
  session: AdminSession | null;
  cloudEmail: string | null;
  hasLocalOwner: boolean;
}

function AdminAuth({ info, onDone }: { info: AuthInfo; onDone: () => void }) {
  const isCloud = info.backend === 'cloud';
  const mode: 'signin' | 'signup' = info.hasLocalOwner || info.cloudEmail ? 'signin' : 'signin';
  const [view, setView] = useState<'signin' | 'signup' | 'setup'>(isCloud ? mode : info.hasLocalOwner ? 'signin' : 'setup');
  const [email, setEmail] = useState('');
  const [secret, setSecret] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      if (!isCloud) {
        if (view === 'setup') {
          if (secret !== confirm) throw new Error('The passcode and confirmation do not match.');
          await setupLocalOwner(email, secret);
        } else {
          await signInLocal(email, secret);
        }
        onDone();
      } else if (view === 'signup') {
        const msg = await signUpCloud(email, secret);
        setMessage(msg);
        setSecret('');
        if (msg.includes('signed in')) onDone();
      } else {
        await signInCloud(email, secret);
        onDone();
      }
    } catch (err) {
      setError(errText(err));
    } finally {
      setBusy(false);
    }
  };

  const claim = async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await claimCloudAdmin();
      onDone();
    } catch (err) {
      setError(errText(err));
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    setBusy(true);
    try {
      await signOutAdmin();
      onDone();
    } finally {
      setBusy(false);
    }
  };

  if (isCloud && info.cloudEmail && !info.session) {
    return (
      <div className="dx-admin-auth">
        <div className="dx-auth-card">
          <h1>This account is not a docs admin</h1>
          <p className="dx-muted">
            You are signed in as <strong>{info.cloudEmail}</strong>, but the account has no admin role yet.
          </p>
          <p className="dx-muted">
            If this is the first admin, claim super admin now. Otherwise ask a super admin to add your email in Admin → Admins.
          </p>
          {error ? <p className="dx-alert dx-alert-error">{error}</p> : null}
          <div className="dx-gate-actions">
            <button type="button" className="dx-btn dx-btn-primary" onClick={claim} disabled={busy}>
              {busy ? 'Working…' : 'Claim super admin'}
            </button>
            <button type="button" className="dx-btn" onClick={signOut} disabled={busy}>
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dx-admin-auth">
      <div className="dx-auth-card">
        <p className="dx-eyebrow">Docs admin</p>
        <h1>{view === 'setup' ? 'Create the local owner account' : view === 'signup' ? 'Create an account' : 'Sign in'}</h1>
        <p className="dx-muted">
          {isCloud
            ? 'Cloud mode: Supabase Auth protects the admin panel. Only accounts listed in docs_admins can enter.'
            : view === 'setup'
              ? 'Browser-local preview mode. The owner passcode is hashed and stored in this browser only.'
              : 'Browser-local preview mode. Sign in with the owner passcode for this browser.'}
        </p>

        {error ? <p className="dx-alert dx-alert-error">{error}</p> : null}
        {message ? <p className="dx-alert">{message}</p> : null}

        <form className="dx-form" onSubmit={submit}>
          <label>
            <span>Email</span>
            <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="owner@example.com" />
          </label>
          <label>
            <span>{isCloud ? 'Password' : 'Passcode'}</span>
            <input
              type="password"
              required
              minLength={view === 'signin' ? undefined : 8}
              autoComplete={view === 'signin' ? 'current-password' : 'new-password'}
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              placeholder={view === 'signin' ? 'Your passcode' : 'At least 8 characters'}
            />
          </label>
          {view === 'setup' ? (
            <label>
              <span>Confirm passcode</span>
              <input type="password" required minLength={8} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Repeat the passcode" />
            </label>
          ) : null}
          <button type="submit" className="dx-btn dx-btn-primary" disabled={busy}>
            {busy ? 'Working…' : view === 'setup' ? 'Create owner' : view === 'signup' ? 'Create account' : 'Sign in'}
          </button>
        </form>

        {isCloud ? (
          <div className="dx-auth-switch">
            {view === 'signin' ? (
              <button type="button" className="dx-link-btn" onClick={() => { setView('signup'); setError(null); setMessage(null); }} disabled={busy}>
                Need an account? Sign up
              </button>
            ) : (
              <button type="button" className="dx-link-btn" onClick={() => { setView('signin'); setError(null); setMessage(null); }} disabled={busy}>
                Already have an account? Sign in
              </button>
            )}
          </div>
        ) : null}

        <p className="dx-auth-note">{isCloud ? 'Cloud mode uses the Supabase docs_* tables and row-level security.' : localBackendHint()}</p>
        <p className="dx-auth-note">
          <Link to="/docs">← Back to docs</Link>
        </p>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ Small fields
function Field({ label, value, onChange, type = 'text', placeholder, hint }: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string; hint?: string }) {
  return (
    <label className="dx-field">
      <span>{label}</span>
      <input type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      {hint ? <em>{hint}</em> : null}
    </label>
  );
}

function Area({ label, value, onChange, rows = 3, hint }: { label: string; value: string; onChange: (v: string) => void; rows?: number; hint?: string }) {
  return (
    <label className="dx-field">
      <span>{label}</span>
      <textarea rows={rows} value={value} onChange={(e) => onChange(e.target.value)} />
      {hint ? <em>{hint}</em> : null}
    </label>
  );
}

// ------------------------------------------------------------------ Main page
export default function AdminPage() {
  const [auth, setAuth] = useState<AuthInfo & { loading: boolean }>({ loading: true, backend: 'local', session: null, cloudEmail: null, hasLocalOwner: false });
  const [snap, setSnap] = useState<AdminSnapshot | null>(null);
  const [draft, setDraft] = useState<DocsContent | null>(null);
  const [settings, setSettings] = useState<DocsSettings | null>(null);
  const [tab, setTab] = useState<Tab>('content');
  const [loadingSnap, setLoadingSnap] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [settingsDirty, setSettingsDirty] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishNote, setPublishNote] = useState('');
  const [openSection, setOpenSection] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [durationHours, setDurationHours] = useState(96);
  const [grantEmail, setGrantEmail] = useState('');
  const [grantRole, setGrantRole] = useState<'admin' | 'super_admin'>('admin');

  useEffect(() => {
    if (notice) {
      const t = window.setTimeout(() => setNotice(null), 3500);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [notice]);

  useEffect(() => {
    if (!dirty) return undefined;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const loadSnapshot = useCallback(async () => {
    setLoadingSnap(true);
    try {
      const s = await loadAdminSnapshot();
      setSnap(s);
      setDraft(clone(s.draft));
      setSettings(clone(s.settings));
      setDirty(false);
      setSettingsDirty(false);
      setError(null);
    } catch (err) {
      setError(errText(err, 'Could not load the admin data.'));
    } finally {
      setLoadingSnap(false);
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    setAuth((a) => ({ ...a, loading: true }));
    try {
      const backend = await detectBackend();
      const session = await getAdminSession();
      const cloudEmail = backend === 'cloud' && !session ? await getCloudAuthEmail() : null;
      const ownerExists = backend === 'local' ? localHasOwner() : false;
      setAuth({ loading: false, backend, session, cloudEmail, hasLocalOwner: ownerExists });
      if (session) {
        await loadSnapshot();
      } else {
        setSnap(null);
        setDraft(null);
        setSettings(null);
      }
    } catch (err) {
      setAuth({ loading: false, backend: 'local', session: null, cloudEmail: null, hasLocalOwner: false });
      setError(errText(err));
    }
  }, [loadSnapshot]);

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  const patchDraft = useCallback((fn: (d: DocsContent) => void) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const next = clone(prev);
      fn(next);
      return next;
    });
    setDirty(true);
  }, []);

  const updateSection = (id: string, patch: Partial<DocsContent['sections'][number]>) => {
    patchDraft((d) => {
      const s = d.sections.find((x) => x.id === id);
      if (s) Object.assign(s, patch);
    });
  };

  const moveSection = (fromId: string, toId: string, direction?: 'up' | 'down') => {
    patchDraft((d) => {
      const from = d.sections.findIndex((s) => s.id === fromId);
      if (from < 0) return;
      let to = toId ? d.sections.findIndex((s) => s.id === toId) : -1;
      if (direction) {
        const part = d.sections[from].part;
        if (direction === 'up') {
          to = from - 1;
          if (to < 0 || d.sections[to].part !== part) return;
        } else {
          to = from + 1;
          if (to >= d.sections.length || d.sections[to].part !== part) return;
        }
      }
      if (to < 0 || to === from) return;
      if (d.sections[from].part !== d.sections[to].part) return;
      const [item] = d.sections.splice(from, 1);
      d.sections.splice(to, 0, item);
    });
  };

  const onDragStart = (e: DragEvent<HTMLSpanElement>, id: string) => {
    setDragId(id);
    e.dataTransfer.effectAllowed = 'move';
    try {
      e.dataTransfer.setData('text/plain', id);
    } catch {
      /* ignore */
    }
  };

  const onDropRow = (e: DragEvent<HTMLElement>, id: string) => {
    e.preventDefault();
    const fromId = dragId;
    if (fromId && fromId !== id) moveSection(fromId, id);
    setDragId(null);
    setDragOverId(null);
  };

  const onSaveDraft = async () => {
    if (!draft) return;
    setBusy('save');
    setError(null);
    try {
      await saveDraft(draft);
      await loadSnapshot();
      setNotice('Draft saved.');
    } catch (err) {
      setError(errText(err));
    } finally {
      setBusy(null);
    }
  };

  const onPublish = async () => {
    if (!draft) return;
    setBusy('publish');
    setError(null);
    try {
      const res = await publishDocs(draft, publishNote);
      setPublishOpen(false);
      setPublishNote('');
      await loadSnapshot();
      setNotice(`Published version ${res.version}. It is live for every reader.`);
      if (settingsDirty && settings) await saveSettings(settings).catch(() => undefined);
    } catch (err) {
      setError(errText(err));
    } finally {
      setBusy(null);
    }
  };

  const applySettings = async (next: DocsSettings, message: string) => {
    setBusy('settings');
    setError(null);
    try {
      const saved = await saveSettings(next);
      setSettings(clone(saved));
      setSettingsDirty(false);
      setSnap((s) => (s ? { ...s, settings: saved } : s));
      setNotice(message);
    } catch (err) {
      setError(errText(err));
    } finally {
      setBusy(null);
    }
  };

  const onSignOut = async () => {
    if (dirty && !window.confirm('You have unsaved changes. Sign out anyway?')) return;
    await signOutAdmin();
    setSnap(null);
    setDraft(null);
    setSettings(null);
    setDirty(false);
    await refreshAuth();
  };

  const remaining = useMemo(() => {
    if (!settings) return '';
    const end = Date.parse(settings.endAt);
    if (!Number.isFinite(end)) return '';
    const diff = end - Date.now();
    if (diff <= 0) return 'The window has ended.';
    const days = Math.floor(diff / 86_400_000);
    const hours = Math.floor((diff % 86_400_000) / 3_600_000);
    const mins = Math.floor((diff % 3_600_000) / 60_000);
    return `${days > 0 ? `${days}d ` : ''}${hours}h ${mins}m left in the window`;
  }, [settings]);

  // ------------------------------------------------------------------ Render states
  if (auth.loading) {
    return (
      <div className="dx">
        <div className="dx-shell dx-center">
          <div className="dx-spinner" aria-hidden="true" />
          <p className="dx-muted">Checking admin session…</p>
        </div>
      </div>
    );
  }

  if (!auth.session) {
    return (
      <div className="dx">
        <AdminAuth info={auth} onDone={() => void refreshAuth()} />
      </div>
    );
  }

  if (!snap || !draft || !settings) {
    return (
      <div className="dx">
        <div className="dx-shell dx-center">
          {loadingSnap ? (
            <>
              <div className="dx-spinner" aria-hidden="true" />
              <p className="dx-muted">Loading admin data…</p>
            </>
          ) : (
            <>
              <p className="dx-alert dx-alert-error">{error ?? 'Admin data is not available.'}</p>
              <div className="dx-gate-actions">
                <button type="button" className="dx-btn dx-btn-primary" onClick={() => void loadSnapshot()}>
                  Try again
                </button>
                <button type="button" className="dx-btn" onClick={() => void onSignOut()}>
                  Sign out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  const access = getAccess(settings);
  const isCloud = auth.backend === 'cloud';
  const deckList = draft.sections.filter((s) => s.part === 'deck');
  const docsList = draft.sections.filter((s) => s.part === 'docs');

  const renderSectionList = (list: DocsContent['sections']) => (
    <ol className="dx-admin-sections">
      {list.map((s, index) => {
        const noHtml = ['team', 'feature-matrix', 'changelog'].includes(s.id);
        const open = openSection === s.id;
        return (
          <li
            key={s.id}
            className={`dx-admin-section ${dragOverId === s.id && dragId && dragId !== s.id ? 'is-drop' : ''} ${open ? 'is-open' : ''}`}
            onDragOver={(e) => {
              if (dragId && dragId !== s.id) {
                e.preventDefault();
                setDragOverId(s.id);
              }
            }}
            onDrop={(e) => onDropRow(e, s.id)}
          >
            <div className="dx-admin-section-row">
              <span
                className="dx-drag"
                draggable
                onDragStart={(e) => onDragStart(e, s.id)}
                onDragEnd={() => { setDragId(null); setDragOverId(null); }}
                title="Drag to reorder"
                aria-label={`Drag ${s.title} to reorder`}
                role="button"
              >
                ⋮⋮
              </span>
              <span className="dx-admin-num">{String(index + 1).padStart(2, '0')}</span>
              <input
                className="dx-inline-input dx-kicker-input"
                aria-label={`Kicker for ${s.title || s.id}`}
                value={s.kicker}
                onChange={(e) => updateSection(s.id, { kicker: e.target.value })}
              />
              <input
                className="dx-inline-input dx-title-input"
                aria-label={`Title for ${s.title || s.id}`}
                value={s.title}
                onChange={(e) => updateSection(s.id, { title: e.target.value })}
              />
              <div className="dx-admin-row-actions">
                <button type="button" className="dx-icon-btn" title="Move up" aria-label="Move up" disabled={index === 0} onClick={() => moveSection(s.id, '', 'up')}>
                  ▲
                </button>
                <button type="button" className="dx-icon-btn" title="Move down" aria-label="Move down" disabled={index === list.length - 1} onClick={() => moveSection(s.id, '', 'down')}>
                  ▼
                </button>
                <button type="button" className="dx-btn dx-btn-sm" onClick={() => setOpenSection(open ? null : s.id)} aria-expanded={open}>
                  {open ? 'Close' : 'Edit'}
                </button>
              </div>
            </div>
            <p className="dx-admin-id">id: {s.id} · #{s.id}</p>
            {open ? (
              <div className="dx-admin-section-body">
                {noHtml ? (
                  <p className="dx-muted">
                    {s.id === 'team'
                      ? 'This section body is built from the Team tab (team name, photos, roles and emails).'
                      : s.id === 'feature-matrix'
                        ? 'This section body is built from the Features tab and live metrics.'
                        : 'This section body is built from the Changelog tab.'}
                  </p>
                ) : (
                  <RichTextEditor
                    label={`${s.kicker} content`}
                    value={s.html}
                    onChange={(html) => updateSection(s.id, { html })}
                    placeholder="Write this section…"
                  />
                )}
              </div>
            ) : null}
          </li>
        );
      })}
    </ol>
  );

  const updateMember = (id: string, patch: Partial<TeamMember>) => patchDraft((d) => {
    const m = d.team.members.find((x) => x.id === id);
    if (m) Object.assign(m, patch);
  });

  const onPhotoFile = async (id: string, file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      const photo = await resizePhoto(file);
      updateMember(id, { photo });
      setNotice('Photo resized to a 512 × 512 square. Save the draft to keep it.');
    } catch (err) {
      setError(errText(err));
    }
  };

  const updateFeature = (id: string, patch: Partial<FeatureConfig>) => patchDraft((d) => {
    const f = d.features.find((x) => x.id === id);
    if (f) Object.assign(f, patch);
  });

  const updateDiagram = (key: 'architecture' | 'dataFlow', fn: (d: DiagramConfig) => void) => patchDraft((d) => fn(d.diagrams[key]));

  const updateChangelog = (id: string, patch: Partial<ChangelogEntry>) => patchDraft((d) => {
    const c = d.changelog.find((x) => x.id === id);
    if (c) Object.assign(c, patch);
  });

  return (
    <div className="dx dx-admin">
      <header className="dx-topbar dx-chrome">
        <Link to="/docs" className="dx-brand">
          <span className="dx-brand-mark" aria-hidden="true">SR</span>
          <span>Docs admin</span>
        </Link>
        <div className="dx-topbar-right">
          <span className={`dx-badge ${isCloud ? 'dx-badge-open' : 'dx-badge-sched'}`}>{isCloud ? 'Cloud · Supabase' : 'Browser-local preview'}</span>
          <Link to="/docs" className="dx-btn dx-btn-ghost dx-btn-sm">
            View docs
          </Link>
          <button type="button" className="dx-btn dx-btn-ghost dx-btn-sm" onClick={() => void onSignOut()}>
            Sign out
          </button>
        </div>
      </header>

      <main className="dx-admin-shell">
        <div className="dx-admin-head">
          <div>
            <p className="dx-eyebrow">Publishing control</p>
            <h1>Documentation admin</h1>
            <p className="dx-muted">
              Signed in as <strong>{auth.session.email}</strong> ({auth.session.role.replace('_', ' ')}) · Public status:{' '}
              <strong>{accessLabel(access.status)}</strong>
              {snap.publishedAt ? ` · Last publish ${formatRelative(snap.publishedAt)} (v${snap.version})` : ' · Not published yet (built-in default is used)'}
            </p>
          </div>
          <div className="dx-admin-actions">
            <span className={`dx-save-state ${dirty || settingsDirty ? 'is-dirty' : ''}`}>{dirty || settingsDirty ? 'Unsaved changes' : 'All changes saved'}</span>
            <button type="button" className="dx-btn" onClick={() => void onSaveDraft()} disabled={busy !== null || !dirty}>
              {busy === 'save' ? 'Saving…' : 'Save draft'}
            </button>
            <button type="button" className="dx-btn dx-btn-primary" onClick={() => setPublishOpen(true)} disabled={busy !== null}>
              Publish
            </button>
          </div>
        </div>

        {error ? (
          <p className="dx-alert dx-alert-error" role="alert">
            {error}
            <button type="button" className="dx-link-btn" onClick={() => setError(null)}>
              Dismiss
            </button>
          </p>
        ) : null}
        {notice ? (
          <p className="dx-alert dx-alert-ok" role="status">
            {notice}
          </p>
        ) : null}

        {publishOpen ? (
          <div className="dx-publish-panel">
            <h3>Publish version {snap.version + 1}</h3>
            <p className="dx-muted">Publishing copies the current editor content to the public page and stores a version record. The visibility mode does not change.</p>
            <div className="dx-publish-row">
              <input
                type="text"
                value={publishNote}
                onChange={(e) => setPublishNote(e.target.value)}
                placeholder="Version note (for example: Updated traction and team)"
                maxLength={160}
                aria-label="Version note"
              />
              <button type="button" className="dx-btn dx-btn-primary" onClick={() => void onPublish()} disabled={busy !== null}>
                {busy === 'publish' ? 'Publishing…' : 'Publish now'}
              </button>
              <button type="button" className="dx-btn" onClick={() => setPublishOpen(false)} disabled={busy !== null}>
                Cancel
              </button>
            </div>
          </div>
        ) : null}

        <nav className="dx-admin-tabs" aria-label="Admin sections">
          {TABS.map((t) => (
            <button key={t.id} type="button" className={tab === t.id ? 'is-active' : ''} aria-current={tab === t.id ? 'page' : undefined} onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </nav>

        {/* ---------------------------------------------------------- Content */}
        {tab === 'content' ? (
          <section className="dx-admin-panel">
            <h2>Page meta</h2>
            <div className="dx-grid-2">
              <Field label="Product name" value={draft.meta.productName} onChange={(v) => patchDraft((d) => { d.meta.productName = v; })} />
              <Field label="Version label" value={draft.meta.version} onChange={(v) => patchDraft((d) => { d.meta.version = v; })} />
              <Field label="Eyebrow" value={draft.meta.eyebrow} onChange={(v) => patchDraft((d) => { d.meta.eyebrow = v; })} />
              <Field label="Location" value={draft.meta.location} onChange={(v) => patchDraft((d) => { d.meta.location = v; })} />
              <Field label="Contact email" type="email" value={draft.meta.contactEmail} onChange={(v) => patchDraft((d) => { d.meta.contactEmail = v; })} />
              <Field label="Deck title" value={draft.meta.deckTitle} onChange={(v) => patchDraft((d) => { d.meta.deckTitle = v; })} />
              <Field label="Docs title" value={draft.meta.docsTitle} onChange={(v) => patchDraft((d) => { d.meta.docsTitle = v; })} />
              <div />
              <div className="dx-span-2">
                <Area label="Headline" rows={2} value={draft.meta.headline} onChange={(v) => patchDraft((d) => { d.meta.headline = v; })} />
              </div>
              <div className="dx-span-2">
                <Area label="Subheadline" rows={3} value={draft.meta.subheadline} onChange={(v) => patchDraft((d) => { d.meta.subheadline = v; })} />
              </div>
              <div className="dx-span-2">
                <Area label="SEO description" rows={2} value={draft.meta.description} onChange={(v) => patchDraft((d) => { d.meta.description = v; })} />
              </div>
            </div>

            <h2>Pitch deck sections ({deckList.length})</h2>
            <p className="dx-muted">Drag the ⋮⋮ handle to reorder. Use the arrow buttons or drag within the same part.</p>
            {renderSectionList(deckList)}

            <h2>Technical docs sections ({docsList.length})</h2>
            {renderSectionList(docsList)}
          </section>
        ) : null}

        {/* ---------------------------------------------------------- Team */}
        {tab === 'team' ? (
          <section className="dx-admin-panel">
            <h2>Team</h2>
            <p className="dx-muted">These profiles appear in pitch deck section 11 and in Team &amp; Contributors. Photos are center-cropped and resized to 512 × 512 before saving.</p>
            <div className="dx-grid-2">
              <Field label="Team name (optional)" value={draft.team.name} onChange={(v) => patchDraft((d) => { d.team.name = v; })} placeholder="Founding team" />
            </div>
            <div className="dx-member-list">
              {draft.team.members.map((m, index) => (
                <div key={m.id} className="dx-member-card">
                  <div className="dx-member-photo">
                    {m.photo ? <img src={m.photo} alt="" /> : <span>{m.name.trim().slice(0, 2).toUpperCase() || '?'}</span>}
                  </div>
                  <div className="dx-member-fields">
                    <div className="dx-grid-2">
                      <Field label="Full name" value={m.name} onChange={(v) => updateMember(m.id, { name: v })} />
                      <Field label="Role" value={m.role} onChange={(v) => updateMember(m.id, { role: v })} placeholder="Founder · Product" />
                      <Field label="Email" type="email" value={m.email} onChange={(v) => updateMember(m.id, { email: v })} />
                      <div className="dx-field">
                        <span>Photo</span>
                        <div className="dx-photo-actions">
                          <label className="dx-btn dx-btn-sm">
                            {m.photo ? 'Replace photo' : 'Upload photo'}
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              className="dx-sr-only"
                              onChange={(e) => {
                                void onPhotoFile(m.id, e.target.files?.[0]);
                                e.currentTarget.value = '';
                              }}
                            />
                          </label>
                          {m.photo ? (
                            <button type="button" className="dx-btn dx-btn-sm" onClick={() => updateMember(m.id, { photo: '' })}>
                              Remove photo
                            </button>
                          ) : null}
                        </div>
                        <em>Leave empty to use a clean initials avatar.</em>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="dx-btn dx-btn-sm dx-btn-danger"
                      onClick={() => patchDraft((d) => { d.team.members = d.team.members.filter((x) => x.id !== m.id); })}
                    >
                      Remove member {index + 1}
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              className="dx-btn"
              onClick={() =>
                patchDraft((d) => {
                  d.team.members.push({ id: uid('member'), name: 'New team member', role: '', email: '', photo: '' });
                })
              }
            >
              + Add team member
            </button>
          </section>
        ) : null}

        {/* ---------------------------------------------------------- Features */}
        {tab === 'features' ? (
          <section className="dx-admin-panel">
            <h2>Feature matrix</h2>
            <p className="dx-muted">Each row appears in the Feature Matrix section with its live metric value read from the current workspace data.</p>
            <div className="dx-feature-list">
              {draft.features.map((f) => (
                <div key={f.id} className="dx-admin-card">
                  <div className="dx-grid-2">
                    <Field label="Feature name" value={f.name} onChange={(v) => updateFeature(f.id, { name: v })} />
                    <Field label="Group" value={f.group} onChange={(v) => updateFeature(f.id, { group: v })} />
                    <label className="dx-field">
                      <span>Status</span>
                      <select value={f.status} onChange={(e) => updateFeature(f.id, { status: e.target.value as FeatureStatus })}>
                        {(Object.keys(FEATURE_STATUS_LABEL) as FeatureStatus[]).map((s) => (
                          <option key={s} value={s}>
                            {FEATURE_STATUS_LABEL[s]}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="dx-field">
                      <span>Live metric</span>
                      <select value={f.metric} onChange={(e) => updateFeature(f.id, { metric: e.target.value })}>
                        {METRIC_OPTIONS.map((m) => (
                          <option key={m.value} value={m.value}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <Field label="Owner" value={f.owner} onChange={(v) => updateFeature(f.id, { owner: v })} />
                    <div />
                    <div className="dx-span-2">
                      <Area label="Description" rows={2} value={f.description} onChange={(v) => updateFeature(f.id, { description: v })} />
                    </div>
                  </div>
                  <button
                    type="button"
                    className="dx-btn dx-btn-sm dx-btn-danger"
                    onClick={() => patchDraft((d) => { d.features = d.features.filter((x) => x.id !== f.id); })}
                  >
                    Remove feature
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              className="dx-btn"
              onClick={() =>
                patchDraft((d) => {
                  d.features.push({ id: uid('feature'), name: 'New feature', description: '', group: FEATURE_GROUP_ORDER[0], status: 'planned', owner: '', metric: '' });
                })
              }
            >
              + Add feature
            </button>
          </section>
        ) : null}

        {/* ---------------------------------------------------------- Diagrams */}
        {tab === 'diagrams' ? (
          <section className="dx-admin-panel">
            <h2>Diagrams</h2>
            <p className="dx-muted">The architecture and data-flow diagrams are drawn as SVG from these ordered layers.</p>
            {(['architecture', 'dataFlow'] as const).map((key) => {
              const dg = draft.diagrams[key];
              return (
                <div key={key} className="dx-admin-card">
                  <h3>{key === 'architecture' ? 'Architecture diagram' : 'Data flow diagram'}</h3>
                  <div className="dx-grid-2">
                    <Field label="Title" value={dg.title} onChange={(v) => updateDiagram(key, (d) => { d.title = v; })} />
                    <Field label="Caption" value={dg.caption} onChange={(v) => updateDiagram(key, (d) => { d.caption = v; })} />
                  </div>
                  <div className="dx-diagram-layers">
                    {dg.layers.map((layer, i) => (
                      <div key={`${layer.id}-${i}`} className="dx-diagram-layer">
                        <span className="dx-admin-num">{String(i + 1).padStart(2, '0')}</span>
                        <div className="dx-grid-2">
                          <Field label="Label" value={layer.label} onChange={(v) => updateDiagram(key, (d) => { d.layers[i].label = v; })} />
                          <label className="dx-field">
                            <span>Colour</span>
                            <select value={layer.tone} onChange={(e) => updateDiagram(key, (d) => { d.layers[i].tone = e.target.value as DiagramTone; })}>
                              {(['teal', 'blue', 'purple', 'amber', 'rose'] as const).map((t) => (
                                <option key={t} value={t}>
                                  {t}
                                </option>
                              ))}
                            </select>
                          </label>
                          <div className="dx-span-2">
                            <Area label="Detail" rows={2} value={layer.detail} onChange={(v) => updateDiagram(key, (d) => { d.layers[i].detail = v; })} />
                          </div>
                        </div>
                        <button type="button" className="dx-btn dx-btn-sm dx-btn-danger" disabled={dg.layers.length <= 1} onClick={() => updateDiagram(key, (d) => { d.layers.splice(i, 1); })}>
                          Remove layer
                        </button>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="dx-btn dx-btn-sm"
                    onClick={() =>
                      updateDiagram(key, (d) => {
                        d.layers.push({ id: uid('layer'), label: `New layer ${d.layers.length + 1}`, detail: '', tone: 'teal' });
                      })
                    }
                  >
                    + Add layer
                  </button>
                </div>
              );
            })}
          </section>
        ) : null}

        {/* ---------------------------------------------------------- Changelog */}
        {tab === 'changelog' ? (
          <section className="dx-admin-panel">
            <h2>Changelog</h2>
            <p className="dx-muted">Newest entry first. Each item is one line.</p>
            {draft.changelog.map((c) => (
              <div key={c.id} className="dx-admin-card">
                <div className="dx-grid-2">
                  <Field label="Version" value={c.version} onChange={(v) => updateChangelog(c.id, { version: v })} placeholder="2.2.0" />
                  <Field label="Date" type="date" value={c.date} onChange={(v) => updateChangelog(c.id, { date: v })} />
                  <div className="dx-span-2">
                    <Field label="Title" value={c.title} onChange={(v) => updateChangelog(c.id, { title: v })} />
                  </div>
                  <div className="dx-span-2">
                    <Area
                      label="Items (one per line)"
                      rows={4}
                      value={c.items.join('\n')}
                      onChange={(v) => updateChangelog(c.id, { items: v.split('\n').map((x) => x.trim()).filter(Boolean) })}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  className="dx-btn dx-btn-sm dx-btn-danger"
                  onClick={() => patchDraft((d) => { d.changelog = d.changelog.filter((x) => x.id !== c.id); })}
                >
                  Remove entry
                </button>
              </div>
            ))}
            <button
              type="button"
              className="dx-btn"
              onClick={() =>
                patchDraft((d) => {
                  d.changelog.unshift({ id: uid('chg'), version: '', date: new Date().toISOString().slice(0, 10), title: 'New release', items: [] });
                })
              }
            >
              + Add changelog entry
            </button>
          </section>
        ) : null}

        {/* ---------------------------------------------------------- Visibility */}
        {tab === 'visibility' ? (
          <section className="dx-admin-panel">
            <h2>Visibility and schedule</h2>
            <p className="dx-muted">
              Current public status: <strong>{accessLabel(access.status)}</strong>. Mode <strong>On</strong> overrides the schedule; <strong>Off</strong> closes access;{' '}
              <strong>Scheduled</strong> opens only inside the window. All times are Asia/Dhaka (UTC+06:00) and apply immediately on save.
            </p>

            <div className="dx-mode-grid">
              <button type="button" className={`dx-mode-card ${settings.mode === 'on' ? 'is-active' : ''}`} onClick={() => void applySettings({ ...settings, mode: 'on' }, 'Public access is ON now.')} disabled={busy !== null}>
                <strong>On · Open now</strong>
                <span>Overrides the schedule and opens the docs instantly.</span>
              </button>
              <button type="button" className={`dx-mode-card ${settings.mode === 'off' ? 'is-active' : ''}`} onClick={() => void applySettings({ ...settings, mode: 'off' }, 'Public access is OFF now.')} disabled={busy !== null}>
                <strong>Off · Closed</strong>
                <span>Closes public access instantly. Admins can still sign in.</span>
              </button>
              <button type="button" className={`dx-mode-card ${settings.mode === 'scheduled' ? 'is-active' : ''}`} onClick={() => void applySettings({ ...settings, mode: 'scheduled' }, 'Scheduled window is active.')} disabled={busy !== null}>
                <strong>Scheduled</strong>
                <span>Open only between the start and end time below.</span>
              </button>
            </div>

            <div className="dx-admin-card">
              <h3>Window (Dhaka time)</h3>
              <div className="dx-grid-2">
                <label className="dx-field">
                  <span>Start</span>
                  <input
                    type="datetime-local"
                    value={toDhakaInput(settings.startAt)}
                    onChange={(e) => {
                      const iso = fromDhakaInput(e.target.value);
                      if (iso) {
                        setSettings({ ...settings, startAt: iso });
                        setSettingsDirty(true);
                      }
                    }}
                  />
                </label>
                <label className="dx-field">
                  <span>End</span>
                  <input
                    type="datetime-local"
                    value={toDhakaInput(settings.endAt)}
                    onChange={(e) => {
                      const iso = fromDhakaInput(e.target.value);
                      if (iso) {
                        setSettings({ ...settings, endAt: iso });
                        setSettingsDirty(true);
                      }
                    }}
                  />
                </label>
              </div>
              <p className="dx-muted">
                {formatDateTime(settings.startAt)} → {formatDateTime(settings.endAt)} · {remaining}
              </p>
              <div className="dx-inline-actions">
                <button type="button" className="dx-btn dx-btn-primary" disabled={busy !== null || !settingsDirty} onClick={() => void applySettings(settings, 'Publishing window saved.')}>
                  {busy === 'settings' ? 'Saving…' : 'Save window'}
                </button>
                <button type="button" className="dx-btn" disabled={busy !== null} onClick={() => { setSettings(clone(snap.settings)); setSettingsDirty(false); }}>
                  Reset edits
                </button>
              </div>
            </div>

            <div className="dx-admin-card">
              <h3>Duration publish</h3>
              <p className="dx-muted">Start now and close automatically after a set duration. This switches the mode to Scheduled.</p>
              <div className="dx-inline-actions">
                <label className="dx-field dx-field-inline">
                  <span>Duration</span>
                  <select value={durationHours} onChange={(e) => setDurationHours(Number(e.target.value))}>
                    <option value={6}>6 hours</option>
                    <option value={24}>24 hours</option>
                    <option value={48}>48 hours</option>
                    <option value={72}>72 hours</option>
                    <option value={96}>4 days (96 hours)</option>
                    <option value={120}>5 days (120 hours)</option>
                    <option value={168}>7 days</option>
                    <option value={336}>14 days</option>
                  </select>
                </label>
                <button
                  type="button"
                  className="dx-btn"
                  disabled={busy !== null}
                  onClick={() => {
                    const now = new Date();
                    const next: DocsSettings = {
                      ...settings,
                      mode: 'scheduled',
                      startAt: now.toISOString(),
                      endAt: new Date(now.getTime() + durationHours * 3_600_000).toISOString(),
                    };
                    setSettings(clone(next));
                    void applySettings(next, `Scheduled to open now and close in ${durationHours} hours.`);
                  }}
                >
                  Publish for this duration
                </button>
              </div>
            </div>

            <p className="dx-muted">
              Last changed by <strong>{settings.updatedBy || '—'}</strong> · {formatDateTime(settings.updatedAt)}
              {snap.settings.updatedAt !== settings.updatedAt && settingsDirty ? ' · You have unsaved window edits.' : ''}
            </p>
          </section>
        ) : null}

        {/* ---------------------------------------------------------- Versions */}
        {tab === 'versions' ? (
          <section className="dx-admin-panel">
            <h2>Version history</h2>
            <p className="dx-muted">Published versions are kept. Restoring copies a version into the editor; publish to make it public.</p>
            {snap.versions.length ? (
              <div className="dx-version-list">
                {snap.versions.map((v) => (
                  <div key={`${v.id ?? v.version}`} className="dx-version-card">
                    <div>
                      <strong>v{v.version}</strong>
                      <span className="dx-muted"> · {formatDateTime(v.publishedAt)} · {v.publishedBy || '—'}</span>
                      <p>{v.note || 'No note'}</p>
                    </div>
                    <button
                      type="button"
                      className="dx-btn dx-btn-sm"
                      onClick={() => {
                        setDraft(clone(v.content));
                        setDirty(true);
                        setTab('content');
                        setNotice(`Version ${v.version} loaded into the editor. Save draft or publish to keep it.`);
                      }}
                    >
                      Restore to editor
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="dx-muted">No versions yet. The first publish creates version 1. Until then the built-in defaults are shown when the docs are open.</p>
            )}
          </section>
        ) : null}

        {/* ---------------------------------------------------------- Analytics */}
        {tab === 'analytics' ? (
          <section className="dx-admin-panel">
            <h2>Analytics</h2>
            <p className="dx-muted">Storage: {snap.analytics.backend === 'cloud' ? 'Supabase docs_analytics' : 'this browser (localStorage)'}. Counts are aggregate; section views use anonymous session ids.</p>
            <div className="dx-stat-grid">
              <div className="dx-stat"><span>Page views</span><strong>{snap.analytics.views}</strong></div>
              <div className="dx-stat"><span>Sessions</span><strong>{snap.analytics.sessions}</strong></div>
              <div className="dx-stat"><span>Exports (MD + PDF)</span><strong>{snap.analytics.exports}</strong></div>
              <div className="dx-stat"><span>Shares</span><strong>{snap.analytics.shares}</strong></div>
            </div>

            <div className="dx-grid-2">
              <div className="dx-admin-card">
                <h3>Last 14 days (page views)</h3>
                <div className="dx-bars" role="img" aria-label="Page views per day for the last 14 days">
                  {snap.analytics.days.map((d) => {
                    const max = Math.max(1, ...snap.analytics.days.map((x) => x.count));
                    return (
                      <div key={d.date} className="dx-bar" title={`${d.date}: ${d.count} views`}>
                        <span style={{ height: `${Math.max(4, (d.count / max) * 100)}%` }} />
                        <em>{d.date.slice(8, 10)}</em>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="dx-admin-card">
                <h3>Most viewed sections</h3>
                {snap.analytics.sections.length ? (
                  <ol className="dx-rank">
                    {snap.analytics.sections.slice(0, 10).map((s) => (
                      <li key={s.id}>
                        <span>{draft.sections.find((x) => x.id === s.id)?.title ?? s.id}</span>
                        <strong>{s.count}</strong>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="dx-muted">Section views will appear here after visitors scroll the public docs.</p>
                )}
              </div>
            </div>

            <div className="dx-admin-card">
              <h3>Recent events</h3>
              <div className="dx-table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Event</th>
                      <th>Section</th>
                      <th>Path</th>
                      <th>Session</th>
                    </tr>
                  </thead>
                  <tbody>
                    {snap.analytics.recent.length ? (
                      snap.analytics.recent.map((e, i) => (
                        <tr key={`${e.createdAt}-${i}`}>
                          <td className="dx-nowrap">{formatDateTime(e.createdAt)}</td>
                          <td>{e.event}</td>
                          <td>{e.sectionId || '—'}</td>
                          <td>{e.path || '—'}</td>
                          <td className="dx-nowrap">{e.sessionId.slice(0, 10)}…</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="dx-muted">No events recorded yet.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        ) : null}

        {/* ---------------------------------------------------------- Admins */}
        {tab === 'admins' ? (
          <section className="dx-admin-panel">
            <h2>Admins</h2>
            {!isCloud ? (
              <>
                <p className="dx-muted">
                  Browser-local preview mode has one owner account stored in this browser. Cloud mode (Supabase docs_* tables) adds real accounts, roles and row-level security.
                </p>
                <div className="dx-version-list">
                  {snap.admins.map((a) => (
                    <div key={a.userId} className="dx-version-card">
                      <div>
                        <strong>{a.email}</strong>
                        <p className="dx-muted">{a.role.replace('_', ' ')}{a.createdAt ? ` · since ${formatDateTime(a.createdAt)}` : ''}</p>
                      </div>
                      <span className="dx-badge dx-badge-sched">{a.role.replace('_', ' ')}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="dx-version-list">
                  {snap.admins.map((a) => (
                    <div key={a.userId} className="dx-version-card">
                      <div>
                        <strong>{a.email}</strong>
                        <p className="dx-muted">
                          {a.role.replace('_', ' ')}
                          {a.createdAt ? ` · since ${formatDateTime(a.createdAt)}` : ''}
                          {a.userId === auth.session?.userId ? ' · you' : ''}
                        </p>
                      </div>
                      <div className="dx-inline-actions">
                        <span className="dx-badge dx-badge-sched">{a.role.replace('_', ' ')}</span>
                        {auth.session?.role === 'super_admin' && a.userId !== auth.session.userId ? (
                          <button
                            type="button"
                            className="dx-btn dx-btn-sm dx-btn-danger"
                            disabled={busy !== null}
                            onClick={async () => {
                              if (!window.confirm(`Remove admin access for ${a.email}?`)) return;
                              setBusy('admins');
                              setError(null);
                              try {
                                await revokeCloudAdmin(a.userId);
                                await loadSnapshot();
                                setNotice(`${a.email} is no longer an admin.`);
                              } catch (err) {
                                setError(errText(err));
                              } finally {
                                setBusy(null);
                              }
                            }}
                          >
                            Revoke
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
                {auth.session?.role === 'super_admin' ? (
                  <div className="dx-admin-card">
                    <h3>Add an admin</h3>
                    <p className="dx-muted">The person must sign in (or sign up) once first, so their account exists.</p>
                    <div className="dx-inline-actions">
                      <label className="dx-field dx-field-inline">
                        <span>Email</span>
                        <input type="email" value={grantEmail} onChange={(e) => setGrantEmail(e.target.value)} placeholder="person@example.com" />
                      </label>
                      <label className="dx-field dx-field-inline">
                        <span>Role</span>
                        <select value={grantRole} onChange={(e) => setGrantRole(e.target.value as 'admin' | 'super_admin')}>
                          <option value="admin">admin</option>
                          <option value="super_admin">super admin</option>
                        </select>
                      </label>
                      <button
                        type="button"
                        className="dx-btn dx-btn-primary"
                        disabled={busy !== null || !grantEmail.trim()}
                        onClick={async () => {
                          setBusy('admins');
                          setError(null);
                          try {
                            await grantCloudAdmin(grantEmail, grantRole);
                            setGrantEmail('');
                            await loadSnapshot();
                            setNotice('Admin access granted.');
                          } catch (err) {
                            setError(errText(err));
                          } finally {
                            setBusy(null);
                          }
                        }}
                      >
                        Grant access
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="dx-muted">Only a super admin can add or remove admins.</p>
                )}
              </>
            )}
          </section>
        ) : null}
      </main>

      {notice ? (
        <div className="dx-toast dx-chrome" role="status" aria-live="polite">
          {notice}
        </div>
      ) : null}
    </div>
  );
}
