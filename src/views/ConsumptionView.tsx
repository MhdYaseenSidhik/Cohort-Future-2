import { useMemo } from 'react';
import { useDataset } from '../data/useDataset';
import { useScope } from '../hooks/useScope';
import { ConsumptionChart } from '../components/consumption/ConsumptionChart';
import { MonthlyTotals } from '../components/consumption/MonthlyTotals';
import { MaterialPicker } from '../components/series/MaterialPicker';
import { PageHeader } from '../components/ui/Panel';
import { Segmented } from '../components/ui/Segmented';
import { PanelSkeleton } from '../components/ui/Skeleton';
import { EmptyState, ErrorState } from '../components/ui/States';
import { num } from '../lib/format';
import type { Filters } from '../lib/select';
import { consumptionSeries, monthlyTotals, RANGES, resolveSelection, shutdownSpans } from '../lib/series';
import type { Selection } from '../state/useQuery';

export function ConsumptionView({ filters, sel, setSel, theme, onClear }: { filters: Filters; sel: Selection; setSel: (p: Record<string, string>) => void; theme: string; onClear: () => void }) {
  const cons = useDataset('consumption_daily');
  const cal = useDataset('shutdown_calendar');
  const scope = useScope(filters);
  const mat = resolveSelection(sel.mat, scope.meta);
  const range = RANGES.find((r) => r.value === sel.range) ?? RANGES[1];

  const series = useMemo(
    () => (cons.status === 'ready' && scope.status === 'ready' && mat ? consumptionSeries(cons.data, mat, scope.allowed, range.days, scope.meta) : null),
    [cons, scope, mat, range.days],
  );
  const spans = useMemo(
    () => (cal.status === 'ready' && series ? shutdownSpans(cal.data.shutdowns, series.dates[0], series.dates[series.dates.length - 1]) : []),
    [cal, series],
  );
  const months = useMemo(() => (series ? monthlyTotals(series.dates[0], series.values) : []), [series]);
  const err = cons.status === 'error' ? cons : cal.status === 'error' ? cal : null;
  const loading = cons.status === 'loading' || cal.status === 'loading' || scope.status === 'loading';
  const total = series ? series.values.reduce((s, v) => s + v, 0) : 0;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Daily consumption" lead="Net consumption (issues less returns) of each material, day by day, in the material's own unit. Pick a material, or all materials of one unit; units are never added together." />
      {err && <ErrorState title="Consumption data could not be loaded" message={err.message} onRetry={err.retry} />}
      {loading && !err && <PanelSkeleton h="h-72" />}
      {!loading && !err && (
        <>
          <div className="card flex flex-wrap items-end gap-4 p-4">
            {scope.meta.length > 0 && <MaterialPicker mats={scope.meta} value={mat} onChange={(v) => setSel({ mat: v })} />}
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-ink-3" id="range-l">Date range</span>
              <Segmented label="Date range" options={RANGES.map((r) => ({ value: r.value, label: r.label }))} value={range.value} onChange={(v) => setSel({ range: v })} />
            </div>
            {series && (
              <p className="ml-auto text-sm text-ink-2" data-testid="cons-total">
                Total in range: <strong className="text-ink">{num(total, 0)} {series.uom}</strong>
              </p>
            )}
          </div>
          {!series ? (
            <EmptyState title="No consumption matches" hint="No material fits the type, group and criticality filters you set, so there is no daily consumption to show." action={<button type="button" className="btn btn-primary min-h-touch sm:min-h-ctl" onClick={onClear}>Clear filters</button>} />
          ) : (
            <>
              <ConsumptionChart dates={series.dates} values={series.values} uom={series.uom} spans={spans} label={series.label} theme={theme} />
              <MonthlyTotals months={months} uom={series.uom} theme={theme} title="Monthly consumption totals" subtitle={`${series.label} · ${series.uom} per calendar month. A month cut by the date range is shown lighter and marked partial.`} />
            </>
          )}
        </>
      )}
    </div>
  );
}
