import { useState } from 'react';
import { LayerDiagram } from './Diagrams';
import { FEATURE_GROUP_ORDER, FEATURE_STATUS_LABEL } from './features';
import { formatInt, formatTaka } from './live';
import { sanitizeHtml } from './sanitize';
import { formatDateShort } from './time';
import type { DocSection, DocsContent, FeatureConfig, LiveSnapshot, TeamMember } from './types';

function safePhoto(src: string): string {
  if (/^data:image\/(png|jpe?g|webp);base64,/i.test(src)) return src;
  if (/^https?:\/\//i.test(src) || src.startsWith('/')) return src;
  return '';
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function TeamCard({ member }: { member: TeamMember }) {
  const [broken, setBroken] = useState(false);
  const photo = safePhoto(member.photo);
  return (
    <li className="dx-team-card">
      <div className="dx-team-photo" aria-hidden="true">
        {photo && !broken ? (
          <img src={photo} alt="" loading="lazy" decoding="async" onError={() => setBroken(true)} />
        ) : (
          <span>{initials(member.name)}</span>
        )}
      </div>
      <div className="dx-team-info">
        <strong>{member.name}</strong>
        {member.role ? <span className="dx-team-role">{member.role}</span> : null}
        {member.email ? (
          <a href={`mailto:${member.email}`} className="dx-team-mail">
            {member.email}
          </a>
        ) : null}
      </div>
    </li>
  );
}

function TeamGrid({ content }: { content: DocsContent }) {
  return (
    <div className="dx-team">
      {content.team.name ? <p className="dx-team-name">{content.team.name}</p> : null}
      {content.team.members.length ? (
        <ul className="dx-team-grid">
          {content.team.members.map((m) => (
            <TeamCard key={m.id} member={m} />
          ))}
        </ul>
      ) : (
        <p className="dx-muted">No team members are listed yet.</p>
      )}
    </div>
  );
}

function featureLiveValue(f: FeatureConfig, live: LiveSnapshot | null): string {
  if (!f.metric) return '—';
  return live?.metric[f.metric] ?? 'Loading…';
}

function FeatureMatrix({ content, live }: { content: DocsContent; live: LiveSnapshot | null }) {
  const [status, setStatus] = useState<'all' | FeatureConfig['status']>('all');
  const groups = Array.from(new Set([...FEATURE_GROUP_ORDER, ...content.features.map((f) => f.group)])).filter((g) =>
    content.features.some((f) => f.group === g && (status === 'all' || f.status === status)),
  );
  const counts = {
    live: content.features.filter((f) => f.status === 'live').length,
    beta: content.features.filter((f) => f.status === 'beta').length,
    upcoming: content.features.filter((f) => f.status === 'upcoming').length,
    planned: content.features.filter((f) => f.status === 'planned').length,
  };
  return (
    <div className="dx-matrix">
      <div className="dx-chips" role="group" aria-label="Filter features by status">
        {(['all', 'live', 'beta', 'upcoming', 'planned'] as const).map((key) => (
          <button
            key={key}
            type="button"
            className={`dx-chip ${status === key ? 'is-active' : ''}`}
            onClick={() => setStatus(key)}
          >
            {key === 'all' ? `All ${content.features.length}` : `${FEATURE_STATUS_LABEL[key]} ${counts[key]}`}
          </button>
        ))}
      </div>
      {groups.length === 0 ? <p className="dx-muted">No features match this filter.</p> : null}
      {groups.map((group) => (
        <div key={group} className="dx-matrix-group">
          <h3>{group}</h3>
          <div className="dx-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Feature</th>
                  <th>Status</th>
                  <th>Live value</th>
                  <th>Owner</th>
                </tr>
              </thead>
              <tbody>
                {content.features
                  .filter((f) => f.group === group && (status === 'all' || f.status === status))
                  .map((f) => (
                    <tr key={f.id}>
                      <td>
                        <strong>{f.name}</strong>
                        <p className="dx-cell-note">{f.description}</p>
                      </td>
                      <td>
                        <span className={`dx-status dx-status-${f.status}`}>{FEATURE_STATUS_LABEL[f.status]}</span>
                      </td>
                      <td className="dx-nowrap">
                        <span className="dx-live-val">{featureLiveValue(f, live)}</span>
                      </td>
                      <td className="dx-nowrap">{f.owner || '—'}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}

function LiveProof({ content, live }: { content: DocsContent; live: LiveSnapshot | null }) {
  if (!live) {
    return (
      <div className="dx-live-strip" aria-busy="true">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="dx-live-cell dx-skeleton" />
        ))}
      </div>
    );
  }
  const items: { label: string; value: string; note: string }[] = [
    { label: 'Products analysed', value: formatInt(live.products), note: `${live.storeType} dataset` },
    { label: 'History depth', value: `${formatInt(live.historyDays)} days`, note: `from ${live.historyStart || '—'}` },
    { label: 'Average WAPE', value: live.wape === null ? 'n/a' : `${live.wape.toFixed(1)}%`, note: live.baselineWape === null ? 'no baseline' : `baseline ${live.baselineWape.toFixed(1)}%` },
    { label: 'Sales at risk', value: formatTaka(live.moneyAtRisk), note: `${formatTaka(live.stuckCash)} stuck cash` },
    { label: 'Events tracked', value: formatInt(live.events), note: `${live.upcomingEvents} upcoming` },
    { label: 'Features live', value: `${live.featuresLive}/${live.featuresTotal}`, note: `v${content.meta.version} · ${live.changelogLatest}` },
  ];
  return (
    <div className="dx-live-strip">
      {items.map((item) => (
        <div key={item.label} className="dx-live-cell">
          <span>{item.label}</span>
          <strong>{item.value}</strong>
          <em>{item.note}</em>
        </div>
      ))}
    </div>
  );
}

function AnalyticsPanel({ live }: { live: LiveSnapshot | null }) {
  const cards = live
    ? [
        { label: 'Docs page views', value: formatInt(live.docsViews) },
        { label: 'Docs sessions', value: formatInt(live.docsSessions) },
        { label: 'Exports (MD + PDF)', value: formatInt(live.docsExports) },
        { label: 'Docs store', value: live.docsBackend === 'cloud' ? 'Supabase cloud' : 'Browser-local' },
        { label: 'Product data source', value: live.source === 'live' ? 'Live Supabase' : 'Demo fallback' },
        { label: 'Data as of', value: live.dataAsOf || '—' },
      ]
    : [];
  return (
    <div className="dx-analytics-panel">
      {live ? (
        <div className="dx-live-strip">
          {cards.map((c) => (
            <div key={c.label} className="dx-live-cell">
              <span>{c.label}</span>
              <strong>{c.value}</strong>
            </div>
          ))}
        </div>
      ) : (
        <p className="dx-muted">Live counters are loading…</p>
      )}
      <p className="dx-cell-note">
        Page views, section views, sessions, exports and shares are stored as aggregate counts only. Admin → Analytics shows the full 14-day view.
      </p>
    </div>
  );
}

function ChangelogList({ content }: { content: DocsContent }) {
  if (!content.changelog.length) return <p className="dx-muted">No changelog entries yet.</p>;
  return (
    <ol className="dx-changelog">
      {content.changelog.map((entry) => (
        <li key={entry.id}>
          <div className="dx-changelog-head">
            <strong>{entry.version ? `v${entry.version}` : 'Release'}</strong>
            <span>{entry.title}</span>
            <time dateTime={entry.date}>{entry.date ? formatDateShort(entry.date) : '—'}</time>
          </div>
          {entry.items.length ? (
            <ul>
              {entry.items.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

/** Renders the body of one section. Generated sections use live data instead of static HTML. */
export function SectionBody({
  section,
  content,
  live,
}: {
  section: DocSection;
  content: DocsContent;
  live: LiveSnapshot | null;
}) {
  const html = sanitizeHtml(section.html);
  switch (section.id) {
    case 'team':
      return <TeamGrid content={content} />;
    case 'team-contributors':
      return (
        <>
          {html ? <div className="dx-prose" dangerouslySetInnerHTML={{ __html: html }} /> : null}
          <TeamGrid content={content} />
        </>
      );
    case 'feature-matrix':
      return <FeatureMatrix content={content} live={live} />;
    case 'architecture':
      return (
        <>
          {html ? <div className="dx-prose" dangerouslySetInnerHTML={{ __html: html }} /> : null}
          <LayerDiagram config={content.diagrams.architecture} label="Architecture diagram" />
        </>
      );
    case 'data-flow':
      return (
        <>
          {html ? <div className="dx-prose" dangerouslySetInnerHTML={{ __html: html }} /> : null}
          <LayerDiagram config={content.diagrams.dataFlow} label="Data flow diagram" />
        </>
      );
    case 'traction':
      return (
        <>
          {html ? <div className="dx-prose" dangerouslySetInnerHTML={{ __html: html }} /> : null}
          <LiveProof content={content} live={live} />
        </>
      );
    case 'analytics':
      return (
        <>
          {html ? <div className="dx-prose" dangerouslySetInnerHTML={{ __html: html }} /> : null}
          <AnalyticsPanel live={live} />
        </>
      );
    case 'changelog':
      return <ChangelogList content={content} />;
    default:
      return html ? <div className="dx-prose" dangerouslySetInnerHTML={{ __html: html }} /> : null;
  }
}

/** Sections whose body is generated from structured data, not the HTML field. */
export const GENERATED_SECTIONS = new Set(['team', 'feature-matrix', 'architecture', 'data-flow', 'traction', 'analytics', 'changelog']);

export function searchableText(section: DocSection, content: DocsContent): string {
  const parts: string[] = [section.kicker, section.title, section.html.replace(/<[^>]*>/g, ' ')];
  if (section.id === 'team' || section.id === 'team-contributors') {
    parts.push(content.team.name, ...content.team.members.flatMap((m) => [m.name, m.role, m.email]));
  }
  if (section.id === 'feature-matrix') {
    parts.push(...content.features.flatMap((f) => [f.name, f.description, f.group, f.status, f.owner]));
  }
  if (section.id === 'architecture' || section.id === 'data-flow') {
    const d = section.id === 'architecture' ? content.diagrams.architecture : content.diagrams.dataFlow;
    parts.push(d.title, d.caption, ...d.layers.flatMap((l) => [l.label, l.detail]));
  }
  if (section.id === 'changelog') {
    parts.push(...content.changelog.flatMap((c) => [c.version, c.title, c.date, ...c.items]));
  }
  return parts.join(' ').toLowerCase();
}
