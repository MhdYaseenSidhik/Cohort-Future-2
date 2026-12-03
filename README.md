# Cohort-Future-2 — Plant 1 (HZL_DEMO_01) inventory control dashboard

A static dashboard (Vite + React + TypeScript + Tailwind + ECharts) for the stores team: inventory health and KPIs, reorder recommendations, daily consumption, daily demand forecast (3 / 6 / 12 months) with its backtest, and plan versus actual spend.

The dashboard reads **only** the JSON files under `public/data/`, listed in `public/data/manifest.json` and documented in `public/data/SCHEMA.md`. The Neon database is read only through Context Flow by the data pipeline; nothing in this repo connects to it.

## Layout

| Path | Purpose |
| --- | --- |
| `public/data/` | Published data files (written by the data ticket, never edited by hand) |
| `src/data/` | `loadDataset(name)`: the only code that knows where data lives; typed models and selectors go here |
| `src/styles/tokens.css` | Design tokens (colour, type, spacing, radius, motion), light and dark |
| `src/` | App shell, components, screens |
| `scripts/pages-postbuild.mjs` | Adds `404.html` and `.nojekyll` to `dist/` for GitHub Pages |
| `docs/` | Data profile, dashboard plan, design notes |

## Commands

```bash
npm ci               # install from the lockfile
npm run dev          # local dev server (http://localhost:5173)
npm run typecheck    # tsc --noEmit
npm test             # vitest run
npm run build        # typecheck + production build into dist/
npm run preview      # serve dist/ on port 4173
```

GitHub Pages build (served at `https://MhdYaseenSidhik.github.io/Cohort-Future-2/`):

```bash
PAGES_BASE=/Cohort-Future-2/ npm run build   # also writes dist/404.html and dist/.nojekyll
```

The built `dist/` is the only content of the `gh-pages` branch. Pages must be set to *Settings → Pages → Deploy from a branch → `gh-pages` / (root)*.

Container preview: `docker compose up --build` serves the site on `$PORT` (default 8080).

## Configuration

Configuration comes from environment variables only (see `.env.example`): `PAGES_BASE` (Vite base path) and `PORT` (compose). There are no secrets in this repo.

## Workflow

Work is delivered through pull requests into `main`. The CI workflow is kept as `docs/ci.yml.template` (typecheck, tests, build). The GitHub connection used by the agents cannot push files under `.github/workflows/`, so the repository owner must copy it to `.github/workflows/ci.yml` once.
