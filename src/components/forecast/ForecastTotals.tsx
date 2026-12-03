import type { ColumnDef } from '@tanstack/react-table';
import { useMemo } from 'react';
import type { ForecastTotals as Row, ForecastHorizon } from '../../data/seriesTypes';
import { qty } from '../../lib/format';
import { HORIZON_MONTHS, shutdownQtyOf, totalOf, totalsByUom, type HorizonDays } from '../../lib/series';
import { DataTable } from '../ui/DataTable';
import { Panel } from '../ui/Panel';

/** One card per unit of measure: Plant 1 expected consumption for 3 / 6 / 12 months (sums of the totals rows, per unit). */
export function PlantTotals({ rows, horizons, horizon }: { rows: Row[]; horizons: ForecastHorizon[]; horizon: HorizonDays }) {
  const units = totalsByUom(rows);
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3" data-testid="plant-totals">
      {units.map((u) => (
        <article key={u.uom} className="card flex flex-col gap-3 p-4" data-testid={`plant-total-${u.uom}`}>
          <h3 className="text-sm font-medium text-ink-2">{`Plant 1 · ${u.uom} materials (${u.materials})`}</h3>
          <p className="text-3xl font-semibold tabular-nums" data-testid={`plant-selected-${u.uom}`}>{qty(horizon === 90 ? u.days90 : horizon === 180 ? u.days180 : u.days365, u.uom)}</p>
          <p className="text-xs text-ink-3">{`Expected consumption, next ${HORIZON_MONTHS[horizon]} months`}</p>
          <dl className="grid grid-cols-3 gap-2 border-t border-line/[0.12] pt-3 text-xs">
            {horizons.map((h) => (
              <div key={h.days} className={h.days === horizon ? 'font-semibold text-ink' : 'text-ink-2'}>
                <dt className="text-ink-3">{`${HORIZON_MONTHS[h.days]} months`}</dt>
                <dd className="tabular-nums">{qty(h.days === 90 ? u.days90 : h.days === 180 ? u.days180 : u.days365, u.uom)}</dd>
              </div>
            ))}
          </dl>
        </article>
      ))}
    </div>
  );
}

export function TotalsTable({ rows, horizon, selected, onSelect }: { rows: Row[]; horizon: HorizonDays; selected: string; onSelect: (id: string) => void }) {
  const columns = useMemo<ColumnDef<Row, unknown>[]>(
    () => [
      { id: 'material', header: 'Material', accessorFn: (r) => r.materialId, cell: (c) => <div className="min-w-48"><span className="font-medium">{c.row.original.materialId}</span><br /><span className="text-ink-2">{c.row.original.description}</span></div> },
      { id: 'group', header: 'Group', accessorFn: (r) => r.materialGroup, cell: (c) => <span className="text-ink-2">{c.row.original.materialGroup}</span> },
      { id: 'uom', header: 'Unit', accessorFn: (r) => r.uom },
      { id: 'sel', header: `Next ${HORIZON_MONTHS[horizon]} months`, accessorFn: (r) => totalOf(r, horizon), meta: { numeric: true }, cell: (c) => <strong>{qty(totalOf(c.row.original, horizon), c.row.original.uom)}</strong> },
      { id: 'sd', header: `of which on shutdown days`, accessorFn: (r) => shutdownQtyOf(r, horizon), meta: { numeric: true }, cell: (c) => qty(shutdownQtyOf(c.row.original, horizon), c.row.original.uom) },
      { id: 'd90', header: '3 months', accessorFn: (r) => r.days90, meta: { numeric: true }, cell: (c) => qty(c.row.original.days90, c.row.original.uom) },
      { id: 'd180', header: '6 months', accessorFn: (r) => r.days180, meta: { numeric: true }, cell: (c) => qty(c.row.original.days180, c.row.original.uom) },
      { id: 'd365', header: '12 months', accessorFn: (r) => r.days365, meta: { numeric: true }, cell: (c) => qty(c.row.original.days365, c.row.original.uom) },
    ],
    [horizon],
  );
  return (
    <Panel title="Expected consumption per material" subtitle="Totals published for the first 90, 180 and 365 forecast days, in each material's own unit. Click a row to chart it. Bounds are not summed, so no band is given for a total.">
      <DataTable data={rows} columns={columns} rowKey={(r) => r.materialId} caption="Forecast totals per material" initialSort={[{ id: 'sel', desc: true }]} onRowClick={(r) => onSelect(r.materialId)} expandedKey={selected} />
    </Panel>
  );
}
