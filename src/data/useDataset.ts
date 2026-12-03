import { useCallback, useEffect, useState } from 'react';
import { clearDatasetCache, loadDataset } from './loader';
import type { DatasetMap, DatasetName } from './types';

export type Loaded<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string; retry: () => void }
  | { status: 'ready'; data: T };

export function useDataset<N extends DatasetName>(name: N): Loaded<DatasetMap[N]> {
  const [state, setState] = useState<Loaded<DatasetMap[N]>>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => {
    clearDatasetCache();
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);
  useEffect(() => {
    let live = true;
    loadDataset(name).then(
      (data) => live && setState({ status: 'ready', data }),
      (e: unknown) => live && setState({ status: 'error', message: e instanceof Error ? e.message : String(e), retry }),
    );
    return () => {
      live = false;
    };
  }, [name, attempt, retry]);
  return state;
}
