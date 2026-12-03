import json, os, datetime
W = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(W, '..', 'public', 'data')
DISC = "Simulated POC figure. Not actual Vedanta or Hindustan Zinc performance and not a claim of realised savings."
INT = '6b098812984d26076b4cfd84'
checks = json.load(open(os.path.join(W, 'checks.json')))
now = datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%SZ')

SQL_KPI = "SELECT posting_month AS month, plant_id, kpi_code, kpi_value, kpi_uom, scenario_label AS scenario FROM public.inventory_kpi_monthly WHERE plant_id IN ('HZL_DEMO_01','ALL_PLANTS') ORDER BY posting_month, plant_id, kpi_code, scenario_label"
SQL_MAT = "SELECT ic.material_id, ic.plant_id, dm.material_description AS description, dm.material_group, dm.material_type, g.base_uom AS uom, dm.criticality, ic.abc_class, ic.xyz_class, ic.movement_class, ic.inventory_status, SUM(ic.available_qty) AS available_qty, SUM(ic.inventory_value_inr) AS value_inr, MAX(ic.days_on_hand) AS days_on_hand, MAX(ic.days_since_last_consumption) AS days_since_last_consumption, MAX(ic.safety_stock_qty) AS safety_stock_qty, MAX(ic.reorder_point_qty) AS reorder_point_qty, MAX(ic.max_stock_qty) AS max_stock_qty, MAX(ic.trailing_12m_demand_qty) AS trailing_12m_demand_qty, to_char(MAX(ic.as_of_date),'YYYY-MM-DD') AS as_of_date FROM public.inventory_classification ic JOIN public.dim_material dm ON dm.material_id = ic.material_id JOIN public.ref_material_group g ON g.material_group = dm.material_group WHERE ic.plant_id = 'HZL_DEMO_01' AND dm.material_type IN ('ZSPR','ZSPN') GROUP BY ic.material_id, ic.plant_id, dm.material_description, dm.material_group, dm.material_type, g.base_uom, dm.criticality, ic.abc_class, ic.xyz_class, ic.movement_class, ic.inventory_status ORDER BY ic.material_id"
SQL_REO = "SELECT r.recommendation_id, r.material_id, r.plant_id, dm.material_group, dm.material_type, g.base_uom AS uom, dm.criticality, r.priority, to_char(r.recommended_pr_date,'YYYY-MM-DD') AS recommended_pr_date, r.recommended_qty, r.estimated_value_inr, r.available_qty, r.open_pr_qty, r.open_po_qty, r.safety_stock_qty, r.reorder_point_qty, r.recommendation_reason AS reason, r.shutdown_id, to_char(r.as_of_date,'YYYY-MM-DD') AS as_of_date FROM public.reorder_recommendation r JOIN public.dim_material dm ON dm.material_id = r.material_id JOIN public.ref_material_group g ON g.material_group = dm.material_group WHERE r.plant_id = 'HZL_DEMO_01' AND dm.material_type IN ('ZSPR','ZSPN') ORDER BY r.recommendation_id"
SQL_REC = "SELECT dm.material_type, g.base_uom AS uom, ic.movement_class, ic.inventory_status, count(DISTINCT ic.material_id) AS materials, SUM(ic.available_qty) AS qty, SUM(ic.inventory_value_inr) AS value_inr FROM public.inventory_classification ic JOIN public.dim_material dm ON dm.material_id = ic.material_id JOIN public.ref_material_group g ON g.material_group = dm.material_group WHERE ic.plant_id = 'HZL_DEMO_01' AND dm.material_type IN ('ZSPR','ZSPN') GROUP BY 1,2,3,4 ORDER BY 1,2,3,4"

files = [
 {'name': 'materials.json', 'rows': checks['materials']['rows'], 'source': {'integrationId': INT, 'syncId': '061566a9-b9ac-4842-9e41-66f3935d910c', 'assetId': '6b115120ea482f3b9ef01e58', 'sql': SQL_MAT}},
 {'name': 'stock_health.json', 'rows': None, 'source': {'integrationId': INT, 'syncId': '061566a9-b9ac-4842-9e41-66f3935d910c', 'assetId': '6b115120ea482f3b9ef01e58', 'sql': SQL_MAT, 'also': 'kpis.json (slow/non-moving/obsolete value and share)'}},
 {'name': 'kpis.json', 'rows': checks['kpis']['rows'], 'source': {'integrationId': INT, 'syncId': 'e5f7c8db-08b3-4275-b215-18c84e05b08f', 'assetId': '6b0d84ea0cfd49bd705dd398', 'sql': SQL_KPI}},
 {'name': 'reorder.json', 'rows': checks['reorder']['rows'], 'source': {'integrationId': INT, 'syncId': 'a2ac5633-1148-4a38-98f1-18ceec139e9b', 'assetId': '6b11513dea482f3b9ef01e59', 'sql': SQL_REO}},
]
# row counts from the written files
for f in files:
    d = json.load(open(os.path.join(OUT, f['name'])))
    f['rows'] = len(d['rows']) if 'rows' in d else len(d['byInventoryStatus'])
    f['generatedAt'] = now
    f['bytes'] = os.path.getsize(os.path.join(OUT, f['name']))

