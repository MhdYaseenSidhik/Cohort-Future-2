import pandas as pd, json, os, math, datetime
W = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(W, '..', 'public', 'data')
os.makedirs(OUT, exist_ok=True)
DISC = "Simulated POC figure. Not actual Vedanta or Hindustan Zinc performance and not a claim of realised savings."
PLANT = 'HZL_DEMO_01'
NOW = datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%SZ')

def clean(v):
    if v is None or (isinstance(v, float) and math.isnan(v)): return None
    if hasattr(v, 'item'): v = v.item()
    return v

def rows(df):
    return [{k: clean(v) for k, v in r.items()} for r in df.to_dict('records')]

def dump(name, obj):
    with open(os.path.join(OUT, name), 'w') as f:
        json.dump(obj, f, separators=(',', ':'), ensure_ascii=False)

checks = {}
# ---------- materials ----------
m = pd.read_csv(os.path.join(W, 'materials.csv'))
asof = m.as_of_date.max()
assert m.as_of_date.nunique() == 1
assert not m.duplicated(['material_id', 'plant_id']).any()
assert (m.plant_id == PLANT).all() and m.material_type.isin(['ZSPR', 'ZSPN']).all()
mat = m.rename(columns={})
mat_rows = []
for r in rows(mat.drop(columns=['as_of_date'])):
    mat_rows.append({
        'materialId': r['material_id'], 'plantId': r['plant_id'], 'description': r['description'],
        'materialGroup': r['material_group'], 'materialType': r['material_type'], 'uom': r['uom'],
        'criticality': r['criticality'], 'abcClass': r['abc_class'], 'xyzClass': r['xyz_class'],
        'movementClass': r['movement_class'], 'inventoryStatus': r['inventory_status'],
        'availableQty': r['available_qty'], 'valueInr': round(r['value_inr'], 2),
        'daysOnHand': r['days_on_hand'], 'daysSinceLastConsumption': r['days_since_last_consumption'],
        'safetyStockQty': r['safety_stock_qty'], 'reorderPointQty': r['reorder_point_qty'],
        'maxStockQty': r['max_stock_qty'], 'trailing12mDemandQty': r['trailing_12m_demand_qty']})
dump('materials.json', {'asOf': asof, 'plantId': PLANT, 'disclaimer': DISC, 'rows': mat_rows})

# totals per uom reconciled with the source GROUP BY read through Context Flow query_preview in this run
src_qty = {'EA': 308283 + 10467 + 6818 + 398998 + 10210, 'L': 24742 + 19296, 'SET': 25619 + 1187}
src_val = 1860341593.64 + 97011848.94 + 9562535.58 + 4202028.38 + 32652424.7 + 2699696375.62 + 56997370.8 + 7055775.36 + 456425.24
got_qty = m.groupby('uom').available_qty.sum().to_dict()
assert {k: round(v) for k, v in got_qty.items()} == src_qty, (got_qty, src_qty)
assert abs(m.value_inr.sum() - src_val) < 1, (m.value_inr.sum(), src_val)
checks['materials'] = {'rows': len(m), 'qtyByUomMatchesSource': src_qty, 'valueInrTotal': round(m.value_inr.sum(), 2),
                       'valueInrSourceTotal': round(src_val, 2)}

# ---------- stock_health (by status / movement class, per uom; never sums qty across uom) ----------
def group(cols):
    g = m.groupby(cols).agg(materials=('material_id', 'nunique'), availableQty=('available_qty', 'sum'),
                            valueInr=('value_inr', 'sum')).reset_index()
    g['valueInr'] = g.valueInr.round(2)
    return rows(g)
by_status = group(['inventory_status', 'uom'])
by_move = group(['movement_class', 'uom'])
by_type = group(['material_type', 'uom'])
by_group = group(['material_group', 'uom'])
for lst, ks in ((by_status, 'inventory_status'), (by_move, 'movement_class')):
    for x in lst:
        x['key'] = x.pop(ks)
        x['availableQty'] = clean(x['availableQty'])
