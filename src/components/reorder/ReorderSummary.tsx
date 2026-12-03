import type { ReorderRow } from '../../data/types';
import { sumInr, summariseReorder } from '../../lib/select';
import { inr, inrFull, num } from '../../lib/format';
import { Badge, priorityKind } from '../ui/Badge';

/** Per priority: lines, recommended quantity per unit (never across units) and estimated INR. */
export function ReorderSummary({ rows }: { rows: ReorderRow[] }) {
  const sums = summariseReorder(rows);
  const total = sumInr(rows, (r) => r.estimatedValueInr);
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" data-testid="reorder-summary">
      {sums.map((s) => (
        <article key={s.priority} className="card flex flex-col gap-2 p-4" data-testid={`sum-${s.priority}`}>
          <div className="flex items-center justify-between">
            <Badge kind={priorityKind(s.priority)}>{s.priority}</Badge>
            <span className="text-sm text-ink-2">{s.lines} lines</span>
          </div>
          <ul>
            {s.qtyByUom.map((q) => (
              <li key={q.uom} className="text-2xl font-semibold tabular-nums">{num(q.total)} <span className="text-sm font-normal text-ink-2">{q.uom} to order</span></li>
            ))}
          </ul>
          <p className="text-sm text-ink-2" title={inrFull(s.valueInr)}>Estimated value {inr(s.valueInr)}</p>
        </article>
      ))}
      <article className="card flex flex-col gap-2 p-4" data-testid="sum-total">
        <h3 className="text-sm font-medium text-ink-2">All shown lines</h3>
        <p className="text-3xl font-semibold tabular-nums">{rows.length}</p>
        <p className="text-sm text-ink-2" title={inrFull(total)}>Estimated value {inr(total)}</p>
      </article>
    </div>
  );
}
