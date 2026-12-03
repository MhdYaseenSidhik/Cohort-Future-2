import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useDataset } from '../data/useDataset';
import { filterReorder, queryReorder, type Filters } from '../lib/select';
import { ReorderSummary } from '../components/reorder/ReorderSummary';
import { ReorderTable } from '../components/reorder/ReorderTable';
import { PageHeader, Panel } from '../components/ui/Panel';
import { PanelSkeleton, TilesSkeleton } from '../components/ui/Skeleton';
import { EmptyState, ErrorState } from '../components/ui/States';
import { dateLabel } from '../lib/format';

const PRIORITIES = ['HIGH', 'MEDIUM', 'LOW'];

export function ReorderView({ filters, onClear }: { filters: Filters; onClear: () => void }) {
  const d = useDataset('reorder');
  const [priorities, setPriorities] = useState<string[]>([]);
  const [shutdown, setShutdown] = useState<'' | 'yes' | 'no'>('');
  const [search, setSearch] = useState('');

  const base = useMemo(() => (d.status === 'ready' ? filterReorder(d.data.rows, filters) : []), [d, filters]);
  const rows = useMemo(() => queryReorder(base, { priorities, shutdown, search }), [base, priorities, shutdown, search]);
  const toggle = (p: string) => setPriorities((cur) => (cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p]));
  const clearLocal = () => { setPriorities([]); setShutdown(''); setSearch(''); onClear(); };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Reorders" lead="What needs reordering now: priority, recommended quantity in the material's own unit, estimated value in INR, the recommended PR date and the reason the planner gave." />
      {d.status === 'error' && <ErrorState title="Reorder data could not be loaded" message={d.message} onRetry={d.retry} />}
      {d.status === 'loading' && (<><TilesSkeleton n={4} /><PanelSkeleton h="h-64" /></>)}
      {d.status === 'ready' && (
        <>
          <ReorderSummary rows={rows} />
          <Panel
            title="Reorder recommendations"
            subtitle={`${rows.length} of ${d.data.rows.length} lines · recommended PR date ${[...new Set(d.data.rows.map((r) => r.recommendedPrDate))].map(dateLabel).join(', ')} · click a row for the full reason`}
            actions={
              <div className="flex flex-wrap items-end gap-3">
                <div role="group" aria-label="Priority" className="flex gap-2">
                  {PRIORITIES.map((p) => (
                    <button key={p} type="button" aria-pressed={priorities.includes(p)} onClick={() => toggle(p)} className={`btn min-h-touch sm:min-h-ctl ${priorities.includes(p) ? 'border-accent bg-accent-soft text-accent' : ''}`}>{p}</button>
                  ))}
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="r-sd" className="text-xs font-medium text-ink-3">Shutdown-linked</label>
                  <select id="r-sd" className="field min-h-touch sm:min-h-ctl" value={shutdown} onChange={(e) => setShutdown(e.target.value as '' | 'yes' | 'no')}>
                    <option value="">Any</option>
                    <option value="yes">Linked to a shutdown</option>
                    <option value="no">Not linked</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="r-q" className="text-xs font-medium text-ink-3">Search material</label>
                  <div className="relative">
                    <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3" aria-hidden="true" />
                    <input id="r-q" type="search" className="field min-h-touch w-full pl-8 sm:min-h-ctl" placeholder="Id or description" value={search} onChange={(e) => setSearch(e.target.value)} />
                  </div>
                </div>
              </div>
            }
          >
            {rows.length === 0 ? (
              <EmptyState title="No reorder lines match" hint="No recommendation fits the priority, shutdown, search and global filters you set." action={<button type="button" className="btn btn-primary min-h-touch sm:min-h-ctl" onClick={clearLocal}>Clear filters</button>} />
            ) : (
              <ReorderTable rows={rows} />
            )}
          </Panel>
          <p className="text-xs text-ink-3">Quantities are in each material's own unit; the summary adds them per unit only ({[...new Set(d.data.rows.map((r) => r.uom))].join(', ')} in this file). Value is in INR.</p>
        </>
      )}
    </div>
  );
}