# KPI-based slow/non-moving/obsolete are value-based (INR); source has no quantity for them.
k = pd.read_csv(os.path.join(W, 'kpis.csv'))
assert (k.scenario == 'SIMULATED_BASELINE').all()
lastm = k[k.plant_id == PLANT].month.max()
def kv(code, month=lastm, plant=PLANT):
    s = k[(k.plant_id == plant) & (k.kpi_code == code) & (k.month == month)].kpi_value
    assert len(s) == 1, (code, month)
    return float(s.iloc[0])
agg = {}
for lbl, vc, sc in (('slowMoving', 'SLOW_MOVING_VALUE_INR', 'SLOW_MOVING_SHARE_PCT'),
                    ('nonMoving', 'NON_MOVING_VALUE_INR', 'NON_MOVING_SHARE_PCT'),
                    ('obsolete', 'OBSOLETE_VALUE_INR', 'OBSOLETE_SHARE_PCT')):
    agg[lbl] = {'valueInr': kv(vc), 'sharePct': kv(sc), 'kpiCodes': [vc, sc], 'month': lastm,
                'valueInrTrend': [{'month': a, 'value': float(b)} for a, b in
                                  k[(k.plant_id == PLANT) & (k.kpi_code == vc)][['month', 'kpi_value']].itertuples(index=False)]}
agg['grossInventoryValueInr'] = kv('GROSS_INVENTORY_VALUE_INR')
agg['grossInventoryQty'] = {'value': kv('GROSS_INVENTORY_QTY'), 'uom': 'QTY (mixed units, as published by source)'}
# classification-level view: materials with no consumption for N days (from inventory_classification), per uom
dsl = m.days_since_last_consumption
cls = {'materialsWithDaysSinceLastConsumptionOver90': int((dsl > 90).sum()),
       'materialsWithDaysSinceLastConsumptionOver365': int((dsl > 365).sum()),
       'maxDaysSinceLastConsumption': float(dsl.max())}
dump('stock_health.json', {
    'asOf': asof, 'plantId': PLANT, 'disclaimer': DISC,
    'note': 'For Plant 1 ZSPR/ZSPN the source publishes slow-moving, non-moving and obsolete value and share as 0 in every month (2022-12 to 2025-12), and every material has movement_class ACTIVE: the data does not support any slow, non-moving or obsolete stock for this plant, so the dashboard must show 0 rather than invent a split. Quantities are grouped per unit of measure (uom) and never added across units. Slow-moving, non-moving and obsolete stock are published by the source only as INR values and shares in inventory_kpi_monthly (no quantity); the classification table has movement_class ACTIVE for every Plant 1 ZSPR/ZSPN material, so no material-level slow/non-moving/obsolete flag exists.',
    'byInventoryStatus': by_status, 'byMovementClass': by_move, 'byMaterialType': by_type, 'byMaterialGroup': by_group,
    'valueClasses': agg, 'consumptionRecency': cls})
assert abs(kv('GROSS_INVENTORY_VALUE_INR')-m.value_inr.sum())<1
checks['stock_health'] = {'statusRowsQtyPerUom': True, 'valueByStatusReconcilesToMaterials': True,
                          'kpiMonth': lastm,
                          'kpiGrossInventoryValueInr': kv('GROSS_INVENTORY_VALUE_INR'),
                          'materialsValueInr': round(m.value_inr.sum(), 2)}

