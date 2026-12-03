// GitHub Pages needs an SPA fallback and no Jekyll processing. Runs after `vite build`.
import { copyFileSync, writeFileSync, existsSync } from 'node:fs';

if (existsSync('dist/index.html')) {
  copyFileSync('dist/index.html', 'dist/404.html');
  writeFileSync('dist/.nojekyll', '');
}
