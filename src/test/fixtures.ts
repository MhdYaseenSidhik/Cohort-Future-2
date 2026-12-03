import type { KpisFile, Material, PlanFile, ReorderRow, StockHealthFile } from '../data/types';

const mat = (o: Partial<Material>): Material => ({
  materialId: 'M', plantId: 'HZL_DEMO_01', description: 'd', materialGroup: 'MECHANICAL', materialType: 'ZSPR', uom: 'EA',
  criticality: 'ESSENTIAL', abcClass: 'A', xyzClass: 'X', movementClass: 'ACTIVE', inventoryStatus: 'NORMAL', availableQty: 0, valueInr: 0,
  daysOnHand: 10, daysSinceLastConsumption: 1, safetyStockQty: 5, reorderPointQty: 10, maxStockQty: 100, trailing12mDemandQty: 50, ...o,
});
const rec = (o: Partial<ReorderRow>): ReorderRow => ({
  recommendationId: 'R', materialId: 'A', description: 'Bearing', plantId: 'HZL_DEMO_01', materialGroup: 'MECHANICAL', materialType: 'ZSPR', uom: 'EA',
  criticality: 'ESSENTIAL', priority: 'HIGH', recommendedPrDate: '2026-01-01', recommendedQty: 0, estimatedValueInr: 0, availableQty: 1, openPrQty: 0, openPoQty: 0,
  safetyStockQty: 5, reorderPointQty: 10, reason: 'Stock is low. Raise a PR.', shutdownId: null, ...o,
});

export const fx = {
  materials: [
    mat({ materialId: 'A', availableQty: 100, valueInr: 200, criticality: 'VITAL', inventoryStatus: 'CRITICAL_SHORTAGE' }),
    mat({ materialId: 'B', availableQty: 30, valueInr: 100, inventoryStatus: 'UNDERSTOCK' }),
    mat({ materialId: 'C', availableQty: 40, valueInr: 50, uom: 'L', materialGroup: 'LUBRICANTS' }),
  ] as Material[],
  reorder: [
    rec({ recommendationId: 'R1', materialId: 'A', priority: 'HIGH', recommendedQty: 10, estimatedValueInr: 100, criticality: 'VITAL' }),
    rec({ recommendationId: 'R2', materialId: 'B', description: 'Gasket', priority: 'MEDIUM', recommendedQty: 20, estimatedValueInr: 500, shutdownId: 'SD1' }),
  ] as ReorderRow[],
  plan: {
    asOf: '2025-12-31', disclaimer: 'sim', from: '2025-01', to: '2025-03',
    totals: { planValueInr: 300, actualPoValueInr: 250, actualGrValueInr: 200, varianceInr: 50, variancePct: 16.7 },
    monthly: [
      { month: '2025-01', planValueInr: 100, actualPoValueInr: 80, actualGrValueInr: 60, varianceInr: 20, variancePct: 20 },
      { month: '2025-02', planValueInr: 200, actualPoValueInr: 100, actualGrValueInr: 90, varianceInr: 100, variancePct: 50 },
      { month: '2025-03', planValueInr: 0, actualPoValueInr: 70, actualGrValueInr: 50, varianceInr: -70, variancePct: null },
    ],
    rows: [
      { month: '2025-01', plantId: 'HZL_DEMO_01', materialGroup: 'MECHANICAL', materialType: 'ZSPR', uom: 'EA', shutdownDriven: true, planValueInr: 100, actualPoValueInr: 80, actualGrValueInr: 60, varianceInr: 20, variancePct: 20 },
      { month: '2025-02', plantId: 'HZL_DEMO_01', materialGroup: 'MECHANICAL', materialType: 'ZSPR', uom: 'EA', shutdownDriven: false, planValueInr: 200, actualPoValueInr: 100, actualGrValueInr: 90, varianceInr: 100, variancePct: 50 },
      { month: '2025-03', plantId: 'HZL_DEMO_01', materialGroup: 'VALVES', materialType: 'ZSPR', uom: 'EA', shutdownDriven: true, planValueInr: 0, actualPoValueInr: 70, actualGrValueInr: 50, varianceInr: -70, variancePct: null },
    ],
  } as PlanFile,
  health: {
    asOf: '2025-12-31', disclaimer: 'sim', note: 'n',
    valueClasses: {
      grossInventoryValueInr: 350,
      slowMoving: { valueInr: 0, sharePct: 0, month: '2025-12', valueInrTrend: [{ month: '2025-11', value: 0 }, { month: '2025-12', value: 0 }] },
      nonMoving: { valueInr: 0, sharePct: 0, month: '2025-12', valueInrTrend: [{ month: '2025-11', value: 0 }, { month: '2025-12', value: 0 }] },
      obsolete: { valueInr: 0, sharePct: 0, month: '2025-12', valueInrTrend: [{ month: '2025-11', value: 0 }, { month: '2025-12', value: 0 }] },
    },
  } as StockHealthFile,
  kpis: {
    asOf: '2025-12',
    disclaimer: 'sim',
    catalog: [
      { code: 'GROSS_INVENTORY_VALUE_INR', label: 'Gross inventory value', uom: 'INR', direction: 'lower_is_better', definition: 'Total stock value.', additive: true },
      { code: 'INVENTORY_TURNOVER', label: 'Inventory turnover', uom: 'RATIO', direction: 'higher_is_better', definition: 'Turns.', additive: false },
    ],
    latest: [
      { kpiCode: 'GROSS_INVENTORY_VALUE_INR', plantId: 'HZL_DEMO_01', month: '2025-12', value: 350, previousMonthValue: 400, sameMonthLastYearValue: 300 },
      { kpiCode: 'INVENTORY_TURNOVER', plantId: 'HZL_DEMO_01', month: '2025-12', value: 7, previousMonthValue: 6, sameMonthLastYearValue: 8 },
    ],
    rows: [
      { month: '2025-11', plantId: 'HZL_DEMO_01', kpiCode: 'GROSS_INVENTORY_VALUE_INR', value: 400 },
      { month: '2025-12', plantId: 'HZL_DEMO_01', kpiCode: 'GROSS_INVENTORY_VALUE_INR', value: 350 },
      { month: '2025-11', plantId: 'HZL_DEMO_01', kpiCode: 'INVENTORY_TURNOVER', value: 6 },
      { month: '2025-12', plantId: 'HZL_DEMO_01', kpiCode: 'INVENTORY_TURNOVER', value: 7 },
    ],
  } as KpisFile,
  manifest: { schemaVersion: 4, generatedAt: '2026-12-03T00:00:00Z', asOf: '2025-12-31', disclaimer: 'Simulated POC figure.', plantId: 'HZL_DEMO_01', materialTypes: ['ZSPR', 'ZSPN'], files: [] },
};
