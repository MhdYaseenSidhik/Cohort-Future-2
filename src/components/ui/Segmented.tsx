export interface SegOption<T extends string> { value: T; label: string }

export function Segmented<T extends string>({ label, options, value, onChange }: { label: string; options: SegOption<T>[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-sm border border-line/[0.12] bg-surface-2 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={`min-h-touch rounded-sm px-3 text-sm font-medium transition-colors sm:min-h-ctl-sm ${o.value === value ? 'bg-surface text-ink shadow-1' : 'text-ink-2 hover:text-ink'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
