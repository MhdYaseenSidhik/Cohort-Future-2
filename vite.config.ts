/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// PAGES_BASE is set to /<repo>/ for the GitHub Pages build; local dev uses '/'.
export default defineConfig({
  base: process.env.PAGES_BASE || '/',
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test-setup.ts'],
  },
});
