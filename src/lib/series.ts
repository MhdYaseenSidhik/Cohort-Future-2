// Selectors for the daily consumption, forecast and backtest views.
// Quantities are only ever added within one unit of measure; forecast bounds are never added.
import type { Uom } from '../data/types';
import type {
  ConsumptionFile, ForecastFile, ForecastTotals, HoldoutFile, ShutdownEvent,
} from '../data/seriesTypes';

export const UNIT_PREFIX = 'unit:';
export const HORIZON_MONTHS: Record<number, number> = { 90: 3, 180: 6, 365: 12 };

export interface SeriesMeta { materialId: string; materialGroup: string; materialType: string; uom: Uom; description?: string }

/** A plotted series. lower/upper exist for one material only: a band is never summed across materials. */
export interface Series { id: string; label: string; uom: Uom; values: number[]; lower?: number[]; upper?: number[] }

export function addDays(date: string, k: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + k)).toISOString().slice(0, 10);
}
export function dateRange(from: string, n: number): string[] {
  return Array.from({ length: n }, (_, k) => addDays(from, k));
}
export const daysInMonth = (month: string): number => {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
};

/** Keep only rows whose material is in the allowed set (the global type / group / criticality filters, resolved on materials.json). */
export function onlyAllowed<T extends { materialId: string }>(rows: T[], allowed: ReadonlySet<string>): T[] {
  return rows.filter((r) => allowed.has(r.materialId));
}

export const isUnitId = (id: string): boolean => id.startsWith(UNIT_PREFIX);
export const unitOf = (id: string): Uom => id.slice(UNIT_PREFIX.length) as Uom;
export const unitsOf = (rows: { uom: Uom }[]): Uom[] => [...new Set(rows.map((r) => r.uom))].sort();

/** Element-wise sum of arrays that all share one unit. */
export function sumArrays(arrs: number[][]): number[] {
  if (arrs.length === 0) return [];
  const out = new Array<number>(arrs[0].length).fill(0);
  for (const a of arrs) for (let i = 0; i < out.length; i++) out[i] += a[i];
  return out;
}

/** The id to show: the requested one when it is still in the filtered list, else the first material. */
export function resolveSelection(requested: string, mats: { materialId: string; uom: Uom }[]): string {
  if (mats.length === 0) return '';
  if (isUnitId(requested)) return mats.some((m) => m.uom === unitOf(requested)) ? requested : mats[0].materialId;
  return mats.some((m) => m.materialId === requested) ? requested : mats[0].materialId;
}

export function labelOf(id: string, mats: SeriesMeta[]): string {
  if (isUnitId(id)) return `All ${unitOf(id)} materials`;
  const m = mats.find((x) => x.materialId === id);
  return m ? `${m.materialId} · ${m.description ?? m.materialGroup}` : id;
}

/** Trailing moving average; null until a full window exists. */
export function movingAverage(values: number[], window: number): (number | null)[] {
  const out: (number | null)[] = [];
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= window) sum -= values[i - window];
    out.push(i >= window - 1 ? sum / window : null);
  }
  return out;
}

export interface MonthTotal { month: string; days: number; total: number; partial: boolean }
/** Calendar-month totals of a daily series; a month with fewer days than the calendar has is flagged partial. */
export function monthlyTotals(from: string, values: number[]): MonthTotal[] {
  const acc = new Map<string, { days: number; total: number }>();
  values.forEach((v, k) => {
    const month = addDays(from, k).slice(0, 7);
    const e = acc.get(month) ?? { days: 0, total: 0 };
    e.days += 1;
    e.total += v;
    acc.set(month, e);
  });
  return [...acc.entries()].map(([month, e]) => ({ month, days: e.days, total: e.total, partial: e.days < daysInMonth(month) }));
}

export interface Span { id: string; start: string; end: string; days: number }
/** Shutdown events clipped to the plotted dates. */
export function shutdownSpans(events: ShutdownEvent[], from: string, to: string): Span[] {
  return events
    .filter((e) => e.end >= from && e.start <= to)
    .map((e) => {
      const start = e.start < from ? from : e.start;
      const end = e.end > to ? to : e.end;
      return { id: e.shutdownId, start, end, days: Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1 };
    });
}

// ---- forecast totals: always read from the totals rows, never recomputed from days ----
export type HorizonDays = 90 | 180 | 365;
export const totalOf = (t: ForecastTotals, h: HorizonDays): number => (h === 90 ? t.days90 : h === 180 ? t.days180 : t.days365);
export const shutdownQtyOf = (t: ForecastTotals, h: HorizonDays): number => (h === 90 ? t.shutdownDayQty90 : h === 180 ? t.shutdownDayQty180 : t.shutdownDayQty365);

export interface UomTotal { uom: Uom; materials: number; days90: number; days180: number; days365: number }
/** Sum of the totals rows per unit of measure (one line per unit; there is no cross-unit total). */
export function totalsByUom(rows: ForecastTotals[]): UomTotal[] {
  const m = new Map<Uom, UomTotal>();
  for (const r of rows) {
    const e = m.get(r.uom) ?? { uom: r.uom, materials: 0, days90: 0, days180: 0, days365: 0 };
    e.materials += 1;
    e.days90 += r.days90;
    e.days180 += r.days180;
    e.days365 += r.days365;
    m.set(r.uom, e);
  }
  return [...m.values()].sort((a, b) => a.uom.localeCompare(b.uom));
}

