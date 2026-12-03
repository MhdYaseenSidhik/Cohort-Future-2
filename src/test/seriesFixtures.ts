import type { ConsumptionFile, ForecastFile, ForecastMaterial, ForecastTotals, HoldoutFile, HoldoutMaterial } from '../data/seriesTypes';

const base = { plantId: 'HZL_DEMO_01', materialGroup: 'MECHANICAL', materialType: 'ZSPR' };
const SD = { shutdownId: 'SD1', start: '2026-03-20', end: '2026-04-03', days: 15, status: 'PLANNED', period: 'forecast' };

const fm = (materialId: string, uom: 'EA' | 'L', n: number, v: number): ForecastMaterial => ({
  ...base, materialId, description: `Material ${materialId}`, uom,
  predicted: new Array(n).fill(v), lower: new Array(n).fill(v - 1), upper: new Array(n).fill(v + 1),
});
const tot = (materialId: string, uom: 'EA' | 'L', d90: number, d180: number, d365: number): ForecastTotals => ({
  ...base, materialId, description: `Material ${materialId}`, uom, days90: d90, days180: d180, days365: d365,
  shutdownDayQty90: 1, shutdownDayQty180: 2, shutdownDayQty365: 3,
});

const forecast: ForecastFile = {
  available: true, reason: null, kind: 'forecast', granularity: 'day', disclaimer: 'sim', plantId: 'HZL_DEMO_01',
  experimentId: 'exp1', assetId: 'a', predictionLength: 4, forecastFrom: '2026-01-01', forecastTo: '2026-01-04', historyTo: '2025-12-31',
  horizons: [
    { label: '3 months', days: 90, from: '2026-01-01', to: '2026-03-31' },
    { label: '6 months', days: 180, from: '2026-01-01', to: '2026-06-29' },
    { label: '12 months', days: 365, from: '2026-01-01', to: '2026-12-31' },
  ],
  note: '', layout: '', shutdownFlag: [0, 0, 0, 0],
  plannedShutdownDays: [], plannedShutdownEvents: [SD],
  totals: [tot('A', 'EA', 100, 200, 400), tot('B', 'EA', 200, 400, 800), tot('C', 'L', 5, 10, 50)],
  byUom: { EA: { materials: 2, predicted: [3, 3, 3, 3], totals: { '90': 300, '180': 600, '365': 1200 } }, L: { materials: 1, predicted: [1, 1, 1, 1], totals: { '90': 5, '180': 10, '365': 50 } } },
  materials: [fm('A', 'EA', 4, 1), fm('B', 'EA', 4, 2), fm('C', 'L', 4, 1)],
};

const consumption: ConsumptionFile = {
  asOf: '2025-12-31', plantId: 'HZL_DEMO_01', disclaimer: 'sim', from: '2025-12-28', to: '2025-12-31', days: 4, layout: '', measure: 'net_consumption',
  materialsPerUom: { EA: 2, L: 1 },
  materials: [
    { ...base, materialId: 'A', uom: 'EA', netConsumption: [1, 2, 3, 4] },
    { ...base, materialId: 'B', uom: 'EA', netConsumption: [10, 20, 30, 40] },
    { ...base, materialId: 'C', uom: 'L', netConsumption: [100, 200, 300, 400] },
  ],
};

const hm = (materialId: string, uom: 'EA' | 'L', actual: number[], predicted: number[]): HoldoutMaterial => ({
  ...base, materialId, description: `Material ${materialId}`, uom, actual, predicted,
  lower: predicted.map((p) => p - 1), upper: predicted.map((p) => p + 1),
  daily: { n: 4, mae: 1, wape: 0.1, actualAvg: 1, predictedAvg: 1, bias: 0 }, total90Wape: 0, total180Wape: 0, total365Wape: 0,
});

// A: actual 10,10,10,10 predicted 12,8,10,10 ; B: actual 20,20,10,10 predicted 22,18,9,11. Unit EA sums: actual 30,30,20,20.
// Errors: A 2+2+0+0 = 4, B 2+2+1+1 = 6 -> 10 over 100 actual = 10 %. Shutdown days (idx 2,3): A 0, B 2 -> 2 / 40 = 5 %.
const holdout: HoldoutFile = {
  kind: 'backtest', granularity: 'day', disclaimer: 'sim', plantId: 'HZL_DEMO_01', experimentId: 'exp1', note: '', layout: '',
  holdoutFrom: '2025-01-01', holdoutTo: '2025-01-04', predictionLength: 4, shutdownFlag: [0, 0, 1, 1],
  shutdownDays: [{ date: '2025-01-03', shutdownId: 'SD0' }, { date: '2025-01-04', shutdownId: 'SD0' }],
  metric: { name: 'RMSE', value: 1, unit: 'x' },
  error: { overall: {} as never, byUom: {}, bandCoverage: 0.9 },
  byUom: { EA: { actual: [30, 30, 20, 20], predicted: [34, 26, 19, 21] }, L: { actual: [5, 5, 5, 5], predicted: [5, 5, 5, 5] } },
  materials: [hm('A', 'EA', [10, 10, 10, 10], [12, 8, 10, 10]), hm('B', 'EA', [20, 20, 10, 10], [22, 18, 9, 11]), hm('C', 'L', [5, 5, 5, 5], [5, 5, 5, 5])],
};

export const sf = { forecast, consumption, holdout };
