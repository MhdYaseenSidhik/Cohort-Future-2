// GitHub Pages: SPA fallback (404.html) and no Jekyll processing.
import { copyFileSync, writeFileSync } from 'node:fs';

copyFileSync('dist/index.html', 'dist/404.html');
writeFileSync('dist/.nojekyll', '');
console.log('postbuild: dist/404.html and dist/.nojekyll written');
