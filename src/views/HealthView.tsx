import { useMemo } from 'react';
import { useDataset } from '../data/useDataset';
import { filterMaterials, filterReorder, hasDimensionFilter, type Filters } from '../lib/select';
import { Breakdown } from '../components/health/Breakdown';
import { Drilldown } from '../components/health/Drilldown';
import { KpiCard } from '../components/health/KpiCard';
import { KpiTrend } from '../components/health/KpiTrend';
import { Scorecard } from '../components/health/Scorecard';
import { StockTiles } from '../components/health/StockTiles';
import { PageHeader } from '../components/ui/Panel';
import { PanelSkeleton, TilesSkeleton } from '../components/ui/Skeleton';
import { ErrorState } from '../components/ui/States';
import { kpiSeries } from '../lib/select';

const HEADLINE = ['GROSS_INVENTORY_VALUE_INR', 'DAYS_ON_HAND', 'INVENTORY_TURNOVER', 'CRITICAL_SPARE_AVAILABILITY_PCT', 'STOCKOUT_LINES', 'CONSUMPTION_VALUE_INR', 'ON_ORDER_VALUE_INR', 'PR_COUNT'];

export function HealthView({ filters, plant, theme }: { filters: Filters; plant: string; theme: string }) {
  const mats = useDataset('materials');
  const health = useDataset('stock_health');
  const kpis = useDataset('kpis');
  const reorder = useDataset('reorder');

  const rows = useMemo(() => (mats.status === 'ready' ? filterMaterials(mats.data.rows, filters) : []), [mats, filters]);
  const recs = useMemo(() => (reorder.status === 'ready' ? filterReorder(reorder.data.rows, filters) : []), [reorder, filters]);

  const failed = [mats, health, kpis, reorder].find((d) => d.status === 'error');
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Inventory health" lead="Stock on hand by quantity first and value in INR second, slow, non-moving and obsolete stock, and the inventory KPIs with their monthly trends." />
      {failed && failed.status === 'error' && <ErrorState title="Some data could not be loaded" message={failed.message} onRetry={failed.retry} />}

      {mats.status === 'loading' || health.status === 'loading' ? <TilesSkeleton n={4} /> : mats.status === 'ready' && health.status === 'ready' ? <StockTiles rows={rows} health={health.data} theme={theme} /> : null}

      {kpis.status === 'loading' ? (
        <TilesSkeleton n={4} />
      ) : kpis.status === 'ready' ? (
        <section aria-labelledby="kpi-h" className="flex flex-col gap-4">
          <div>
            <h2 id="kpi-h" className="text-xl font-semibold">Inventory KPIs</h2>
            <p className="mt-1 text-xs text-ink-3">
              Latest month {kpis.data.asOf}, Plant 1. {hasDimensionFilter(filters) ? <strong className="text-warning">KPIs are published per plant only: they are not filtered by the material type, group or criticality you selected.</strong> : 'KPIs are published per plant only, so type, group and criticality filters do not change them.'}
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {HEADLINE.map((code) => {
              const entry = kpis.data.catalog.find((c) => c.code === code);
              if (!entry) return null;
              return <KpiCard key={code} entry={entry} latest={kpis.data.latest.find((l) => l.kpiCode === code && l.plantId === plant)} series={kpiSeries(kpis.data.rows, code, plant, filters).slice(-12)} theme={theme} />;
            })}
          </div>
          <KpiTrend kpis={kpis.data} plant={plant} filters={filters} theme={theme} />
          <Scorecard kpis={kpis.data} plant={plant} filters={filters} theme={theme} />
        </section>
      ) : null}

      {mats.status === 'loading' ? (
        <PanelSkeleton h="h-48" />
      ) : mats.status === 'ready' ? (
        <>
          <Breakdown rows={rows} theme={theme} />
          <Drilldown rows={rows} reorder={recs} />
        </>
      ) : null}
    </div>
  );
}
