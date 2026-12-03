import { AlertTriangle } from 'lucide-react';
import type { ManifestForecast } from '../../data/types';
import { dateLabel, pct } from '../../lib/format';
import { Panel } from '../ui/Panel';

/** The model behind the forecast, its backtest errors and the caveats the data publisher recorded. */
export function ModelCard({ f }: { f: ManifestForecast }) {
  const e = f.backtestError;
  const rows: [string, string][] = [
    ['Context Flow experiment', f.experimentId],
    ['Preset / engine', `${f.preset} / ${f.engine}`],
    ['Best model', f.bestModel],
    ['Model metric', `${f.metric.name} ${f.metric.value.toFixed(3)} (log1p scale)`],
    ['Series', `${f.seriesCount} (material × Plant 1), daily`],
    ['Known in advance', f.knownCovariateColumns.join(', ')],
    ['Forecast window', `${dateLabel(f.forecastFrom)} to ${dateLabel(f.forecastTo)} (${f.predictionLength} days)`],
    ['Backtest error per day (WAPE)', pct(e.wape * 100)],
    ['Backtest error on 3 / 6 / 12-month totals', `${pct(e.totalsWape['90'] * 100)} / ${pct(e.totalsWape['180'] * 100)} / ${pct(e.totalsWape['365'] * 100)}`],
    ['Backtest error on shutdown days', pct(e.shutdownDays.wape * 100)],
  ];
  return (
    <Panel title="Model and accuracy" subtitle="Errors are from the backtest on 2025 days the model did not see. They describe how the model did on the past, not a promise for 2026.">
      <dl className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2" data-testid="model-card">
        {rows.map(([k, v]) => (
          <div key={k} className="flex flex-col border-b border-line/[0.12] pb-2">
            <dt className="text-xs text-ink-3">{k}</dt>
            <dd className="break-words font-medium tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      {f.verdictReasons.length > 0 && (
        <div className="mt-4 flex items-start gap-2 rounded-md border border-warning/30 bg-warning-soft p-3 text-xs text-ink" role="note">
          <AlertTriangle size={16} className="mt-px shrink-0 text-warning" aria-hidden="true" />
          <ul className="list-disc pl-4">{f.verdictReasons.map((r) => <li key={r}>{r}</li>)}</ul>
        </div>
      )}
    </Panel>
  );
}
