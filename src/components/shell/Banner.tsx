import { Info } from 'lucide-react';
import { dateLabel } from '../../lib/format';

/** Shown on every view: the simulated-data disclaimer and the as-of date. */
export function Banner({ disclaimer, asOf }: { disclaimer: string; asOf: string }) {
  return (
    <div className="flex items-start gap-2 rounded-md border border-warning/30 bg-warning-soft p-3 text-xs text-ink" role="note" data-testid="disclaimer">
      <Info size={16} className="mt-px shrink-0 text-warning" aria-hidden="true" />
      <p>
        <strong>{disclaimer}</strong> Data as of {dateLabel(asOf)}.
      </p>
    </div>
  );
}
