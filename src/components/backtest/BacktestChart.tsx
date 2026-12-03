import { useCallback } from 'react';
import type { HoldoutFile } from '../../data/seriesTypes';
import { dateLabel, num } from '../../lib/format';
import { addDays, shutdownSpans, type BacktestSeries } from '../../lib/series';
import { Chart } from '../charts/Chart';
import { axisBase, dayTooltip, shutdownArea, type Colors } from '../charts/chartParts';
import { ChartKey, Tag } from '../series/ChartLegend';
import { Panel } from '../ui/Panel';

/** Backtest: what the model predicted for 2025 days it had not seen, next to what really happened. Never a forecast. */
export function BacktestChart({ file, series, theme }: { file: HoldoutFile; series: BacktestSeries; theme: string }) {
  const dates = Array.from({ length: file.predictionLength }, (_, k) => addDays(file.holdoutFrom, k));
  const events = groupEvents(file);
  const spans = shutdownSpans(events, file.holdoutFrom, file.holdoutTo);
  const hasBand = Boolean(series.lower && series.upper);
  const build = useCallback(
    (c: Colors) => ({
      grid: { left: 8, right: 16, top: 16, bottom: 64, containLabel: true },
      ...axisBase(c, dates),
      tooltip: dayTooltip(
        c,
        series.uom,
        hasBand ? (i) => `Band (10th to 90th percentile): ${num(series.lower![i], 1)} to ${num(series.upper![i], 1)} ${series.uom}` : undefined,
        (d) => (spans.some((s) => d >= s.start && d <= s.end) ? 'Planned shutdown day' : null),
      ),
      dataZoom: [
        { type: 'inside' as const },
        { type: 'slider' as const, height: 28, bottom: 8, borderColor: c.border, textStyle: { color: c.axis }, labelFormatter: (_: number, v: string) => dateLabel(v) },
      ],
      series: [
        ...(hasBand
          ? [
              { name: '_lower', type: 'line' as const, data: series.lower, stack: 'band', symbol: 'none', lineStyle: { opacity: 0 }, silent: true, tooltip: { show: false } },
              { name: '_band', type: 'line' as const, data: series.upper!.map((u, i) => u - series.lower![i]), stack: 'band', symbol: 'none', lineStyle: { opacity: 0 }, areaStyle: { color: c.band }, silent: true, tooltip: { show: false } },
            ]
          : []),
        { name: 'Actual', type: 'line' as const, data: series.actual, showSymbol: false, lineStyle: { width: 1.5, color: c.series[0] }, itemStyle: { color: c.series[0] } },
        { name: 'Backtest prediction', type: 'line' as const, data: series.predicted, showSymbol: false, lineStyle: { width: 2, type: 'dashed' as const, color: c.series[3] }, itemStyle: { color: c.series[3] }, markArea: shutdownArea(spans, c) },
      ],
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [file, series],
  );
  return (
    <Panel
      title="Backtest: predicted versus actual"
      subtitle={
        <span className="flex flex-wrap items-center gap-2">
          <Tag tone="warning">Backtest, not a forecast</Tag>
          <span>{`${series.label} · held-out days ${dateLabel(file.holdoutFrom)} to ${dateLabel(file.holdoutTo)} · quantity in ${series.uom}`}</span>
        </span>
      }
    >
      <Chart build={build} theme={theme} height={380} summary={`Backtest of ${series.label}: actual consumption against the model's prediction for the held-out 2025 days in ${series.uom}; planned shutdown days shaded. This is not a forecast`} />
      <ChartKey
        items={[
          { swatch: 'var(--s-1)', label: 'Actual consumption (2025)' },
          { swatch: 'var(--s-4)', label: 'Backtest prediction for those days' },
          ...(hasBand ? [{ swatch: 'var(--chart-band)', label: 'Band: 10th to 90th percentile' }] : []),
          { swatch: 'rgb(var(--c-warning) / 0.3)', label: `Planned shutdown days (${spans.map((s) => s.id).join(', ')})` },
        ]}
      />
      {!hasBand && <p className="mt-3 text-xs text-ink-3">Totals across materials have no band: bounds belong to one material and are never added up. Pick a single material to see its band.</p>}
    </Panel>
  );
}

/** The backtest file lists shutdown days; join consecutive days of one id into events. */
function groupEvents(file: HoldoutFile) {
  const m = new Map<string, { shutdownId: string; start: string; end: string; days: number; status: string; period: string }>();
  for (const d of file.shutdownDays) {
    const e = m.get(d.shutdownId);
    if (!e) m.set(d.shutdownId, { shutdownId: d.shutdownId, start: d.date, end: d.date, days: 1, status: '', period: 'backtest' });
    else { e.end = d.date > e.end ? d.date : e.end; e.start = d.date < e.start ? d.date : e.start; e.days += 1; }
  }
  return [...m.values()];
}
