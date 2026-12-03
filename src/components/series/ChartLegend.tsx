import type { ReactNode } from 'react';

/** Plain-language key under a chart: what each line, band and shaded area means. */
export function ChartKey({ items }: { items: { swatch: string; /* a token, e.g. var(--s-1) */ label: ReactNode }[] }) {
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2" aria-label="Chart key">
      {items.map((i, n) => (
        <li key={n} className="flex items-center gap-2">
          <span className="inline-block h-3 w-4 rounded-sm border border-line/[0.12]" style={{ background: i.swatch }} aria-hidden="true" />
          {i.label}
        </li>
      ))}
    </ul>
  );
}

export function Tag({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warning' }) {
  return (
    <span className={`inline-flex items-center rounded-sm px-2 text-xs font-semibold uppercase ${tone === 'warning' ? 'bg-warning-soft text-warning' : 'bg-info-soft text-info'}`}>{children}</span>
  );
}
