const c = (v) => `rgb(var(--c-${v}) / <alpha-value>)`;
/** Every value maps to a CSS variable in src/styles/tokens.css. */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      bg: c('bg'),
      surface: { DEFAULT: c('surface'), 2: c('surface-2'), 3: c('surface-3') },
      line: c('border'),
      ink: { DEFAULT: c('text'), 2: c('text-2'), 3: c('text-3') },
      accent: { DEFAULT: c('accent'), fg: c('accent-fg'), soft: c('accent-soft') },
      success: { DEFAULT: c('success'), soft: c('success-soft') },
      warning: { DEFAULT: c('warning'), soft: c('warning-soft') },
      danger: { DEFAULT: c('danger'), soft: c('danger-soft') },
      info: { DEFAULT: c('info'), soft: c('info-soft') },
    },
    fontFamily: { sans: ['var(--font-sans)'] },
    fontSize: {
      xs: ['var(--text-xs)', 'var(--lh-normal)'],
      sm: ['var(--text-sm)', 'var(--lh-normal)'],
      base: ['var(--text-base)', 'var(--lh-normal)'],
      xl: ['var(--text-xl)', 'var(--lh-tight)'],
      '2xl': ['var(--text-2xl)', 'var(--lh-tight)'],
      '3xl': ['var(--text-3xl)', 'var(--lh-tight)'],
    },
    spacing: {
      0: '0', px: '1px',
      1: 'var(--space-1)', 2: 'var(--space-2)', 3: 'var(--space-3)', 4: 'var(--space-4)',
      6: 'var(--space-6)', 8: 'var(--space-8)', 12: 'var(--space-12)',
      nav: 'var(--nav-w)', 'ctl-sm': 'var(--control-sm)', 'ctl-md': 'var(--control-md)', 'ctl-lg': 'var(--control-lg)',
    },
    borderRadius: { none: '0', sm: 'var(--radius-sm)', md: 'var(--radius-md)', full: '9999px' },
    boxShadow: { 1: 'var(--shadow-1)', 2: 'var(--shadow-2)', 3: 'var(--shadow-3)', none: 'none' },
    maxWidth: { page: 'var(--page-max)', full: '100%', xs: '20rem', md: '28rem', '3xl': '48rem' },
    minHeight: { touch: 'var(--touch)', ctl: 'var(--control-md)', 'ctl-sm': 'var(--control-sm)', 'ctl-lg': 'var(--control-lg)' },
    minWidth: { 0: '0', touch: 'var(--touch)' },
    transitionDuration: { DEFAULT: 'var(--motion)' },
    transitionTimingFunction: { DEFAULT: 'var(--ease)' },
    extend: {
      minHeight: { screen: '100vh' },
      // layout sizes (skeletons, level bars, wide table columns) come from tokens as well
      spacing: { 5: 'var(--space-5)', 10: 'var(--space-10)', 20: 'var(--space-20)', 48: 'var(--size-48)', 64: 'var(--size-64)', 72: 'var(--size-72)', 80: 'var(--size-80)' },
      maxHeight: { table: 'var(--table-max)' },
      minWidth: { 48: 'var(--size-48)', 80: 'var(--size-80)' },
    },
  },
  plugins: [],
};
