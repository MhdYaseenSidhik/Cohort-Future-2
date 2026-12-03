import { useMemo } from 'react';
import { useDataset } from '../data/useDataset';
import { useScope } from '../hooks/useScope';
import { AccuracyPanel } from '../components/backtest/AccuracyPanel';
import { BacktestChart } from '../components/backtest/BacktestChart';
import { MonthlyTotals } from '../components/consumption/MonthlyTotals';
import { MaterialPicker } from '../components/series/MaterialPicker';
import { Tag } from '../components/series/ChartLegend';
import { PageHeader } from '../components/ui/Panel';
import { PanelSkeleton, TilesSkeleton } from '../components/ui/Skeleton';
import { EmptyState, ErrorState } from '../components/ui/States';
import { backtestStats } from '../lib/backtest';
import { dateLabel } from '../lib/format';
import type { Filters } from '../lib/select';
import { backtestSeries, monthlyTotals, resolveSelection } from '../lib/series';
import type { Selection } from '../state/useQuery';

export function BacktestView({ filters, sel, setSel, theme, onClear }: { filters: Filters; sel: Selection; setSel: (p: Record<string, string>) => void; theme: string; onClear: () => void }) {
  const d = useDataset('forecast_holdout');
  const scope = useScope(filters);
  const mat = resolveSelection(sel.mat, scope.meta);
  const series = useMemo(() => (d.status === 'ready' && scope.status === 'ready' && mat ? backtestSeries(d.data, mat, scope.allowed) : null), [d, scope, mat]);
  const stats = useMemo(() => (d.status === 'ready' && series ? backtestStats(series.mats, d.data.shutdownFlag) : null), [d, series]);
  const actualMonths = useMemo(() => (d.status === 'ready' && series ? monthlyTotals(d.data.holdoutFrom, series.actual) : []), [d, series]);
  const predMonths = useMemo(() => (d.status === 'ready' && series ? monthlyTotals(d.data.holdoutFrom, series.predicted) : []), [d, series]);
  const loading = d.status === 'loading' || scope.status === 'loading';

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Forecast accuracy (backtest)" lead="How the model did on past data. Context Flow held back the last 365 days of every series, predicted them without seeing them, and these are the predictions next to what really happened. It is a backtest and is not a forecast of the future." />
      {d.status === 'error' && <ErrorState title="Backtest data could not be loaded" message={d.message} onRetry={d.retry} />}
      {loading && d.status !== 'error' && (<><TilesSkeleton n={4} /><PanelSkeleton h="h-72" /></>)}
      {d.status === 'ready' && scope.status === 'ready' && (
        <>
          <div className="card flex flex-wrap items-center gap-4 p-4">
            {scope.meta.length > 0 && <MaterialPicker mats={scope.meta} value={mat} onChange={(v) => setSel({ mat: v })} id="bt-mat" />}
            <div className="ml-auto flex flex-wrap items-center gap-2 text-xs text-ink-3">
              <Tag tone="warning">Backtest</Tag>
              <span>{`Held-out days ${dateLabel(d.data.holdoutFrom)} to ${dateLabel(d.data.holdoutTo)} · model run ${d.data.experimentId}`}</span>
            </div>
          </div>
          {!series || !stats ? (
            <EmptyState title="No backtest matches" hint="No material fits the type, group and criticality filters you set." action={<button type="button" className="btn btn-primary min-h-touch sm:min-h-ctl" onClick={onClear}>Clear filters</button>} />
          ) : (
            <>
              <AccuracyPanel s={stats} uom={series.uom} label={series.label} />
              <BacktestChart file={d.data} series={series} theme={theme} />
              <MonthlyTotals months={actualMonths.map((m, i) => ({ ...m, total: m.total, days: m.days, partial: m.partial || predMonths[i] === undefined }))} uom={series.uom} theme={theme} title="Backtest: actual monthly totals (2025)" subtitle={`${series.label} · what really happened, ${series.uom} per month`} />
              <MonthlyTotals months={predMonths} uom={series.uom} theme={theme} colorIndex={3} title="Backtest: predicted monthly totals (2025)" subtitle={`${series.label} · what the model predicted for the same months, ${series.uom} · backtest, not a forecast`} />
            </>
          )}
        </>
      )}
    </div>
  );
}
