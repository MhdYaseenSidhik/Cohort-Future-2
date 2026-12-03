import { describe, expect, it } from 'vitest';
import { backtestStats } from '../lib/backtest';
import {
  addDays, backtestSeries, compareDays, consumptionSeries, forecastSeries, monthlyTotals, movingAverage, onlyAllowed, resolveSelection,
  shutdownSpans, sumArrays, totalOf, totalsByUom, totalsFor,
} from '../lib/series';
import { sf } from './seriesFixtures';

const ALL = new Set(['A', 'B', 'C']);

describe('dates and arrays', () => {
  it('adds days across month and year ends', () => {
    expect(addDays('2025-12-31', 1)).toBe('2026-01-01');
    expect(addDays('2026-01-01', 364)).toBe('2026-12-31');
  });
  it('sums arrays element by element', () => {
    expect(sumArrays([[1, 2], [3, 4]])).toEqual([4, 6]);
    expect(sumArrays([])).toEqual([]);
  });
});

describe('moving average', () => {
  it('is null until the window is full, then trailing', () => {
    expect(movingAverage([1, 2, 3, 4], 2)).toEqual([null, 1.5, 2.5, 3.5]);
  });
});

describe('monthly totals', () => {
  it('flags a month cut by the range as partial', () => {
    const m = monthlyTotals('2026-01-30', [1, 1, 1, 1]); // 30,31 Jan, 1,2 Feb
    expect(m).toEqual([
      { month: '2026-01', days: 2, total: 2, partial: true },
      { month: '2026-02', days: 2, total: 2, partial: true },
    ]);
  });
  it('does not flag a whole month', () => {
    expect(monthlyTotals('2026-02-01', new Array(28).fill(2))[0]).toMatchObject({ days: 28, total: 56, partial: false });
  });
});

describe('shutdown spans', () => {
  it('clips events to the plotted dates and counts the days', () => {
    const s = shutdownSpans(sf.forecast.plannedShutdownEvents, '2026-03-25', '2026-03-31');
    expect(s).toEqual([{ id: 'SD1', start: '2026-03-25', end: '2026-03-31', days: 7 }]);
    expect(shutdownSpans(sf.forecast.plannedShutdownEvents, '2026-06-01', '2026-06-30')).toEqual([]);
  });
});

describe('selection and scope', () => {
  const mats = [{ materialId: 'A', uom: 'EA' as const }, { materialId: 'C', uom: 'L' as const }];
  it('keeps the requested id when it is still listed, else falls back to the first', () => {
    expect(resolveSelection('C', mats)).toBe('C');
    expect(resolveSelection('Z', mats)).toBe('A');
    expect(resolveSelection('unit:L', mats)).toBe('unit:L');
    expect(resolveSelection('unit:SET', mats)).toBe('A');
    expect(resolveSelection('A', [])).toBe('');
  });
  it('filters rows to the allowed materials', () => {
    expect(onlyAllowed(sf.forecast.totals, new Set(['A'])).map((r) => r.materialId)).toEqual(['A']);
  });
});

describe('consumption series', () => {
  it('returns the last N days of one material with their dates', () => {
    const s = consumptionSeries(sf.consumption, 'A', ALL, 2)!;
    expect(s.values).toEqual([3, 4]);
    expect(s.dates).toEqual(['2025-12-30', '2025-12-31']);
    expect(s.uom).toBe('EA');
  });
  it('sums a unit only across materials of that unit, never across units', () => {
    const s = consumptionSeries(sf.consumption, 'unit:EA', ALL, 0)!;
    expect(s.values).toEqual([11, 22, 33, 44]); // A + B; the L material is not in it
    expect(consumptionSeries(sf.consumption, 'unit:L', ALL, 0)!.values).toEqual([100, 200, 300, 400]);
  });
  it('is null when the filters leave nothing', () => {
    expect(consumptionSeries(sf.consumption, 'A', new Set(), 0)).toBeNull();
  });
});

describe('forecast totals and series', () => {
  it('reads the published totals rows per unit (EA 3/6/12 months), one line per unit', () => {
    const u = totalsByUom(sf.forecast.totals);
    expect(u.map((x) => x.uom)).toEqual(['EA', 'L']);
    expect(u[0]).toMatchObject({ uom: 'EA', materials: 2, days90: 300, days180: 600, days365: 1200 });
    expect(u[1]).toMatchObject({ uom: 'L', days90: 5, days365: 50 });
  });
  it('picks the horizon column from the totals row', () => {
    const t = sf.forecast.totals[0];
    expect([totalOf(t, 90), totalOf(t, 180), totalOf(t, 365)]).toEqual([100, 200, 400]);
  });
  it('gives one material its band and a unit total no band', () => {
    const one = forecastSeries(sf.forecast, 'A', ALL)!;
    expect(one.lower).toBeDefined();
    expect(one.upper).toBeDefined();
    const unit = forecastSeries(sf.forecast, 'unit:EA', ALL)!;
    expect(unit.lower).toBeUndefined();
    expect(unit.upper).toBeUndefined();
    expect(unit.values).toEqual(sf.forecast.byUom.EA.predicted);
  });
  it('sums the filtered materials when a filter narrows a unit', () => {
    const unit = forecastSeries(sf.forecast, 'unit:EA', new Set(['A']))!;
    expect(unit.values).toEqual(sf.forecast.materials[0].predicted);
  });
  it('limits totals rows to a material or a unit', () => {
    expect(totalsFor(sf.forecast, 'B', ALL).map((r) => r.materialId)).toEqual(['B']);
    expect(totalsFor(sf.forecast, 'unit:EA', ALL)).toHaveLength(2);
  });
});

describe('backtest', () => {
  it('compares actual and predicted on shutdown days and other days', () => {
    const c = compareDays([10, 10, 2, 2], [9, 11, 1, 3], [0, 0, 1, 1], 1);
    expect(c).toMatchObject({ days: 2, actualAvg: 2, predictedAvg: 2 });
    expect(c.wape).toBeCloseTo(0.5); // (1+1)/4
    expect(compareDays([10, 10], [9, 11], [0, 0], 1).days).toBe(0);
  });
  it('computes WAPE per day, on shutdown days and on head totals for one unit', () => {
    const s = backtestSeries(sf.holdout, 'unit:EA', ALL)!;
    expect(s.actual).toEqual([30, 30, 20, 20]); // A + B
    const st = backtestStats(s.mats, sf.holdout.shutdownFlag)!;
    expect(st.materials).toBe(2);
    expect(st.daily.wape).toBeCloseTo(0.1); // (4 + 6) / 100, see fixtures
    expect(st.shutdown.days).toBe(2);
    expect(st.shutdown.wape).toBeCloseTo(0.05); // 2 / 40
    expect(st.total365).toBeCloseTo(0); // per-material totals match exactly, errors cancel inside each material
    expect(st.total90).toBeCloseTo(0);
  });
  it('does not mix units: a unit selection holds only that unit', () => {
    const s = backtestSeries(sf.holdout, 'unit:L', ALL)!;
    expect(s.mats.map((m) => m.materialId)).toEqual(['C']);
  });
  it('a single material keeps its band', () => {
    const s = backtestSeries(sf.holdout, 'A', ALL)!;
    expect(s.lower).toBeDefined();
  });
});
