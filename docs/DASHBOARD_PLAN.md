# Dashboard plan — slice DASH-1 (shell, inventory health, reorders, plan vs actual)

Built only from `public/data/` (see `DATA_PROFILE.md`). Base path `/Cohort-Future-2/` on Pages (`PAGES_BASE`), `/` in dev. All fetches go through `src/data/loader.ts` (`loadDataset(name)`, URL from `import.meta.env.BASE_URL`). Plant is fixed to HZL_DEMO_01 (the only plant in the data); the plant control shows it as read-only.

Money is INR second, **quantity first**: every quantity carries its `uom` (EA / L / SET) and is only ever added within one `uom`, so quantity tiles are one line per unit. Ratios, percentages, days and forecast bounds are never added. `kpis.json` `GROSS_INVENTORY_QTY` / `CONSUMPTION_QTY` are "mixed units as published" and are shown only as a flagged reference row in the scorecard, never as a headline.

Every view shows `manifest.disclaimer` (simulated POC) and the as-of date `2025-12-31`. Schema check at start: `manifest.schemaVersion` must equal `4` (SCHEMA.md era of this data); otherwise a full-page error names both versions.

## Global filters (URL query string, shareable)
`view`, `type` (ZSPR/ZSPN, from `manifest.materialTypes`), `group` (material groups from `materials.json`), `crit` (VITAL/ESSENTIAL/DESIRABLE), `from` / `to` (month range `YYYY-MM`). Plant is fixed. Each view says which filters apply to it:
- KPI tiles / scorecard (kpis.json is per plant only): **not** filtered by type, group or criticality; a banner says so plainly when one is set. Month range applies to trends.
- Stock by material (materials.json) and reorder rows: type, group, criticality.
- Plan vs actual: type, group, month range (no criticality in that file; stated).

## 1. Inventory health (`view=health`)
Purpose: where stock stands, how it is classified, and how the KPIs move.
| Element | Binding |
|---|---|
| Stock quantity tiles (one per uom) | `materials.json` rows filtered; `sum(availableQty)` per `uom`; material count; caption "EA, L, SET are different units and are not added". |
| Stock value tile | `sum(valueInr)` of filtered rows (additive INR). Unfiltered it equals `kpis` GROSS_INVENTORY_VALUE_INR 2025-12 (checked in a test). |
| Slow-moving / non-moving / obsolete tiles | `stock_health.json.valueClasses.{slowMoving,nonMoving,obsolete}`: `valueInr`, `sharePct`, 12-month sparkline from `valueInrTrend`. Shown as **₹0 / 0.0%**; note from `stock_health.note` explains the source publishes 0 for Plant 1 (a GAP, not an invented split). |
| Under-stock / shortage tile | `materials` count by `inventoryStatus` (UNDERSTOCK, CRITICAL_SHORTAGE), with the quantity per uom. |
| KPI cards (8) | `kpis.json.latest` for HZL_DEMO_01: gross inventory value, days on hand, inventory turnover, critical spare availability, stockout lines, consumption value, on-order value, PR count. Each: label, definition, unit, latest value, change vs prior month and vs same month last year (coloured by `catalog.direction`; neutral never green/red), 12-month sparkline, as-of. |
| KPI scorecard table | All 25 catalog KPIs: latest, prior month, same month LY, changes, trend sparkline, direction. Sortable by label/change. |
| KPI trend chart | Select a KPI (default gross inventory value); line over `rows` where `plantId = HZL_DEMO_01`, month range from filters; tooltip with full value. |
| Stock by status / criticality / ABC | Stacked-by-category bars; value (INR) and quantity per uom, from filtered `materials.json` rows (`inventoryStatus`, `criticality`, `abcClass`). Segmented switch picks the dimension and the measure (Quantity per unit / Value INR). Quantity measure has a unit selector. |
| Drill-down | Group table (`materialGroup`: materials, qty per uom, value INR) -> click a group -> material list (sortable: description, class, status, qty, days on hand, value) -> click a material -> detail panel (all material fields, safety/reorder/max stock vs available as a bar, its reorder recommendation if present). Breadcrumb `All groups > group > material`. |
States: skeleton tiles while `kpis.json`, `materials.json`, `stock_health.json` load; empty state when filters match 0 materials ("Clear filters"); error state with Retry naming the file.

