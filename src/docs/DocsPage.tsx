import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { createDefaultContent, SECTION_META } from './defaultContent';
import { SectionBody, searchableText } from './DocsView';
import { buildMarkdown, downloadText, printDocs } from './export';
import { formatInt, useLiveSnapshot } from './live';
import { loadPublicDocs, trackEvent } from './persistence';
import { accessLabel, formatDateTime } from './time';
import type { DocSection, DocsContent, PublishedDocs } from './types';
import './docs.css';

const DEFAULT_CONTENT = createDefaultContent();

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  try {
    let el = document.head.querySelector(`meta[${attr}="${key}"]`);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute('content', content);
  } catch {
    /* ignore */
  }
}

function scrollToSection(id: string) {
  const el = document.getElementById(`sec-${id}`);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    try {
      history.replaceState(null, '', `#sec-${id}`);
    } catch {
      /* ignore */
    }
  }
}

export default function DocsPage() {
  const [docs, setDocs] = useState<PublishedDocs | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
  const [activeId, setActiveId] = useState('');
  const [toast, setToast] = useState('');
  const searchRef = useRef<HTMLInputElement | null>(null);
  const viewedRef = useRef(false);
  const seenSections = useRef<Set<string>>(new Set());
  const toastTimer = useRef<number | null>(null);

  const content: DocsContent = docs?.content ?? DEFAULT_CONTENT;
  const { snapshot, loading: liveLoading } = useLiveSnapshot(content);

  const reload = useCallback(() => {
    setLoading(true);
    setError(null);
    loadPublicDocs()
      .then((result) => {
        setDocs(result);
        setLoading(false);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Could not load the documentation.');
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  // Keep the access state fresh while the page stays open.
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') reload();
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [reload]);

  const isOpen = Boolean(docs?.access.isOpen && docs.content);

  // SEO and social metadata.
  useEffect(() => {
    const meta = content.meta;
    document.title = isOpen
      ? `${meta.productName} — ${meta.deckTitle} + ${meta.docsTitle}`
      : `${meta.productName} — Documentation`;
    const description = isOpen ? meta.description : `${meta.productName} documentation is not public right now.`;
    setMeta('name', 'description', description);
    setMeta('property', 'og:title', `${meta.productName} — ${meta.deckTitle}`);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:type', 'website');
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'robots', isOpen ? 'index,follow' : 'noindex,nofollow');
    setMeta('property', 'og:url', typeof location !== 'undefined' ? location.href : '/docs');
  }, [content.meta, isOpen]);

  // One page view per open visit.
  useEffect(() => {
    if (!isOpen || viewedRef.current) return;
    viewedRef.current = true;
    void trackEvent('page_view');
  }, [isOpen]);

  // Scroll to a deep link once content is visible.
  useEffect(() => {
    if (!isOpen) return;
    const hash = window.location.hash;
    if (!hash.startsWith('#sec-')) return;
    const id = hash.slice(5);
    const timer = window.setTimeout(() => scrollToSection(id), 120);
    return () => window.clearTimeout(timer);
  }, [isOpen, docs?.content]);

  // Active section + section view analytics.
  useEffect(() => {
    if (!isOpen || typeof IntersectionObserver === 'undefined') return;
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('article[data-sec]'));
    if (!nodes.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const id = (entry.target as HTMLElement).dataset.sec;
          if (!id) continue;
          setActiveId(id);
          if (!seenSections.current.has(id)) {
            seenSections.current.add(id);
            void trackEvent('section_view', id);
          }
        }
      },
      { rootMargin: '-18% 0px -68% 0px', threshold: 0 },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [isOpen, docs?.content]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    };
  }, []);

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 2600);
  };

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !isOpen) return [];
    const tokens = q.split(/\s+/).filter(Boolean);
    return content.sections
      .map((section) => {
        const haystack = searchableText(section, content);
        const score = tokens.every((t) => haystack.includes(t)) ? tokens.reduce((s, t) => s + (section.title.toLowerCase().includes(t) ? 2 : 1), 0) : 0;
        return { section, score };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
      .map((r) => r.section);
  }, [query, content, isOpen]);

  const pickResult = (section: DocSection) => {
    setSearchOpen(false);
    setQuery('');
    scrollToSection(section.id);
  };

  const onExportMd = () => {
    if (!isOpen) return;
    void trackEvent('export_md');
    downloadText(`smart-restock-docs-v${content.meta.version}.md`, 'text/markdown;charset=utf-8', buildMarkdown(content, snapshot));
    showToast('Markdown file downloaded');
  };

  const onExportPdf = () => {
    if (!isOpen) return;
    void trackEvent('export_pdf');
    printDocs();
  };

  const onShare = async () => {
    if (!isOpen) return;
    const url = window.location.href;
    let copied = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      try {
        const input = document.createElement('input');
        input.value = url;
        document.body.appendChild(input);
        input.select();
        copied = document.execCommand('copy');
        input.remove();
      } catch {
        copied = false;
      }
    }
    void trackEvent('share');
    showToast(copied ? 'Share link copied' : 'Copy the address bar link to share');
  };

  const onSearchKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && results.length) {
      e.preventDefault();
      pickResult(results[0]);
    } else if (e.key === 'Escape') {
      setSearchOpen(false);
      setQuery('');
      searchRef.current?.blur();
    }
  };

  // ------------------------------------------------------------------ States
  if (loading && !docs) {
    return (
      <div className="dx">
        <div className="dx-shell dx-center">
          <div className="dx-spinner" aria-hidden="true" />
          <p className="dx-muted">Loading documentation…</p>
        </div>
      </div>
    );
  }

  if (error || !docs) {
    return (
      <div className="dx">
        <div className="dx-shell dx-center">
          <span className="dx-badge dx-badge-off">Unavailable</span>
          <h1 className="dx-gate-title">The documentation could not load.</h1>
          <p className="dx-muted">{error ?? 'Unknown error.'}</p>
          <div className="dx-gate-actions">
            <button type="button" className="dx-btn dx-btn-primary" onClick={reload}>
              Try again
            </button>
            <Link className="dx-btn" to="/docs/admin">
              Admin panel
            </Link>
            <Link className="dx-btn dx-btn-ghost" to="/">
              Back to home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!docs.access.isOpen) {
    const s = docs.settings;
    const status = docs.access.status;
    return (
      <div className="dx">
        <header className="dx-topbar dx-chrome">
          <Link to="/" className="dx-brand">
            <span className="dx-brand-mark" aria-hidden="true">SR</span>
            <span>{content.meta.productName}</span>
          </Link>
          <Link to="/docs/admin" className="dx-btn dx-btn-ghost dx-btn-sm">
            Admin
          </Link>
        </header>
        <main className="dx-shell dx-center dx-gate">
          <span className={`dx-badge ${status === 'off' ? 'dx-badge-off' : 'dx-badge-sched'}`}>{accessLabel(status)}</span>
          <h1 className="dx-gate-title">The live documentation is not public right now.</h1>
          {status === 'scheduled' ? (
            <p className="dx-gate-text">
              Publishing opens on <strong>{formatDateTime(s.startAt)}</strong> and closes on <strong>{formatDateTime(s.endAt)}</strong>.
            </p>
          ) : status === 'expired' ? (
            <p className="dx-gate-text">
              The publishing window ended on <strong>{formatDateTime(s.endAt)}</strong>. An admin can open it again at any time.
            </p>
          ) : (
            <p className="dx-gate-text">An admin has switched public access OFF. The pitch deck and technical docs are hidden until it is opened again.</p>
          )}
          <div className="dx-gate-meta">
            <span>
              <strong>Current mode:</strong> {s.mode === 'on' ? 'On (override)' : s.mode === 'off' ? 'Off' : 'Scheduled window'}
            </span>
            <span>
              <strong>Schedule:</strong> {formatDateTime(s.startAt)} → {formatDateTime(s.endAt)}
            </span>
            <span>
              <strong>Docs store:</strong> {docs.backend === 'cloud' ? 'Supabase cloud' : 'Browser-local preview mode (this browser only)'}
            </span>
            {docs.backend === 'local' ? (
              <span className="dx-muted">
                Supabase docs tables are not connected, so scheduling works only in this browser. Run <code>supabase/docs_docs.sql</code> to enable cloud mode.
              </span>
            ) : null}
          </div>
          <div className="dx-gate-actions">
            <Link className="dx-btn dx-btn-primary" to="/docs/admin">
              Open admin panel
            </Link>
            <Link className="dx-btn dx-btn-ghost" to="/">
              Back to home
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // ------------------------------------------------------------------ Open view
  const meta = content.meta;
  const deckSections = content.sections.filter((s) => s.part === 'deck');
  const docsSections = content.sections.filter((s) => s.part === 'docs');
  let previousPart = '';

  return (
    <div className="dx">
      <header className="dx-topbar dx-chrome">
        <Link to="/" className="dx-brand">
          <span className="dx-brand-mark" aria-hidden="true">SR</span>
          <span>{meta.productName}</span>
        </Link>
        <div className="dx-topbar-right">
          <span className="dx-topbar-version">v{meta.version}</span>
          <Link to="/docs/admin" className="dx-btn dx-btn-ghost dx-btn-sm">
            Admin
          </Link>
        </div>
      </header>

      <main className="dx-shell">
        <section className="dx-hero">
          <p className="dx-eyebrow">{meta.eyebrow}</p>
          <h1>{meta.headline}</h1>
          <p className="dx-sub">{meta.subheadline}</p>
          <div className="dx-hero-meta">
            <span className="dx-badge dx-badge-open">Public</span>
            <span>
              <strong>Version</strong> {meta.version}
            </span>
            {docs.publishedAt ? (
              <span>
                <strong>Published</strong> {formatDateTime(docs.publishedAt)}
              </span>
            ) : (
              <span>
                <strong>Content</strong> Built-in default
              </span>
            )}
            <span>
              <strong>Location</strong> {meta.location}
            </span>
            <span>
              <strong>Contact</strong> <a href={`mailto:${meta.contactEmail}`}>{meta.contactEmail}</a>
            </span>
          </div>

          <div className="dx-hero-actions dx-chrome">
            <button type="button" className="dx-btn dx-btn-primary" onClick={onShare}>
              Share link
            </button>
            <button type="button" className="dx-btn" onClick={onExportPdf}>
              Export PDF
            </button>
            <button type="button" className="dx-btn" onClick={onExportMd}>
              Export Markdown
            </button>
            <button
              type="button"
              className="dx-btn"
              onClick={() => {
                const next = !tocOpen;
                setTocOpen(next);
                if (next && window.innerWidth <= 960) {
                  window.setTimeout(() => document.getElementById('dx-toc')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
                }
              }}
              aria-expanded={tocOpen}
              aria-controls="dx-toc"
              id="dx-toc-toggle"
            >
              {tocOpen ? 'Hide sections' : 'Sections'}
            </button>
          </div>

          <div className="dx-live-bar">
            <div className="dx-live-card">
              <span className="dx-live-label">
                Live system snapshot
                <span className={`dx-source ${snapshot?.source === 'live' ? 'is-live' : 'is-demo'}`}>
                  {liveLoading || !snapshot ? 'Loading…' : snapshot.source === 'live' ? 'Live Supabase' : 'Demo dataset (labelled fallback)'}
                </span>
              </span>
              <div className="dx-live-grid">
                <div>
                  <strong>{snapshot ? formatInt(snapshot.products) : '—'}</strong>
                  <span>Products analysed</span>
                </div>
                <div>
                  <strong>{snapshot ? `${formatInt(snapshot.historyDays)} d` : '—'}</strong>
                  <span>Sales history</span>
                </div>
                <div>
                  <strong>{snapshot ? formatInt(snapshot.urgent) : '—'}</strong>
                  <span>Urgent restocks</span>
                </div>
                <div>
                  <strong>{snapshot && snapshot.wape !== null ? `${snapshot.wape.toFixed(1)}%` : '—'}</strong>
                  <span>Average WAPE</span>
                </div>
                <div>
                  <strong>{snapshot ? formatInt(snapshot.events) : '—'}</strong>
                  <span>Events tracked</span>
                </div>
                <div>
                  <strong>{snapshot ? formatInt(snapshot.docsSessions) : '—'}</strong>
                  <span>Docs sessions</span>
                </div>
              </div>
              <p className="dx-live-foot">
                {snapshot
                  ? `Data as of ${snapshot.dataAsOf || '—'} · ${snapshot.businessName} · Docs store: ${snapshot.docsBackend === 'cloud' ? 'Supabase cloud' : 'browser-local preview'} · refreshed ${formatDateTime(snapshot.generatedAt)}`
                  : 'Reading the current workspace data…'}
              </p>
            </div>
          </div>
        </section>

        <div className="dx-layout">
          <aside className="dx-sidebar dx-chrome" id="dx-toc" data-open={tocOpen ? 'true' : 'false'} aria-label="Section navigation">
            <div className="dx-search">
              <label htmlFor="dx-search-input" className="dx-sr-only">
                Search documentation
              </label>
              <input
                ref={searchRef}
                id="dx-search-input"
                type="search"
                placeholder="Search sections, features, team…"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSearchOpen(true);
                }}
                onFocus={() => setSearchOpen(true)}
                onKeyDown={onSearchKey}
                autoComplete="off"
              />
              {query ? (
                <button type="button" className="dx-search-clear" aria-label="Clear search" onClick={() => { setQuery(''); setSearchOpen(false); }}>
                  ×
                </button>
              ) : null}
              {searchOpen && query.trim() ? (
                <div className="dx-search-results" role="listbox" aria-label="Search results">
                  {results.length ? (
                    results.map((r) => (
                      <button key={r.id} type="button" role="option" aria-selected="false" onClick={() => pickResult(r)}>
                        <span>{r.kicker}</span>
                        <strong>{r.title}</strong>
                      </button>
                    ))
                  ) : (
                    <p>No section matches “{query.trim()}”.</p>
                  )}
                </div>
              ) : null}
            </div>

            <nav className="dx-toc">
              {SECTION_META.map((part) => {
                const list = part.part === 'deck' ? deckSections : docsSections;
                if (!list.length) return null;
                return (
                  <div key={part.part} className="dx-toc-group">
                    <p className="dx-toc-title">{part.label}</p>
                    <ol>
                      {list.map((s) => (
                        <li key={s.id}>
                          <a
                            href={`#sec-${s.id}`}
                            className={activeId === s.id ? 'is-active' : ''}
                            aria-current={activeId === s.id ? 'location' : undefined}
                            onClick={(e) => {
                              e.preventDefault();
                              setTocOpen(false);
                              scrollToSection(s.id);
                            }}
                          >
                            <span>{s.kicker.split('·')[0].trim()}</span>
                            {s.title}
                          </a>
                        </li>
                      ))}
                    </ol>
                  </div>
                );
              })}
            </nav>
            <Link to="/app" className="dx-side-cta">
              Open the live dashboard →
            </Link>
          </aside>

          <div className="dx-content">
            {content.sections.map((section) => {
              const showPart = section.part !== previousPart;
              previousPart = section.part;
              const partMeta = SECTION_META.find((p) => p.part === section.part);
              return (
                <div key={section.id}>
                  {showPart && partMeta ? (
                    <div className="dx-part-banner">
                      <span>{partMeta.icon}</span>
                      <div>
                        <strong>{partMeta.short}</strong>
                        <p>{partMeta.label}</p>
                      </div>
                    </div>
                  ) : null}
                  <article id={`sec-${section.id}`} data-sec={section.id} className="dx-section">
                    <header className="dx-section-head">
                      <p className="dx-kicker">{section.kicker}</p>
                      <h2>
                        <a href={`#sec-${section.id}`} onClick={(e) => { e.preventDefault(); scrollToSection(section.id); }}>
                          {section.title}
                        </a>
                      </h2>
                    </header>
                    <SectionBody section={section} content={content} live={snapshot} />
                  </article>
                </div>
              );
            })}

            <footer className="dx-footer">
              <p>
                {meta.productName} · v{meta.version} · {meta.location} ·{' '}
                <a href={`mailto:${meta.contactEmail}`}>{meta.contactEmail}</a>
              </p>
              <p className="dx-chrome">
                <Link to="/app">Dashboard</Link> · <Link to="/store">Demo store</Link> ·{' '}
                <Link to="/docs/admin">Admin panel</Link> · <a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Back to top</a>
              </p>
            </footer>
          </div>
        </div>
      </main>

      {toast ? (
        <div className="dx-toast dx-chrome" role="status" aria-live="polite">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
