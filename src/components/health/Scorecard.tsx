import type { ColumnDef } from '@tanstack/react-table';
import { useMemo } from 'react';
import type { KpiCatalogEntry, KpisFile } from '../../data/types';
import { change, kpiSeries, type Change, type Filters } from '../../lib/select';
import { kpiFull, kpiValue } from '../../lib/format';
import { Sparkline } from '../charts/Sparkline';
import { DataTable } from '../ui/DataTable';
import { Delta } from '../ui/Delta';
import { Panel } from '../ui/Panel';

interface Row {
  entry: KpiCatalogEntry;
  value: number;
  prev: number | null;
  ly: number | null;
  mom: Change | null;
  yoy: Change | null;
  series: number[];
}

const DIR: Record<string, string> = { higher_is_better: 'Higher is better', lower_is_better: 'Lower is better', neutral: 'Neutral' };

export function Scorecard({ kpis, plant, filters, theme }: { kpis: KpisFile; plant: string; filters: Filters; theme: string }) {
  const rows = useMemo<Row[]>(
    () =>
      kpis.catalog.flatMap((entry) => {
        const l = kpis.latest.find((x) => x.kpiCode === entry.code && x.plantId === plant);
        if (!l) return [];
        return [{
          entry,
          value: l.value,
          prev: l.previousMonthValue,
          ly: l.sameMonthLastYearValue,
          mom: change(l.value, l.previousMonthValue, entry.direction),
          yoy: change(l.value, l.sameMonthLastYearValue, entry.direction),
          series: kpiSeries(kpis.rows, entry.code, plant, filters).map((s) => s.value),
        }];
      }),
    [kpis, plant, filters],
  );

  const columns = useMemo<ColumnDef<Row, unknown>[]>(
    () => [
      { id: 'label', header: 'KPI', accessorFn: (r) => r.entry.label, cell: (c) => <span title={c.row.original.entry.definition} className="font-medium">{c.getValue() as string}{c.row.original.entry.uom === 'QTY' && <span className="ml-2 rounded-sm bg-warning-soft px-1 text-xs font-normal text-warning" title="Published by the source across different units of measure; reference only, not a meaningful total">mixed units</span>}</span> },
      { id: 'direction', header: 'Direction', accessorFn: (r) => r.entry.direction, cell: (c) => <span className="text-ink-2">{DIR[c.getValue() as string]}</span> },
      { id: 'value', header: 'Latest', accessorFn: (r) => r.value, meta: { numeric: true }, cell: (c) => <span title={kpiFull(c.row.original.value, c.row.original.entry.uom)}>{kpiValue(c.row.original.value, c.row.original.entry.uom)}</span> },
      { id: 'prev', header: 'Prior month', accessorFn: (r) => r.prev ?? -Infinity, meta: { numeric: true }, cell: (c) => (c.row.original.prev === null ? '–' : kpiValue(c.row.original.prev, c.row.original.entry.uom)) },
      { id: 'mom', header: 'Δ month', accessorFn: (r) => r.mom?.pct ?? -Infinity, meta: { numeric: true }, cell: (c) => <Delta ch={c.row.original.mom} label="" /> },
      { id: 'ly', header: 'Same month LY', accessorFn: (r) => r.ly ?? -Infinity, meta: { numeric: true }, cell: (c) => (c.row.original.ly === null ? '–' : kpiValue(c.row.original.ly, c.row.original.entry.uom)) },
      { id: 'yoy', header: 'Δ year', accessorFn: (r) => r.yoy?.pct ?? -Infinity, meta: { numeric: true }, cell: (c) => <Delta ch={c.row.original.yoy} label="" /> },
      { id: 'trend', header: 'Trend', enableSorting: false, cell: (c) => <Sparkline values={c.row.original.series} theme={theme} label={`${c.row.original.entry.label} trend`} /> },
    ],
    [theme],
  );

  return (
    <Panel title="KPI scorecard" subtitle={`All ${rows.length} KPIs for Plant 1 (latest month ${kpis.asOf}). Green = moved the good way for that KPI, red = the bad way, grey = neutral KPI. Mixed-unit quantity KPIs are published by the source as is and are not totals.`}>
      <DataTable data={rows} columns={columns} rowKey={(r) => r.entry.code} caption="KPI scorecard" initialSort={[]} />
    </Panel>
  );
}
