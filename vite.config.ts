import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Base path comes from the environment so local dev works at "/" and Pages builds at "/Cohort-Future-2/".
export default defineConfig({
  base: process.env.PAGES_BASE || '/',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1200 },
  test: { environment: 'jsdom', globals: true, setupFiles: ['./src/test-setup.ts'] },
});
