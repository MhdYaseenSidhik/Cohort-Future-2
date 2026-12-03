import type { PlanAgg } from '../../lib/select';
import { inr, inrFull, pct } from '../../lib/format';

function Tile({ label, value, full, foot, tone, testId }: { label: string; value: string; full?: string; foot: string; tone?: 'good' | 'bad'; testId: string }) {
  const cls = tone === 'good' ? 'text-success' : tone === 'bad' ? 'text-danger' : '';
  return (
    <article className="card flex flex-col gap-2 p-4" data-testid={testId}>
      <h3 className="text-sm font-medium text-ink-2">{label}</h3>
      <p className={`text-3xl font-semibold tabular-nums ${cls}`} title={full}>{value}</p>
      <p className="text-xs text-ink-3">{foot}</p>
    </article>
  );
}

export function PlanTiles({ agg }: { agg: PlanAgg }) {
  const tone = agg.variance === 0 ? undefined : agg.variance > 0 ? 'good' : 'bad';
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Tile testId="plan-plan" label="Plan" value={inr(agg.plan)} full={inrFull(agg.plan)} foot="Planned spend, INR" />
      <Tile testId="plan-po" label="Actual PO value" value={inr(agg.po)} full={inrFull(agg.po)} foot="Purchase orders placed, INR; the variance is measured against this" />
      <Tile testId="plan-gr" label="Actual GR value" value={inr(agg.gr)} full={inrFull(agg.gr)} foot="Goods received, INR; shown for reference (timing differs from PO)" />
      <Tile
        testId="plan-var"
        label="Variance (plan − PO)"
        value={inr(agg.variance)}
        full={inrFull(agg.variance)}
        tone={tone}
        foot={`${agg.variancePct === null ? 'No plan in range' : `${pct(agg.variancePct)} of plan`} · ${agg.variance >= 0 ? 'under plan' : 'over plan'}`}
      />
    </div>
  );
}
