import ReactECharts from 'echarts-for-react';
import type { EChartsOption } from 'echarts';
import { useMemo } from 'react';
import { chartColors } from '../../lib/chartTheme';

/** Thin wrapper: theme-aware ECharts. `build` receives the resolved token colours. */
export function Chart({ build, theme, height = 280, summary }: { build: (c: ReturnType<typeof chartColors>) => EChartsOption; theme: string; height?: number; summary: string }) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const option = useMemo(() => {
    const c = chartColors();
    const o = build(c);
    return { backgroundColor: 'transparent', textStyle: { fontFamily: c.font, color: c.text2 }, ...o } as EChartsOption;
  }, [build, theme]);
  return (
    <div role="img" aria-label={summary}>
      <ReactECharts option={option} style={{ height }} notMerge opts={{ renderer: 'svg' }} />
    </div>
  );
}