## 2. Reorders (`view=reorder`)
Binding: `reorder.json.rows` (18). Filters: priority (chips HIGH/MEDIUM/LOW), type, group, criticality, shutdown-linked (any/yes/no), free-text search (material id or description).
- Summary strip: per priority, `lines`, `recommendedQty` per uom (from filtered rows grouped by priority and uom, never across units), `estimatedValueInr` (INR sum). Total value of filtered rows.
- Table columns: priority badge, material (id + description), group, criticality, **recommended quantity + uom**, estimated value INR, recommended PR date, available qty, open PR + PO qty, reorder point, shutdown-linked flag (`shutdownId`), reason (first sentence, row expands to the full source text). Sortable on every data column (default: priority then value desc). Sticky header, numerics right-aligned.
- Empty state when no row matches; error state on load failure.

## 3. Plan vs actual spend (`view=plan`)
Binding: `plan_vs_actual.json` (`rows`, `monthly`, `totals`). INR only (the file holds values, not quantities; stated on the page).
- Tiles over the filtered rows: plan, actual PO, actual GR (reference), variance = plan − PO, variance % **recomputed from the INR sums** (never summed). Colour: under plan (positive variance) is success, over plan is danger.
- Monthly chart: bars plan vs PO, line GR, 24 months; month range from filters; tooltip with full INR.
- Variance by month table and by material group table (plan, PO, GR, variance, variance %; null % shown as "no plan").
- Shutdown-driven spend panel: filtered rows with `shutdownDriven`; rows where plan = 0 and PO > 0 are reported as "unplanned shutdown spend" (INR), never as a 100% overrun (SCHEMA flag).
- GAP note: plan exists for 2024-01..2025-12 only.

## 4. Daily consumption (`view=consumption`)
Binding: `consumption_daily.json.materials[i].netConsumption[k]` (date = `from` + k days), `shutdown_calendar.json.shutdowns`. Material picker lists every material plus "All <unit> materials" (summed only within one unit). Date range: last 90 days, last 12 months, all 4 years (URL `range`). Chart: daily line, 7-day and 30-day trailing averages, planned shutdown periods shaded and labelled with their id, zoom slider. Monthly totals chart and table (partial months flagged). Unit shown on every figure.

## 5. Demand forecast (`view=forecast`)
Binding: `forecast.json` (`available`, `horizons`, `totals`, `byUom`, `materials[i].predicted|lower|upper`, `plannedShutdownEvents`), last 90 days of `consumption_daily.json`, model facts from `manifest.json.forecast`. Horizon selector 3 / 6 / 12 months = 90 / 180 / 365 days (URL `h`). Per-unit Plant 1 cards read the `totals` rows (sum of rows per unit; no cross-unit total). Daily chart: 90 days of actuals then forecast days to the horizon, band (10th-90th percentile) for a single material only, shutdown days shaded, dates and horizon in the subtitle. Monthly forecast totals (partial month flagged), per-material totals table (3 / 6 / 12 months and the shutdown-day quantity), model card with the backtest errors and the caveats. `available` false shows `reason` and no chart.

## 6. Forecast accuracy, backtest (`view=backtest`)
Binding: `forecast_holdout.json` (`materials[i].actual|predicted|lower|upper`, `shutdownFlag`, `shutdownDays`). Labelled "Backtest, not a forecast" on the page, chart and tables. Accuracy tiles (WAPE per day and on the 90 / 180 / 365-day totals) and a shutdown-days versus other-days table are recomputed from the held-out series of the selection, within one unit. Actual versus predicted chart with band for one material, shutdown days shaded, actual and predicted monthly totals.

## GAPS
- Slow-moving, non-moving and obsolete stock are 0 in every month for Plant 1; no material-level split exists, no quantity for these classes.
- `kpis.json` has no type/group/criticality dimension (filters do not change KPI tiles).
- No stockout alerts: `STOCKOUT_LINES` = 0; the shortage signal comes from `inventoryStatus` and reorders.
- Plan values missing outside 2024-01..2025-12.
- No `dims.json` or `inventory_summary.json` exists in this data contract; the equivalent summaries are computed from `materials.json` / `stock_health.json`.
- Forecast bounds are never added; a unit or filtered total has no band.
- The forecast model gave the shutdown/maintenance/season inputs zero importance (manifest verdict), so the shaded shutdown days are marked but do not measurably change the forecast.
