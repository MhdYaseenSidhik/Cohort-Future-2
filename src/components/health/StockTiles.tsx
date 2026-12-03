import type { ReactNode } from 'react';
import type { Material, StockHealthFile } from '../../data/types';
import { statusCounts, sumByUom, sumInr } from '../../lib/select';
import { inr, inrFull, num, pct } from '../../lib/format';
import { Sparkline } from '../charts/Sparkline';

function Tile({ label, children, foot, testId }: { label: string; children: ReactNode; foot?: ReactNode; testId?: string }) {
  return (
    <article className="card flex flex-col gap-2 p-4" data-testid={testId}>
      <h3 className="text-sm font-medium text-ink-2">{label}</h3>
      {children}
      {foot && <p className="text-xs text-ink-3">{foot}</p>}
    </article>
  );
}

export function StockTiles({ rows, health, theme }: { rows: Material[]; health: StockHealthFile; theme: string }) {
  const byUom = sumByUom(rows, (r) => r.availableQty);
  const value = sumInr(rows, (r) => r.valueInr);
  const st = statusCounts(rows);
  const short = st.find((s) => s.status === 'CRITICAL_SHORTAGE')!;
  const under = st.find((s) => s.status === 'UNDERSTOCK')!;
  const vc = health.valueClasses;
  const classes: [string, string, typeof vc.slowMoving][] = [
    ['Slow-moving stock', 'slow', vc.slowMoving],
    ['Non-moving stock', 'non', vc.nonMoving],
    ['Obsolete stock', 'obsolete', vc.obsolete],
  ];
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Tile label="Stock on hand (quantity)" testId="tile-qty" foot="One line per unit of measure; units are never added together.">
          <ul className="flex flex-col gap-1">
            {byUom.map((u) => (
              <li key={u.uom} className="flex items-baseline justify-between gap-2">
                <span className="text-2xl font-semibold tabular-nums">{num(u.total)}</span>
                <span className="text-sm text-ink-2">{u.uom} · {u.count} materials</span>
              </li>
            ))}
            {byUom.length === 0 && <li className="text-ink-3">No materials</li>}
          </ul>
        </Tile>
        <Tile label="Stock value (INR)" testId="tile-value" foot={`${rows.length} materials, value as of month end`}>
          <p className="text-3xl font-semibold tabular-nums" title={inrFull(value)}>{inr(value)}</p>
        </Tile>
        <Tile label="Critical shortage" testId="tile-shortage" foot={short.qtyByUom.map((q) => `${num(q.total)} ${q.uom}`).join(' · ') || 'No materials'}>
          <p className="text-3xl font-semibold tabular-nums">{short.count} <span className="text-base font-normal text-ink-2">{short.count === 1 ? 'material' : 'materials'}</span></p>
        </Tile>
        <Tile label="Understock" testId="tile-under" foot={under.qtyByUom.map((q) => `${num(q.total)} ${q.uom}`).join(' · ') || 'No materials'}>
          <p className="text-3xl font-semibold tabular-nums">{under.count} <span className="text-base font-normal text-ink-2">{under.count === 1 ? 'material' : 'materials'}</span></p>
        </Tile>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {classes.map(([label, id, c]) => (
          <Tile key={id} label={label} testId={`tile-${id}`} foot={`Share of inventory value ${pct(c.sharePct)} · ${c.month}`}>
            <div className="flex items-end justify-between gap-2">
              <p className="text-3xl font-semibold tabular-nums" title={inrFull(c.valueInr)}>{inr(c.valueInr)}</p>
              <Sparkline values={c.valueInrTrend.slice(-12).map((t) => t.value)} theme={theme} label={`${label}, last 12 months`} />
            </div>
          </Tile>
        ))}
      </div>
      <p className="rounded-md border border-info/30 bg-info-soft p-3 text-xs text-ink">
        <strong>Data limit:</strong> the source publishes slow-moving, non-moving and obsolete stock as 0 in every month for Plant 1, and every material is classed ACTIVE. These tiles show 0 as published; no split has been inferred. These classes are published as INR values and shares only, so there is no quantity for them, and they are plant-level: not filtered by type, group or criticality.
      </p>
    </div>
  );
}
