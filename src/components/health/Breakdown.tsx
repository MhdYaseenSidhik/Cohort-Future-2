import { useCallback, useState } from 'react';
import type { Material, Uom } from '../../data/types';
import { groupMaterials } from '../../lib/select';
import { inr, inrFull, num } from '../../lib/format';
import { Chart } from '../charts/Chart';
import { Panel } from '../ui/Panel';
import { Segmented } from '../ui/Segmented';
import { EmptyState } from '../ui/States';

type Dim = 'inventoryStatus' | 'criticality' | 'abcClass' | 'materialType';
const DIMS: { value: Dim; label: string }[] = [
  { value: 'inventoryStatus', label: 'Status' },
  { value: 'criticality', label: 'Criticality' },
  { value: 'abcClass', label: 'ABC class' },
  { value: 'materialType', label: 'Type' },
];

/** Value (INR) or quantity of one unit, by a classification. Quantity is never summed across units. */
export function Breakdown({ rows, theme }: { rows: Material[]; theme: string }) {
  const [dim, setDim] = useState<Dim>('inventoryStatus');
  const [measure, setMeasure] = useState<'qty' | 'inr'>('qty');
  const [uom, setUom] = useState<Uom>('EA');
  const uoms = [...new Set(rows.map((r) => r.uom))].sort();
  const activeUom = uoms.includes(uom) ? uom : uoms[0];
  const scoped = measure === 'qty' ? rows.filter((r) => r.uom === activeUom) : rows;
  const groups = groupMaterials(scoped, (m) => String(m[dim]));
  const val = (g: (typeof groups)[number]) => (measure === 'inr' ? g.valueInr : (g.qtyByUom[0]?.total ?? 0));

  const build = useCallback(
    (c: ReturnType<typeof import('../../lib/chartTheme').chartColors>) => ({
      grid: { left: 8, right: 16, top: 8, bottom: 8, containLabel: true },
      tooltip: {
        trigger: 'axis' as const, axisPointer: { type: 'shadow' as const }, backgroundColor: c.surface, borderColor: c.border, textStyle: { color: c.text },
        formatter: (p: unknown) => {
          const a = (p as { name: string; value: number }[])[0];
          return `${a.name}<br/><strong>${measure === 'inr' ? inrFull(a.value) : `${num(a.value)} ${activeUom}`}</strong>`;
        },
      },
      xAxis: { type: 'category' as const, data: groups.map((g) => g.key), axisLabel: { color: c.axis, interval: 0 }, axisLine: { lineStyle: { color: c.grid } } },
      yAxis: { type: 'value' as const, axisLabel: { color: c.axis, formatter: (v: number) => (measure === 'inr' ? inr(v) : num(v)) }, splitLine: { lineStyle: { color: c.grid } } },
      series: [{ type: 'bar' as const, data: groups.map(val), itemStyle: { color: c.series[0], borderRadius: [4, 4, 0, 0] }, barMaxWidth: 48 }],
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rows, dim, measure, activeUom],
  );

  return (
    <Panel
      title="Stock by classification"
      subtitle={measure === 'qty' ? `Quantity in ${activeUom} only; other units are shown by switching the unit.` : 'Value in INR (additive).'}
      actions={
        <div className="flex flex-wrap gap-2">
          <Segmented label="Classification" options={DIMS} value={dim} onChange={setDim} />
          <Segmented label="Measure" options={[{ value: 'qty', label: 'Quantity' }, { value: 'inr', label: 'Value INR' }]} value={measure} onChange={setMeasure} />
          {measure === 'qty' && (
            <Segmented label="Unit of measure" options={uoms.map((u) => ({ value: u, label: u }))} value={activeUom} onChange={setUom} />
          )}
        </div>
      }
    >
      {groups.length === 0 ? (
        <EmptyState title="No materials match" hint="The filters leave no stock to break down. Clear the filters to see all 50 materials." />
      ) : (
        <Chart build={build} theme={theme} height={260} summary={`Stock by ${dim}, ${measure === 'qty' ? `quantity in ${activeUom}` : 'value in INR'}`} />
      )}
    </Panel>
  );
}
