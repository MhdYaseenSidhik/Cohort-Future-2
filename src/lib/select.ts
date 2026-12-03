import type {
  Direction, KpiCatalogEntry, KpiLatest, KpiRow, Material, PlanFile, PlanRow, ReorderRow, Uom,
} from '../data/types';

export interface Filters {
  type: string;   // '' = all types
  group: string;  // '' = all groups
  crit: string;   // '' = all criticalities
  from: string;   // YYYY-MM or ''
  to: string;     // YYYY-MM or ''
}
export const NO_FILTERS: Filters = { type: '', group: '', crit: '', from: '', to: '' };

export const hasDimensionFilter = (f: Filters): boolean => Boolean(f.type || f.group || f.crit);

export function filterMaterials(rows: Material[], f: Filters): Material[] {
  return rows.filter((r) => (!f.type || r.materialType === f.type) && (!f.group || r.materialGroup === f.group) && (!f.crit || r.criticality === f.crit));
}

export function filterReorder(rows: ReorderRow[], f: Filters): ReorderRow[] {
  return rows.filter((r) => (!f.type || r.materialType === f.type) && (!f.group || r.materialGroup === f.group) && (!f.crit || r.criticality === f.crit));
}

export function inMonthRange(month: string, f: Pick<Filters, 'from' | 'to'>): boolean {
  return (!f.from || month >= f.from) && (!f.to || month <= f.to);
}

/** Quantity is only added within one unit of measure: one line per uom, never a cross-unit total. */
export function sumByUom<T extends { uom: Uom }>(rows: T[], pick: (r: T) => number): { uom: Uom; total: number; count: number }[] {
  const m = new Map<Uom, { uom: Uom; total: number; count: number }>();
  for (const r of rows) {
    const e = m.get(r.uom) ?? { uom: r.uom, total: 0, count: 0 };
    e.total += pick(r);
    e.count += 1;
    m.set(r.uom, e);
  }
  return [...m.values()].sort((a, b) => a.uom.localeCompare(b.uom));
}

export const sumInr = <T,>(rows: T[], pick: (r: T) => number): number => rows.reduce((s, r) => s + pick(r), 0);

export interface GroupAgg {
  key: string;
  materials: number;
  valueInr: number;
  qtyByUom: { uom: Uom; total: number }[];
}
export function groupMaterials(rows: Material[], by: (m: Material) => string): GroupAgg[] {
  const keys = [...new Set(rows.map(by))];
  return keys
    .map((key) => {
      const g = rows.filter((r) => by(r) === key);
      return { key, materials: g.length, valueInr: sumInr(g, (r) => r.valueInr), qtyByUom: sumByUom(g, (r) => r.availableQty) };
    })
    .sort((a, b) => b.valueInr - a.valueInr);
}

export type Tone = 'good' | 'bad' | 'neutral' | 'flat';

/** A change is good or bad only against the KPI's catalog direction; neutral is never green or red. */
export function tone(direction: Direction, change: number | null): Tone {
  if (change === null || Number.isNaN(change) || change === 0) return 'flat';
  if (direction === 'neutral') return 'neutral';
  const rising = change > 0;
  if (direction === 'lower_is_better') return rising ? 'bad' : 'good';
  return rising ? 'good' : 'bad';
}

export interface Change { abs: number; pct: number | null; tone: Tone }
export function change(current: number, previous: number | null, direction: Direction): Change | null {
  if (previous === null || previous === undefined) return null;
  const abs = current - previous;
  return { abs, pct: previous === 0 ? null : (abs / Math.abs(previous)) * 100, tone: tone(direction, abs) };
}

export function kpiLatest(latest: KpiLatest[], code: string, plant: string): KpiLatest | undefined {
  return latest.find((l) => l.kpiCode === code && l.plantId === plant);
}

export function kpiSeries(rows: KpiRow[], code: string, plant: string, f: Pick<Filters, 'from' | 'to'>): { month: string; value: number }[] {
  return rows
    .filter((r) => r.kpiCode === code && r.plantId === plant && inMonthRange(r.month, f))
    .map((r) => ({ month: r.month, value: r.value }))
    .sort((a, b) => a.month.localeCompare(b.month));
}

export function catalogOf(catalog: KpiCatalogEntry[], code: string): KpiCatalogEntry {
  const c = catalog.find((x) => x.code === code);
  if (!c) throw new Error(`KPI ${code} is not in the catalog`);
  return c;
}

// ---- reorder ----
export type SortDir = 'asc' | 'desc';
const PRIORITY_RANK = { HIGH: 0, MEDIUM: 1, LOW: 2 } as const;

export interface ReorderQuery { priorities: string[]; shutdown: '' | 'yes' | 'no'; search: string }

