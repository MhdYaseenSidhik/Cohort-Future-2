// Typed models for the S-2 files (consumption, calendar, forecast, backtest). Field names are the files' own.
import type { Uom } from './types';

export interface ShutdownDay { date: string; shutdownId: string }
export interface ShutdownEvent { shutdownId: string; start: string; end: string; days: number; status: string; period: string }

export interface ConsumptionMaterial {
  materialId: string;
  materialGroup: string;
  materialType: string;
  uom: Uom;
  netConsumption: number[]; // value on date from + k days
}
export interface ConsumptionFile {
  asOf: string;
  plantId: string;
  disclaimer: string;
  from: string;
  to: string;
  days: number;
  layout: string;
  measure: string;
  materialsPerUom: Record<string, number>;
  materials: ConsumptionMaterial[];
}

export interface ShutdownCalendarFile {
  asOf: string;
  plantId: string;
  from: string;
  to: string;
  historyTo: string;
  note: string;
  shutdowns: ShutdownEvent[];
  shutdownDays: ShutdownDay[];
}

export interface ForecastHorizon { label: string; days: 90 | 180 | 365; from: string; to: string }
export interface ForecastTotals {
  materialId: string;
  plantId: string;
  description: string;
  materialGroup: string;
  materialType: string;
  uom: Uom;
  days90: number;
  days180: number;
  days365: number;
  shutdownDayQty90: number;
  shutdownDayQty180: number;
  shutdownDayQty365: number;
}
export interface ForecastMaterial {
  materialId: string;
  plantId: string;
  description: string;
  materialGroup: string;
  materialType: string;
  uom: Uom;
  predicted: number[];
  lower: number[];
  upper: number[];
}
export interface ForecastUom { materials: number; predicted: number[]; totals: { '90': number; '180': number; '365': number } }
export interface ForecastFile {
  available: boolean;
  reason: string | null;
  kind: string;
  granularity: string;
  disclaimer: string;
  plantId: string;
  experimentId: string;
  assetId: string;
  predictionLength: number;
  forecastFrom: string;
  forecastTo: string;
  historyTo: string;
  horizons: ForecastHorizon[];
  note: string;
  layout: string;
  shutdownFlag: number[];
  plannedShutdownDays: ShutdownDay[];
  plannedShutdownEvents: ShutdownEvent[];
  totals: ForecastTotals[];
  byUom: Record<string, ForecastUom>;
  materials: ForecastMaterial[];
}

export interface DailyError { n: number; mae: number; wape: number; actualAvg: number; predictedAvg: number; bias: number }
export interface TotalError { days: number; wape: number; actualTotal: number; predictedTotal: number }
export interface ErrorBlock {
  materials: number;
  daily: DailyError;
  totals: TotalError[];
  shutdownDays: DailyError & { days: number };
  nonShutdownDays: DailyError;
}
export interface HoldoutMaterial {
  materialId: string;
  plantId: string;
  description: string;
  materialGroup: string;
  materialType: string;
  uom: Uom;
  actual: number[];
  predicted: number[];
  lower: number[];
  upper: number[];
  daily: DailyError;
  total90Wape: number;
  total180Wape: number;
  total365Wape: number;
}
export interface HoldoutFile {
  kind: string; // "backtest"
  granularity: string;
  disclaimer: string;
  plantId: string;
  experimentId: string;
  note: string;
  layout: string;
  holdoutFrom: string;
  holdoutTo: string;
  predictionLength: number;
  shutdownFlag: number[];
  shutdownDays: ShutdownDay[];
  metric: { name: string; value: number; unit: string };
  error: { overall: ErrorBlock; byUom: Record<string, ErrorBlock>; bandCoverage: number };
  byUom: Record<string, { actual: number[]; predicted: number[] }>;
  materials: HoldoutMaterial[];
}
