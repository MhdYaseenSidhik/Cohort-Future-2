import type { ColumnDef } from '@tanstack/react-table';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ReorderRow } from '../../data/types';
import { compareReorder, reasonHead } from '../../lib/select';
import { dateLabel, inr, inrFull, qty } from '../../lib/format';
import { Badge, priorityKind } from '../ui/Badge';
import { DataTable } from '../ui/DataTable';

const RANK = { HIGH: 0, MEDIUM: 1, LOW: 2 } as const;

export function ReorderTable({ rows }: { rows: ReorderRow[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const columns = useMemo<ColumnDef<ReorderRow, unknown>[]>(
    () => [
      {
        id: 'priority', header: 'Priority', accessorFn: (r) => RANK[r.priority], sortingFn: (a, b) => compareReorder('priority', 'asc')(a.original, b.original),
        cell: (c) => {
          const r = c.row.original;
          return (
            <span className="flex items-center gap-2">
              {open === r.recommendationId ? <ChevronDown size={14} aria-hidden="true" /> : <ChevronRight size={14} aria-hidden="true" />}
              <Badge kind={priorityKind(r.priority)}>{r.priority}</Badge>
            </span>
          );
        },
      },
      { id: 'material', header: 'Material', accessorFn: (r) => r.materialId, cell: (c) => <div className="min-w-48"><span className="font-medium">{c.row.original.materialId}</span><br /><span className="text-ink-2">{c.row.original.description}</span></div> },
      { id: 'group', header: 'Group', accessorFn: (r) => r.materialGroup, cell: (c) => <span className="text-ink-2">{c.row.original.materialGroup}</span> },
      { id: 'crit', header: 'Criticality', accessorFn: (r) => r.criticality },
      { id: 'qty', header: 'Recommended qty', accessorFn: (r) => r.recommendedQty, meta: { numeric: true }, cell: (c) => <strong>{qty(c.row.original.recommendedQty, c.row.original.uom)}</strong> },
      { id: 'value', header: 'Est. value', accessorFn: (r) => r.estimatedValueInr, meta: { numeric: true }, cell: (c) => <span title={inrFull(c.row.original.estimatedValueInr)}>{inr(c.row.original.estimatedValueInr)}</span> },
      { id: 'date', header: 'PR date', accessorFn: (r) => r.recommendedPrDate, meta: { numeric: true }, cell: (c) => dateLabel(c.row.original.recommendedPrDate) },
      { id: 'avail', header: 'Available', accessorFn: (r) => r.availableQty, meta: { numeric: true }, cell: (c) => qty(c.row.original.availableQty, c.row.original.uom) },
      { id: 'open', header: 'Open PR + PO', accessorFn: (r) => r.openPrQty + r.openPoQty, meta: { numeric: true }, cell: (c) => qty(c.row.original.openPrQty + c.row.original.openPoQty, c.row.original.uom) },
      { id: 'rop', header: 'Reorder point', accessorFn: (r) => r.reorderPointQty, meta: { numeric: true }, cell: (c) => qty(c.row.original.reorderPointQty, c.row.original.uom) },
      { id: 'sd', header: 'Shutdown', accessorFn: (r) => (r.shutdownId ? 1 : 0), cell: (c) => (c.row.original.shutdownId ? <Badge kind="info">{c.row.original.shutdownId}</Badge> : <span className="text-ink-3">–</span>) },
      { id: 'reason', header: 'Reason', accessorFn: (r) => r.reason, meta: { className: 'min-w-80 max-w-md text-ink-2' }, cell: (c) => reasonHead(c.row.original.reason) },
    ],
    [open],
  );
  return (
    <DataTable
      data={rows}
      columns={columns}
      rowKey={(r) => r.recommendationId}
      caption="Reorder recommendations"
      initialSort={[{ id: 'priority', desc: false }]}
      onRowClick={(r) => setOpen((o) => (o === r.recommendationId ? null : r.recommendationId))}
      expandedKey={open}
      renderExpanded={(r) => (
        <div className="flex flex-col gap-2">
          <p className="text-xs font-semibold text-ink-3">Full reason from the source</p>
          <p>{r.reason}</p>
          <p className="text-xs text-ink-3">Safety stock {qty(r.safetyStockQty, r.uom)} · Open PR {qty(r.openPrQty, r.uom)} · Open PO {qty(r.openPoQty, r.uom)}{r.shutdownId ? ` · Linked to planned shutdown ${r.shutdownId}` : ''}</p>
        </div>
      )}
    />
  );
}
