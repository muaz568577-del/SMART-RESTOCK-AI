import type { DocsContent, LiveSnapshot } from './types';
import { htmlToMarkdown } from './sanitize';
import { formatDateTime } from './time';

export function downloadText(filename: string, mime: string, text: string) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'docs';
}

/** Build a complete Markdown copy of the published content and the live snapshot. */
export function buildMarkdown(content: DocsContent, live: LiveSnapshot | null): string {
  const meta = content.meta;
  const lines: string[] = [];
  lines.push(`# ${meta.productName} — ${meta.deckTitle} + ${meta.docsTitle}`);
  lines.push('');
  lines.push(`> ${meta.headline}`);
  lines.push('');
  lines.push(meta.subheadline);
  lines.push('');
  lines.push(`- Version: ${meta.version}`);
  lines.push(`- Location: ${meta.location}`);
  lines.push(`- Contact: ${meta.contactEmail}`);
  lines.push(`- Shared link: ${typeof location !== 'undefined' ? location.href : '/docs'}`);
  lines.push(`- Exported: ${formatDateTime(new Date().toISOString())}`);
  lines.push('');

  if (live) {
    lines.push('## Live system snapshot');
    lines.push('');
    lines.push(`Data source: **${live.source === 'live' ? 'Live Supabase' : 'Demo dataset (fallback)'}** · Docs store: **${live.docsBackend === 'cloud' ? 'Supabase cloud' : 'Browser-local preview'}** · Data as of ${live.dataAsOf}`);
    lines.push('');
    lines.push('| Metric | Value |');
    lines.push('| --- | --- |');
    const rows: [string, string][] = [
      ['Products analysed', `${live.products}`],
      ['History', `${live.historyDays} days (${live.historyStart})`],
      ['Stock health', `${live.urgent} urgent · ${live.warn} warn · ${live.ok} ok`],
      ['Products to reorder', `${live.reorderNow}`],
      ['Sales at risk', `৳${Math.round(live.moneyAtRisk).toLocaleString('en-US')}`],
      ['Stuck cash', `৳${Math.round(live.stuckCash).toLocaleString('en-US')}`],
      ['Average WAPE', live.wape === null ? 'n/a' : `${live.wape.toFixed(1)}%`],
      ['Baseline WAPE', live.baselineWape === null ? 'n/a' : `${live.baselineWape.toFixed(1)}%`],
      ['Forecast coverage', `${live.forecastCoverage} SKUs`],
      ['Events tracked', `${live.events} (${live.upcomingEvents} upcoming)`],
      ['Docs sessions', `${live.docsSessions}`],
    ];
    for (const [k, v] of rows) lines.push(`| ${k} | ${v} |`);
    lines.push('');
  }

  lines.push(`## ${meta.deckTitle}`);
  lines.push('');
  for (const section of content.sections.filter((s) => s.part === 'deck')) {
    lines.push(`### ${section.kicker} — ${section.title}`);
    lines.push('');
    if (section.id === 'team') {
      if (content.team.name) lines.push(`**${content.team.name}**`);
      lines.push('');
      for (const m of content.team.members) {
        lines.push(`- **${m.name}** — ${m.role}${m.email ? ` · ${m.email}` : ''}`);
      }
      lines.push('');
    } else if (section.html) {
      lines.push(htmlToMarkdown(section.html));
      lines.push('');
    }
  }

  lines.push(`## ${meta.docsTitle}`);
  lines.push('');
  for (const section of content.sections.filter((s) => s.part === 'docs')) {
    lines.push(`### ${section.kicker} — ${section.title}`);
    lines.push('');
    if (section.id === 'team-contributors') {
      for (const m of content.team.members) {
        lines.push(`- **${m.name}** — ${m.role}${m.email ? ` · ${m.email}` : ''}`);
      }
      lines.push('');
    } else if (section.id === 'feature-matrix') {
      lines.push('| Feature | Group | Status | Live value | Owner |');
      lines.push('| --- | --- | --- | --- | --- |');
      for (const f of content.features) {
        const metric = f.metric && live ? live.metric[f.metric] ?? '' : '';
        lines.push(`| ${f.name} | ${f.group} | ${f.status} | ${metric || '—'} | ${f.owner} |`);
      }
      lines.push('');
      for (const f of content.features) {
        lines.push(`- **${f.name}** (${f.status}) — ${f.description}`);
      }
      lines.push('');
    } else if (section.id === 'architecture' || section.id === 'data-flow') {
      const d = section.id === 'architecture' ? content.diagrams.architecture : content.diagrams.dataFlow;
      lines.push(`**${d.title}**`);
      lines.push('');
      lines.push(d.caption);
      lines.push('');
      d.layers.forEach((l, i) => {
        lines.push(`${i + 1}. **${l.label}** — ${l.detail}`);
      });
      lines.push('');
    } else if (section.id === 'changelog') {
      for (const entry of content.changelog) {
        lines.push(`#### ${entry.version} — ${entry.title} (${entry.date})`);
        lines.push('');
        for (const item of entry.items) lines.push(`- ${item}`);
        lines.push('');
      }
    }
    if (section.html) {
      lines.push(htmlToMarkdown(section.html));
      lines.push('');
    }
  }

  lines.push('---');
  lines.push('');
  lines.push(`Generated from the live ${meta.productName} documentation.`);
  lines.push('');
  return lines.join('\n');
}

export function printDocs() {
  window.print();
}
