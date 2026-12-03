/** Every colour, radius and font comes from CSS variables in src/styles/tokens.css. */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--color-bg)',
        surface: 'var(--color-surface)',
        border: 'var(--color-border)',
        fg: 'var(--color-fg)',
        muted: 'var(--color-fg-muted)',
        accent: 'var(--color-accent)',
        success: 'var(--color-success)',
        warning: 'var(--color-warning)',
        danger: 'var(--color-danger)',
        info: 'var(--color-info)',
      },
      borderRadius: { sm: 'var(--radius-sm)', md: 'var(--radius-md)' },
      fontFamily: { sans: 'var(--font-sans)' },
    },
  },
};
