import type { BacktestStats } from '../../lib/backtest';
import { num, pct } from '../../lib/format';
import { Tag } from '../series/ChartLegend';
import { Panel } from '../ui/Panel';

const p = (v: number | null) => (v === null ? '–' : pct(v * 100));

function Tile({ label, value, foot, testId }: { label: string; value: string; foot: string; testId: string }) {
  return (
    <article className="card flex flex-col gap-2 p-4" data-testid={testId}>
      <h3 className="text-sm font-medium text-ink-2">{label}</h3>
      <p className="text-3xl font-semibold tabular-nums">{value}</p>
      <p className="text-xs text-ink-3">{foot}</p>
    </article>
  );
}

/** Backtest accuracy for the selection: per day, on 3 / 6 / 12-month totals and on shutdown days. Errors are WAPE. */
export function AccuracyPanel({ s, uom, label }: { s: BacktestStats; uom: string; label: string }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Tile testId="bt-daily" label="Error per day (WAPE)" value={p(s.daily.wape)} foot={`${label}: daily average actual ${num(s.daily.actualAvg, 1)} vs predicted ${num(s.daily.predictedAvg, 1)} ${uom}`} />
        <Tile testId="bt-t90" label="Error on 3-month total" value={p(s.total90)} foot="First 90 held-out days, per material, then pooled" />
        <Tile testId="bt-t180" label="Error on 6-month total" value={p(s.total180)} foot="First 180 held-out days" />
        <Tile testId="bt-t365" label="Error on 12-month total" value={p(s.total365)} foot="All 365 held-out days" />
      </div>
      <Panel
        title="Accuracy on planned shutdown days"
        subtitle={<span className="flex flex-wrap items-center gap-2"><Tag tone="warning">Backtest</Tag><span>{`${s.shutdown.days} shutdown days of 2025 (SD0005, SD0006) against ${s.nonShutdown.days} other days · ${uom}`}</span></span>}
      >
        <div className="overflow-auto rounded-md border border-line/[0.12]" tabIndex={0} role="region" aria-label="Backtest accuracy on shutdown days table">
          <table className="w-full border-collapse text-sm" data-testid="bt-shutdown">
            <caption className="sr-only">Backtest accuracy on shutdown days compared with other days</caption>
            <thead className="bg-surface-2 text-xs font-semibold text-ink-2">
              <tr>
                <th scope="col" className="px-3 py-2 text-left">Days</th>
                <th scope="col" className="px-3 py-2 text-right">Count</th>
                <th scope="col" className="px-3 py-2 text-right">{`Actual avg per day (${uom})`}</th>
                <th scope="col" className="px-3 py-2 text-right">{`Predicted avg per day (${uom})`}</th>
                <th scope="col" className="px-3 py-2 text-right">Error (WAPE)</th>
              </tr>
            </thead>
            <tbody>
              {([['Planned shutdown days', s.shutdown], ['Other days', s.nonShutdown]] as const).map(([name, w]) => (
                <tr key={name} className="border-t border-line/[0.12]">
                  <th scope="row" className="px-3 py-2 text-left font-medium">{name}</th>
                  <td className="num px-3 py-2">{w.days}</td>
                  <td className="num px-3 py-2">{num(w.actualAvg, 1)}</td>
                  <td className="num px-3 py-2">{num(w.predictedAvg, 1)}</td>
                  <td className="num px-3 py-2 font-medium">{p(w.wape)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-ink-3">WAPE is the sum of absolute errors divided by the sum of actual quantity, so it is a ratio and is never added up across units or materials. Consumption is low on shutdown days, so the model reads them well mainly because history is already low on those days.</p>
      </Panel>
    </div>
  );
}
