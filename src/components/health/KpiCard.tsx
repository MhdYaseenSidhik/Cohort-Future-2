import type { KpiCatalogEntry, KpiLatest, KpiRow } from '../../data/types';
import { change } from '../../lib/select';
import { kpiFull, kpiValue } from '../../lib/format';
import { Delta } from '../ui/Delta';
import { Sparkline } from '../charts/Sparkline';

const UNIT: Record<string, string> = { INR: 'INR', PCT: '%', DAYS: 'days', RATIO: 'ratio', COUNT: 'count', QTY: 'mixed units' };

export function KpiCard({ entry, latest, series, theme }: { entry: KpiCatalogEntry; latest: KpiLatest | undefined; series: Pick<KpiRow, 'month' | 'value'>[]; theme: string }) {
  if (!latest) return null;
  const mom = change(latest.value, latest.previousMonthValue, entry.direction);
  const yoy = change(latest.value, latest.sameMonthLastYearValue, entry.direction);
  return (
    <article className="card flex flex-col gap-2 p-4" data-testid={`kpi-${entry.code}`}>
      <header className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-medium text-ink-2">{entry.label}</h3>
        <span className="rounded-sm bg-surface-3 px-2 text-xs text-ink-2">{UNIT[entry.uom]}</span>
      </header>
      <p className="text-3xl font-semibold tabular-nums" title={kpiFull(latest.value, entry.uom)}>{kpiValue(latest.value, entry.uom)}</p>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col gap-1">
          <Delta ch={mom} label="vs prior month" />
          <Delta ch={yoy} label="vs same month last year" />
        </div>
        <Sparkline values={series.map((s) => s.value)} theme={theme} label={`${entry.label}, monthly trend`} />
      </div>
      <p className="text-xs text-ink-3">{entry.definition}</p>
    </article>
  );
}
