import { useCallback } from 'react';
import type { PlanAgg } from '../../lib/select';
import { inr, inrFull, monthLabel } from '../../lib/format';
import { Chart } from '../charts/Chart';
import { Panel } from '../ui/Panel';
import { EmptyState } from '../ui/States';

export function PlanChart({ months, theme }: { months: ({ month: string } & PlanAgg)[]; theme: string }) {
  const build = useCallback(
    (c: ReturnType<typeof import('../../lib/chartTheme').chartColors>) => ({
      grid: { left: 8, right: 16, top: 40, bottom: 8, containLabel: true },
      legend: { top: 0, textStyle: { color: c.text2 } },
      tooltip: {
        trigger: 'axis' as const, backgroundColor: c.surface, borderColor: c.border, textStyle: { color: c.text },
        formatter: (p: unknown) => {
          const a = p as { axisValue: string; seriesName: string; value: number }[];
          return `${monthLabel(a[0].axisValue)}<br/>${a.map((x) => `${x.seriesName}: <strong>${inrFull(x.value)}</strong>`).join('<br/>')}`;
        },
      },
      xAxis: { type: 'category' as const, data: months.map((m) => m.month), axisLabel: { color: c.axis, formatter: (v: string) => monthLabel(v) }, axisLine: { lineStyle: { color: c.grid } } },
      yAxis: { type: 'value' as const, axisLabel: { color: c.axis, formatter: (v: number) => inr(v) }, splitLine: { lineStyle: { color: c.grid } } },
      series: [
        { name: 'Plan', type: 'bar' as const, data: months.map((m) => m.plan), itemStyle: { color: c.series[0], borderRadius: [3, 3, 0, 0] }, barMaxWidth: 18 },
        { name: 'Actual PO', type: 'bar' as const, data: months.map((m) => m.po), itemStyle: { color: c.series[2], borderRadius: [3, 3, 0, 0] }, barMaxWidth: 18 },
        { name: 'Actual GR', type: 'line' as const, data: months.map((m) => m.gr), showSymbol: false, lineStyle: { width: 2, type: 'dashed' as const, color: c.series[1] }, itemStyle: { color: c.series[1] } },
      ],
    }),
    [months],
  );
  return (
    <Panel title="Plan vs actual by month" subtitle="INR. Bars: plan and actual PO. Dashed line: goods received (reference).">
      {months.length === 0 ? (
        <EmptyState title="No months in this range" hint="Plan values exist for 2024-01 to 2025-12 only. Widen the month range or clear the filters." />
      ) : (
        <Chart build={build} theme={theme} height={300} summary={`Plan, PO and GR spend by month, ${months.length} months`} />
      )}
    </Panel>
  );
}
