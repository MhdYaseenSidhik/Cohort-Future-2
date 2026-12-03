import type { MarkAreaComponentOption } from 'echarts';
import type { chartColors } from '../../lib/chartTheme';
import { dateLabel, num } from '../../lib/format';
import type { Span } from '../../lib/series';

export type Colors = ReturnType<typeof chartColors>;

/** Shaded planned-shutdown periods, as a markArea attached to a series. */
export function shutdownArea(spans: Span[], c: Colors): MarkAreaComponentOption {
  return {
    silent: true,
    itemStyle: { color: c.warningSoft, borderColor: c.warning, borderWidth: 1, borderType: 'dashed' as const },
    label: { show: true, position: 'insideTop' as const, color: c.warning, fontSize: 11, fontFamily: c.font },
    data: spans.map((s): [{ name: string; xAxis: string }, { xAxis: string }] => [{ name: s.id, xAxis: s.start }, { xAxis: s.end }]),
  };
}

export function axisBase(c: Colors, dates: string[]) {
  return {
    xAxis: {
      type: 'category' as const,
      data: dates,
      boundaryGap: false,
      axisLabel: { color: c.axis, hideOverlap: true, formatter: (v: string) => dateLabel(v) },
      axisLine: { lineStyle: { color: c.grid } },
    },
    yAxis: { type: 'value' as const, scale: false, axisLabel: { color: c.axis, formatter: (v: number) => num(v) }, splitLine: { lineStyle: { color: c.grid } } },
  };
}

/** Tooltip for a daily axis: the date, then each series with its full figure and unit. */
export function dayTooltip(c: Colors, uom: string, bandOf?: (i: number) => string | null, noteOf?: (date: string) => string | null) {
  return {
    trigger: 'axis' as const,
    backgroundColor: c.surface,
    borderColor: c.border,
    textStyle: { color: c.text },
    axisPointer: { type: 'line' as const },
    formatter: (p: unknown) => {
      const a = p as { axisValue: string; dataIndex: number; seriesName: string; value: number | null; marker: string; seriesId?: string }[];
      const rows = a
        .filter((x) => x.value !== null && x.value !== undefined && !String(x.seriesName).startsWith('_'))
        .map((x) => `${x.marker}${x.seriesName}: <strong>${num(Number(x.value), 1)} ${uom}</strong>`);
      const band = bandOf ? bandOf(a[0].dataIndex) : null;
      const note = noteOf ? noteOf(a[0].axisValue) : null;
      return [dateLabel(a[0].axisValue), ...rows, band, note].filter(Boolean).join('<br/>');
    },
  };
}
