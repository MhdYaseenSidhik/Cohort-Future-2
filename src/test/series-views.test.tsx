import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fx } from './fixtures';
import { sf } from './seriesFixtures';
import { NO_FILTERS } from '../lib/select';
import type { Selection } from '../state/useQuery';

const overrides = vi.hoisted(() => ({} as Record<string, unknown>));
vi.mock('../data/loader', () => {
  const files: Record<string, unknown> = {
    manifest: {
      ...fx.manifest,
      forecast: {
        experimentId: 'exp1', preset: 'fast', engine: 'onprem', bestModel: 'WeightedEnsemble', granularity: 'day', predictionLength: 365, seriesCount: 3,
        forecastFrom: '2026-01-01', forecastTo: '2026-12-31', knownCovariateColumns: ['shutdown_day'], metric: { name: 'RMSE', value: 8.7 }, leaderboardTop3: [],
        backtestError: { mae: 14.7, wape: 0.041, totalsWape: { '90': 0.036, '180': 0.035, '365': 0.041 }, shutdownDays: { actualAvg: 38, predictedAvg: 37, wape: 0.03 } },
        verdictReasons: ['Covariates have zero importance.'],
      },
    },
    materials: { asOf: '2025-12-31', plantId: 'HZL_DEMO_01', disclaimer: 'sim', rows: [
      { ...fx.materials[0], materialId: 'A', description: 'Bearing' },
      { ...fx.materials[1], materialId: 'B', description: 'Gasket' },
      { ...fx.materials[2], materialId: 'C', description: 'Oil' },
    ] },
    consumption_daily: sf.consumption,
    shutdown_calendar: { asOf: '2025-12-31', plantId: 'HZL_DEMO_01', from: '2022-01-01', to: '2026-12-31', historyTo: '2025-12-31', note: '', shutdowns: [{ shutdownId: 'SD0', start: '2025-12-29', end: '2025-12-30', days: 2, status: 'COMPLETED', period: 'history' }], shutdownDays: [] },
    forecast: sf.forecast,
    forecast_holdout: sf.holdout,
  };
  return {
    DATA_BASE: '/data/',
    clearDatasetCache: vi.fn(),
    loadDataset: (n: string) => (overrides[n] ?? files[n] ? Promise.resolve(overrides[n] ?? files[n]) : Promise.reject(new Error(`${n}.json could not be loaded (HTTP 404)`))),
  };
});
vi.mock('../components/charts/Chart', () => ({ Chart: ({ summary }: { summary: string }) => <div role="img" aria-label={summary} /> }));

import { clearDatasetCache } from '../data/loader';
import { BacktestView } from '../views/BacktestView';
import { ConsumptionView } from '../views/ConsumptionView';
import { ForecastView } from '../views/ForecastView';

const SEL: Selection = { mat: 'A', h: '90', range: 'all' };
const noop = () => undefined;

beforeEach(() => { clearDatasetCache(); delete overrides.forecast; });

