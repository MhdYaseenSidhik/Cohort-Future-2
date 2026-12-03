import type { ColumnDef } from '@tanstack/react-table';
import { ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Material, ReorderRow } from '../../data/types';
import { groupMaterials, type GroupAgg } from '../../lib/select';
import { inr, inrFull, num, qty } from '../../lib/format';
import { Badge, statusKind, statusLabel } from '../ui/Badge';
import { DataTable } from '../ui/DataTable';
import { Panel } from '../ui/Panel';
import { EmptyState } from '../ui/States';
import { MaterialDetail } from './MaterialDetail';

export function Drilldown({ rows, reorder }: { rows: Material[]; reorder: ReorderRow[] }) {
  const [group, setGroup] = useState<string | null>(null);
  const [material, setMaterial] = useState<string | null>(null);

  const groups = useMemo(() => groupMaterials(rows, (m) => m.materialGroup), [rows]);
  const inGroup = useMemo(() => rows.filter((r) => r.materialGroup === group), [rows, group]);
  const picked = rows.find((r) => r.materialId === material) ?? null;
  const activeGroup = group && groups.some((g) => g.key === group) ? group : null;

  const groupCols = useMemo<ColumnDef<GroupAgg, unknown>[]>(
    () => [
      { id: 'key', header: 'Material group', accessorFn: (g) => g.key, cell: (c) => <span className="font-medium text-accent">{c.getValue() as string}</span> },
      { id: 'materials', header: 'Materials', accessorFn: (g) => g.materials, meta: { numeric: true } },
      { id: 'qty', header: 'Quantity', enableSorting: false, meta: { numeric: true }, cell: (c) => c.row.original.qtyByUom.map((q) => qty(q.total, q.uom)).join(' · ') },
      { id: 'value', header: 'Value', accessorFn: (g) => g.valueInr, meta: { numeric: true }, cell: (c) => <span title={inrFull(c.row.original.valueInr)}>{inr(c.row.original.valueInr)}</span> },
    ],
    [],
  );

  const matCols = useMemo<ColumnDef<Material, unknown>[]>(
    () => [
      { id: 'id', header: 'Material', accessorFn: (m) => m.materialId, cell: (c) => <div><span className="font-medium text-accent">{c.row.original.materialId}</span><br /><span className="text-ink-2">{c.row.original.description}</span></div> },
      { id: 'crit', header: 'Criticality', accessorFn: (m) => m.criticality },
      { id: 'abc', header: 'ABC', accessorFn: (m) => m.abcClass },
      { id: 'status', header: 'Status', accessorFn: (m) => m.inventoryStatus, cell: (c) => <Badge kind={statusKind(c.row.original.inventoryStatus)}>{statusLabel(c.row.original.inventoryStatus)}</Badge> },
      { id: 'qty', header: 'Available qty', accessorFn: (m) => m.availableQty, meta: { numeric: true }, cell: (c) => qty(c.row.original.availableQty, c.row.original.uom) },
      { id: 'doh', header: 'Days on hand', accessorFn: (m) => m.daysOnHand, meta: { numeric: true }, cell: (c) => num(c.row.original.daysOnHand, 1) },
      { id: 'val', header: 'Value', accessorFn: (m) => m.valueInr, meta: { numeric: true }, cell: (c) => <span title={inrFull(c.row.original.valueInr)}>{inr(c.row.original.valueInr)}</span> },
    ],
    [],
  );

  const crumb = (label: string, onClick: () => void, current: boolean) => (
    <button type="button" className={`min-h-touch rounded-sm px-1 sm:min-h-ctl-sm ${current ? 'font-semibold text-ink' : 'text-accent hover:underline'}`} aria-current={current ? 'page' : undefined} onClick={onClick}>{label}</button>
  );

  const rec = picked ? reorder.find((r) => r.materialId === picked.materialId) : undefined;

  return (
    <Panel
      title="Drill-down: group → material"
      subtitle="Click a group to list its materials, then a material for its detail. Quantities are shown per unit of measure."
      actions={
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm">
          {crumb('All groups', () => { setGroup(null); setMaterial(null); }, !activeGroup)}
          {activeGroup && (<><ChevronRight size={14} className="text-ink-3" aria-hidden="true" />{crumb(activeGroup, () => setMaterial(null), !picked)}</>)}
          {activeGroup && picked && (<><ChevronRight size={14} className="text-ink-3" aria-hidden="true" />{crumb(picked.materialId, () => undefined, true)}</>)}
        </nav>
      }
    >
      {rows.length === 0 ? (
        <EmptyState title="No materials match" hint="The filters leave no materials to drill into. Clear the filters to start again." />
      ) : !activeGroup ? (
        <DataTable data={groups} columns={groupCols} rowKey={(g) => g.key} onRowClick={(g) => setGroup(g.key)} caption="Material groups" initialSort={[{ id: 'value', desc: true }]} />
      ) : picked ? (
        <MaterialDetail m={picked} rec={rec} onBack={() => setMaterial(null)} />
      ) : (
        <DataTable data={inGroup} columns={matCols} rowKey={(m) => m.materialId} onRowClick={(m) => setMaterial(m.materialId)} caption={`Materials in ${activeGroup}`} initialSort={[{ id: 'val', desc: true }]} />
      )}
    </Panel>
  );
}