md = f"""# Dashboard data contract — Plant 1 (HZL_DEMO_01), material types ZSPR and ZSPN

> **{DISC}**
> This disclaimer is carried in `manifest.json` and in every data file as `disclaimer`.

Source: Neon database `neondb` (schema `public`) read only through Context Flow (integration `{INT}`), one sync at a time. Scope: `plant_id = 'HZL_DEMO_01'`, `dim_material.material_type IN ('ZSPR','ZSPN')`.
Files are written by script from the downloaded sync assets, never by hand. JSON numbers are numbers, dates are `YYYY-MM-DD`, months are `YYYY-MM`, missing values are `null`.
`asOf` is a data date (the source's `as_of_date`, `2025-12-31`), not the run date.

**Units rule.** Every quantity carries its unit of measure `uom` (EA, L or SET, from `ref_material_group.base_uom`). Quantities are only ever added within one `uom`; the files never contain a quantity total across units. INR values are additive. Ratios, percentages and days (`*_PCT`, `INVENTORY_TURNOVER`, `DAYS_ON_HAND`) are never added. `ALL_PLANTS` rows in `kpis.json` are the portfolio value published by the source and must not be summed with plant rows.

This document covers slice 1 (inventory health, KPIs, reorder). Later slices append their files (dims, consumption, plan vs actual, forecast) below.

## manifest.json
`{{schemaVersion, generatedAt, asOf, disclaimer, plantId, materialTypes, backcastIncluded, files: [{{name, rows, bytes, generatedAt, source: {{integrationId, syncId, assetId, sql}}}}], forecast: null}}`. `backcastIncluded` is false for this slice: the queried tables (inventory_classification, inventory_kpi_monthly, reorder_recommendation) are derived views of the as-of date; the `is_backcast_period` flag on the movement facts is checked when the consumption slice is added.

## materials.json — stock by material (quantity first, INR second)
`{{asOf, plantId, disclaimer, rows: [...]}}`, one row per material x plant (storage locations summed), **{checks['materials']['rows']} rows**.
Row fields: `materialId, plantId, description, materialGroup, materialType, uom, criticality, abcClass, xyzClass, movementClass, inventoryStatus` (NORMAL | UNDERSTOCK | CRITICAL_SHORTAGE), `availableQty` (in `uom`), `valueInr` (INR), `daysOnHand` (days), `daysSinceLastConsumption` (days), `safetyStockQty, reorderPointQty, maxStockQty, trailing12mDemandQty` (all in `uom`).
SQL (sync `061566a9-b9ac-4842-9e41-66f3935d910c`, asset `6b115120ea482f3b9ef01e58`):
```sql
{SQL_MAT}
```
Checks run:
- 50 rows = 50 distinct materials; no duplicate (materialId, plantId); every row plant HZL_DEMO_01 and type ZSPR/ZSPN; one `as_of_date` (2025-12-31).
- Quantity per unit reconciled to the source with a separate Context Flow `query_preview` GROUP BY (material_type, uom, movement_class, inventory_status): EA {checks['materials']['qtyByUomMatchesSource']['EA']}, L {checks['materials']['qtyByUomMatchesSource']['L']}, SET {checks['materials']['qtyByUomMatchesSource']['SET']} — equal to the file's sums per `uom`.
- Value total INR {checks['materials']['valueInrTotal']:,} equals the source total INR {checks['materials']['valueInrSourceTotal']:,} (difference < 1) and equals the source KPI `GROSS_INVENTORY_VALUE_INR` for 2025-12 (asserted).
Reconciliation query (separate from the sync SQL):
```sql
{SQL_REC}
```

## stock_health.json — inventory health summary
`{{asOf, plantId, disclaimer, note, byInventoryStatus, byMovementClass, byMaterialType, byMaterialGroup, valueClasses, consumptionRecency}}`.
- `by*` arrays: `{{key | materialType | materialGroup, uom, materials, availableQty, valueInr}}` — one row per group **and uom**, so quantity is never summed across units.
- `valueClasses`: `slowMoving`, `nonMoving`, `obsolete`, each `{{valueInr, sharePct, kpiCodes, month, valueInrTrend: [{{month, value}}]}}` from `inventory_kpi_monthly` (`SLOW_MOVING_*`, `NON_MOVING_*`, `OBSOLETE_*`), plus `grossInventoryValueInr` and `grossInventoryQty` (mixed units as published; shown for reference only).
- `consumptionRecency`: counts of materials with `daysSinceLastConsumption` over 90 and 365 days.
Derived from `materials.json` rows (same SQL and sync as above) and `kpis.json` rows; no extra query.
Checks: per-group value and quantity re-added from the 50 material rows; INR over all status groups = {checks['materials']['valueInrTotal']:,} = materials total. **Data limit:** the source publishes slow-moving, non-moving and obsolete value and share as **0 in every month** for Plant 1 and every material is `ACTIVE`; there is no quantity for these classes in the source. The dashboard must show them as 0, not infer a split.

## kpis.json — inventory KPIs and monthly trends
`{{asOf (last month), disclaimer, catalog: [{{code, label, uom, direction, definition, additive}}], latest: [{{kpiCode, plantId, month, value, previousMonthValue, sameMonthLastYearValue}}], rows: [{{month, plantId, kpiCode, value, uom, scenario}}]}}`.
`uom` is INR, QTY, COUNT, PCT, DAYS or RATIO; `direction` is `higher_is_better`, `lower_is_better` or `neutral`; `additive` is true only for INR and COUNT. `scenario` is `SIMULATED_BASELINE` on every row. `plantId` is HZL_DEMO_01 or ALL_PLANTS (kept: portfolio figure from the source).
SQL (sync `e5f7c8db-08b3-4275-b215-18c84e05b08f`, asset `6b0d84ea0cfd49bd705dd398`):
```sql
{SQL_KPI}
```
Checks run: {checks['kpis']['rows']} rows = 2 plants x 1,046 rows each ({checks['kpis']['plantRows']}); {checks['kpis']['codes']} KPI codes, each with a catalog entry whose `uom` equals the source `kpi_uom` (asserted); months {checks['kpis']['months']} (48 months; ratio/PCT/DAYS KPIs start 2022-12 as 37 months, as published); a single scenario; the 2025-12 GROSS_INVENTORY_VALUE_INR equals the sum of material values in materials.json.

## reorder.json — what needs reordering
`{{asOf, plantId, disclaimer, summaryByPriorityAndUom: [{{priority, uom, lines, recommendedQty, estimatedValueInr}}], rows: [...]}}`, **{checks['reorder']['rows']} rows**, sorted HIGH, MEDIUM, LOW then by estimated value.
Row fields: `recommendationId, materialId, description, plantId, materialGroup, materialType, uom, criticality, priority` (HIGH | MEDIUM | LOW), `recommendedPrDate, recommendedQty` (in `uom`), `estimatedValueInr` (INR), `availableQty, openPrQty, openPoQty, safetyStockQty, reorderPointQty` (in `uom`), `reason` (source text), `shutdownId` (null when not shutdown driven).
SQL (sync `a2ac5633-1148-4a38-98f1-18ceec139e9b`, asset `6b11513dea482f3b9ef01e59`):
```sql
{SQL_REO}
```
Checks run: 18 rows = 18 distinct recommendation ids; priorities {checks['reorder']['priorities']}; all lines unit {checks['reorder']['uoms']} (so recommended quantity can be summed per `uom` only; summaries are grouped by priority and uom); every material exists in materials.json; estimated value total INR {checks['reorder']['estimatedValueInrTotal']:,}. 
"""
open(os.path.join(OUT, 'SCHEMA.md'), 'w').write(md)
manifest = {'schemaVersion': 4, 'generatedAt': now, 'asOf': '2025-12-31', 'disclaimer': DISC, 'plantId': 'HZL_DEMO_01',
            'materialTypes': ['ZSPR', 'ZSPN'], 'backcastIncluded': False, 'slice': 'inventory-health-kpis-reorder',
            'files': files, 'forecast': None}
json.dump(manifest, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1)
# validation
for f in files:
    d = json.load(open(os.path.join(OUT, f['name'])))
    assert d['disclaimer'] == DISC
    print(f['name'], f['rows'], f['bytes'])