# ---------- kpis ----------
LAB = {
 'ACTIVE_VALUE_INR': ('Active stock value', 'INR', 'neutral', 'Value of stock lines that moved recently.'),
 'AVG_INVENTORY_VALUE_12M_INR': ('Average inventory value (12M)', 'INR', 'lower_is_better', 'Average gross inventory value over the trailing 12 months.'),
 'CONSUMPTION_QTY': ('Consumption quantity', 'QTY', 'neutral', 'Net quantity consumed in the month (mixed units as published by the source).'),
 'CONSUMPTION_VALUE_INR': ('Consumption value', 'INR', 'neutral', 'Value of net consumption in the month.'),
 'CRITICAL_SPARE_AVAILABILITY_PCT': ('Critical spare availability', 'PCT', 'higher_is_better', 'Share of vital stock lines with demand that were available.'),
 'DAYS_ON_HAND': ('Days on hand', 'DAYS', 'lower_is_better', 'Days of consumption covered by stock on hand.'),
 'GROSS_INVENTORY_QTY': ('Gross inventory quantity', 'QTY', 'neutral', 'Total stock quantity at month end (mixed units as published by the source).'),
 'GROSS_INVENTORY_VALUE_INR': ('Gross inventory value', 'INR', 'lower_is_better', 'Total stock value at month end.'),
 'INVENTORY_TURNOVER': ('Inventory turnover', 'RATIO', 'higher_is_better', 'Trailing 12-month consumption value divided by average inventory value.'),
 'MAINTENANCE_CONSUMPTION_VALUE_INR': ('Maintenance consumption value', 'INR', 'neutral', 'Value consumed for routine maintenance in the month.'),
 'NON_MOVING_SHARE_PCT': ('Non-moving share', 'PCT', 'lower_is_better', 'Non-moving stock value as a share of inventory value.'),
 'NON_MOVING_VALUE_INR': ('Non-moving stock value', 'INR', 'lower_is_better', 'Value of stock with no recent consumption.'),
 'OBSOLETE_SHARE_PCT': ('Obsolete share', 'PCT', 'lower_is_better', 'Obsolete stock value as a share of inventory value.'),
 'OBSOLETE_VALUE_INR': ('Obsolete stock value', 'INR', 'lower_is_better', 'Value of stock classed as obsolete.'),
 'ON_ORDER_VALUE_INR': ('On-order value', 'INR', 'neutral', 'Value of open purchase orders at month end.'),
 'PR_COUNT': ('Purchase requisitions', 'COUNT', 'neutral', 'Number of purchase requisitions raised in the month.'),
 'RECEIPT_VALUE_INR': ('Receipt value', 'INR', 'neutral', 'Value of goods received in the month.'),
 'SHUTDOWN_CONSUMPTION_VALUE_INR': ('Shutdown consumption value', 'INR', 'neutral', 'Value consumed for shutdown work in the month.'),
 'SLOW_MOVING_SHARE_PCT': ('Slow-moving share', 'PCT', 'lower_is_better', 'Slow-moving stock value as a share of inventory value.'),
 'SLOW_MOVING_VALUE_INR': ('Slow-moving stock value', 'INR', 'lower_is_better', 'Value of stock with low consumption.'),
 'STOCKOUT_LINES': ('Stockout lines', 'COUNT', 'lower_is_better', 'Number of stock lines at zero while demand exists.'),
 'STOCK_LINES': ('Stock lines', 'COUNT', 'neutral', 'Number of stock lines held.'),
 'T12M_CONSUMPTION_VALUE_INR': ('Trailing 12M consumption value', 'INR', 'neutral', 'Value consumed over the trailing 12 months.'),
 'UNRESTRICTED_INVENTORY_VALUE_INR': ('Unrestricted inventory value', 'INR', 'lower_is_better', 'Value of stock free to use.'),
 'VITAL_LINES_WITH_DEMAND': ('Vital lines with demand', 'COUNT', 'neutral', 'Number of vital stock lines with demand.'),
}
codes = sorted(k.kpi_code.unique())
assert set(codes) == set(LAB), set(codes) ^ set(LAB)
uom = k.groupby('kpi_code').kpi_uom.first().to_dict()
catalog = []
for c in codes:
    l = LAB[c]
    assert uom[c] == l[1], (c, uom[c])
    catalog.append({'code': c, 'label': l[0], 'uom': l[1], 'direction': l[2], 'definition': l[3],
                    'additive': l[1] in ('INR', 'COUNT')})
