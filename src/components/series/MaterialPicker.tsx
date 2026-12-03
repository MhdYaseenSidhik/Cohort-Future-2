import type { Uom } from '../../data/types';
import { unitsOf, UNIT_PREFIX, type SeriesMeta } from '../../lib/series';

/** Pick one material, or all materials of one unit (never a cross-unit total). */
export function MaterialPicker({ mats, value, onChange, id = 'mat-picker' }: { mats: SeriesMeta[]; value: string; onChange: (v: string) => void; id?: string }) {
  const units: Uom[] = unitsOf(mats);
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="text-xs font-medium text-ink-3">Material</label>
      <select id={id} className="field min-h-touch w-full sm:min-h-ctl sm:min-w-72" value={value} onChange={(e) => onChange(e.target.value)}>
        <optgroup label="Totals per unit of measure">
          {units.map((u) => (
            <option key={u} value={`${UNIT_PREFIX}${u}`}>{`All ${u} materials (${mats.filter((m) => m.uom === u).length})`}</option>
          ))}
        </optgroup>
        <optgroup label="Single material">
          {mats.map((m) => (
            <option key={m.materialId} value={m.materialId}>{`${m.materialId} · ${m.description ?? m.materialGroup} (${m.uom})`}</option>
          ))}
        </optgroup>
      </select>
    </div>
  );
}
