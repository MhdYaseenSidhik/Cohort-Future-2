# Dashboard data contract — Plant 1 (HZL_DEMO_01), material types ZSPR and ZSPN

> **Simulated POC figure. Not actual Vedanta or Hindustan Zinc performance and not a claim of realised savings.**
> This disclaimer is carried in `manifest.json` and in every data file as `disclaimer`.

Source: Neon database `neondb` (schema `public`) read only through Context Flow (integration `6b098812984d26076b4cfd84`), one sync at a time. Scope: `plant_id = 'HZL_DEMO_01'`, `dim_material.material_type IN ('ZSPR','ZSPN')`.
Files are written by script from the downloaded sync assets, never by hand. JSON numbers are numbers, dates are `YYYY-MM-DD`, months are `YYYY-MM`, missing values are `null`.
`asOf` is a data date (the source's `as_of_date`, `2025-12-31`), not the run date.

**Units rule.** Every quantity carries its unit of measure `uom` (EA, L or SET, from `ref_material_group.base_uom`). Quantities are only ever added within one `uom`; the files never contain a quantity total across units. INR values are additive. Ratios, percentages and days (`*_PCT`, `INVENTORY_TURNOVER`, `DAYS_ON_HAND`) are never added. `ALL_PLANTS` rows in `kpis.json` are the portfolio value published by the source and must not be summed with plant rows.

This document covers slice 1 (inventory health, KPIs, reorder) and slice 2 (daily consumption, shutdown/maintenance/seasonal calendar, plan vs actual). Later slices append their files (forecast, backtest) below.

## manifest.json
`{schemaVersion, generatedAt, asOf, disclaimer, plantId, materialTypes, backcastIncluded, files: [{name, rows, bytes, generatedAt, source: {integrationId, syncId, assetId, sql}}], forecast: null}`. `backcastIncluded` is false for this slice: the queried tables (inventory_classification, inventory_kpi_monthly, reorder_recommendation) are derived views of the as-of date; the `is_backcast_period` flag on the movement facts is checked when the consumption slice is added.

## materials.json — stock by material (quantity first, INR second)
`{asOf, plantId, disclaimer, rows: [...]}`, one row per material x plant (storage locations summed), **50 rows**.
Row fields: `materialId, plantId, description, materialGroup, materialType, uom, criticality, abcClass, xyzClass, movementClass, inventoryStatus` (NORMAL | UNDERSTOCK | CRITICAL_SHORTAGE), `availableQty` (in `uom`), `valueInr` (INR), `daysOnHand` (days), `daysSinceLastConsumption` (days), `safetyStockQty, reorderPointQty, maxStockQty, trailing12mDemandQty` (all in `uom`).
SQL (sync `061566a9-b9ac-4842-9e41-66f3935d910c`, asset `6b115120ea482f3b9ef01e58`):
```sql
SELECT ic.material_id, ic.plant_id, dm.material_description AS description, dm.material_group, dm.material_type, g.base_uom AS uom, dm.criticality, ic.abc_class, ic.xyz_class, ic.movement_class, ic.inventory_status, SUM(ic.available_qty) AS available_qty, SUM(ic.inventory_value_inr) AS value_inr, MAX(ic.days_on_hand) AS days_on_hand, MAX(ic.days_since_last_consumption) AS days_since_last_consumption, MAX(ic.safety_stock_qty) AS safety_stock_qty, MAX(ic.reorder_point_qty) AS reorder_point_qty, MAX(ic.max_stock_qty) AS max_stock_qty, MAX(ic.trailing_12m_demand_qty) AS trailing_12m_demand_qty, to_char(MAX(ic.as_of_date),'YYYY-MM-DD') AS as_of_date FROM public.inventory_classification ic JOIN public.dim_material dm ON dm.material_id = ic.material_id JOIN public.ref_material_group g ON g.material_group = dm.material_group WHERE ic.plant_id = 'HZL_DEMO_01' AND dm.material_type IN ('ZSPR','ZSPN') GROUP BY ic.material_id, ic.plant_id, dm.material_description, dm.material_group, dm.material_type, g.base_uom, dm.criticality, ic.abc_class, ic.xyz_class, ic.movement_class, ic.inventory_status ORDER BY ic.material_id
```
Checks run:
- 50 rows = 50 distinct materials; no duplicate (materialId, plantId); every row plant HZL_DEMO_01 and type ZSPR/ZSPN; one `as_of_date` (2025-12-31).
- Quantity per unit reconciled to the source with a separate Context Flow `query_preview` GROUP BY (material_type, uom, movement_class, inventory_status): EA 734776, L 44038, SET 26806 — equal to the file's sums per `uom`.
- Value total INR 4,767,976,378.26 equals the source total INR 4,767,976,378.26 (difference < 1) and equals the source KPI `GROSS_INVENTORY_VALUE_INR` for 2025-12 (asserted).
Reconciliation query (separate from the sync SQL):
```sql
SELECT dm.material_type, g.base_uom AS uom, ic.movement_class, ic.inventory_status, count(DISTINCT ic.material_id) AS materials, SUM(ic.available_qty) AS qty, SUM(ic.inventory_value_inr) AS value_inr FROM public.inventory_classification ic JOIN public.dim_material dm ON dm.material_id = ic.material_id JOIN public.ref_material_group g ON g.material_group = dm.material_group WHERE ic.plant_id = 'HZL_DEMO_01' AND dm.material_type IN ('ZSPR','ZSPN') GROUP BY 1,2,3,4 ORDER BY 1,2,3,4
```

## stock_health.json — inventory health summary
`{asOf, plantId, disclaimer, note, byInventoryStatus, byMovementClass, byMaterialType, byMaterialGroup, valueClasses, consumptionRecency}`.
- `by*` arrays: `{key | materialType | materialGroup, uom, materials, availableQty, valueInr}` — one row per group **and uom**, so quantity is never summed across units.
- `valueClasses`: `slowMoving`, `nonMoving`, `obsolete`, each `{valueInr, sharePct, kpiCodes, month, valueInrTrend: [{month, value}]}` from `inventory_kpi_monthly` (`SLOW_MOVING_*`, `NON_MOVING_*`, `OBSOLETE_*`), plus `grossInventoryValueInr` and `grossInventoryQty` (mixed units as published; shown for reference only).
- `consumptionRecency`: counts of materials with `daysSinceLastConsumption` over 90 and 365 days.
Derived from `materials.json` rows (same SQL and sync as above) and `kpis.json` rows; no extra query.
Checks: per-group value and quantity re-added from the 50 material rows; INR over all status groups = 4,767,976,378.26 = materials total. **Data limit:** the source publishes slow-moving, non-moving and obsolete value and share as **0 in every month** for Plant 1 and every material is `ACTIVE`; there is no quantity for these classes in the source. The dashboard must show them as 0, not infer a split.

## kpis.json — inventory KPIs and monthly trends
`{asOf (last month), disclaimer, catalog: [{code, label, uom, direction, definition, additive}], latest: [{kpiCode, plantId, month, value, previousMonthValue, sameMonthLastYearValue}], rows: [{month, plantId, kpiCode, value, uom, scenario}]}`.
`uom` is INR, QTY, COUNT, PCT, DAYS or RATIO; `direction` is `higher_is_better`, `lower_is_better` or `neutral`; `additive` is true only for INR and COUNT. `scenario` is `SIMULATED_BASELINE` on every row. `plantId` is HZL_DEMO_01 or ALL_PLANTS (kept: portfolio figure from the source).
SQL (sync `e5f7c8db-08b3-4275-b215-18c84e05b08f`, asset `6b0d84ea0cfd49bd705dd398`):
```sql
SELECT posting_month AS month, plant_id, kpi_code, kpi_value, kpi_uom, scenario_label AS scenario FROM public.inventory_kpi_monthly WHERE plant_id IN ('HZL_DEMO_01','ALL_PLANTS') ORDER BY posting_month, plant_id, kpi_code, scenario_label
```
Checks run: 2092 rows = 2 plants x 1,046 rows each ({'ALL_PLANTS': 1046, 'HZL_DEMO_01': 1046}); 25 KPI codes, each with a catalog entry whose `uom` equals the source `kpi_uom` (asserted); months 2022-01..2025-12 (48 months; ratio/PCT/DAYS KPIs start 2022-12 as 37 months, as published); a single scenario; the 2025-12 GROSS_INVENTORY_VALUE_INR equals the sum of material values in materials.json.

## reorder.json — what needs reordering
`{asOf, plantId, disclaimer, summaryByPriorityAndUom: [{priority, uom, lines, recommendedQty, estimatedValueInr}], rows: [...]}`, **18 rows**, sorted HIGH, MEDIUM, LOW then by estimated value.
Row fields: `recommendationId, materialId, description, plantId, materialGroup, materialType, uom, criticality, priority` (HIGH | MEDIUM | LOW), `recommendedPrDate, recommendedQty` (in `uom`), `estimatedValueInr` (INR), `availableQty, openPrQty, openPoQty, safetyStockQty, reorderPointQty` (in `uom`), `reason` (source text), `shutdownId` (null when not shutdown driven).
SQL (sync `a2ac5633-1148-4a38-98f1-18ceec139e9b`, asset `6b11513dea482f3b9ef01e59`):
```sql
SELECT r.recommendation_id, r.material_id, r.plant_id, dm.material_group, dm.material_type, g.base_uom AS uom, dm.criticality, r.priority, to_char(r.recommended_pr_date,'YYYY-MM-DD') AS recommended_pr_date, r.recommended_qty, r.estimated_value_inr, r.available_qty, r.open_pr_qty, r.open_po_qty, r.safety_stock_qty, r.reorder_point_qty, r.recommendation_reason AS reason, r.shutdown_id, to_char(r.as_of_date,'YYYY-MM-DD') AS as_of_date FROM public.reorder_recommendation r JOIN public.dim_material dm ON dm.material_id = r.material_id JOIN public.ref_material_group g ON g.material_group = dm.material_group WHERE r.plant_id = 'HZL_DEMO_01' AND dm.material_type IN ('ZSPR','ZSPN') ORDER BY r.recommendation_id
```
Checks run: 18 rows = 18 distinct recommendation ids; priorities {'LOW': 8, 'HIGH': 6, 'MEDIUM': 4}; all lines unit {'EA': 18} (so recommended quantity can be summed per `uom` only; summaries are grouped by priority and uom); every material exists in materials.json; estimated value total INR 3,373,149,208.12. 

# Slice 2 — consumption, planned calendar, plan vs actual (S-2)

All three files: Neon `neondb` read through Context Flow (integration `6b098812984d26076b4cfd84`), one sync at a time, tested first with `query_preview`, built by script (`.work/s2/build_s2.py`, `.work/s2/docs_s2.py`) from the downloaded sync assets (CSV, sha256 checked). `asOf` is `2025-12-31` (last data day), not the run date. `backcastIncluded` is false: `SELECT count(*) ... WHERE is_backcast_period = 'Y'` over the movement parts returned 0 rows.

## consumption_daily.json — daily net consumption per material (quantity, in its own unit)
`{asOf, plantId, disclaimer, from, to, days, layout, measure, materialsPerUom, materials: [{materialId, materialGroup, materialType, uom, netConsumption: [number x 1461]}]}`.
Columnar layout to keep the file small (293 KB instead of 5 MB as rows): `materials[i].netConsumption[k]` is the net consumption on date `from + k days`. `netConsumption` = issues (movement 261) minus reversals (262), in the material's base unit `uom` (EA, L or SET). **Quantities must only be added within one `uom`; the file has no cross-unit total.** Dense spine: every material has every day from 2022-01-01 to 2025-12-31 (1,461 days, 2024 leap day included); days without movements would be 0.
Grain: material x plant x day. **73,050 material-days = 50 materials x 1,461 days.**
SQL (sync `d3af022b-bd19-4210-bd74-541a43641734`, asset `6b0e9b3ed70feace5a98be72`):
```sql
WITH mv AS (SELECT m.material_id, m.posting_date, m.movement_type, m.quantity FROM (SELECT material_id, posting_date, movement_type, quantity FROM public.fact_material_movement_part_001 WHERE plant_id = 'HZL_DEMO_01' AND movement_type IN (261, 262) UNION ALL SELECT material_id, posting_date, movement_type, quantity FROM public.fact_material_movement_part_002 WHERE plant_id = 'HZL_DEMO_01' AND movement_type IN (261, 262) UNION ALL SELECT material_id, posting_date, movement_type, quantity FROM public.fact_material_movement_part_003 WHERE plant_id = 'HZL_DEMO_01' AND movement_type IN (261, 262)) m JOIN public.dim_material dm ON dm.material_id = m.material_id WHERE dm.material_type IN ('ZSPR','ZSPN')), mats AS (SELECT dm.material_id, dm.material_group, dm.material_type, g.base_uom FROM public.dim_material dm JOIN public.ref_material_group g ON g.material_group = dm.material_group WHERE dm.material_type IN ('ZSPR','ZSPN') AND dm.material_id IN (SELECT DISTINCT material_id FROM mv)), days AS (SELECT generate_series((SELECT min(posting_date) FROM mv), (SELECT max(posting_date) FROM mv), INTERVAL '1 day')::date AS d), daily AS (SELECT material_id, posting_date, SUM(CASE WHEN movement_type = 261 THEN quantity ELSE -quantity END) AS q FROM mv GROUP BY 1, 2) SELECT to_char(days.d, 'YYYY-MM-DD') AS date, 'HZL_DEMO_01' AS plant_id, mats.material_id, mats.material_group, mats.material_type, mats.base_uom AS uom, COALESCE(daily.q, 0) AS net_consumption FROM mats CROSS JOIN days LEFT JOIN daily ON daily.material_id = mats.material_id AND daily.posting_date = days.d ORDER BY mats.material_id, days.d
```
Checks run (all asserted in the script, SQL checks as separate `query_preview` calls):
- Date continuity: SQL range `2022-01-01..2025-12-31`, 1,461 distinct days, every material's date list equals the spine exactly (no gap, no day twice).
- Duplicate material-day rows: 0 (73,050 distinct material||date keys = 73,050 rows).
- Negative values: 0 (net consumption never below 0 in any material-day). Zero-value material-days: 0 (every material has a net issue on every day).
- Unit consistency: each material has exactly 1 unit; 46 materials EA, 2 L, 2 SET (["EA", "L", "SET"]).
- Reconciliation: net consumption per unit and year equals a separate query over the raw movement parts joined to `ref_material_group.base_uom`: EA 4,882,742 / 5,223,601 / 5,615,147 / 6,008,162 (2022-2025); L 212,492 / 227,422 / 244,892 / 261,870; SET 212,506 / 228,054 / 245,041 / 262,406. Yearly mixed-unit totals 5,307,740 / 5,679,077 / 6,105,080 / 6,532,438 also match.
- Backcast: 0 rows with `is_backcast_period = 'Y'`; 75,064 movement lines (261/262) in scope.

## shutdown_calendar.json — planned shutdown, maintenance and seasonal calendar by date
`{asOf, plantId, disclaimer, from, to, historyTo, note, shutdowns, shutdownDays, maintenance, seasonality, materialGroups}`, covering **2022-01-01..2026-12-31** (1,826 days): the 2022-2025 history and the 2026 plan (the forecast horizon). These are the **forecast covariates known in advance** and the **chart markers**.
- `shutdowns`: `[{shutdownId, start, end, days, status, period}]` — 10 events, 122 shutdown days (from `dim_shutdown_event`, `planned_start_date..planned_end_date`); `period` is `history` or `forecast`. 2026: SD0049 2026-03-20..2026-04-03 (15 days) and SD0050 2026-09-16..2026-09-23 (8 days), status PLANNED.
- `shutdownDays`: `[{date, shutdownId}]` — one row per shutdown day (the `shutdown_day` = 1 covariate), plant-wide.
- `maintenance`: `[{date, materialGroup, uom, plannedQty, lines}]` — planned maintenance requirement quantity (`fact_maintenance_requirement.required_qty` on `dim_maintenance_order.requirement_date`, plant through `dim_equipment`) per material group and date, in the group's `uom`; only dates with a requirement are listed, every other date is 0. Quantities are never summed across `uom`.
- `seasonality`: `[{month, materialGroup, seasonIndex}]` — `seasonality_monthly.season_factor` per plant, group and month `YYYY-MM` (720 rows = 60 months x 12 groups). A ratio: never summed.
- `materialGroups`: `[{materialGroup, uom}]` — 12 groups and their unit.
SQL (sync `bbda12a7-7be5-4e39-b14f-329ea3498cd5`, asset `6b11531fea482f3b9ef01e5a`; the SQL has one row per date x material group = 21,912 rows, the file is the compact form of it):
```sql
WITH days AS (SELECT generate_series(DATE '2022-01-01', DATE '2026-12-31', INTERVAL '1 day')::date AS d), grp AS (SELECT g.material_group, g.base_uom FROM public.ref_material_group g WHERE g.material_group IN (SELECT dm.material_group FROM public.dim_material dm WHERE dm.material_type IN ('ZSPR','ZSPN') AND dm.material_id IN (SELECT material_id FROM public.inventory_classification WHERE plant_id = 'HZL_DEMO_01'))), shut AS (SELECT s.d, min(s.shutdown_id) AS shutdown_id, min(s.status) AS shutdown_status, count(*) AS events FROM (SELECT generate_series(se.planned_start_date, se.planned_end_date, INTERVAL '1 day')::date AS d, se.shutdown_id, se.status FROM public.dim_shutdown_event se WHERE se.plant_id = 'HZL_DEMO_01') s GROUP BY s.d), maint AS (SELECT mo.requirement_date AS d, dm.material_group, SUM(fr.required_qty) AS q, COUNT(*) AS n FROM public.fact_maintenance_requirement fr JOIN public.dim_maintenance_order mo ON mo.maintenance_order_id = fr.maintenance_order_id JOIN public.dim_equipment eq ON eq.equipment_id = mo.equipment_id JOIN public.dim_material dm ON dm.material_id = fr.material_id WHERE eq.plant_id = 'HZL_DEMO_01' AND dm.material_type IN ('ZSPR','ZSPN') GROUP BY 1, 2), seas AS (SELECT material_group, calendar_month, AVG(season_factor) AS sf FROM public.seasonality_monthly WHERE plant_id = 'HZL_DEMO_01' GROUP BY 1, 2) SELECT to_char(days.d, 'YYYY-MM-DD') AS date, 'HZL_DEMO_01' AS plant_id, grp.material_group, grp.base_uom AS uom, CASE WHEN shut.d IS NULL THEN 0 ELSE 1 END AS shutdown_day, shut.shutdown_id, shut.shutdown_status, COALESCE(shut.events, 0) AS shutdown_events, COALESCE(maint.q, 0) AS planned_maintenance_qty, COALESCE(maint.n, 0) AS planned_maintenance_lines, seas.sf AS season_index FROM days CROSS JOIN grp LEFT JOIN shut ON shut.d = days.d LEFT JOIN maint ON maint.d = days.d AND maint.material_group = grp.material_group LEFT JOIN seas ON seas.material_group = grp.material_group AND seas.calendar_month = to_char(days.d, 'YYYY-MM') ORDER BY days.d, grp.material_group
```
Checks run:
- Date continuity: 1,826 distinct days from 2022-01-01 to 2026-12-31 (5 years, 2024 leap day included), 12 groups x 1,826 = 21,912 rows, 0 duplicate (date, group) rows.
- Shutdown events: 10 events (8 completed 2022-2025, 2 planned in 2026), 122 days, no overlap (max 1 event per day), no gap inside an event, the flag is identical for all 12 groups on every date.
- Maintenance: 736 requirement lines = 736 distinct (order, material) lines, total quantity 48,220 (verified against a separate `query_preview`); 589 lines in history and 147 in 2026; 0 negative or zero quantities; requirement dates run to 2026-12-16.
- Seasonality: 720 rows, index range 0.8473..1.2498, 0 missing months, constant within a month and group.
- Unit consistency: each group has one unit (10 groups EA, LUBRICANTS L, FASTENERS SET).

## plan_vs_actual.json — monthly plan versus actual spend (INR)
`{asOf, plantId, disclaimer, currency: "INR", from, to, varianceDefinition, totals, monthly, rows}`.
- `rows` (**687 rows**, month x material group x material type x shutdownDriven): `{month (YYYY-MM), plantId, materialGroup, materialType, uom, shutdownDriven (boolean), planValueInr, actualPoValueInr, actualGrValueInr, varianceInr, variancePct}`. `varianceInr = planValueInr - actualPoValueInr` (positive = spent under plan); `variancePct = varianceInr / planValueInr x 100`, null when the plan is 0. **Percentages are never added**; recompute from the INR sums. INR is additive; `uom` is descriptive only and is not used in any sum.
- `monthly` (24 rows): INR sums per month (`planValueInr, actualPoValueInr, actualGrValueInr, varianceInr`, `variancePct` recomputed from the sums, plus the shutdown-driven plan and PO part).
- `totals`: 2024-01..2025-12 INR sums: plan 77,031,425,398.67; actual PO 76,628,592,013.08; actual GR 77,233,003,376.92; variance 402,833,385.59 (0.52% of plan).
SQL (sync `bed7cbdc-9545-4c7f-84e1-bc3421b14cf2`, asset `6b0d85620cfd49bd705dd39c`):
```sql
SELECT b.calendar_month AS month, b.plant_id, b.material_group, b.material_type, g.base_uom AS uom, b.shutdown_driven, b.plan_value_inr, b.actual_po_value_inr, b.actual_gr_value_inr, b.variance_inr, CASE WHEN b.plan_value_inr = 0 THEN NULL ELSE ROUND(b.variance_inr / b.plan_value_inr * 100, 2) END AS variance_pct FROM public.business_plan_vs_actual b JOIN public.ref_material_group g ON g.material_group = b.material_group WHERE b.plant_id = 'HZL_DEMO_01' AND b.material_type IN ('ZSPR','ZSPN') ORDER BY b.calendar_month, b.material_group, b.material_type, b.shutdown_driven
```
Checks run: 687 rows = 687 distinct (month, group, type, shutdown flag) keys; 24 months 2024-01..2025-12 with no month missing; 0 null and 0 negative plan, PO or GR values; `variance_inr = plan - PO` on every row (tolerance 0.02); file totals equal a separate `query_preview` SUM over `business_plan_vs_actual` for the plant and scope (plan 77,031,425,398.67; PO 76,628,592,013.08; GR 77,233,003,376.92; variance 402,833,385.59); the monthly rows add up to the totals. Only HZL_DEMO_01 (no ALL_PLANTS rows exist in this table for the scope).

## Flagged: what the data cannot support
- **Plan values are missing for 2022-2023 and for 2026.** `business_plan_vs_actual` holds 2024-01..2025-12 only; the plan-vs-actual page can only show those 24 months.
- **75 of 111 shutdown-driven rows have a plan of 0 but real PO spend** (all 75 of them have actual PO or GR value). Their `variancePct` is null; their variance is the whole spend as an overrun. The source does not plan shutdown spend separately in those months, so the dashboard must show them as unplanned shutdown spend, not as a 100 % overrun.
- **Actual PO and goods-receipt values are not the same event**: GR can be 0 in a month where PO is large and the reverse (timing). The variance is defined against PO value only; GR is shown for reference.
- **Shutdown dates stop at 2026-12-31.** Beyond that the calendar holds no planned shutdowns; no shutdown can be assumed. All 2026 shutdowns are PLANNED (not yet executed).
- **Planned maintenance quantity is sparse**: 396 dates carry a requirement (0 on all other days); it is a quantity per material group in its own unit, so there is no plant-wide quantity total.
- **Seasonality 2026 is a source plan** (`is_forecast_period = 'Y'` from 2026-01); it is used as given.
- **No zero or negative consumption days exist**, so the consumption series has no intermittent demand and no net reversal day to show; zero-demand periods during shutdowns do not appear in the history (the history is continuous at the material-day level).
- No missing shutdown dates were found in history or 2026: every event has a start and end date.
