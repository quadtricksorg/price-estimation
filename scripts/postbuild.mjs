// Copies dist/index.html to dist/404.html so client-side routes work on
// GitHub Pages (which has no rewrite rules). Netlify / Cloudflare Pages use
// public/_redirects and Vercel uses vercel.json instead.
import { copyFile } from 'node:fs/promises';
await copyFile('dist/index.html', 'dist/404.html');
console.log('postbuild: dist/404.html created for GitHub Pages SPA fallback');
