import { useCallback } from 'react';
import { dateLabel, num } from '../../lib/format';
import { movingAverage, type Span } from '../../lib/series';
import { Chart } from '../charts/Chart';
import { axisBase, dayTooltip, shutdownArea, type Colors } from '../charts/chartParts';
import { ChartKey } from '../series/ChartLegend';
import { Panel } from '../ui/Panel';

export function ConsumptionChart({ dates, values, uom, spans, label, theme }: { dates: string[]; values: number[]; uom: string; spans: Span[]; label: string; theme: string }) {
  const ma7 = movingAverage(values, 7);
  const ma30 = movingAverage(values, 30);
  const build = useCallback(
    (c: Colors) => ({
      grid: { left: 8, right: 16, top: 16, bottom: 64, containLabel: true },
      ...axisBase(c, dates),
      tooltip: dayTooltip(c, uom, undefined, (d) => (spans.some((s) => d >= s.start && d <= s.end) ? 'Planned shutdown day' : null)),
      dataZoom: [
        { type: 'inside' as const },
        { type: 'slider' as const, height: 28, bottom: 8, borderColor: c.border, textStyle: { color: c.axis }, labelFormatter: (_: number, v: string) => dateLabel(v) },
      ],
      series: [
        { name: 'Daily net consumption', type: 'line' as const, data: values, showSymbol: false, lineStyle: { width: 1, color: c.series[0], opacity: 0.55 }, itemStyle: { color: c.series[0] }, markArea: shutdownArea(spans, c) },
        { name: '7-day average', type: 'line' as const, data: ma7, showSymbol: false, lineStyle: { width: 2, color: c.series[1] }, itemStyle: { color: c.series[1] } },
        { name: '30-day average', type: 'line' as const, data: ma30, showSymbol: false, lineStyle: { width: 2, color: c.series[2] }, itemStyle: { color: c.series[2] } },
      ],
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dates, values, uom, spans],
  );
  return (
    <Panel title="Daily net consumption" subtitle={`${label} · ${dateLabel(dates[0])} to ${dateLabel(dates[dates.length - 1])} · ${num(dates.length)} days · quantity in ${uom} (issues 261 less returns 262). Drag the lower bar or scroll to zoom.`}>
      <Chart build={build} theme={theme} height={360} summary={`Daily net consumption of ${label} in ${uom}, with 7-day and 30-day moving averages and planned shutdowns shaded`} />
      <ChartKey
        items={[
          { swatch: 'var(--s-1)', label: 'Daily net consumption' },
          { swatch: 'var(--s-2)', label: '7-day average' },
          { swatch: 'var(--s-3)', label: '30-day average' },
          { swatch: 'rgb(var(--c-warning) / 0.3)', label: 'Planned shutdown (SDxxxx)' },
        ]}
      />
    </Panel>
  );
}
