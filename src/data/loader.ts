import type { DatasetMap, DatasetName } from './types';

/** The one place that knows where data lives. Move the base to Cloud Storage here later. */
export const DATA_BASE = `${import.meta.env.BASE_URL}data/`;

const cache = new Map<string, Promise<unknown>>();

export function loadDataset<N extends DatasetName>(name: N): Promise<DatasetMap[N]> {
  const hit = cache.get(name);
  if (hit) return hit as Promise<DatasetMap[N]>;
  const p = fetch(`${DATA_BASE}${name}.json`).then((r) => {
    if (!r.ok) throw new Error(`${name}.json could not be loaded (HTTP ${r.status})`);
    return r.json() as Promise<DatasetMap[N]>;
  });
  p.catch(() => cache.delete(name));
  cache.set(name, p);
  return p;
}

export function clearDatasetCache(): void {
  cache.clear();
}
