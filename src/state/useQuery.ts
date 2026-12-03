import { useCallback, useEffect, useState } from 'react';
import { NO_FILTERS, type Filters } from '../lib/select';

export type ViewId = 'health' | 'reorder' | 'plan' | 'consumption' | 'forecast' | 'backtest';
export const VIEWS: ViewId[] = ['health', 'reorder', 'plan', 'consumption', 'forecast', 'backtest'];

/** Per-screen selection kept in the URL: material (or unit:EA), horizon in days, date range preset. */
export interface Selection { mat: string; h: string; range: string }

export interface QueryState { view: ViewId; filters: Filters; sel: Selection; params: URLSearchParams }

function read(): QueryState {
  const p = new URLSearchParams(window.location.search);
  const v = p.get('view') as ViewId | null;
  return {
    view: v && VIEWS.includes(v) ? v : 'health',
    filters: {
      type: p.get('type') ?? NO_FILTERS.type,
      group: p.get('group') ?? NO_FILTERS.group,
      crit: p.get('crit') ?? NO_FILTERS.crit,
      from: p.get('from') ?? NO_FILTERS.from,
      to: p.get('to') ?? NO_FILTERS.to,
    },
    sel: { mat: p.get('mat') ?? '', h: p.get('h') ?? '365', range: p.get('range') ?? '1y' },
    params: p,
  };
}

/** View and global filters live in the URL query string so a view can be shared. */
export function useQuery() {
  const [state, setState] = useState<QueryState>(read);
  useEffect(() => {
    const on = () => setState(read());
    window.addEventListener('popstate', on);
    return () => window.removeEventListener('popstate', on);
  }, []);

  const update = useCallback((patch: Record<string, string>) => {
    const p = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(patch)) {
      if (v) p.set(k, v);
      else p.delete(k);
    }
    const qs = p.toString();
    window.history.pushState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}`);
    setState(read());
  }, []);

  return { ...state, update };
}
