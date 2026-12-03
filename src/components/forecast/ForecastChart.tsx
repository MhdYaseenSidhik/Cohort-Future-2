import { useCallback } from 'react';
import { dateLabel, num } from '../../lib/format';
import { addDays, HORIZON_MONTHS, shutdownSpans, type Series } from '../../lib/series';
import type { ForecastFile } from '../../data/seriesTypes';
import { Chart } from '../charts/Chart';
import { axisBase, dayTooltip, shutdownArea, type Colors } from '../charts/chartParts';
import { ChartKey, Tag } from '../series/ChartLegend';
import { Panel } from '../ui/Panel';

interface Props {
  file: ForecastFile;
  series: Series;
  horizon: 90 | 180 | 365;
  history: { dates: string[]; values: number[] } | null;
  theme: string;
}

/** Last 90 days of actuals followed by the daily forecast up to the horizon, with the 0.1-0.9 band for one material. */
export function ForecastChart({ file, series, horizon, history, theme }: Props) {
  const h = file.horizons.find((x) => x.days === horizon) ?? file.horizons[file.horizons.length - 1];
  const fdates = Array.from({ length: horizon }, (_, k) => addDays(file.forecastFrom, k));
  const hist = history ?? { dates: [], values: [] };
  const dates = [...hist.dates, ...fdates];
  const spans = shutdownSpans(file.plannedShutdownEvents, fdates[0], fdates[fdates.length - 1]);
  const pad = new Array<null>(hist.dates.length).fill(null);
  const hasBand = Boolean(series.lower && series.upper);
  const lower = series.lower?.slice(0, horizon);
  const upper = series.upper?.slice(0, horizon);
  const fc = series.values.slice(0, horizon);

  const build = useCallback(
    (c: Colors) => ({
      grid: { left: 8, right: 16, top: 16, bottom: 64, containLabel: true },
      ...axisBase(c, dates),
      tooltip: dayTooltip(
        c,
        series.uom,
        hasBand ? (i) => (i >= hist.dates.length && lower && upper ? `Band (10th to 90th percentile of the day): ${num(lower[i - hist.dates.length], 1)} to ${num(upper[i - hist.dates.length], 1)} ${series.uom}` : null) : undefined,
        (d) => (spans.some((s) => d >= s.start && d <= s.end) ? 'Planned shutdown day' : d <= file.historyTo ? 'Actual (history)' : 'Forecast'),
      ),
      dataZoom: [
        { type: 'inside' as const },
        { type: 'slider' as const, height: 28, bottom: 8, borderColor: c.border, textStyle: { color: c.axis }, labelFormatter: (_: number, v: string) => dateLabel(v) },
      ],
      series: [
        ...(hasBand && lower && upper
          ? [
              { name: '_lower', type: 'line' as const, data: [...pad, ...lower], stack: 'band', symbol: 'none', lineStyle: { opacity: 0 }, silent: true, tooltip: { show: false } },
              { name: '_band', type: 'line' as const, data: [...pad, ...upper.map((u, i) => u - lower[i])], stack: 'band', symbol: 'none', lineStyle: { opacity: 0 }, areaStyle: { color: c.band }, silent: true, tooltip: { show: false } },
            ]
          : []),
        { name: 'Actual (last 90 days)', type: 'line' as const, data: [...hist.values, ...new Array<null>(fdates.length).fill(null)], showSymbol: false, lineStyle: { width: 1.5, color: c.series[0] }, itemStyle: { color: c.series[0] } },
        { name: 'Forecast', type: 'line' as const, data: [...pad, ...fc], showSymbol: false, lineStyle: { width: 2, color: c.series[1] }, itemStyle: { color: c.series[1] }, markArea: shutdownArea(spans, c) },
      ],
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [file, series, horizon, history],
  );
  return (
    <Panel
      title={`Daily forecast, next ${HORIZON_MONTHS[horizon]} months`}
      subtitle={
        <span className="flex flex-wrap items-center gap-2">
          <Tag>Forecast</Tag>
          <span>{`${series.label} · ${horizon} days, ${dateLabel(file.forecastFrom)} to ${dateLabel(h.to)} · quantity in ${series.uom}`}</span>
        </span>
      }
    >
      <Chart build={build} theme={theme} height={380} summary={`Forecast of ${series.label} in ${series.uom} for ${horizon} days from ${file.forecastFrom} to ${h.to}${hasBand ? ' with a 10th to 90th percentile band' : ''}, preceded by 90 days of actuals; planned shutdown days shaded`} />
      <ChartKey
        items={[
          { swatch: 'var(--s-1)', label: 'Actual, last 90 days of history' },
          { swatch: 'var(--s-2)', label: 'Forecast (mean of each day)' },
          ...(hasBand ? [{ swatch: 'var(--chart-band)', label: 'Band: 10th to 90th percentile of each day' }] : []),
          { swatch: 'rgb(var(--c-warning) / 0.3)', label: `Planned shutdown days (${spans.map((s) => `${s.id} ${s.days} d`).join(', ') || 'none in this horizon'})` },
        ]}
      />
      {!hasBand && <p className="mt-3 text-xs text-ink-3">Totals across materials have no band: each day&rsquo;s 10th and 90th percentiles belong to one material and are never added up. Pick a single material to see its band.</p>}
    </Panel>
  );
}
