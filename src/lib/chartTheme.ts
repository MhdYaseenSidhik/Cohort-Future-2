/** Charts read the same tokens at render time so they follow the theme. */
export function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}
export function rgbVar(name: string, alpha = 1): string {
  const v = cssVar(name);
  return `rgb(${v.split(/\s+/).join(' ')} / ${alpha})`;
}
export function chartColors() {
  return {
    series: ['--s-1', '--s-2', '--s-3', '--s-4', '--s-5', '--s-6'].map(cssVar),
    grid: cssVar('--chart-grid'),
    axis: cssVar('--chart-axis'),
    text: rgbVar('--c-text'),
    text2: rgbVar('--c-text-2'),
    surface: rgbVar('--c-surface'),
    border: rgbVar('--c-border', 0.12),
    font: cssVar('--font-sans'),
    success: rgbVar('--c-success'),
    danger: rgbVar('--c-danger'),
    warning: rgbVar('--c-warning'),
    warningSoft: rgbVar('--c-warning', 0.16),
    band: cssVar('--chart-band'),
  };
}
