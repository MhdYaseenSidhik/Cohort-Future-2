import { useMemo } from 'react';
import { useDataset } from '../data/useDataset';
import { aggPlan, filterPlan, planByGroup, planByMonth, shutdownSpend, type Filters } from '../lib/select';
import { inr, inrFull, monthLabel } from '../lib/format';
import { PlanChart } from '../components/plan/PlanChart';
import { PlanTiles } from '../components/plan/PlanTiles';
import { GroupTable, MonthTable } from '../components/plan/PlanTables';
import { PageHeader, Panel } from '../components/ui/Panel';
import { PanelSkeleton, TilesSkeleton } from '../components/ui/Skeleton';
import { EmptyState, ErrorState } from '../components/ui/States';

export function PlanView({ filters, theme, onClear }: { filters: Filters; theme: string; onClear: () => void }) {
  const d = useDataset('plan_vs_actual');
  const rows = useMemo(() => (d.status === 'ready' ? filterPlan(d.data, filters) : []), [d, filters]);
  const months = useMemo(() => planByMonth(rows), [rows]);
  const groups = useMemo(() => planByGroup(rows), [rows]);
  const agg = useMemo(() => aggPlan(rows), [rows]);
  const sd = useMemo(() => shutdownSpend(rows), [rows]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Plan versus actual spend" lead="Planned spend against purchase orders and goods received, in INR, by month and material group. This file holds values only, so there is no quantity here." />
      {d.status === 'error' && <ErrorState title="Plan data could not be loaded" message={d.message} onRetry={d.retry} />}
      {d.status === 'loading' && (<><TilesSkeleton n={4} /><PanelSkeleton h="h-72" /></>)}
      {d.status === 'ready' && (
        rows.length === 0 ? (
          <EmptyState title="No plan or spend rows match" hint={`Plan values exist for ${monthLabel(d.data.from)} to ${monthLabel(d.data.to)} only, and the criticality filter does not apply here. Widen the range or clear the filters.`} action={<button type="button" className="btn btn-primary min-h-touch sm:min-h-ctl" onClick={onClear}>Clear filters</button>} />
        ) : (
          <>
            <PlanTiles agg={agg} />
            <PlanChart months={months} theme={theme} />
            <Panel title="Shutdown-driven spend" subtitle="Rows flagged shutdown-driven in the source.">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2" data-testid="shutdown-spend">
                <div>
                  <p className="text-xs font-medium text-ink-3">Unplanned shutdown spend</p>
                  <p className="text-2xl font-semibold tabular-nums" title={inrFull(sd.unplannedInr)}>{inr(sd.unplannedInr)}</p>
                  <p className="mt-1 text-xs text-ink-3">{sd.unplannedRows} of {sd.rows} shutdown-driven rows had no plan but real PO spend. Shown as spend without a plan, not as a 100% overrun.</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-ink-3">Shutdown spend that had a plan</p>
                  <p className="text-2xl font-semibold tabular-nums" title={inrFull(sd.plannedPoInr)}>{inr(sd.plannedPoInr)} <span className="text-sm font-normal text-ink-2">PO vs {inr(sd.plannedPlanInr)} plan</span></p>
                </div>
              </div>
            </Panel>
            <MonthTable rows={months} />
            <GroupTable rows={groups} />
            <p className="text-xs text-ink-3">Variance = plan − actual PO (positive means spent under plan). Plan exists for {monthLabel(d.data.from)} to {monthLabel(d.data.to)} only. The criticality filter does not apply: this file has no criticality.</p>
          </>
        )
      )}
    </div>
  );
}
