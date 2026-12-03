import { Menu, Moon, Sun, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Nav } from './Nav';
import type { ViewId } from '../../state/useQuery';
import type { Theme } from '../../state/useTheme';
import { dateLabel } from '../../lib/format';

interface Props {
  view: ViewId;
  onSelect: (v: ViewId) => void;
  theme: Theme;
  onToggleTheme: () => void;
  asOf?: string;
  children: ReactNode;
}

export function Shell({ view, onSelect, theme, onToggleTheme, asOf, children }: Props) {
  const [open, setOpen] = useState(false);
  const themeBtn = (
    <button type="button" className="btn min-w-touch min-h-touch sm:min-h-ctl" onClick={onToggleTheme} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} title="Toggle theme">
      {theme === 'dark' ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
    </button>
  );
  return (
    <div className="min-h-screen lg:pl-nav">
      <aside className="fixed inset-y-0 left-0 hidden w-nav flex-col gap-6 border-r border-line/[0.12] bg-surface p-4 lg:flex">
        <div>
          <p className="text-base font-semibold">Plant 1 inventory</p>
          <p className="text-xs text-ink-3">HZL_DEMO_01 · ZSPR / ZSPN</p>
        </div>
        <Nav view={view} onSelect={onSelect} />
        <p className="mt-auto text-xs text-ink-3">{asOf ? `Data as of ${dateLabel(asOf)}` : ''}</p>
      </aside>

      <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line/[0.12] bg-surface p-3 lg:hidden">
        <button type="button" className="btn min-w-touch min-h-touch" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}>
          <Menu size={16} aria-hidden="true" />
        </button>
        <p className="min-w-0 truncate text-sm font-semibold">Plant 1 inventory</p>
        {themeBtn}
      </header>

      {open && (
        <div className="fixed inset-0 z-20 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" className="absolute inset-0 bg-ink/40" aria-label="Close menu" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-nav max-w-full flex-col gap-6 bg-surface p-4 shadow-3">
            <div className="flex items-center justify-between">
              <p className="text-base font-semibold">Plant 1 inventory</p>
              <button type="button" className="btn min-w-touch min-h-touch" aria-label="Close menu" onClick={() => setOpen(false)}>
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <Nav view={view} onSelect={onSelect} onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-page px-4 py-6 sm:px-6">
        <div className="mb-4 hidden justify-end lg:flex">{themeBtn}</div>
        {children}
      </main>
    </div>
  );
}
