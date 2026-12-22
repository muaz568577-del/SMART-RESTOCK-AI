import { useEffect, useRef } from 'react';
import { isSafeHref, sanitizeHtml } from './sanitize';

interface Props {
  value: string;
  onChange: (html: string) => void;
  label: string;
  placeholder?: string;
}

const TOOLS: { cmd: string; arg?: string; title: string; text: string }[] = [
  { cmd: 'bold', title: 'Bold', text: 'B' },
  { cmd: 'italic', title: 'Italic', text: 'I' },
  { cmd: 'underline', title: 'Underline', text: 'U' },
  { cmd: 'formatBlock', arg: '<h3>', title: 'Heading 3', text: 'H3' },
  { cmd: 'formatBlock', arg: '<h4>', title: 'Heading 4', text: 'H4' },
  { cmd: 'formatBlock', arg: '<p>', title: 'Paragraph', text: '¶' },
  { cmd: 'insertUnorderedList', title: 'Bullet list', text: '• List' },
  { cmd: 'insertOrderedList', title: 'Numbered list', text: '1. List' },
  { cmd: 'formatBlock', arg: '<blockquote>', title: 'Quote', text: '❝' },
];

/** Lightweight WYSIWYG editor. All output is sanitized before it is stored. */
export function RichTextEditor({ value, onChange, label, placeholder }: Props) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (document.activeElement !== el && el.innerHTML !== value) {
      el.innerHTML = value;
    }
  }, [value]);

  const emit = () => {
    const el = ref.current;
    if (!el) return;
    onChange(sanitizeHtml(el.innerHTML));
  };

  const run = (cmd: string, arg?: string) => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    try {
      document.execCommand(cmd, false, arg);
    } catch {
      /* command not supported in this browser */
    }
    emit();
  };

  const addLink = () => {
    const el = ref.current;
    if (!el) return;
    const raw = window.prompt('Link URL (https://, mailto:, /path or #anchor)', 'https://');
    if (!raw) return;
    const url = raw.trim();
    if (!isSafeHref(url)) {
      window.alert('Use a safe link: https://, mailto:, /path or #anchor.');
      return;
    }
    el.focus();
    const selection = window.getSelection();
    if (selection && selection.isCollapsed) {
      document.execCommand('insertHTML', false, `<a href="${url.replace(/"/g, '&quot;')}">${url}</a>`);
    } else {
      document.execCommand('createLink', false, url);
    }
    emit();
  };

  const onPaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text/plain');
    try {
      document.execCommand('insertText', false, text);
    } catch {
      /* ignore */
    }
    emit();
  };

  return (
    <div className="dx-rte">
      <div className="dx-rte-toolbar" role="toolbar" aria-label={`${label} formatting`}>
        {TOOLS.map((tool) => (
          <button
            key={`${tool.cmd}-${tool.arg ?? ''}`}
            type="button"
            title={tool.title}
            aria-label={tool.title}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => run(tool.cmd, tool.arg)}
          >
            {tool.text}
          </button>
        ))}
        <button type="button" title="Add link" aria-label="Add link" onMouseDown={(e) => e.preventDefault()} onClick={addLink}>
          Link
        </button>
        <button type="button" title="Inline code" aria-label="Inline code" onMouseDown={(e) => e.preventDefault()} onClick={() => run('formatBlock', '<pre>')}>
          Code
        </button>
        <button type="button" title="Horizontal rule" aria-label="Horizontal rule" onMouseDown={(e) => e.preventDefault()} onClick={() => run('insertHorizontalRule')}>
          ―
        </button>
        <button type="button" title="Undo" aria-label="Undo" onMouseDown={(e) => e.preventDefault()} onClick={() => run('undo')}>
          Undo
        </button>
        <button type="button" title="Redo" aria-label="Redo" onMouseDown={(e) => e.preventDefault()} onClick={() => run('redo')}>
          Redo
        </button>
        <button type="button" title="Clear formatting" aria-label="Clear formatting" onMouseDown={(e) => e.preventDefault()} onClick={() => run('removeFormat')}>
          Clear
        </button>
      </div>
      <div
        ref={ref}
        className="dx-rte-area dx-prose"
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label={label}
        data-placeholder={placeholder ?? 'Write the section content…'}
        onInput={emit}
        onBlur={(e) => {
          const clean = sanitizeHtml(e.currentTarget.innerHTML);
          if (clean !== e.currentTarget.innerHTML) e.currentTarget.innerHTML = clean;
          onChange(clean);
        }}
        onPaste={onPaste}
      />
    </div>
  );
}