export function queryReorder(rows: ReorderRow[], q: ReorderQuery): ReorderRow[] {
  const s = q.search.trim().toLowerCase();
  return rows.filter(
    (r) =>
      (q.priorities.length === 0 || q.priorities.includes(r.priority)) &&
      (q.shutdown === '' || (q.shutdown === 'yes') === Boolean(r.shutdownId)) &&
      (!s || r.materialId.toLowerCase().includes(s) || r.description.toLowerCase().includes(s)),
  );
}

export function compareReorder(key: keyof ReorderRow, dir: SortDir) {
  const k = dir === 'asc' ? 1 : -1;
  return (a: ReorderRow, b: ReorderRow): number => {
    if (key === 'priority') return (PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]) * k || b.estimatedValueInr - a.estimatedValueInr;
    const x = a[key], y = b[key];
    if (x === null && y === null) return 0;
    if (x === null) return 1;
    if (y === null) return -1;
    if (typeof x === 'number' && typeof y === 'number') return (x - y) * k;
    return String(x).localeCompare(String(y)) * k;
  };
}

export interface PrioritySummary { priority: string; lines: number; qtyByUom: { uom: Uom; total: number }[]; valueInr: number }
export function summariseReorder(rows: ReorderRow[]): PrioritySummary[] {
  return (['HIGH', 'MEDIUM', 'LOW'] as const)
    .map((p) => {
      const g = rows.filter((r) => r.priority === p);
      return { priority: p, lines: g.length, qtyByUom: sumByUom(g, (r) => r.recommendedQty), valueInr: sumInr(g, (r) => r.estimatedValueInr) };
    })
    .filter((s) => s.lines > 0);
}

/** First sentence of the source reason, for the compact column. */
export function reasonHead(reason: string): string {
  const i = reason.indexOf('. ');
  return i === -1 ? reason : reason.slice(0, i + 1);
}

// ---- plan vs actual ----
export interface PlanAgg { plan: number; po: number; gr: number; variance: number; variancePct: number | null }

/** Variance % is recomputed from the INR sums; percentages are never added. */
export function aggPlan(rows: PlanRow[]): PlanAgg {
  const plan = sumInr(rows, (r) => r.planValueInr);
  const po = sumInr(rows, (r) => r.actualPoValueInr);
  const gr = sumInr(rows, (r) => r.actualGrValueInr);
  const variance = plan - po;
  return { plan, po, gr, variance, variancePct: plan === 0 ? null : (variance / plan) * 100 };
}

export function filterPlan(file: PlanFile, f: Filters): PlanRow[] {
  return file.rows.filter((r) => (!f.type || r.materialType === f.type) && (!f.group || r.materialGroup === f.group) && inMonthRange(r.month, f));
}

export function planByMonth(rows: PlanRow[]): ({ month: string } & PlanAgg)[] {
  return [...new Set(rows.map((r) => r.month))].sort().map((month) => ({ month, ...aggPlan(rows.filter((r) => r.month === month)) }));
}

export function planByGroup(rows: PlanRow[]): ({ group: string } & PlanAgg)[] {
  return [...new Set(rows.map((r) => r.materialGroup))]
    .map((group) => ({ group, ...aggPlan(rows.filter((r) => r.materialGroup === group)) }))
    .sort((a, b) => b.po - a.po);
}

/** Shutdown-driven rows with no plan but real spend are unplanned shutdown spend, not a 100% overrun. */
export function shutdownSpend(rows: PlanRow[]): { unplannedInr: number; unplannedRows: number; plannedPlanInr: number; plannedPoInr: number; rows: number } {
  const sd = rows.filter((r) => r.shutdownDriven);
  const unplanned = sd.filter((r) => r.planValueInr === 0 && r.actualPoValueInr > 0);
  const planned = sd.filter((r) => r.planValueInr > 0);
  return {
    unplannedInr: sumInr(unplanned, (r) => r.actualPoValueInr),
    unplannedRows: unplanned.length,
    plannedPlanInr: sumInr(planned, (r) => r.planValueInr),
    plannedPoInr: sumInr(planned, (r) => r.actualPoValueInr),
    rows: sd.length,
  };
}

export function statusCounts(rows: Material[]): { status: string; count: number; qtyByUom: { uom: Uom; total: number }[]; valueInr: number }[] {
  return (['CRITICAL_SHORTAGE', 'UNDERSTOCK', 'NORMAL'] as const).map((status) => {
    const g = rows.filter((r) => r.inventoryStatus === status);
    return { status, count: g.length, qtyByUom: sumByUom(g, (r) => r.availableQty), valueInr: sumInr(g, (r) => r.valueInr) };
  });
}
