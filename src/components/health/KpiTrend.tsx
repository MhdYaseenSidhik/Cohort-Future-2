import { useCallback, useState } from 'react';
import type { KpisFile } from '../../data/types';
import { catalogOf, kpiSeries, type Filters } from '../../lib/select';
import { kpiFull, kpiValue, monthLabel } from '../../lib/format';
import { Chart } from '../charts/Chart';
import { Panel } from '../ui/Panel';
import { EmptyState } from '../ui/States';

export function KpiTrend({ kpis, plant, filters, theme }: { kpis: KpisFile; plant: string; filters: Filters; theme: string }) {
  const [code, setCode] = useState('GROSS_INVENTORY_VALUE_INR');
  const entry = catalogOf(kpis.catalog, code);
  const series = kpiSeries(kpis.rows, code, plant, filters);

  const build = useCallback(
    (c: ReturnType<typeof import('../../lib/chartTheme').chartColors>) => ({
      grid: { left: 8, right: 16, top: 16, bottom: 8, containLabel: true },
      tooltip: {
        trigger: 'axis' as const,
        backgroundColor: c.surface,
        borderColor: c.border,
        textStyle: { color: c.text },
        formatter: (p: unknown) => {
          const a = (p as { axisValue: string; value: number }[])[0];
          return `${monthLabel(a.axisValue)}<br/><strong>${kpiFull(a.value, entry.uom)}</strong>`;
        },
      },
      xAxis: { type: 'category' as const, data: series.map((s) => s.month), axisLabel: { color: c.axis, formatter: (v: string) => monthLabel(v) }, axisLine: { lineStyle: { color: c.grid } } },
      yAxis: { type: 'value' as const, scale: true, axisLabel: { color: c.axis, formatter: (v: number) => kpiValue(v, entry.uom) }, splitLine: { lineStyle: { color: c.grid } } },
      series: [{ type: 'line' as const, data: series.map((s) => s.value), showSymbol: false, smooth: false, lineStyle: { width: 2, color: c.series[0] }, itemStyle: { color: c.series[0] } }],
    }),
    [series, entry.uom],
  );

  return (
    <Panel
      title="KPI monthly trend"
      subtitle={`${entry.definition} Plant 1 values, filtered by month range only.`}
      actions={
        <div className="flex flex-col gap-1">
          <label htmlFor="kpi-pick" className="text-xs font-medium text-ink-3">KPI</label>
          <select id="kpi-pick" className="field min-h-touch sm:min-h-ctl" value={code} onChange={(e) => setCode(e.target.value)}>
            {kpis.catalog.map((k) => <option key={k.code} value={k.code}>{k.label}</option>)}
          </select>
        </div>
      }
    >
      {series.length === 0 ? (
        <EmptyState title="No months in this range" hint="This KPI has no monthly values for the selected month range. Widen the range or clear the month filters." />
      ) : (
        <Chart build={build} theme={theme} summary={`${entry.label}, ${series.length} months from ${monthLabel(series[0].month)} to ${monthLabel(series[series.length - 1].month)}`} />
      )}
    </Panel>
  );
}
