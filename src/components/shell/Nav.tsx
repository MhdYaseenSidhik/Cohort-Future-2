import { BarChart3, CalendarClock, LineChart, PackageSearch, ShoppingCart, Wallet } from 'lucide-react';
import type { ViewId } from '../../state/useQuery';

const ACTIVE: { id: ViewId; label: string; icon: typeof BarChart3 }[] = [
  { id: 'health', label: 'Inventory health', icon: BarChart3 },
  { id: 'reorder', label: 'Reorders', icon: ShoppingCart },
  { id: 'plan', label: 'Plan vs actual', icon: Wallet },
  { id: 'consumption', label: 'Daily consumption', icon: PackageSearch },
  { id: 'forecast', label: 'Demand forecast', icon: LineChart },
  { id: 'backtest', label: 'Forecast accuracy', icon: CalendarClock },
];
export function Nav({ view, onSelect, onNavigate }: { view: ViewId; onSelect: (v: ViewId) => void; onNavigate?: () => void }) {
  return (
    <nav aria-label="Views" className="flex flex-col gap-1">
      {ACTIVE.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          aria-current={view === id ? 'page' : undefined}
          onClick={() => {
            onSelect(id);
            onNavigate?.();
          }}
          className={`flex min-h-touch items-center gap-3 rounded-sm px-3 text-left text-sm font-medium transition-colors ${view === id ? 'bg-accent-soft text-accent' : 'text-ink-2 hover:bg-surface-2 hover:text-ink'}`}
        >
          <Icon size={16} aria-hidden="true" />
          {label}
        </button>
      ))}
    </nav>
  );
}
