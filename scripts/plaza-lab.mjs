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
      const { blankGrid, disc, ringRoad, road, toRows, validate, SOLID } = await import('/src/ui/world/mapkit.ts'); const { fitViewport, cameraFor } = await import('/src/ui/world/viewport.ts'); const { DEFAULT_CONFIG } = await import('/src/ui/world/config.ts');
      const pack = await loadArt(); const W = 44, H = 36, cx = W / 2, cy = H / 2, RS = 5, RW = 2;
      const g = blankGrid(W, H, 'g'); for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) if (i < 2 || j < 2 || i >= W - 2 || j >= H - 2) g[j][i] = 't';
      disc(g, cx, cy, RS, 's'); const ring = ringRoad(g, cx, cy, RS, RS + RW, 'p');
      const mid = { x: Math.floor(cx), y: Math.floor(cy) };
      road(g, { x: 2, y: mid.y }, { x: Math.floor(cx - RS - RW) - 1, y: mid.y }, 2); road(g, { x: Math.ceil(cx + RS + RW), y: mid.y }, { x: W - 3, y: mid.y }, 2);
      road(g, { x: mid.x, y: 2 }, { x: mid.x, y: Math.floor(cy - RS - RW) - 1 }, 2); road(g, { x: mid.x, y: Math.ceil(cy + RS + RW) }, { x: mid.x, y: H - 3 }, 2);
      // the fountain: a solid 4 x 2 footprint in the middle of the disk (the sprite is 128 x 76 px)
      const fx0 = Math.floor(cx) - 2, fy0 = Math.floor(cy); for (let y = fy0; y < fy0 + 2; y++) for (let x = fx0; x < fx0 + 4; x++) g[y][x] = 'h';
      const gameRows = toRows(g); const solid = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (SOLID.has(gameRows[y][x])) solid[y * W + x] = 1;
      const problems = validate({ rows: gameRows, spawn: { x: mid.x, y: mid.y + RS + 1 }, doors: {}, footprints: [], ring });
      // what the scene draws: the tile variant draws the tile map as it is; the analytic variant draws plain grass (and the spokes) and lets two analytic shapes make the plaza and the ring
      const paint = gameRows.map(r => r.split('')); if (variant === 'analytic') for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (paint[y][x] === 's' || (paint[y][x] === 'p' && d <= RS + RW)) paint[y][x] = 'g'; }
      const rows = paint.map(r => r.join('')); const map = { id: 'plaza_lab_' + variant, name: 'lab', width: W, height: H, rows, solid };
      const T = 32; const px = (cx) * T, py = (cy) * T;
      const art = { mapId: map.id, tilePx: T, ground: { g: 'grass', p: 'path', s: 'stone', w: 'water', t: 'grass', h: 'stone' }, overrides: [], groundOver: [], variants: [], reserve: [], ripples: [], surfaces: [],
        shapes: variant === 'analytic' ? [{ kind: 'disc', cx: px, cy: py, r: RS * T, ground: 'stone' }, { kind: 'ring', cx: px, cy: py, r: RS * T, r1: (RS + RW) * T, ground: 'path' }] : undefined,
        props: () => [{ frame: 'fountain', tx: Math.floor(cx) , ty: fy0 + 1, ox: 0, layer: 'object', solid: { w: 4, h: 2 } }] };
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
