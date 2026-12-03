import { useMemo } from 'react';
import { useDataset } from '../data/useDataset';
import { useScope } from '../hooks/useScope';
import { MonthlyTotals } from '../components/consumption/MonthlyTotals';
import { ForecastChart } from '../components/forecast/ForecastChart';
import { ModelCard } from '../components/forecast/ModelCard';
import { PlantTotals, TotalsTable } from '../components/forecast/ForecastTotals';
import { MaterialPicker } from '../components/series/MaterialPicker';
import { PageHeader } from '../components/ui/Panel';
import { Segmented } from '../components/ui/Segmented';
import { PanelSkeleton, TilesSkeleton } from '../components/ui/Skeleton';
import { EmptyState, ErrorState } from '../components/ui/States';
import { dateLabel } from '../lib/format';
import type { Filters } from '../lib/select';
import {
  consumptionSeries, forecastSeries, HORIZON_MONTHS, monthlyTotals, resolveSelection, totalsFor, type HorizonDays,
} from '../lib/series';
import type { Selection } from '../state/useQuery';

const asHorizon = (h: string): HorizonDays => (h === '90' ? 90 : h === '180' ? 180 : 365);

export function ForecastView({ filters, sel, setSel, theme, onClear }: { filters: Filters; sel: Selection; setSel: (p: Record<string, string>) => void; theme: string; onClear: () => void }) {
  const fc = useDataset('forecast');
  const cons = useDataset('consumption_daily');
  const manifest = useDataset('manifest');
  const scope = useScope(filters);
  const mat = resolveSelection(sel.mat, scope.meta);
  const horizon = asHorizon(sel.h);

  const series = useMemo(() => (fc.status === 'ready' && scope.status === 'ready' && mat ? forecastSeries(fc.data, mat, scope.allowed) : null), [fc, scope, mat]);
  const rows = useMemo(() => (fc.status === 'ready' && scope.status === 'ready' ? fc.data.totals.filter((t) => scope.allowed.has(t.materialId)) : []), [fc, scope]);
  const selRows = useMemo(() => (fc.status === 'ready' && scope.status === 'ready' && mat ? totalsFor(fc.data, mat, scope.allowed) : []), [fc, scope, mat]);
  const history = useMemo(() => {
    if (cons.status !== 'ready' || scope.status !== 'ready' || !mat) return null;
    const s = consumptionSeries(cons.data, mat, scope.allowed, 90, scope.meta);
    return s ? { dates: s.dates, values: s.values } : null;
  }, [cons, scope, mat]);
  const months = useMemo(() => (fc.status === 'ready' && series ? monthlyTotals(fc.data.forecastFrom, series.values.slice(0, horizon)) : []), [fc, series, horizon]);

  const err = fc.status === 'error' ? fc : cons.status === 'error' ? cons : null;
  const loading = fc.status === 'loading' || cons.status === 'loading' || scope.status === 'loading';
  const ready = fc.status === 'ready' && !err && !loading;
  const model = manifest.status === 'ready' ? manifest.data.forecast : undefined;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Demand forecast" lead="Expected consumption of each material over the next 3, 6 and 12 months, forecast day by day. The 3, 6 and 12-month figures are the sums of the first 90, 180 and 365 forecast days." />
      {err && <ErrorState title="Forecast data could not be loaded" message={err.message} onRetry={err.retry} />}
      {loading && !err && (<><TilesSkeleton n={3} /><PanelSkeleton h="h-72" /></>)}
      {ready && fc.data.available === false && (
        <EmptyState title="No forecast is available" hint={fc.data.reason ?? 'forecast.json says the forecast is not available. The backtest view still shows how the model did on past data.'} />
      )}
      {ready && fc.data.available && (
        <>
          <div className="card flex flex-wrap items-end gap-4 p-4">
            {scope.meta.length > 0 && <MaterialPicker mats={scope.meta} value={mat} onChange={(v) => setSel({ mat: v })} />}
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-ink-3">Horizon</span>
              <Segmented label="Forecast horizon" options={fc.data.horizons.map((h) => ({ value: String(h.days), label: `${HORIZON_MONTHS[h.days]} months` }))} value={String(horizon)} onChange={(v) => setSel({ h: v })} />
            </div>
            <p className="ml-auto max-w-md text-xs text-ink-3" data-testid="fc-window">
              {`Forecast of future days: ${horizon} days, ${dateLabel(fc.data.forecastFrom)} to ${dateLabel(fc.data.horizons.find((h) => h.days === horizon)?.to ?? fc.data.forecastTo)}. Model run ${fc.data.experimentId}.`}
            </p>
          </div>
          {rows.length === 0 || !series ? (
            <EmptyState title="No forecast matches" hint="No material fits the type, group and criticality filters you set." action={<button type="button" className="btn btn-primary min-h-touch sm:min-h-ctl" onClick={onClear}>Clear filters</button>} />
          ) : (
            <>
              <PlantTotals rows={rows} horizons={fc.data.horizons} horizon={horizon} />
              <ForecastChart file={fc.data} series={series} horizon={horizon} history={history} theme={theme} />
              <div className="rounded-md border border-info/30 bg-info-soft p-3 text-xs text-ink" role="note" data-testid="shutdown-note">
                Planned shutdown days are shaded: {fc.data.plannedShutdownEvents.map((e) => `${e.shutdownId} ${dateLabel(e.start)} to ${dateLabel(e.end)} (${e.days} days)`).join('; ')}. They were given to the model as known-in-advance inputs. Context Flow rated all four of its extra inputs at zero importance, so the dates have no measurable effect on this forecast; see the model card.
              </div>
              <MonthlyTotals months={months} uom={series.uom} theme={theme} colorIndex={1} title="Monthly forecast totals" subtitle={`${series.label} · ${series.uom} per calendar month over the selected ${horizon} days. A month cut by the horizon is shown lighter and marked partial.`} />
              <TotalsTable rows={rows} horizon={horizon} selected={selRows.length === 1 ? selRows[0].materialId : ''} onSelect={(id) => setSel({ mat: id })} />
            </>
          )}
          {model && <ModelCard f={model} />}
        </>
      )}
    </div>
  );
}
