import { useMemo } from 'react';
import { useDataset } from '../data/useDataset';
import type { Material } from '../data/types';
import { filterMaterials, type Filters } from '../lib/select';
import type { SeriesMeta } from '../lib/series';

/** Materials allowed by the global type / group / criticality filters, resolved on materials.json. */
export function useScope(filters: Filters) {
  const mats = useDataset('materials');
  return useMemo(() => {
    if (mats.status !== 'ready') return { status: mats.status, meta: [] as SeriesMeta[], allowed: new Set<string>(), all: [] as Material[] };
    const rows = filterMaterials(mats.data.rows, filters);
    const meta: SeriesMeta[] = rows
      .map((m) => ({ materialId: m.materialId, materialGroup: m.materialGroup, materialType: m.materialType, uom: m.uom, description: m.description }))
      .sort((a, b) => a.materialId.localeCompare(b.materialId));
    return { status: 'ready' as const, meta, allowed: new Set(rows.map((r) => r.materialId)), all: mats.data.rows };
  }, [mats, filters]);
}
