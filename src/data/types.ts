// Typed models that mirror public/data/SCHEMA.md. Field names are the file's own.
export type Uom = 'EA' | 'L' | 'SET';
export type Direction = 'higher_is_better' | 'lower_is_better' | 'neutral';
export type Criticality = 'VITAL' | 'ESSENTIAL' | 'DESIRABLE';
export type Priority = 'HIGH' | 'MEDIUM' | 'LOW';

export interface ManifestFile {
  name: string;
  rows: number;
  bytes: number;
  generatedAt?: string;
}
export interface ManifestForecast {
  experimentId: string;
  preset: string;
  engine: string;
  bestModel: string;
  granularity: string;
  predictionLength: number;
  seriesCount: number;
  forecastFrom: string;
  forecastTo: string;
  knownCovariateColumns: string[];
  metric: { name: string; value: number };
  leaderboardTop3: { model: string; metric: number }[];
  backtestError: {
    mae: number;
    wape: number;
    totalsWape: { '90': number; '180': number; '365': number };
    shutdownDays: { actualAvg: number; predictedAvg: number; wape: number };
  };
  verdictReasons: string[];
}
export interface Manifest {
  schemaVersion: number | string;
  generatedAt: string;
  asOf: string;
  disclaimer: string;
  plantId: string;
  materialTypes: string[];
  files: ManifestFile[];
  forecast?: ManifestForecast;
}

export interface Material {
  materialId: string;
  plantId: string;
  description: string;
  materialGroup: string;
  materialType: string;
  uom: Uom;
  criticality: Criticality;
  abcClass: string;
  xyzClass: string;
  movementClass: string;
  inventoryStatus: 'NORMAL' | 'UNDERSTOCK' | 'CRITICAL_SHORTAGE';
  availableQty: number;
  valueInr: number;
  daysOnHand: number;
  daysSinceLastConsumption: number;
  safetyStockQty: number;
  reorderPointQty: number;
  maxStockQty: number;
  trailing12mDemandQty: number;
}
export interface MaterialsFile { asOf: string; plantId: string; disclaimer: string; rows: Material[] }

export interface ValueClass {
  valueInr: number;
  sharePct: number;
  month: string;
  valueInrTrend: { month: string; value: number }[];
}
export interface StockHealthFile {
  asOf: string;
  disclaimer: string;
  note: string;
  valueClasses: {
    slowMoving: ValueClass;
    nonMoving: ValueClass;
    obsolete: ValueClass;
    grossInventoryValueInr: number;
  };
}

export interface KpiCatalogEntry {
  code: string;
  label: string;
  uom: 'INR' | 'QTY' | 'COUNT' | 'PCT' | 'DAYS' | 'RATIO';
  direction: Direction;
  definition: string;
  additive: boolean;
}
export interface KpiLatest {
  kpiCode: string;
  plantId: string;
  month: string;
  value: number;
  previousMonthValue: number | null;
  sameMonthLastYearValue: number | null;
}
export interface KpiRow { month: string; plantId: string; kpiCode: string; value: number }
export interface KpisFile {
  asOf: string;
  disclaimer: string;
  catalog: KpiCatalogEntry[];
  latest: KpiLatest[];
  rows: KpiRow[];
}

export interface ReorderRow {
  recommendationId: string;
  materialId: string;
  description: string;
  plantId: string;
  materialGroup: string;
  materialType: string;
  uom: Uom;
  criticality: Criticality;
  priority: Priority;
  recommendedPrDate: string;
  recommendedQty: number;
  estimatedValueInr: number;
  availableQty: number;
  openPrQty: number;
  openPoQty: number;
  safetyStockQty: number;
  reorderPointQty: number;
  reason: string;
  shutdownId: string | null;
}
export interface ReorderFile { asOf: string; disclaimer: string; rows: ReorderRow[] }

export interface PlanRow {
  month: string;
  plantId: string;
  materialGroup: string;
  materialType: string;
  uom: Uom;
  shutdownDriven: boolean;
  planValueInr: number;
  actualPoValueInr: number;
  actualGrValueInr: number;
  varianceInr: number;
  variancePct: number | null;
}
export interface PlanMonthly {
  month: string;
  planValueInr: number;
  actualPoValueInr: number;
  actualGrValueInr: number;
  varianceInr: number;
  variancePct: number | null;
}
export interface PlanFile {
  asOf: string;
  disclaimer: string;
  from: string;
  to: string;
  totals: { planValueInr: number; actualPoValueInr: number; actualGrValueInr: number; varianceInr: number; variancePct: number | null };
  monthly: PlanMonthly[];
  rows: PlanRow[];
}

import type { ConsumptionFile, ForecastFile, HoldoutFile, ShutdownCalendarFile } from './seriesTypes';

export interface DatasetMap {
  'manifest': Manifest;
  'materials': MaterialsFile;
  'stock_health': StockHealthFile;
  'kpis': KpisFile;
  'reorder': ReorderFile;
  'plan_vs_actual': PlanFile;
  'consumption_daily': ConsumptionFile;
  'shutdown_calendar': ShutdownCalendarFile;
  'forecast': ForecastFile;
  'forecast_holdout': HoldoutFile;
}
export type DatasetName = keyof DatasetMap;

export const EXPECTED_SCHEMA_VERSION = '4';
