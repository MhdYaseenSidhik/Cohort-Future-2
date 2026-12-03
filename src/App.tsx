import { useMemo } from 'react';
import { Banner } from './components/shell/Banner';
import { FilterBar } from './components/shell/FilterBar';
import { Shell } from './components/shell/Shell';
import { PanelSkeleton } from './components/ui/Skeleton';
import { ErrorState } from './components/ui/States';
import { useDataset } from './data/useDataset';
import { EXPECTED_SCHEMA_VERSION } from './data/types';
import { useQuery } from './state/useQuery';
import { useTheme } from './state/useTheme';
import { BacktestView } from './views/BacktestView';
import { ConsumptionView } from './views/ConsumptionView';
import { ForecastView } from './views/ForecastView';
import { HealthView } from './views/HealthView';
import { PlanView } from './views/PlanView';
import { ReorderView } from './views/ReorderView';

const CLEAR = { type: '', group: '', crit: '', from: '', to: '' };

export default function App() {
  const { view, filters, sel, update } = useQuery();
  const { theme, toggle } = useTheme();
  const manifest = useDataset('manifest');
  const mats = useDataset('materials');
  const plan = useDataset('plan_vs_actual');

  const types = manifest.status === 'ready' ? manifest.data.materialTypes : [];
  const groups = useMemo(() => (mats.status === 'ready' ? [...new Set(mats.data.rows.map((r) => r.materialGroup))].sort() : []), [mats]);
  const months = useMemo(() => (plan.status === 'ready' ? plan.data.monthly.map((m) => m.month) : []), [plan]);

  const asOf = manifest.status === 'ready' ? manifest.data.asOf : undefined;
  const mismatch = manifest.status === 'ready' && String(manifest.data.schemaVersion) !== EXPECTED_SCHEMA_VERSION;
  const plant = manifest.status === 'ready' ? manifest.data.plantId : 'HZL_DEMO_01';

  return (
    <Shell view={view} onSelect={(v) => update({ view: v })} theme={theme} onToggleTheme={toggle} asOf={asOf}>
      {manifest.status === 'loading' && <PanelSkeleton h="h-64" />}
      {manifest.status === 'error' && <ErrorState title="The data manifest could not be loaded" message={manifest.message} onRetry={manifest.retry} />}
      {mismatch && manifest.status === 'ready' && (
        <ErrorState title="Data schema version mismatch" message={`manifest.json declares schemaVersion ${String(manifest.data.schemaVersion)} but this dashboard was built for schemaVersion ${EXPECTED_SCHEMA_VERSION} (see SCHEMA.md). Nothing is shown rather than guessing.`} />
      )}
      {manifest.status === 'ready' && !mismatch && (
        <div className="flex flex-col gap-4">
          <Banner disclaimer={manifest.data.disclaimer} asOf={manifest.data.asOf} />
          <FilterBar
            filters={filters}
            types={types}
            groups={groups}
            months={months}
            apply={{ dims: true, crit: view !== 'plan', months: ['health', 'plan'].includes(view) }}
            onChange={update}
          />
          {view === 'health' && <HealthView filters={filters} plant={plant} theme={theme} />}
          {view === 'reorder' && <ReorderView filters={filters} onClear={() => update(CLEAR)} />}
          {view === 'consumption' && <ConsumptionView filters={filters} sel={sel} setSel={update} theme={theme} onClear={() => update(CLEAR)} />}
          {view === 'forecast' && <ForecastView filters={filters} sel={sel} setSel={update} theme={theme} onClear={() => update(CLEAR)} />}
          {view === 'backtest' && <BacktestView filters={filters} sel={sel} setSel={update} theme={theme} onClear={() => update(CLEAR)} />}
          {view === 'plan' && <PlanView filters={filters} theme={theme} onClear={() => update(CLEAR)} />}
        </div>
      )}
    </Shell>
  );
}
