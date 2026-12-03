# Design direction

**Reference:** no brand file or Figma was given, so the direction is chosen and named here: **"Stripe-dense, calm"**. Data-dense enterprise tables and cards on a quiet neutral surface scale, one indigo accent used for primary actions, active navigation and focus, semantic colours only where a value means good / watch / bad. The repository had no web app, so the stack is the one the brief names (Vite + React + TypeScript, Tailwind mapped to CSS variables, Apache ECharts, TanStack Table, Vitest, lucide icons).

All values live in `src/styles/tokens.css`; Tailwind (`tailwind.config.js`) maps them to utilities. A literal colour or pixel size in a component is a defect.

## Tokens
| Group | Values |
|---|---|
| Typeface | Inter, then the system-ui stack. Tabular numerals (`tabular-nums`) on every figure. |
| Type scale | 12 caption / 14 body & table / 16 lead / 20 section / 24 page title / 32 KPI figure. Weight and colour change with size (caption muted, body regular, headings 600). |
| Spacing | 4px scale: 4, 8, 12, 16, 24, 32, 48. Content max-width 1280px, page padding 24px (16px on phones). |
| Control heights | 32 / 36 / 40; touch targets 40px minimum on phones. |
| Radii | two: 6px (controls, chips) and 10px (cards, panels). |
| Elevation | three levels: 1 card, 2 menu/popover, 3 dialog. In dark mode depth comes from lighter surfaces, not shadows. |
| Motion | one duration (180ms) and one easing (ease-out); hover/open only; `prefers-reduced-motion` sets it to 0. |
| Borders | 1px, text colour at 12% (14% in dark) alpha. |

## Palettes
Light: bg `#f6f7f9`, surface white, three neutral steps, text slate-900 / 600 / 500, accent indigo-700 `#4338ca`. Dark: bg near-black blue `#090c14`, surfaces step lighter (`#111621`, `#181f2d`, `#212a3b`), accent indigo-300 `#818cf8`, semantic colours re-picked for dark (not inverted). Semantic colours: success (emerald), warning (amber), danger (red), info (sky); each has a soft background for badges. Body text contrast is at least 4.5:1 in both themes.

Chart categorical palette `--s-1 … --s-6` has a separate light and dark set and is distinguishable in both. Grid and axis colours are tokens as well; charts read them at render time so they follow the theme.

## KPI colouring
Colour follows the catalog `direction`: `lower_is_better` a fall is green, a rise is red; `higher_is_better` the reverse; `neutral` is never green or red (muted grey/accent arrow). A change of exactly zero is muted.

## Number formatting
INR in the Indian system (₹1.25 Cr, ₹4.3 L, ₹12.5 K) with the full value (`₹4,76,79,76,378`) in the tooltip / `title`. Quantities always with their unit (`EA`, `L`, `SET`) and grouped Indian style. Percentages one decimal. Ratios two decimals, days one decimal. Quantities in different units are never added: any quantity roll-up is one line per unit.

## Component inventory
App shell (side navigation, mobile top bar with menu, theme toggle, as-of chip), Disclaimer banner (every view), Page header, Card/Panel, KPI card (value, unit, definition, delta vs prior month and same month last year, sparkline), Sparkline, Delta badge, Priority/Status badge, Segmented control, Select, Search input, Chip filter, Button (primary / ghost / icon), Data table (sticky header, sortable, aligned numerics, row expand), Line/bar charts (ECharts), Skeleton, Empty state, Error state (with retry), Tooltip (native `title` + chart tooltip), Toast-free (no actions that need success confirmation: the app is read-only).

## States
Loading: skeletons in the final layout. Empty: says what would be here and offers "Clear filters". Error: inline, names the file and the reason, with a Retry button. Schema mismatch: full-page error naming the version found and expected.

## Responsive
Desktop 1440: left navigation 232px + centred 1280 content, 4-column KPI grid. Phone 390: top bar with menu drawer, single column, tables become horizontally scrollable *inside their own card* (the page never scrolls sideways) with the key columns first; touch targets 40px.

## Accessibility
Visible 2px accent focus ring with 2px offset on every control; labels on every input; native buttons/links; sortable table headers are buttons with `aria-sort`; charts have a text summary (`aria-label`) and the numbers are in tables/tiles as well.
