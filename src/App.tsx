import { useEffect, useState } from 'react';
import { loadDataset } from './data/loadDataset';

type State = { kind: 'loading' } | { kind: 'missing'; message: string } | { kind: 'ready'; generatedAt?: string };

/** Scaffold shell. The dashboard screens replace this once public/data/ is published. */
export function App() {
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    loadDataset<{ generatedAt?: string }>('manifest')
      .then((m) => setState({ kind: 'ready', generatedAt: m.generatedAt }))
      .catch((e: Error) => setState({ kind: 'missing', message: e.message }));
  }, []);

  return (
    <main className="mx-auto p-6" style={{ maxWidth: 'var(--page-max)' }}>
      <h1 className="text-fg" style={{ fontSize: 'var(--text-xl)', fontWeight: 600 }}>
        Plant 1 (HZL_DEMO_01) inventory control
      </h1>
      {state.kind === 'loading' && <p className="text-muted">Loading data…</p>}
      {state.kind === 'missing' && (
        <p className="text-muted" role="status">
          No data published yet: {state.message}. Data files appear under public/data/ once the data ticket is merged.
        </p>
      )}
      {state.kind === 'ready' && <p className="text-muted">Data generated at {state.generatedAt ?? 'unknown'}.</p>}
    </main>
  );
}
