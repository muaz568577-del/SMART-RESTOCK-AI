const ALLOWED_TAGS = new Set([
  'P', 'BR', 'STRONG', 'B', 'EM', 'I', 'U', 'S', 'H3', 'H4', 'UL', 'OL', 'LI',
  'A', 'CODE', 'BLOCKQUOTE', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD', 'DIV', 'SPAN', 'HR',
]);

const DROP_WITH_CONTENT = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE', 'NOSCRIPT', 'SVG', 'MATH', 'FORM', 'INPUT', 'BUTTON', 'TEXTAREA', 'SELECT', 'LINK', 'META']);

const ALLOWED_ATTRS: Record<string, Set<string>> = {
  A: new Set(['href', 'title', 'target', 'rel']),
  TD: new Set(['colspan', 'rowspan']),
  TH: new Set(['colspan', 'rowspan', 'scope']),
};

export function isSafeHref(raw: string): boolean {
  const value = raw.trim();
  if (!value) return false;
  if (value.startsWith('#') || value.startsWith('/')) return true;
  if (/^https?:\/\//i.test(value) || /^mailto:[^\s]+@[^\s]+$/i.test(value)) return true;
  return false;
}

/**
 * Whitelist sanitizer for documentation HTML. It removes scripts, embeds,
 * event handlers and inline styles. Links may only use http(s), mailto, # or /.
 */
export function sanitizeHtml(html: string): string {
  if (!html) return '';
  if (typeof DOMParser === 'undefined') return html.replace(/<[^>]*>/g, '');
  const doc = new DOMParser().parseFromString(`<div id="docs-sanitize-root">${html}</div>`, 'text/html');
  const root = doc.getElementById('docs-sanitize-root');
  if (!root) return '';

  const walk = (parent: ParentNode) => {
    const children = Array.from(parent.childNodes);
    for (const node of children) {
      if (node.nodeType === Node.COMMENT_NODE) {
        node.remove();
        continue;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) continue;
      const el = node as Element;
      const tag = el.tagName.toUpperCase();
      if (DROP_WITH_CONTENT.has(tag)) {
        el.remove();
        continue;
      }
      if (!ALLOWED_TAGS.has(tag)) {
        const fragment = doc.createDocumentFragment();
        while (el.firstChild) fragment.appendChild(el.firstChild);
        el.replaceWith(fragment);
        walk(parent);
        continue;
      }
      const allowed = ALLOWED_ATTRS[tag] ?? new Set<string>();
      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        if (!allowed.has(name)) {
          el.removeAttribute(attr.name);
          continue;
        }
        if (name === 'href' && !isSafeHref(attr.value)) el.removeAttribute(attr.name);
      }
      if (tag === 'A') {
        const href = el.getAttribute('href') ?? '';
        if (/^https?:\/\//i.test(href)) {
          el.setAttribute('target', '_blank');
          el.setAttribute('rel', 'noopener noreferrer');
        } else {
          el.removeAttribute('target');
        }
      }
      walk(el);
    }
  };

  walk(root);
  return root.innerHTML;
}

/** Convert sanitized HTML to readable text for search, Markdown and word counts. */
export function htmlToText(html: string): string {
  if (!html) return '';
  if (typeof DOMParser === 'undefined') return html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim();
}

export function htmlToMarkdown(html: string): string {
  if (!html) return '';
  if (typeof DOMParser === 'undefined') return htmlToText(html);
  const doc = new DOMParser().parseFromString(`<div id="md-root">${sanitizeHtml(html)}</div>`, 'text/html');
  const root = doc.getElementById('md-root');
  if (!root) return '';

  const inline = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return (node.textContent ?? '').replace(/\s+/g, ' ');
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const el = node as Element;
    const inner = Array.from(el.childNodes).map(inline).join('');
    switch (el.tagName.toUpperCase()) {
      case 'STRONG':
      case 'B':
        return `**${inner.trim()}**`;
      case 'EM':
      case 'I':
        return `_${inner.trim()}_`;
      case 'CODE':
        return `\`${inner.trim()}\``;
      case 'BR':
        return '\n';
      case 'A': {
        const href = el.getAttribute('href') ?? '';
        return href ? `[${inner.trim()}](${href})` : inner;
      }
      default:
        return inner;
    }
  };

  const block = (el: Element, depth = 0): string => {
    const tag = el.tagName.toUpperCase();
    const pad = '  '.repeat(depth);
    if (tag === 'H3') return `### ${inline(el).trim()}`;
    if (tag === 'H4') return `#### ${inline(el).trim()}`;
    if (tag === 'P') return inline(el).trim();
    if (tag === 'HR') return '---';
    if (tag === 'BLOCKQUOTE') {
      return inline(el).trim().split('\n').map((line) => `> ${line}`).join('\n');
    }
    if (tag === 'UL' || tag === 'OL') {
      return Array.from(el.children)
        .map((li, i) => `${pad}${tag === 'OL' ? `${i + 1}.` : '-'} ${inline(li).trim()}`)
        .join('\n');
    }
    if (tag === 'TABLE') {
      const rows = Array.from(el.querySelectorAll('tr')).map((tr) =>
        Array.from(tr.children).map((cell) => inline(cell).trim().replace(/\|/g, '\\|')),
      );
      if (!rows.length) return '';
      const head = rows[0];
      const body = rows.slice(1).map((r) => `| ${r.join(' | ')} |`);
      return [`| ${head.join(' | ')} |`, `| ${head.map(() => '---').join(' | ')} |`, ...body].join('\n');
    }
    return Array.from(el.children).map((child) => block(child, depth)).filter(Boolean).join('\n\n');
  };

  return Array.from(root.children)
    .map((child) => block(child))
    .filter(Boolean)
    .join('\n\n');
}
