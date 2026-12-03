import { X } from 'lucide-react';
import type { Filters } from '../../lib/select';
import { hasDimensionFilter } from '../../lib/select';
import { monthLabel } from '../../lib/format';

interface Props {
  filters: Filters;
  types: string[];
  groups: string[];
  months: string[];
  apply: { dims: boolean; crit: boolean; months: boolean };
  onChange: (patch: Record<string, string>) => void;
}

function Select({ id, label, value, options, onChange, disabled }: { id: string; label: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void; disabled?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="text-xs font-medium text-ink-3">{label}</label>
      <select id={id} className="field min-h-touch w-full sm:min-h-ctl" value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
        <option value="">{`All`}</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

export function FilterBar({ filters, types, groups, months, apply, onChange }: Props) {
  const any = hasDimensionFilter(filters) || filters.from || filters.to;
  const mo = months.map((m) => ({ value: m, label: monthLabel(m) }));
  return (
    <div className="card mb-6 grid grid-cols-2 items-end gap-3 p-4 lg:grid-cols-6" role="search" aria-label="Global filters">
      <div className="flex min-w-0 flex-col gap-1">
        <span className="text-xs font-medium text-ink-3">Plant</span>
        <div className="flex min-h-touch items-center rounded-sm border border-line/[0.12] bg-surface-2 px-3 text-sm sm:min-h-ctl" title="Only Plant 1 exists in the published data">HZL_DEMO_01 (Plant 1)</div>
      </div>
      <Select id="f-type" label="Material type" value={filters.type} options={types.map((t) => ({ value: t, label: t }))} onChange={(v) => onChange({ type: v })} disabled={!apply.dims} />
      <Select id="f-group" label="Material group" value={filters.group} options={groups.map((g) => ({ value: g, label: g }))} onChange={(v) => onChange({ group: v })} disabled={!apply.dims} />
      <Select id="f-crit" label="Criticality" value={filters.crit} options={['VITAL', 'ESSENTIAL', 'DESIRABLE'].map((c) => ({ value: c, label: c }))} onChange={(v) => onChange({ crit: v })} disabled={!apply.crit} />
      <Select id="f-from" label="From month" value={filters.from} options={mo} onChange={(v) => onChange({ from: v })} disabled={!apply.months} />
      <Select id="f-to" label="To month" value={filters.to} options={mo} onChange={(v) => onChange({ to: v })} disabled={!apply.months} />
      <div className="col-span-2 flex flex-wrap items-center justify-between gap-2 lg:col-span-6">
        <p className="text-xs text-ink-3">
          Filters are kept in the page address, so a view can be shared.
          {!apply.crit && ' Criticality does not apply to this view.'}
        </p>
        {any ? (
          <button type="button" className="btn min-h-touch sm:min-h-ctl-sm" onClick={() => onChange({ type: '', group: '', crit: '', from: '', to: '' })}>
            <X size={14} aria-hidden="true" /> Clear filters
          </button>
        ) : null}
      </div>
    </div>
  );
}
