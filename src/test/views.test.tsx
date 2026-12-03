import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fx } from './fixtures';
import { NO_FILTERS } from '../lib/select';
import { clearDatasetCache } from '../data/loader';

vi.mock('../data/loader', async () => {
  const files: Record<string, unknown> = {
    manifest: fx.manifest,
    materials: { asOf: '2025-12-31', plantId: 'HZL_DEMO_01', disclaimer: 'sim', rows: fx.materials },
    stock_health: fx.health,
    kpis: fx.kpis,
    reorder: { asOf: '2025-12-31', disclaimer: 'sim', rows: fx.reorder },
    plan_vs_actual: fx.plan,
  };
  return {
    DATA_BASE: '/data/',
    clearDatasetCache: vi.fn(),
    loadDataset: (n: string) => (files[n] ? Promise.resolve(files[n]) : Promise.reject(new Error(`${n}.json could not be loaded (HTTP 404)`))),
  };
});
vi.mock('../components/charts/Chart', () => ({ Chart: ({ summary }: { summary: string }) => <div role="img" aria-label={summary} /> }));

import { HealthView } from '../views/HealthView';
import { ReorderView } from '../views/ReorderView';
import { PlanView } from '../views/PlanView';
import App from '../App';

beforeEach(() => {
  clearDatasetCache();
  window.history.replaceState(null, '', '/');
});

describe('Inventory health view', () => {
  it('shows quantity per unit, INR value, class tiles and KPI cards with colours from the catalog direction', async () => {
    render(<HealthView filters={NO_FILTERS} plant="HZL_DEMO_01" theme="light" />);
    const qtyTile = await screen.findByTestId('tile-qty');
    expect(within(qtyTile).getByText('130')).toBeInTheDocument(); // EA only
    expect(within(qtyTile).getByText('40')).toBeInTheDocument(); // L separately
    expect(within(screen.getByTestId('tile-value')).getByText('₹350')).toBeInTheDocument();
    expect(screen.getByTestId('tile-slow')).toHaveTextContent('₹0');
    // gross inventory value is lower_is_better and fell: good. Turnover is higher_is_better and rose: good.
    const g = within(screen.getByTestId('kpi-GROSS_INVENTORY_VALUE_INR'));
    expect(g.getAllByText(/vs prior month/)[0].closest('[data-tone]')).toHaveAttribute('data-tone', 'good');
    expect(screen.getByText('KPI monthly trend')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'KPI scorecard' })).toBeInTheDocument();
    expect(screen.getByText('Drill-down: group → material')).toBeInTheDocument();
  });

  it('says KPIs are not filtered when a dimension filter is set, and shows the empty state when nothing matches', async () => {
    render(<HealthView filters={{ ...NO_FILTERS, type: 'ZSPN' }} plant="HZL_DEMO_01" theme="light" />);
    expect(await screen.findByText(/not filtered by the material type, group or criticality you selected/)).toBeInTheDocument();
    expect(screen.getAllByText(/No materials match/).length).toBeGreaterThan(0);
  });

  it('drills from group to material detail and back through the breadcrumb', async () => {
    render(<HealthView filters={NO_FILTERS} plant="HZL_DEMO_01" theme="light" />);
    fireEvent.click(await screen.findByText('MECHANICAL'));
    fireEvent.click(await screen.findByRole('cell', { name: /^A\s*d$/ }));
    expect(await screen.findByTestId('material-detail')).toHaveTextContent('Reorder recommendation');
    fireEvent.click(screen.getByRole('button', { name: 'All groups' }));
    expect(await screen.findByText('Material groups')).toBeInTheDocument();
  });
});

describe('Reorders view', () => {
  it('lists lines with summary per priority, filters by priority and shows the empty state', async () => {
    render(<ReorderView filters={NO_FILTERS} onClear={() => undefined} />);
    expect(await screen.findByTestId('sum-HIGH')).toHaveTextContent('10');
    expect(screen.getByTestId('sum-total')).toHaveTextContent('2');
    fireEvent.click(screen.getByRole('button', { name: 'MEDIUM' }));
    await waitFor(() => expect(screen.queryByTestId('sum-HIGH')).not.toBeInTheDocument());
    fireEvent.change(screen.getByLabelText('Search material'), { target: { value: 'zzz' } });
    expect(await screen.findByText('No reorder lines match')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(await screen.findByTestId('sum-HIGH')).toBeInTheDocument();
  });

  it('sorts when a header is clicked', async () => {
    render(<ReorderView filters={NO_FILTERS} onClear={() => undefined} />);
    const btn = await screen.findByRole('button', { name: /Est\. value/ });
    fireEvent.click(btn);
    expect(btn.closest('th')).toHaveAttribute('aria-sort', 'descending');
    fireEvent.click(btn);
    expect(btn.closest('th')).toHaveAttribute('aria-sort', 'ascending');
  });
});

describe('Plan versus actual view', () => {
  it('shows plan, PO, GR and variance computed from the INR sums, and the shutdown split', async () => {
    render(<PlanView filters={NO_FILTERS} theme="light" onClear={() => undefined} />);
    expect(await screen.findByTestId('plan-plan')).toHaveTextContent('₹300');
    expect(screen.getByTestId('plan-po')).toHaveTextContent('₹250');
    expect(screen.getByTestId('plan-var')).toHaveTextContent('₹50');
    expect(screen.getByTestId('plan-var')).toHaveTextContent('16.7% of plan');
    expect(screen.getByTestId('shutdown-spend')).toHaveTextContent('₹70');
  });

  it('shows the empty state when the filters match nothing', async () => {
    render(<PlanView filters={{ ...NO_FILTERS, group: 'NOPE' }} theme="light" onClear={() => undefined} />);
    expect(await screen.findByText('No plan or spend rows match')).toBeInTheDocument();
  });
});

describe('App shell', () => {
  it('shows the disclaimer and as-of date on every view and switches views through the URL', async () => {
    render(<App />);
    expect(await screen.findByTestId('disclaimer')).toHaveTextContent('Simulated POC figure');
    expect(screen.getByTestId('disclaimer')).toHaveTextContent('31 Dec 2025');
    fireEvent.click(screen.getAllByRole('button', { name: 'Reorders' })[0]);
    await waitFor(() => expect(window.location.search).toContain('view=reorder'));
    expect(screen.getByTestId('disclaimer')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Material type'), { target: { value: 'ZSPR' } });
    expect(window.location.search).toContain('type=ZSPR');
  });

  it('toggles the theme', async () => {
    render(<App />);
    await screen.findByTestId('disclaimer');
    const before = document.documentElement.getAttribute('data-theme');
    fireEvent.click(screen.getAllByRole('button', { name: /Switch to/ })[0]);
    expect(document.documentElement.getAttribute('data-theme')).not.toBe(before);
  });
});