krows = [{'month': r.month, 'plantId': r.plant_id, 'kpiCode': r.kpi_code, 'value': float(r.kpi_value),
          'uom': r.kpi_uom, 'scenario': r.scenario} for r in k.itertuples()]
assert len(krows) == len(k) == 2092
latest = []
for c in codes:
    s = k[(k.plant_id == PLANT) & (k.kpi_code == c)].sort_values('month')
    cur, prev = s.iloc[-1], (s.iloc[-2] if len(s) > 1 else None)
    yoy = s[s.month == f"{int(cur.month[:4]) - 1}{cur.month[4:]}"]
    latest.append({'kpiCode': c, 'plantId': PLANT, 'month': cur.month, 'value': float(cur.kpi_value),
                   'previousMonthValue': None if prev is None else float(prev.kpi_value),
                   'sameMonthLastYearValue': None if yoy.empty else float(yoy.kpi_value.iloc[0])})
dump('kpis.json', {'asOf': lastm, 'disclaimer': DISC, 'catalog': catalog, 'latest': latest, 'rows': krows})
checks['kpis'] = {'rows': len(krows), 'codes': len(codes), 'months': f"{k.month.min()}..{k.month.max()}",
                  'plantRows': k.groupby('plant_id').size().to_dict(),
                  'note': 'ALL_PLANTS kept as the portfolio value published by the source; never summed with plants'}

# ---------- reorder ----------
r = pd.read_csv(os.path.join(W, 'reorder.csv'))
assert (r.plant_id == PLANT).all() and not r.recommendation_id.duplicated().any()
assert r.material_id.isin(m.material_id).all()
PR = {'HIGH': 0, 'MEDIUM': 1, 'LOW': 2}
r['p'] = r.priority.map(PR)
r = r.sort_values(['p', 'estimated_value_inr'], ascending=[True, False]).drop(columns='p')
desc = m.set_index('material_id').description.to_dict()
rr = []
for x in rows(r):
    rr.append({'recommendationId': x['recommendation_id'], 'materialId': x['material_id'], 'description': desc.get(x['material_id']),
               'plantId': x['plant_id'], 'materialGroup': x['material_group'], 'materialType': x['material_type'],
               'uom': x['uom'], 'criticality': x['criticality'], 'priority': x['priority'],
               'recommendedPrDate': x['recommended_pr_date'], 'recommendedQty': x['recommended_qty'],
               'estimatedValueInr': round(x['estimated_value_inr'], 2), 'availableQty': x['available_qty'],
               'openPrQty': x['open_pr_qty'], 'openPoQty': x['open_po_qty'], 'safetyStockQty': x['safety_stock_qty'],
               'reorderPointQty': x['reorder_point_qty'], 'reason': x['reason'], 'shutdownId': x['shutdown_id']})
summ = r.groupby(['priority', 'uom']).agg(lines=('recommendation_id', 'count'), recommendedQty=('recommended_qty', 'sum'),
                                           estimatedValueInr=('estimated_value_inr', 'sum')).reset_index()
summ['estimatedValueInr'] = summ.estimatedValueInr.round(2)
dump('reorder.json', {'asOf': r.as_of_date.max(), 'plantId': PLANT, 'disclaimer': DISC,
                      'summaryByPriorityAndUom': rows(summ), 'rows': rr})
checks['reorder'] = {'rows': len(rr), 'priorities': r.priority.value_counts().to_dict(),
                     'qtySummedPerUomOnly': True, 'estimatedValueInrTotal': round(r.estimated_value_inr.sum(), 2),
                     'allMaterialsInMaterialsJson': True, 'uoms': r.uom.value_counts().to_dict()}

print(json.dumps({'asof': asof, 'lastm': lastm, 'checks': checks, 'valueClasses': {a: (b['valueInr'], b['sharePct']) for a, b in agg.items() if isinstance(b, dict) and 'sharePct' in b}, 'status': by_status}, indent=1, default=str))
json.dump(checks, open(os.path.join(W, 'checks.json'), 'w'))
