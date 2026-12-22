import type { DiagramConfig, DiagramTone } from './types';

const TONE: Record<DiagramTone, { stroke: string; fill: string; dot: string }> = {
  teal: { stroke: '#2dd4bf', fill: 'rgba(45, 212, 191, 0.10)', dot: '#2dd4bf' },
  purple: { stroke: '#c084fc', fill: 'rgba(192, 132, 252, 0.10)', dot: '#c084fc' },
  blue: { stroke: '#60a5fa', fill: 'rgba(96, 165, 250, 0.10)', dot: '#60a5fa' },
  amber: { stroke: '#fbbf24', fill: 'rgba(251, 191, 36, 0.10)', dot: '#fbbf24' },
  rose: { stroke: '#fb7185', fill: 'rgba(251, 113, 133, 0.10)', dot: '#fb7185' },
};

function wrap(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    if (!line) {
      line = word;
    } else if (`${line} ${word}`.length <= maxChars) {
      line = `${line} ${word}`;
    } else {
      lines.push(line);
      line = word;
      if (lines.length === maxLines) break;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length + 2) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] = `${last.slice(0, Math.max(0, maxChars - 1)).trimEnd()}…`;
  }
  return lines;
}

/** Responsive SVG flow diagram: one box per layer, connected by arrows. */
export function LayerDiagram({ config, label }: { config: DiagramConfig; label: string }) {
  const layers = config.layers.slice(0, 8);
  const width = 960;
  const boxX = 28;
  const boxW = width - 56;
  const boxH = 96;
  const gap = 34;
  const top = 18;
  const height = top * 2 + layers.length * boxH + Math.max(0, layers.length - 1) * gap;

  return (
    <figure className="dx-diagram">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${label}: ${config.title}`} preserveAspectRatio="xMidYMid meet">
        <title>{`${label}: ${config.title}`}</title>
        <defs>
          <marker id={`dx-arrow-${label}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M 0 1 L 9 5 L 0 9 z" fill="rgba(245,238,242,0.55)" />
          </marker>
        </defs>
        {layers.map((layer, i) => {
          const y = top + i * (boxH + gap);
          const tone = TONE[layer.tone] ?? TONE.teal;
          const detailLines = wrap(layer.detail, 112, 2);
          const labelText = layer.label.length > 96 ? `${layer.label.slice(0, 95)}…` : layer.label;
          return (
            <g key={`${layer.id}-${i}`}>
              <rect x={boxX} y={y} width={boxW} height={boxH} rx={16} fill={tone.fill} stroke={tone.stroke} strokeWidth={1.4} />
              <rect x={boxX} y={y} width={6} height={boxH} rx={3} fill={tone.stroke} />
              <circle cx={boxX + 34} cy={y + 28} r={5} fill={tone.dot} />
              <text x={boxX + 50} y={y + 33} fill="#f7f1f5" fontSize={16} fontWeight={700} fontFamily="inherit">
                {labelText}
              </text>
              {detailLines.map((line, li) => (
                <text key={li} x={boxX + 50} y={y + 56 + li * 19} fill="rgba(245,238,242,0.72)" fontSize={13} fontFamily="inherit">
                  {line}
                </text>
              ))}
              {i < layers.length - 1 ? (
                <line
                  x1={width / 2}
                  y1={y + boxH}
                  x2={width / 2}
                  y2={y + boxH + gap - 4}
                  stroke="rgba(245,238,242,0.55)"
                  strokeWidth={2}
                  markerEnd={`url(#dx-arrow-${label})`}
                />
              ) : null}
            </g>
          );
        })}
      </svg>
      <figcaption>
        <strong>{config.title}</strong>
        <span>{config.caption}</span>
      </figcaption>
    </figure>
  );
}
