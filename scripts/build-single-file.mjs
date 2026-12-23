/**
 * Builds the app as ONE self-contained HTML file (for hosting where only a single page is allowed, e.g. an artifact).
 *   node scripts/build-single-file.mjs [out.html]      (default: dist-single/arcane-life-spatial.html)
 * It runs a normal Vite build with a single chunk, then inlines the script and stylesheet. No new dependencies: it uses the
 * project's own vite and @vitejs/plugin-react. The service worker and manifest are dropped (they cannot work in a single page).
 */
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(new URL('..', import.meta.url).pathname);
const outDir = join(root, 'dist-single');
const outFile = resolve(process.argv[2] ?? join(outDir, 'arcane-life-spatial.html'));

process.env.VITE_HOSTED = '1';   // the artifact viewer refuses downloads
process.env.VITE_DEV_KIT = '1';
process.env.VITE_OPENING_TEST = '1';   // the private test artifact shows the P1 opening entry ("TEST: The last evening of the year") without a URL flag   // the prototype build offers the development test kit button
await build({
  root, configFile: false, logLevel: 'warn', plugins: [react()], base: './',
  build: { outDir, emptyOutDir: true, assetsInlineLimit: 1e9, /* fonts become data URLs inside the CSS */ cssCodeSplit: false, modulePreload: false, chunkSizeWarningLimit: 6000, rollupOptions: { output: { inlineDynamicImports: true } } },
});

let html = readFileSync(join(outDir, 'index.html'), 'utf8');
const assets = join(outDir, 'assets');
const read = name => readFileSync(join(assets, name), 'utf8');
const files = readdirSync(assets);
html = html.replace(/<script type="module"[^>]*src="\.\/assets\/([^"]+)"[^>]*><\/script>/, (_, f) => '<script type="module">' + read(f).replace(/<\/script/gi, '<\\/script') + '</script>');
html = html.replace(/<link rel="stylesheet"[^>]*href="\.\/assets\/([^"]+)"[^>]*>/, (_, f) => '<style>' + read(f) + '</style>');
html = html.replace(/<link rel="(?:manifest|apple-touch-icon|icon)"[^>]*>\s*/g, '');
if (/src="\.\/assets|href="\.\/assets/.test(html)) throw new Error('a file was left un-inlined');
mkdirSync(join(outFile, '..'), { recursive: true });
writeFileSync(outFile, html);
console.log(`wrote ${outFile} (${(html.length / 1e6).toFixed(2)} MB; ${files.length} built file(s) inlined)`);
