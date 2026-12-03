"""S-2 data slice: consumption_daily, shutdown_calendar, plan_vs_actual. Reads the CSVs downloaded from Context Flow sync assets."""
import pandas as pd, json, os, datetime, math

W = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(W, '..', '..', 'public', 'data')
DISC = "Simulated POC figure. Not actual Vedanta or Hindustan Zinc performance and not a claim of realised savings."
PLANT = 'HZL_DEMO_01'
ASOF = '2025-12-31'
NOW = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
checks = {}


def num(v, nd=None):
    if v is None or (isinstance(v, float) and math.isnan(v)):
        return None
    v = float(v)
    if nd is not None:
        v = round(v, nd)
    return int(v) if v == int(v) and abs(v) < 1e15 else v


def dump(name, obj):
    with open(os.path.join(OUT, name), 'w') as f:
        json.dump(obj, f, separators=(',', ':'), ensure_ascii=False)


# ---------------- consumption_daily ----------------
c = pd.read_csv(os.path.join(W, 'consumption.csv'), dtype={'net_consumption': float})
days = pd.date_range(c.date.min(), c.date.max(), freq='D')
assert c.date.min() == '2022-01-01' and c.date.max() == ASOF and len(days) == 1461
assert c.date.nunique() == 1461
assert c.material_id.nunique() == 50 and len(c) == 50 * 1461 == 73050
assert not c.duplicated(['material_id', 'date']).any(), 'duplicate material-day rows'
assert (c.net_consumption >= 0).all(), 'negative net consumption'
assert (c.plant_id == PLANT).all() and c.material_type.isin(['ZSPR', 'ZSPN']).all()
assert c.groupby('material_id').uom.nunique().max() == 1, 'a material has more than one unit'
assert c.groupby('material_id').date.count().eq(1461).all(), 'gap in a material series'
# every material's dates are exactly the expected spine
spine = [d.strftime('%Y-%m-%d') for d in days]
mats = []
for mid, g in c.groupby('material_id', sort=True):
    g = g.sort_values('date')
    assert list(g.date) == spine, f'date spine mismatch {mid}'
    first = g.iloc[0]
    mats.append({'materialId': mid, 'materialGroup': first.material_group, 'materialType': first.material_type,
                 'uom': first.uom, 'netConsumption': [num(x) for x in g.net_consumption]})
# totals per unit and year (reconciled with a separate Context Flow query_preview on the raw movements)
c['yr'] = c.date.str[:4]
tot = c.groupby(['uom', 'yr']).net_consumption.sum().round(0).astype(int)
src = {('EA', '2022'): 4882742, ('EA', '2023'): 5223601, ('EA', '2024'): 5615147, ('EA', '2025'): 6008162,
       ('L', '2022'): 212492, ('L', '2023'): 227422, ('L', '2024'): 244892, ('L', '2025'): 261870,
       ('SET', '2022'): 212506, ('SET', '2023'): 228054, ('SET', '2024'): 245041, ('SET', '2025'): 262406}
assert {k: int(v) for k, v in tot.items()} == src, (tot.to_dict(), src)
assert int(round(c.net_consumption.sum())) == 23624335
zero_days = int((c.net_consumption == 0).sum())
checks['consumption_daily'] = {
    'rows': len(c), 'materials': 50, 'days': 1461, 'from': '2022-01-01', 'to': ASOF,
    'duplicateMaterialDays': 0, 'negativeValues': 0, 'zeroValueMaterialDays': zero_days,
    'unitsPerMaterial': 1, 'unitsInScope': sorted(c.uom.unique().tolist()),
    'totalByUnitAndYearMatchesSource': {f'{k[0]} {k[1]}': int(v) for k, v in tot.items()},
    'grandTotalMixedUnits_notPublished': int(round(c.net_consumption.sum()))}
byuom = c.groupby('uom').material_id.nunique().to_dict()
dump('consumption_daily.json', {
    'asOf': ASOF, 'plantId': PLANT, 'disclaimer': DISC, 'from': '2022-01-01', 'to': ASOF, 'days': 1461,
    'layout': 'columnar: materials[i].netConsumption[k] is the net consumption (261 minus 262) of materials[i] on date from + k days, in materials[i].uom',
    'measure': 'net_consumption', 'materialsPerUom': byuom, 'materials': mats})

