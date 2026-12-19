#!/usr/bin/env node
/**
 * P0A plaza experiment (ISOLATED, nothing applied): an analytically generated circular plaza versus a tile-approximated one, each with a central fountain, a complete
 * cobblestone disk and a continuous dirt ring, rendered with the real ArtScene and the existing artwork at the real gameplay camera scale (fitViewport with the game's
 * default orientation policy) in portrait and landscape. The shipped maps, their collision and the baked chunks of every shipped map are untouched.
 *   node scripts/plaza-lab.mjs [out-dir]      writes <out-dir>/{tile,analytic}_{portrait,landscape,viewer,overview}.png, compare_*.png (tile left, analytic right) and metrics.json
 */
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url); const { chromium, devices } = require('playwright');
const out = process.argv[2] ?? 'art/screens/p0a/plaza_lab'; mkdirSync(out, { recursive: true }); const PORT = 4188;
const srv = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' }); const sleep = ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; i < 80; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* wait */ } await sleep(250); }
const b = await chromium.launch(); const metrics = {};
try {
  // name, page viewport, device screen, dpr (as art-shots.mjs: portrait phone, landscape phone browser, the Claude artifact viewer's landscape frame)
  const VPS = [['portrait', { width: 390, height: 664 }, { width: 390, height: 844 }, 2], ['landscape', { width: 844, height: 340 }, { width: 844, height: 390 }, 2], ['viewer', { width: 750, height: 290 }, { width: 844, height: 390 }, 2]];
  for (const variant of ['tile', 'analytic']) for (const [name, vp, screen, dpr] of [...VPS, ['overview', { width: 700, height: 580 }, { width: 700, height: 580 }, 2]]) {
    const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: vp, screen, deviceScaleFactor: dpr }); const page = await ctx.newPage(); await page.goto(`http://localhost:${PORT}/?test=1`); await sleep(1200);
    const info = await page.evaluate(async ({ variant, name, vp, screen, dpr }) => {
      const { ArtScene } = await import('/src/ui/world/art/scene.ts'); const { loadArt } = await import('/src/ui/world/art/atlas.ts');
      const { analyticPlaza, validate, disc, ringRoad, toRows } = await import('/src/ui/world/mapkit.ts'); const { fitViewport, cameraFor } = await import('/src/ui/world/viewport.ts'); const { DEFAULT_CONFIG } = await import('/src/ui/world/config.ts');
      const pack = await loadArt(); const W = 44, H = 36, RS = 5, RW = 2, cx = W / 2, cy = H / 2;
      const ap = analyticPlaza({ width: W, height: H, plazaRadius: RS, ringWidth: RW });
      const problems = validate(ap);
      // the tile variant paints the same disk and ring as TILES over the same spokes and fountain; the analytic variant leaves them to the baker's shapes
      const g = ap.rows.map(r => r.split('')); if (variant === 'tile') { const keep = g.map(r => [...r]); disc(g, cx, cy, RS, 's'); ringRoad(g, cx, cy, RS, RS + RW, 'p'); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (keep[y][x] === 'h' || keep[y][x] === 't') g[y][x] = keep[y][x]; }
      const rows = toRows(g); const solid = ap.solid; const ring = ap.ring; const fy0 = ap.fountain.y0;
      const map = { id: 'plaza_lab_' + variant, name: 'lab', width: W, height: H, rows, solid };
      const T = 32; const px = ap.centre.x, py = ap.centre.y;
      const art = { mapId: map.id, tilePx: T, ground: { g: 'grass', p: 'path', s: 'stone', w: 'water', t: 'grass', h: 'stone' }, overrides: [], groundOver: [], variants: [], reserve: [], ripples: [], surfaces: [],
        shapes: variant === 'analytic' ? ap.shapes : undefined,
        props: () => [{ frame: 'fountain', tx: ap.fountain.tx, ty: ap.fountain.ty, ox: ap.fountain.ox, layer: 'object', solid: { w: ap.fountain.w, h: ap.fountain.h } }] };
      const scene = new ArtScene(map, pack, art, undefined, { maxChunks: 64 }); scene.prepareAll();
      const cfg = DEFAULT_CONFIG; const fit = fitViewport({ availW: vp.width, availH: vp.height, dpr, tilePx: T, minTilesShort: cfg.minTilesShort ?? 11, policy: 'orientation', landscapeMinTiles: 8, deviceShortPx: Math.min(screen.width, screen.height) * dpr });
      let lw = fit.logicalW, lh = fit.logicalH, scale = fit.k / dpr; if (name === 'overview') { lw = W * T; lh = H * T; scale = Math.min(vp.width / lw, vp.height / lh); }
      const cam = name === 'overview' ? { x: 0, y: 0 } : cameraFor({ centreX: px, centreY: py + T, viewW: lw, viewH: lh, mapW: W * T, mapH: H * T });
      const cv = document.createElement('canvas'); cv.id = 'shot'; cv.width = lw; cv.height = lh; cv.style.cssText = `position:fixed;left:0;top:0;width:${lw * scale}px;height:${lh * scale}px;image-rendering:pixelated;z-index:99999;background:#000`;
      document.body.appendChild(cv); const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; scene.draw(c, Math.round(cam.x), Math.round(cam.y), lw, lh, 0, []);
      return { fit: { rule: fit.rule, k: fit.k, logicalW: lw, logicalH: lh, cssScale: scale, tilesAcross: [+(lw / T).toFixed(1), +(lh / T).toFixed(1)] }, problems, ringTiles: ring.length };
    }, { variant, name, vp, screen, dpr });
    await sleep(300); await (await page.$('#shot')).screenshot({ path: `${out}/${variant}_${name}.png` }); (metrics[variant] ??= {})[name] = info; await ctx.close();
  }
  const { readImage, writePng, blank, paste } = await import('../tools/assets/lib.mjs');
  for (const n of ['portrait', 'landscape', 'viewer', 'overview']) { const a = await readImage(`${out}/tile_${n}.png`), c = await readImage(`${out}/analytic_${n}.png`); const o = blank(a.w + c.w + 24, Math.max(a.h, c.h)); for (let i = 0; i < o.d.length; i += 4) o.d.set([20, 22, 30, 255], i); paste(o, a, 0, 0); paste(o, c, a.w + 24, 0); await writePng(o, `${out}/compare_${n}.png`); }
  writeFileSync(`${out}/metrics.json`, JSON.stringify(metrics, null, 1) + '\n'); console.log(JSON.stringify(metrics));
} finally { await b.close(); srv.kill(); }
