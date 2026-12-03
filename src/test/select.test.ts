import { describe, expect, it } from 'vitest';
import { aggPlan, change, filterMaterials, filterPlan, filterReorder, groupMaterials, inMonthRange, queryReorder, shutdownSpend, sumByUom, summariseReorder, tone, compareReorder, reasonHead, NO_FILTERS } from '../lib/select';
import { inr, inrFull, kpiValue, pct, qty } from '../lib/format';
import { fx } from './fixtures';

describe('INR and number formatting', () => {
  it('uses lakh and crore with one or two decimals', () => {
    expect(inr(12500000)).toBe('₹1.25 Cr');
    expect(inr(430000)).toBe('₹4.3 L');
    expect(inr(4767997638)).toBe('₹476.80 Cr');
    expect(inr(39008000000)).toBe('₹3,900.80 Cr');
    expect(inr(0)).toBe('₹0');
    expect(inr(-430000)).toBe('-₹4.3 L');
  });
  it('gives the full value in Indian grouping', () => {
    expect(inrFull(4767997638)).toBe('₹4,76,79,97,638');
  });
  it('formats quantity with unit, percent with one decimal, KPIs by unit', () => {
    expect(qty(734776, 'EA')).toBe('7,34,776 EA');
    expect(pct(4.123)).toBe('4.1%');
    expect(pct(null)).toBe('–');
    expect(kpiValue(43.64, 'DAYS')).toBe('43.6 days');
    expect(kpiValue(7.456, 'RATIO')).toBe('7.46');
  });
});

describe('direction colouring', () => {
  it('lower_is_better: a fall is good, a rise is bad', () => {
    expect(tone('lower_is_better', -1)).toBe('good');
    expect(tone('lower_is_better', 1)).toBe('bad');
  });
  it('higher_is_better: a rise is good, a fall is bad', () => {
    expect(tone('higher_is_better', 1)).toBe('good');
    expect(tone('higher_is_better', -1)).toBe('bad');
  });
  it('neutral is never good or bad, zero is flat', () => {
    expect(tone('neutral', 5)).toBe('neutral');
    expect(tone('neutral', -5)).toBe('neutral');
    expect(tone('lower_is_better', 0)).toBe('flat');
  });
  it('change computes percent against the prior value and handles missing or zero priors', () => {
    expect(change(110, 100, 'higher_is_better')).toMatchObject({ abs: 10, pct: 10, tone: 'good' });
    expect(change(5, 0, 'lower_is_better')).toMatchObject({ pct: null, tone: 'bad' });
    expect(change(5, null, 'lower_is_better')).toBeNull();
  });
});

describe('quantity is never added across units', () => {
  it('sumByUom keeps one line per unit', () => {
    const r = sumByUom(fx.materials, (m) => m.availableQty);
    expect(r).toEqual([{ uom: 'EA', total: 130, count: 2 }, { uom: 'L', total: 40, count: 1 }]);
  });
  it('group aggregates carry qty per unit and add INR', () => {
    const g = groupMaterials(fx.materials, (m) => m.materialGroup);
    const mech = g.find((x) => x.key === 'MECHANICAL')!;
    expect(mech.valueInr).toBe(300);
    expect(mech.qtyByUom).toEqual([{ uom: 'EA', total: 130, count: 2 }]);
  });
});

describe('filters', () => {
  it('filters materials by type, group and criticality', () => {
    expect(filterMaterials(fx.materials, { ...NO_FILTERS, group: 'LUBRICANTS' })).toHaveLength(1);
    expect(filterMaterials(fx.materials, { ...NO_FILTERS, crit: 'VITAL' })).toHaveLength(1);
    expect(filterMaterials(fx.materials, { ...NO_FILTERS, type: 'ZSPN' })).toHaveLength(0);
    expect(filterMaterials(fx.materials, NO_FILTERS)).toHaveLength(3);
  });
  it('month range is inclusive and open-ended', () => {
    expect(inMonthRange('2025-03', { from: '2025-03', to: '2025-03' })).toBe(true);
    expect(inMonthRange('2025-02', { from: '2025-03', to: '' })).toBe(false);
    expect(inMonthRange('2030-01', { from: '', to: '' })).toBe(true);
  });
});

describe('reorder', () => {
  it('filters by priority, shutdown link and search', () => {
    expect(queryReorder(fx.reorder, { priorities: ['HIGH'], shutdown: '', search: '' })).toHaveLength(1);
    expect(queryReorder(fx.reorder, { priorities: [], shutdown: 'yes', search: '' }).map((r) => r.materialId)).toEqual(['B']);
    expect(queryReorder(fx.reorder, { priorities: [], shutdown: 'no', search: 'bearing' }).map((r) => r.materialId)).toEqual(['A']);
    expect(queryReorder(fx.reorder, { priorities: ['LOW'], shutdown: '', search: '' })).toHaveLength(0);
  });
  it('global filters apply to reorder rows', () => {
    expect(filterReorder(fx.reorder, { ...NO_FILTERS, crit: 'ESSENTIAL' })).toHaveLength(1);
  });
  it('summary adds quantity per unit only and value in INR', () => {
    const s = summariseReorder(fx.reorder);
    expect(s.map((x) => x.priority)).toEqual(['HIGH', 'MEDIUM']);
    expect(s[0].qtyByUom).toEqual([{ uom: 'EA', total: 10, count: 1 }]);
    expect(s[1].valueInr).toBe(500);
  });
  it('sorts by priority rank then value, and by number or text', () => {
    const rows = [...fx.reorder].sort(compareReorder('priority', 'asc'));
    expect(rows[0].priority).toBe('HIGH');
    expect([...fx.reorder].sort(compareReorder('estimatedValueInr', 'desc'))[0].materialId).toBe('B');
    expect([...fx.reorder].sort(compareReorder('materialId', 'asc'))[0].materialId).toBe('A');
  });
  it('reasonHead keeps the first sentence', () => {
    expect(reasonHead('Stock is low. Raise a PR soon.')).toBe('Stock is low.');
    expect(reasonHead('One sentence')).toBe('One sentence');
  });
});

describe('plan versus actual', () => {
  it('recomputes variance % from sums, never adds percentages', () => {
    const a = aggPlan(fx.plan.rows);
    expect(a).toEqual({ plan: 300, po: 250, gr: 200, variance: 50, variancePct: (50 / 300) * 100 });
  });
  it('returns null variance % when there is no plan', () => {
    expect(aggPlan([fx.plan.rows[2]]).variancePct).toBeNull();
  });
  it('filters by month range and group', () => {
    expect(filterPlan(fx.plan, { ...NO_FILTERS, from: '2025-02', to: '' })).toHaveLength(2);
    expect(filterPlan(fx.plan, { ...NO_FILTERS, group: 'VALVES' })).toHaveLength(1);
  });
  it('separates unplanned shutdown spend from planned', () => {
    const s = shutdownSpend(fx.plan.rows);
    expect(s).toMatchObject({ unplannedInr: 70, unplannedRows: 1, plannedPlanInr: 100, plannedPoInr: 80, rows: 2 });
  });
});