# ---------------- shutdown_calendar ----------------
k = pd.read_csv(os.path.join(W, 'calendar.csv'), dtype={'shutdown_id': str, 'shutdown_status': str})
assert k.date.min() == '2022-01-01' and k.date.max() == '2026-12-31' and k.date.nunique() == 1826
assert not k.duplicated(['date', 'material_group']).any()
assert k.material_group.nunique() == 12 and len(k) == 12 * 1826
assert (k.planned_maintenance_qty >= 0).all() and k.season_index.notna().all()
assert int(round(k.planned_maintenance_qty.sum())) == 48220 and int(k.planned_maintenance_lines.sum()) == 736
assert k.shutdown_events.max() == 1, 'overlapping shutdown events'
# shutdown flag must be plant-wide: identical across groups for each date
fl = k.groupby('date').agg(s=('shutdown_day', 'nunique'), sid=('shutdown_id', lambda x: x.fillna('-').nunique()))
assert fl.s.max() == 1 and fl.sid.max() == 1
# season index constant within a month and group
k['month'] = k.date.str[:7]
assert k.groupby(['month', 'material_group']).season_index.nunique().max() == 1
# shutdown events from the day flags
dd = k.drop_duplicates('date').sort_values('date')
events = []
for sid, g in dd[dd.shutdown_day == 1].groupby('shutdown_id'):
    ds = g.date.tolist()
    a, b = datetime.date.fromisoformat(ds[0]), datetime.date.fromisoformat(ds[-1])
    assert (b - a).days + 1 == len(ds), f'shutdown {sid} has a gap'
    events.append({'shutdownId': sid, 'start': ds[0], 'end': ds[-1], 'days': len(ds),
                   'status': g.shutdown_status.iloc[0], 'period': 'history' if ds[-1] <= ASOF else 'forecast'})
events.sort(key=lambda e: e['start'])
assert len(events) == 10 and sum(e['days'] for e in events) == 122
shut_days = [{'date': r.date, 'shutdownId': (r.shutdown_id if r.shutdown_day == 1 else None)} for r in dd.itertuples()
             if r.shutdown_day == 1]
maint = k[k.planned_maintenance_lines > 0].sort_values(['date', 'material_group'])
maint_rows = [{'date': r.date, 'materialGroup': r.material_group, 'uom': r.uom,
               'plannedQty': num(r.planned_maintenance_qty), 'lines': int(r.planned_maintenance_lines)}
              for r in maint.itertuples()]
seas = k.drop_duplicates(['month', 'material_group']).sort_values(['month', 'material_group'])
seas_rows = [{'month': r.month, 'materialGroup': r.material_group, 'seasonIndex': round(float(r.season_index), 4)}
             for r in seas.itertuples()]
assert len(seas_rows) == 720
m_hist = int(maint[maint.date <= ASOF].planned_maintenance_lines.sum())
m_fut = int(maint[maint.date > ASOF].planned_maintenance_lines.sum())
groups = k.drop_duplicates('material_group')[['material_group', 'uom']].sort_values('material_group')
dump('shutdown_calendar.json', {
    'asOf': ASOF, 'plantId': PLANT, 'disclaimer': DISC, 'from': '2022-01-01', 'to': '2026-12-31', 'historyTo': ASOF,
    'note': 'Planned calendar for the plant by date. History is 2022-01-01..2025-12-31; 2026 is the planned future (forecast horizon). '
            'These are the covariates known in advance for the forecast: shutdown_day, planned_maintenance_qty (per material group, in its unit), season_index.',
    'shutdowns': events, 'shutdownDays': shut_days, 'maintenance': maint_rows, 'seasonality': seas_rows,
    'materialGroups': [{'materialGroup': r.material_group, 'uom': r.uom} for r in groups.itertuples()]})
checks['shutdown_calendar'] = {
    'days': 1826, 'from': '2022-01-01', 'to': '2026-12-31', 'groups': 12, 'dateGroupRowsInSql': len(k), 'duplicateDateGroupRows': 0,
    'shutdownEvents': len(events), 'shutdownDays': 122, 'overlappingEvents': 0, 'gapsInsideAnEvent': 0,
    'shutdownFlagIdenticalAcrossGroups': True, 'plannedMaintenanceQtyTotal': 48220, 'plannedMaintenanceLines': 736,
    'maintenanceLinesHistory': m_hist, 'maintenanceLinesFuture2026': m_fut, 'negativeQty': 0,
    'seasonRowsMonthGroup': 720, 'seasonIndexRange': [round(float(k.season_index.min()), 4), round(float(k.season_index.max()), 4)],
    'missingSeasonIndex': 0, 'seasonConstantWithinMonth': True}

