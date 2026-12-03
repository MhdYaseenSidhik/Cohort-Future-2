import type { ColumnDef } from '@tanstack/react-table';
import { useMemo } from 'react';
import type { PlanAgg } from '../../lib/select';
import { inr, inrFull, monthLabel, pct } from '../../lib/format';
import { DataTable } from '../ui/DataTable';
import { Panel } from '../ui/Panel';

function cols<T extends PlanAgg>(first: { id: string; header: string; get: (r: T) => string; show?: (r: T) => string }): ColumnDef<T, unknown>[] {
  const money = (id: string, header: string, get: (r: T) => number): ColumnDef<T, unknown> => ({
    id, header, accessorFn: get, meta: { numeric: true }, cell: (c) => <span title={inrFull(get(c.row.original))}>{inr(get(c.row.original))}</span>,
  });
  return [
    { id: first.id, header: first.header, accessorFn: first.get, cell: (c) => <span className="font-medium">{first.show ? first.show(c.row.original) : first.get(c.row.original)}</span> },
    money('plan', 'Plan', (r) => r.plan),
    money('po', 'Actual PO', (r) => r.po),
    money('gr', 'Actual GR', (r) => r.gr),
    {
      id: 'var', header: 'Variance', accessorFn: (r) => r.variance, meta: { numeric: true },
      cell: (c) => <span className={c.row.original.variance >= 0 ? 'text-success' : 'text-danger'} title={inrFull(c.row.original.variance)}>{inr(c.row.original.variance)}</span>,
    },
    {
      id: 'pct', header: 'Variance %', accessorFn: (r) => r.variancePct ?? -Infinity, meta: { numeric: true },
      cell: (c) => (c.row.original.variancePct === null ? <span className="text-ink-3">no plan</span> : pct(c.row.original.variancePct)),
    },
  ];
}

export function MonthTable({ rows }: { rows: ({ month: string } & PlanAgg)[] }) {
  const columns = useMemo(() => cols<{ month: string } & PlanAgg>({ id: 'month', header: 'Month', get: (r) => r.month, show: (r) => monthLabel(r.month) }), []);
  return (
    <Panel title="Variance by month" subtitle="Variance % is recomputed from the INR sums, never added.">
      <DataTable data={rows} columns={columns} rowKey={(r) => r.month} caption="Plan versus actual by month" initialSort={[{ id: 'month', desc: true }]} />
    </Panel>
  );
}

export function GroupTable({ rows }: { rows: ({ group: string } & PlanAgg)[] }) {
  const columns = useMemo(() => cols<{ group: string } & PlanAgg>({ id: 'group', header: 'Material group', get: (r) => r.group }), []);
  return (
    <Panel title="Variance by material group" subtitle="Sorted by actual PO value; click a header to re-sort.">
      <DataTable data={rows} columns={columns} rowKey={(r) => r.group} caption="Plan versus actual by material group" initialSort={[{ id: 'po', desc: true }]} />
    </Panel>
  );
}
