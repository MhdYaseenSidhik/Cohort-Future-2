"""Extends manifest.json and SCHEMA.md with the S-2 data slice. Run after build_s2.py."""
import json, os, datetime
W = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(W, '..', '..', 'public', 'data')
NOW = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
INTEG = '6b098812984d26076b4cfd84'
ck = json.load(open(os.path.join(W, 'checks_s2.json')))
sql = {n: open(os.path.join(W, n + '.sql')).read().strip() for n in ['consumption', 'calendar']}
sql['planvsactual'] = ("SELECT b.calendar_month AS month, b.plant_id, b.material_group, b.material_type, g.base_uom AS uom, b.shutdown_driven, b.plan_value_inr, b.actual_po_value_inr, b.actual_gr_value_inr, b.variance_inr, CASE WHEN b.plan_value_inr = 0 THEN NULL ELSE ROUND(b.variance_inr / b.plan_value_inr * 100, 2) END AS variance_pct FROM public.business_plan_vs_actual b JOIN public.ref_material_group g ON g.material_group = b.material_group WHERE b.plant_id = 'HZL_DEMO_01' AND b.material_type IN ('ZSPR','ZSPN') ORDER BY b.calendar_month, b.material_group, b.material_type, b.shutdown_driven")
src = {
    'consumption_daily.json': dict(integrationId=INTEG, syncId='d3af022b-bd19-4210-bd74-541a43641734', assetId='6b0e9b3ed70feace5a98be72', sql=sql['consumption']),
    'shutdown_calendar.json': dict(integrationId=INTEG, syncId='bbda12a7-7be5-4e39-b14f-329ea3498cd5', assetId='6b11531fea482f3b9ef01e5a', sql=sql['calendar']),
    'plan_vs_actual.json': dict(integrationId=INTEG, syncId='bed7cbdc-9545-4c7f-84e1-bc3421b14cf2', assetId='6b0d85620cfd49bd705dd39c', sql=sql['planvsactual']),
}
rows = {'consumption_daily.json': 73050, 'shutdown_calendar.json': 21912, 'plan_vs_actual.json': 687}

# ---- manifest ----
mp = os.path.join(D, 'manifest.json')
m = json.load(open(mp))
m['files'] = [f for f in m['files'] if f['name'] not in src]
for n, s in src.items():
    p = os.path.join(D, n)
    json.load(open(p))  # parses
    m['files'].append({'name': n, 'rows': rows[n], 'source': s, 'generatedAt': NOW, 'bytes': os.path.getsize(p),
                       'checks': ck[n.replace('.json', '')]})
m['generatedAt'] = NOW
m['slice'] = 'inventory-health-kpis-reorder + consumption-calendar-plan-vs-actual'
m['dataLimits'] = [
    'slow-moving, non-moving and obsolete stock are published as 0 in every month for Plant 1 (slice 1).',
    'plan_vs_actual covers 2024-01..2025-12 only; no plan values exist for 2022-2023 or for 2026.',
    '75 of 111 shutdown-driven plan_vs_actual rows have plan value 0 but real PO spend (variance % is null).',
    'Planned shutdowns and maintenance are known to 2026-12-31 (2026 shutdowns SD0049 and SD0050); there are no shutdown dates beyond 2026-12-31.',
    'Planned maintenance exists on 396 dates (736 lines) for 39 materials; most days have none (0).',
    'Every material has consumption on every day (0 zero-days); demand is therefore continuous, not intermittent.']
json.dump(m, open(mp, 'w'), indent=1)

# ---- SCHEMA.md ----
sp = os.path.join(D, 'SCHEMA.md')
s = open(sp).read()
marker = '\n# Slice 2'
if marker in s:
    s = s[:s.index(marker)]
s = s.replace('This document covers slice 1 (inventory health, KPIs, reorder). Later slices append their files (dims, consumption, plan vs actual, forecast) below.',
              'This document covers slice 1 (inventory health, KPIs, reorder) and slice 2 (daily consumption, shutdown/maintenance/seasonal calendar, plan vs actual). Later slices append their files (forecast, backtest) below.')