# ---------------- plan_vs_actual ----------------
p = pd.read_csv(os.path.join(W, 'planvsactual.csv'), dtype={'shutdown_driven': str})
assert len(p) == 687 and p.month.nunique() == 24 and p.month.min() == '2024-01' and p.month.max() == '2025-12'
assert not p.duplicated(['month', 'material_group', 'material_type', 'shutdown_driven']).any()
assert (p.plant_id == PLANT).all()
for col in ['plan_value_inr', 'actual_po_value_inr', 'actual_gr_value_inr']:
    assert p[col].notna().all() and (p[col] >= 0).all()
# variance definition: variance = plan - actual PO value
assert ((p.plan_value_inr - p.actual_po_value_inr - p.variance_inr).abs() < 0.02).all(), 'variance != plan - PO'
zero_plan = p[p.plan_value_inr == 0]
assert zero_plan.variance_pct.isna().all()
assert abs(p.plan_value_inr.sum() - 77031425398.67) < 1 and abs(p.actual_po_value_inr.sum() - 76628592013.08) < 1
assert abs(p.actual_gr_value_inr.sum() - 77233003376.92) < 1 and abs(p.variance_inr.sum() - 402833385.59) < 1
rows = [{'month': r.month, 'plantId': r.plant_id, 'materialGroup': r.material_group, 'materialType': r.material_type,
         'uom': r.uom, 'shutdownDriven': r.shutdown_driven == 'Y', 'planValueInr': num(r.plan_value_inr, 2),
         'actualPoValueInr': num(r.actual_po_value_inr, 2), 'actualGrValueInr': num(r.actual_gr_value_inr, 2),
         'varianceInr': num(r.variance_inr, 2), 'variancePct': num(r.variance_pct, 2)} for r in p.itertuples()]
mo = p.groupby('month')[['plan_value_inr', 'actual_po_value_inr', 'actual_gr_value_inr', 'variance_inr']].sum().round(2)
sd = p[p.shutdown_driven == 'Y'].groupby('month')[['plan_value_inr', 'actual_po_value_inr', 'actual_gr_value_inr']].sum().round(2)
monthly = []
for mth, r in mo.iterrows():
    s = sd.loc[mth] if mth in sd.index else None
    monthly.append({'month': mth, 'planValueInr': num(r.plan_value_inr, 2), 'actualPoValueInr': num(r.actual_po_value_inr, 2),
                    'actualGrValueInr': num(r.actual_gr_value_inr, 2), 'varianceInr': num(r.variance_inr, 2),
                    'variancePct': num(r.variance_inr / r.plan_value_inr * 100, 2) if r.plan_value_inr else None,
                    'shutdownDrivenPlanValueInr': num(s.plan_value_inr, 2) if s is not None else 0,
                    'shutdownDrivenActualPoValueInr': num(s.actual_po_value_inr, 2) if s is not None else 0})
tp, tpo, tgr = p.plan_value_inr.sum(), p.actual_po_value_inr.sum(), p.actual_gr_value_inr.sum()
totals = {'planValueInr': round(tp, 2), 'actualPoValueInr': round(tpo, 2), 'actualGrValueInr': round(tgr, 2),
          'varianceInr': round(p.variance_inr.sum(), 2), 'variancePct': round((tp - tpo) / tp * 100, 2)}
assert abs(sum(m['planValueInr'] for m in monthly) - tp) < 1
dump('plan_vs_actual.json', {
    'asOf': ASOF, 'plantId': PLANT, 'disclaimer': DISC, 'currency': 'INR', 'from': '2024-01', 'to': '2025-12',
    'varianceDefinition': 'varianceInr = planValueInr - actualPoValueInr (positive = under plan). variancePct = varianceInr / planValueInr x 100, null when plan is 0. Percentages are never summed; recompute from the INR sums.',
    'totals': totals, 'monthly': monthly, 'rows': rows})
checks['plan_vs_actual'] = {
    'rows': len(p), 'months': 24, 'from': '2024-01', 'to': '2025-12', 'duplicateKeys': 0, 'nullValues': 0, 'negativeValues': 0,
    'zeroPlanRows': len(zero_plan), 'zeroPlanRowsWithActualSpend': int(((zero_plan.actual_po_value_inr > 0) | (zero_plan.actual_gr_value_inr > 0)).sum()),
    'zeroPlanRowsAllShutdownDriven': bool((zero_plan.shutdown_driven == 'Y').all()), 'varianceEqualsPlanMinusPo': True,
    'totals': totals, 'sourceTotalsMatch': True,
    'unitNote': 'INR only; uom on each row is the unit of the material group and is not used in any sum'}

json.dump(checks, open(os.path.join(W, 'checks_s2.json'), 'w'), indent=1)
print(json.dumps(checks, indent=1))
