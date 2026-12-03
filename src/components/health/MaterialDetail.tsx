import { ArrowLeft } from 'lucide-react';
import type { Material, ReorderRow } from '../../data/types';
import { dateLabel, inr, inrFull, num, qty } from '../../lib/format';
import { Badge, priorityKind, statusKind, statusLabel } from '../ui/Badge';

function Row({ k, v, title }: { k: string; v: React.ReactNode; title?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-line/[0.12] py-2">
      <dt className="text-ink-2">{k}</dt>
      <dd className="text-right font-medium tabular-nums" title={title}>{v}</dd>
    </div>
  );
}

/** Stock level against its own safety stock, reorder point and max (all in the material's unit). */
function Levels({ m }: { m: Material }) {
  const top = Math.max(m.maxStockQty, m.availableQty, 1);
  const pos = (v: number) => `${Math.min(100, (v / top) * 100)}%`;
  const marks = [['Safety', m.safetyStockQty], ['Reorder point', m.reorderPointQty], ['Max', m.maxStockQty]] as const;
  return (
    <div className="mt-4">
      <p className="mb-2 text-xs font-medium text-ink-3">Available vs stock levels ({m.uom})</p>
      <div className="relative h-3 rounded-full bg-surface-3" role="img" aria-label={`Available ${num(m.availableQty)} ${m.uom} of max ${num(m.maxStockQty)}`}>
        <div className="absolute inset-y-0 left-0 rounded-full bg-accent" style={{ width: pos(m.availableQty) }} />
        {marks.map(([label, v]) => (
          <div key={label} className="absolute -top-1 h-5 w-px bg-ink-2" style={{ left: pos(v) }} title={`${label}: ${num(v)} ${m.uom}`} />
        ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2">
        {marks.map(([label, v]) => <li key={label}>{label} {num(v)} {m.uom}</li>)}
        <li>Available {num(m.availableQty)} {m.uom}</li>
      </ul>
    </div>
  );
}

export function MaterialDetail({ m, rec, onBack }: { m: Material; rec: ReorderRow | undefined; onBack: () => void }) {
  return (
    <div className="flex flex-col gap-4" data-testid="material-detail">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-xl font-semibold">{m.materialId}</h3>
          <p className="text-ink-2">{m.description}</p>
        </div>
        <button type="button" className="btn min-h-touch sm:min-h-ctl" onClick={onBack}><ArrowLeft size={14} aria-hidden="true" /> Back to {m.materialGroup}</button>
      </div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <dl>
          <Row k="Group" v={m.materialGroup} />
          <Row k="Type" v={m.materialType} />
          <Row k="Criticality" v={m.criticality} />
          <Row k="ABC / XYZ class" v={`${m.abcClass} / ${m.xyzClass}`} />
          <Row k="Movement class" v={m.movementClass} />
          <Row k="Status" v={<Badge kind={statusKind(m.inventoryStatus)}>{statusLabel(m.inventoryStatus)}</Badge>} />
        </dl>
        <dl>
          <Row k="Available quantity" v={qty(m.availableQty, m.uom)} />
          <Row k="Stock value" v={inr(m.valueInr)} title={inrFull(m.valueInr)} />
          <Row k="Days on hand" v={num(m.daysOnHand, 1)} />
          <Row k="Days since last consumption" v={num(m.daysSinceLastConsumption)} />
          <Row k="Trailing 12-month demand" v={qty(m.trailing12mDemandQty, m.uom)} />
        </dl>
      </div>
      <Levels m={m} />
      <section aria-label="Reorder recommendation" className="rounded-md border border-line/[0.12] bg-surface-2 p-4">
        <h4 className="text-sm font-semibold">Reorder recommendation</h4>
        {rec ? (
          <div className="mt-2 flex flex-col gap-2">
            <p className="flex flex-wrap items-center gap-2">
              <Badge kind={priorityKind(rec.priority)}>{rec.priority}</Badge>
              <span>Raise a requisition for <strong>{qty(rec.recommendedQty, rec.uom)}</strong> ({inr(rec.estimatedValueInr)}) by {dateLabel(rec.recommendedPrDate)}.</span>
            </p>
            <p className="text-ink-2">{rec.reason}</p>
          </div>
        ) : (
          <p className="mt-2 text-ink-2">No reorder is recommended for this material.</p>
        )}
      </section>
      <p className="text-xs text-ink-3">Backtest and forecast for this material arrive with the forecast release (DASH-2); they are not in this slice's files.</p>
    </div>
  );
}
