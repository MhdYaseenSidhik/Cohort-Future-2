// Backtest accuracy computed from the held-out series, within one unit of measure only.
// WAPE = sum |predicted - actual| / sum actual, the definition used in SCHEMA.md.
import type { HoldoutMaterial } from '../data/seriesTypes';

export interface Wape { wape: number | null; days: number; actualAvg: number; predictedAvg: number }
export interface BacktestStats {
  materials: number;
  daily: Wape;
  shutdown: Wape;
  nonShutdown: Wape;
  total90: number | null;
  total180: number | null;
  total365: number | null;
}

function dayWape(mats: HoldoutMaterial[], flag: number[], on: 0 | 1 | null): Wape {
  let n = 0, a = 0, p = 0, abs = 0, days = 0;
  for (let i = 0; i < flag.length; i++) {
    if (on !== null && flag[i] !== on) continue;
    days += 1;
    for (const m of mats) {
      n += 1;
      a += m.actual[i];
      p += m.predicted[i];
      abs += Math.abs(m.predicted[i] - m.actual[i]);
    }
  }
  return { wape: a === 0 ? null : abs / a, days, actualAvg: n ? a / n : 0, predictedAvg: n ? p / n : 0 };
}

function totalWape(mats: HoldoutMaterial[], h: number): number | null {
  let abs = 0, a = 0;
  for (const m of mats) {
    const act = m.actual.slice(0, h).reduce((s, v) => s + v, 0);
    const pre = m.predicted.slice(0, h).reduce((s, v) => s + v, 0);
    abs += Math.abs(pre - act);
    a += act;
  }
  return a === 0 ? null : abs / a;
}

export function backtestStats(mats: HoldoutMaterial[], flag: number[]): BacktestStats | null {
  if (mats.length === 0) return null;
  return {
    materials: mats.length,
    daily: dayWape(mats, flag, null),
    shutdown: dayWape(mats, flag, 1),
    nonShutdown: dayWape(mats, flag, 0),
    total90: totalWape(mats, 90),
    total180: totalWape(mats, 180),
    total365: totalWape(mats, 365),
  };
}