c, k, p = ck['consumption_daily'], ck['shutdown_calendar'], ck['plan_vs_actual']
s += f"""
# Slice 2 — consumption, planned calendar, plan vs actual (S-2)

All three files: Neon `neondb` read through Context Flow (integration `{INTEG}`), one sync at a time, tested first with `query_preview`, built by script (`.work/s2/build_s2.py`, `.work/s2/docs_s2.py`) from the downloaded sync assets (CSV, sha256 checked). `asOf` is `2025-12-31` (last data day), not the run date. `backcastIncluded` is false: `SELECT count(*) ... WHERE is_backcast_period = 'Y'` over the movement parts returned 0 rows, and the shutdown events carry `N`.

## consumption_daily.json — daily net consumption per material (quantity, in its own unit)
`{{asOf, plantId, disclaimer, from, to, days, layout, measure, materialsPerUom, materials: [{{materialId, materialGroup, materialType, uom, netConsumption: [number x {c['days']}]}}]}}`.
Columnar layout to keep the file small (293 KB instead of 5 MB as rows): `materials[i].netConsumption[k]` is the net consumption on date `from + k days`. `netConsumption` = issues (movement 261) minus reversals (262), in the material's base unit `uom` (EA, L or SET). **Quantities must only be added within one `uom`; the file has no cross-unit total.** Dense spine: every material has every day from 2022-01-01 to 2025-12-31 (1,461 days, 2024 leap day included); days without movements would be 0.
Grain: material x plant x day. **{c['rows']:,} material-days = 50 materials x 1,461 days.**
SQL (sync `d3af022b-bd19-4210-bd74-541a43641734`, asset `6b0e9b3ed70feace5a98be72`):
```sql
{sql['consumption']}
```
Checks run (all asserted in the script, SQL checks as separate `query_preview` calls):
- Date continuity: SQL range `2022-01-01..2025-12-31`, 1,461 distinct days, every material's date list equals the spine exactly (no gap, no day twice).
- Duplicate material-day rows: 0 (73,050 distinct material||date keys = 73,050 rows).
- Negative values: 0 (net consumption never below 0 in any material-day). Zero-value material-days: {c['zeroValueMaterialDays']} (every material has a net issue on every day).
- Unit consistency: each material has exactly 1 unit; 46 materials EA, 2 L, 2 SET ({json.dumps(c['unitsInScope'])}).
- Reconciliation: net consumption per unit and year equals a separate query over the raw movement parts joined to `ref_material_group.base_uom`: EA 4,882,742 / 5,223,601 / 5,615,147 / 6,008,162 (2022-2025); L 212,492 / 227,422 / 244,892 / 261,870; SET 212,506 / 228,054 / 245,041 / 262,406. Yearly mixed-unit totals 5,307,740 / 5,679,077 / 6,105,080 / 6,532,438 also match.
- Backcast: 0 rows with `is_backcast_period = 'Y'`; 75,064 movement lines (261/262) in scope.

## shutdown_calendar.json — planned shutdown, maintenance and seasonal calendar by date
`{{asOf, plantId, disclaimer, from, to, historyTo, note, shutdowns, shutdownDays, maintenance, seasonality, materialGroups}}`, covering **2022-01-01..2026-12-31** (1,826 days): the 2022-2025 history and the 2026 plan (the forecast horizon). These are the **forecast covariates known in advance** and the **chart markers**.
- `shutdowns`: `[{{shutdownId, start, end, days, status, period}}]` — 10 events, 122 shutdown days (from `dim_shutdown_event`, `planned_start_date..planned_end_date`); `period` is `history` or `forecast`. 2026: SD0049 2026-03-20..2026-04-03 (15 days) and SD0050 2026-09-16..2026-09-23 (8 days), status PLANNED.
- `shutdownDays`: `[{{date, shutdownId}}]` — one row per shutdown day (the `shutdown_day` = 1 covariate), plant-wide.
- `maintenance`: `[{{date, materialGroup, uom, plannedQty, lines}}]` — planned maintenance requirement quantity (`fact_maintenance_requirement.required_qty` on `dim_maintenance_order.requirement_date`, plant through `dim_equipment`) per material group and date, in the group's `uom`; only dates with a requirement are listed, every other date is 0. Quantities are never summed across `uom`.
- `seasonality`: `[{{month, materialGroup, seasonIndex}}]` — `seasonality_monthly.season_factor` per plant, group and month `YYYY-MM` (720 rows = 60 months x 12 groups). A ratio: never summed.
- `materialGroups`: `[{{materialGroup, uom}}]` — 12 groups and their unit.
SQL (sync `bbda12a7-7be5-4e39-b14f-329ea3498cd5`, asset `6b11531fea482f3b9ef01e5a`; the SQL has one row per date x material group = {k['dateGroupRowsInSql']:,} rows, the file is the compact form of it):
```sql
{sql['calendar']}
```
Checks run:
- Date continuity: 1,826 distinct days from 2022-01-01 to 2026-12-31 (5 years, 2024 leap day included), 12 groups x 1,826 = 21,912 rows, 0 duplicate (date, group) rows.
- Shutdown events: 10 events (8 completed 2022-2025, 2 planned in 2026), 122 days, no overlap (max 1 event per day), no gap inside an event, the flag is identical for all 12 groups on every date.
- Maintenance: 736 requirement lines = 736 distinct (order, material) lines, total quantity 48,220 (verified against a separate `query_preview`); 589 lines in history and {k['maintenanceLinesFuture2026']} in 2026; 0 negative or zero quantities; requirement dates run to 2026-12-16.
- Seasonality: 720 rows, index range {k['seasonIndexRange'][0]}..{k['seasonIndexRange'][1]}, 0 missing months, constant within a month and group.
- Unit consistency: each group has one unit (10 groups EA, LUBRICANTS L, FASTENERS SET).

## plan_vs_actual.json — monthly plan versus actual spend (INR)
`{{asOf, plantId, disclaimer, currency: "INR", from, to, varianceDefinition, totals, monthly, rows}}`.
- `rows` (**{p['rows']} rows**, month x material group x material type x shutdownDriven): `{{month (YYYY-MM), plantId, materialGroup, materialType, uom, shutdownDriven (boolean), planValueInr, actualPoValueInr, actualGrValueInr, varianceInr, variancePct}}`. `varianceInr = planValueInr - actualPoValueInr` (positive = spent under plan); `variancePct = varianceInr / planValueInr x 100`, null when the plan is 0. **Percentages are never added**; recompute from the INR sums. INR is additive; `uom` is descriptive only and is not used in any sum.
- `monthly` (24 rows): INR sums per month (`planValueInr, actualPoValueInr, actualGrValueInr, varianceInr`, `variancePct` recomputed from the sums, plus the shutdown-driven plan and PO part).
- `totals`: 2024-01..2025-12 INR sums: plan {p['totals']['planValueInr']:,.2f}; actual PO {p['totals']['actualPoValueInr']:,.2f}; actual GR {p['totals']['actualGrValueInr']:,.2f}; variance {p['totals']['varianceInr']:,.2f} ({p['totals']['variancePct']}% of plan).
SQL (sync `bed7cbdc-9545-4c7f-84e1-bc3421b14cf2`, asset `6b0d85620cfd49bd705dd39c`):
```sql
{sql['planvsactual']}
```
Checks run: 687 rows = 687 distinct (month, group, type, shutdown flag) keys; 24 months 2024-01..2025-12 with no month missing; 0 null and 0 negative plan, PO or GR values; `variance_inr = plan - PO` on every row (tolerance 0.02); file totals equal a separate `query_preview` SUM over `business_plan_vs_actual` for the plant and scope (plan 77,031,425,398.67; PO 76,628,592,013.08; GR 77,233,003,376.92; variance 402,833,385.59); the monthly rows add up to the totals. Only HZL_DEMO_01 (no ALL_PLANTS rows exist in this table for the scope).

## Flagged: what the data cannot support
- **Plan values are missing for 2022-2023 and for 2026.** `business_plan_vs_actual` holds 2024-01..2025-12 only; the plan-vs-actual page can only show those 24 months.
- **{p['zeroPlanRows']} of 111 shutdown-driven rows have a plan of 0 but real PO spend** (all {p['zeroPlanRowsWithActualSpend']} of them have actual PO or GR value). Their `variancePct` is null; their variance is the whole spend as an overrun. The source does not plan shutdown spend separately in those months, so the dashboard must show them as unplanned shutdown spend, not as a 100 % overrun.
- **Actual PO and goods-receipt values are not the same event**: GR can be 0 in a month where PO is large and the reverse (timing). The variance is defined against PO value only; GR is shown for reference.
- **Shutdown dates stop at 2026-12-31.** Beyond that the calendar holds no planned shutdowns; no shutdown can be assumed. All 2026 shutdowns are PLANNED (not yet executed).
- **Planned maintenance quantity is sparse**: 396 dates carry a requirement (0 on all other days); it is a quantity per material group in its own unit, so there is no plant-wide quantity total.
- **Seasonality 2026 is a source plan** (`is_forecast_period = 'Y'` from 2026-01); it is used as given.
- **No zero or negative consumption days exist**, so the consumption series has no intermittent demand and no net reversal day to show; zero-demand periods during shutdowns do not appear in the history (the history is continuous at the material-day level).
- No missing shutdown dates were found in history or 2026: every event has a start and end date.
"""
open(sp, 'w').write(s)
print('manifest files:', [f['name'] for f in m['files']])
