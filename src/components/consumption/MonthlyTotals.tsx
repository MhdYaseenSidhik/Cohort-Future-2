import { useCallback } from 'react';
import { monthLabel, num } from '../../lib/format';
import type { MonthTotal } from '../../lib/series';
import { Chart } from '../charts/Chart';
import type { Colors } from '../charts/chartParts';
import { Panel } from '../ui/Panel';

/** Monthly totals of one series, in one unit. A month that is cut by the date range is flagged partial. */
export function MonthlyTotals({ months, uom, theme, title, subtitle, colorIndex = 0 }: { months: MonthTotal[]; uom: string; theme: string; title: string; subtitle: string; colorIndex?: number }) {
  const build = useCallback(
    (c: Colors) => ({
      grid: { left: 8, right: 16, top: 16, bottom: 8, containLabel: true },
      tooltip: {
        trigger: 'axis' as const, backgroundColor: c.surface, borderColor: c.border, textStyle: { color: c.text },
        formatter: (p: unknown) => {
          const a = (p as { dataIndex: number }[])[0];
          const m = months[a.dataIndex];
          return `${monthLabel(m.month)}<br/><strong>${num(m.total, 0)} ${uom}</strong><br/>${m.days} days${m.partial ? ' (partial month)' : ''}`;
        },
      },
      xAxis: { type: 'category' as const, data: months.map((m) => m.month), axisLabel: { color: c.axis, hideOverlap: true, formatter: (v: string) => monthLabel(v) }, axisLine: { lineStyle: { color: c.grid } } },
      yAxis: { type: 'value' as const, axisLabel: { color: c.axis, formatter: (v: number) => num(v) }, splitLine: { lineStyle: { color: c.grid } } },
      series: [{ type: 'bar' as const, data: months.map((m) => ({ value: m.total, itemStyle: { color: c.series[colorIndex], opacity: m.partial ? 0.45 : 1, borderRadius: [3, 3, 0, 0] } })), barMaxWidth: 22 }],
    }),
    [months, uom, colorIndex],
  );
  return (
    <Panel title={title} subtitle={subtitle}>
      <Chart build={build} theme={theme} height={240} summary={`${title}: ${months.length} months in ${uom}`} />
      <div className="mt-3 max-h-table overflow-auto rounded-md border border-line/[0.12]" tabIndex={0} role="region" aria-label={`${title} table`}>
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">{title}</caption>
          <thead className="sticky top-0 bg-surface-2 text-xs font-semibold text-ink-2">
            <tr><th scope="col" className="px-3 py-2 text-left">Month</th><th scope="col" className="px-3 py-2 text-right">Days</th><th scope="col" className="px-3 py-2 text-right">{`Total (${uom})`}</th></tr>
          </thead>
          <tbody>
            {months.map((m) => (
              <tr key={m.month} className="border-t border-line/[0.12]">
                <td className="px-3 py-2">{monthLabel(m.month)}{m.partial && <span className="ml-2 text-xs text-ink-3">partial month</span>}</td>
                <td className="num px-3 py-2">{m.days}</td>
                <td className="num px-3 py-2 font-medium">{num(m.total, 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