/** The forecast series to plot for a material id or a unit id (unit totals have no band). */
export function forecastSeries(file: ForecastFile, id: string, allowed: ReadonlySet<string>): Series | null {
  if (isUnitId(id)) {
    const uom = unitOf(id);
    const mats = onlyAllowed(file.materials, allowed).filter((m) => m.uom === uom);
    if (mats.length === 0) return null;
    const all = mats.length === file.byUom[uom]?.materials;
    return { id, label: labelOf(id, mats), uom, values: all ? file.byUom[uom].predicted : sumArrays(mats.map((m) => m.predicted)) };
  }
  const m = file.materials.find((x) => x.materialId === id);
  return m ? { id, label: labelOf(id, file.materials), uom: m.uom, values: m.predicted, lower: m.lower, upper: m.upper } : null;
}

/** Totals rows behind a selection, so tiles read the published totals. */
export function totalsFor(file: ForecastFile, id: string, allowed: ReadonlySet<string>): ForecastTotals[] {
  const rows = onlyAllowed(file.totals, allowed);
  return isUnitId(id) ? rows.filter((r) => r.uom === unitOf(id)) : rows.filter((r) => r.materialId === id);
}

// ---- backtest ----
export interface DayCompare { days: number; actualAvg: number; predictedAvg: number; wape: number | null; bias: number }
/** Actual versus predicted on the days where flag matches `on` (1 = planned shutdown day). */
export function compareDays(actual: number[], predicted: number[], flag: number[], on: 0 | 1): DayCompare {
  let n = 0, a = 0, p = 0, abs = 0;
  for (let i = 0; i < actual.length; i++) {
    if (flag[i] !== on) continue;
    n += 1;
    a += actual[i];
    p += predicted[i];
    abs += Math.abs(predicted[i] - actual[i]);
  }
  return { days: n, actualAvg: n ? a / n : 0, predictedAvg: n ? p / n : 0, wape: a === 0 ? null : abs / a, bias: n ? (p - a) / n : 0 };
}

/** Totals of the first h held-out days for one series (point values only). */
export function headTotals(actual: number[], predicted: number[], h: number): { actual: number; predicted: number } {
  return { actual: actual.slice(0, h).reduce((s, v) => s + v, 0), predicted: predicted.slice(0, h).reduce((s, v) => s + v, 0) };
}

// ---- consumption ----
export const RANGES: { value: string; label: string; days: number }[] = [
  { value: '90d', label: 'Last 90 days', days: 90 },
  { value: '1y', label: 'Last 12 months', days: 365 },
  { value: 'all', label: 'All 4 years', days: 0 },
];

/** Daily consumption of one material, or of all materials sharing a unit, over the last `days` days (0 = all). */
export function consumptionSeries(file: ConsumptionFile, id: string, allowed: ReadonlySet<string>, days: number, meta: SeriesMeta[] = []): { dates: string[]; values: number[]; uom: Uom; label: string } | null {
  const mats = onlyAllowed(file.materials, allowed);
  const pick = isUnitId(id) ? mats.filter((m) => m.uom === unitOf(id)) : mats.filter((m) => m.materialId === id);
  if (pick.length === 0) return null;
  const all = isUnitId(id) ? sumArrays(pick.map((m) => m.netConsumption)) : pick[0].netConsumption;
  const n = days > 0 ? Math.min(days, all.length) : all.length;
  const start = all.length - n;
  return { dates: dateRange(addDays(file.from, start), n), values: all.slice(start), uom: pick[0].uom, label: labelOf(id, meta.length ? meta : mats) };
}

// ---- backtest series ----
export interface BacktestSeries extends Series { actual: number[]; predicted: number[]; mats: HoldoutFile['materials'] }

/** Held-out actual and predicted for one material or a unit. Band for a single material only. */
export function backtestSeries(file: HoldoutFile, id: string, allowed: ReadonlySet<string>): BacktestSeries | null {
  const mats = onlyAllowed(file.materials, allowed);
  if (isUnitId(id)) {
    const uom = unitOf(id);
    const pick = mats.filter((m) => m.uom === uom);
    if (pick.length === 0) return null;
    const pub = file.byUom[uom];
    const full = pub && pick.length === file.materials.filter((m) => m.uom === uom).length;
    const actual = full ? pub.actual : sumArrays(pick.map((m) => m.actual));
    const predicted = full ? pub.predicted : sumArrays(pick.map((m) => m.predicted));
    return { id, label: labelOf(id, pick), uom, values: predicted, actual, predicted, mats: pick };
  }
  const m = mats.find((x) => x.materialId === id);
  return m ? { id, label: labelOf(id, mats), uom: m.uom, values: m.predicted, lower: m.lower, upper: m.upper, actual: m.actual, predicted: m.predicted, mats: [m] } : null;
}