describe('Daily consumption view', () => {
  it('shows the picked material in its own unit with a total, a shutdown-shaded chart and monthly totals', async () => {
    const setSel = vi.fn();
    render(<ConsumptionView filters={NO_FILTERS} sel={SEL} setSel={setSel} theme="light" onClear={noop} />);
    expect(await screen.findByTestId('cons-total')).toHaveTextContent('10 EA'); // 1+2+3+4
    expect(screen.getByRole('img', { name: /Daily net consumption of A.*Bearing.*EA.*planned shutdowns shaded/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Monthly consumption totals' })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Material'), { target: { value: 'unit:EA' } });
    expect(setSel).toHaveBeenCalledWith({ mat: 'unit:EA' });
  });

  it('sums only the materials of one unit for a unit selection', async () => {
    render(<ConsumptionView filters={NO_FILTERS} sel={{ ...SEL, mat: 'unit:EA' }} setSel={noop} theme="light" onClear={noop} />);
    expect(await screen.findByTestId('cons-total')).toHaveTextContent('110 EA'); // (1+10)+(2+20)+(3+30)+(4+40)
  });

  it('shows the empty state when the filters leave no material', async () => {
    render(<ConsumptionView filters={{ ...NO_FILTERS, group: 'NO_SUCH_GROUP' }} sel={SEL} setSel={noop} theme="light" onClear={noop} />);
    expect(await screen.findByText('No consumption matches')).toBeInTheDocument();
  });
});

describe('Demand forecast view', () => {
  it('shows per-unit totals for the selected horizon, the window dates and the shutdown note, never a cross-unit total', async () => {
    const setSel = vi.fn();
    render(<ForecastView filters={NO_FILTERS} sel={SEL} setSel={setSel} theme="light" onClear={noop} />);
    const ea = await screen.findByTestId('plant-total-EA');
    expect(within(ea).getByTestId('plant-selected-EA')).toHaveTextContent('300 EA'); // 90-day total row sum (100 + 200)
    expect(within(screen.getByTestId('plant-total-L')).getByTestId('plant-selected-L')).toHaveTextContent('5 L');
    expect(within(ea).getByText('1,200 EA')).toBeInTheDocument(); // 12-month figure
    expect(screen.getByTestId('fc-window')).toHaveTextContent('90 days');
    expect(screen.getByTestId('fc-window')).toHaveTextContent('1 Jan 2026 to 31 Mar 2026');
    expect(screen.getByTestId('shutdown-note')).toHaveTextContent('SD1');
    expect(screen.getByRole('img', { name: /Forecast of .*A.*90 days.*10th to 90th percentile band/ })).toBeInTheDocument();
    expect(screen.getByTestId('model-card')).toHaveTextContent('WeightedEnsemble');
    expect(screen.getByTestId('model-card')).toHaveTextContent('4.1%');
    fireEvent.click(within(screen.getByRole('group', { name: 'Forecast horizon' })).getByRole('button', { name: '6 months' }));
    expect(setSel).toHaveBeenCalledWith({ h: '180' });
  });

  it('offers a 3 / 6 / 12-month horizon built from forecast.json', async () => {
    render(<ForecastView filters={NO_FILTERS} sel={{ ...SEL, h: '365' }} setSel={noop} theme="light" onClear={noop} />);
    await screen.findByTestId('plant-totals');
    const g = within(screen.getByRole('group', { name: 'Forecast horizon' }));
    for (const l of ['3 months', '6 months', '12 months']) expect(g.getByRole('button', { name: l })).toBeInTheDocument();
    expect(g.getByRole('button', { name: '12 months' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(screen.getByTestId('plant-total-EA')).getByTestId('plant-selected-EA')).toHaveTextContent('1,200 EA');
  });

  it('says there is no band for a unit total', async () => {
    render(<ForecastView filters={NO_FILTERS} sel={{ ...SEL, mat: 'unit:EA' }} setSel={noop} theme="light" onClear={noop} />);
    expect(await screen.findByText(/never added up/)).toBeInTheDocument();
  });

  it('shows the reason instead of a chart when the forecast is not available', async () => {
    overrides.forecast = { ...sf.forecast, available: false, reason: 'Not enough history.' };
    clearDatasetCache();
    render(<ForecastView filters={NO_FILTERS} sel={SEL} setSel={noop} theme="light" onClear={noop} />);
    expect(await screen.findByText('Not enough history.')).toBeInTheDocument();
    delete overrides.forecast;
  });
});

describe('Forecast accuracy (backtest) view', () => {
  it('is labelled as a backtest everywhere and shows accuracy per day, per total and on shutdown days', async () => {
    render(<BacktestView filters={NO_FILTERS} sel={SEL} setSel={noop} theme="light" onClear={noop} />);
    expect(await screen.findByTestId('bt-daily')).toHaveTextContent('10.0%'); // A alone: errors (2+2)/40
    expect(screen.getByTestId('bt-shutdown')).toHaveTextContent('0.0%'); // A on shutdown days: exact
  });

  it('computes the unit accuracy from the held-out series', async () => {
    render(<BacktestView filters={NO_FILTERS} sel={{ ...SEL, mat: 'unit:EA' }} setSel={noop} theme="light" onClear={noop} />);
    expect(await screen.findByTestId('bt-daily')).toHaveTextContent('10.0%');
    expect(screen.getByTestId('bt-t90')).toHaveTextContent('0.0%');
    const t = screen.getByTestId('bt-shutdown');
    expect(within(t).getByText('Planned shutdown days')).toBeInTheDocument();
    expect(within(t).getAllByText('5.0%').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Backtest/i).length).toBeGreaterThan(2);
    expect(screen.getByRole('img', { name: /not a forecast/ })).toBeInTheDocument();
    expect(screen.getByText(/is not a forecast of the future/)).toBeInTheDocument();
  });
});
