import { chartColors } from '../../lib/chartTheme';

/** Tiny SVG trend. Neutral accent colour: the delta next to it carries the good/bad meaning. */
export function Sparkline({ values, theme, label }: { values: number[]; theme: string; label: string }) {
  void theme;
  if (values.length < 2) return <span className="text-xs text-ink-3">No trend</span>;
  const w = 96, h = 28, pad = 2;
  const min = Math.min(...values), max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => `${(pad + (i * (w - 2 * pad)) / (values.length - 1)).toFixed(1)},${(h - pad - ((v - min) / span) * (h - 2 * pad)).toFixed(1)}`);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} className="shrink-0">
      <polyline points={pts.join(' ')} fill="none" stroke={chartColors().series[0]} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
