#!/usr/bin/env node
/** Renders the plaza-town construction fixture (src/ui/world/mapkit.ts) with the real ArtScene and artwork, and saves one screenshot of it. node scripts/mapkit-shot.mjs [out.png] */
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url); const { chromium, devices } = require('playwright');
const out = process.argv[2] ?? 'art/screens/world_engine/mapkit/plaza_town.png'; const PORT = 4186; mkdirSync(path.dirname(out), { recursive: true });
const srv = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' }); const sleep = ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; i < 80; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* wait */ } await sleep(250); }
const b = await chromium.launch();
try {
  const page = await (await b.newContext({ ...devices['iPhone 13'], viewport: { width: 700, height: 600 }, deviceScaleFactor: 2 })).newPage(); await page.goto(`http://localhost:${PORT}/?test=1`); await sleep(1500);
  await page.evaluate(async () => {
    const { ArtScene } = await import('/src/ui/world/art/scene.ts'); const { loadArt } = await import('/src/ui/world/art/atlas.ts'); const { plazaTown, validate } = await import('/src/ui/world/mapkit.ts');
    const pack = await loadArt(); const f = plazaTown(); const problems = validate(f);
    const map = { id: 'plaza_town', name: 'plaza_town', width: f.width, height: f.height, rows: f.rows, solid: f.solid };
    const art = { mapId: 'plaza_town', tilePx: 32, ground: { g: 'grass', p: 'path', s: 'stone', w: 'water', t: 'grass', h: 'grass' }, overrides: [], groundOver: [], variants: [], reserve: [], ripples: [],
      props: () => [...f.footprints.map((b, i) => ({ frame: i % 3 === 0 ? 'inn' : 'cottage', tx: b.x, ty: b.y, ox: 0, layer: 'object' })), { frame: 'well', tx: Math.floor(f.width / 2), ty: Math.floor(f.height / 2), layer: 'object' }] };
    const scene = new ArtScene(map, pack, art, undefined, { maxChunks: 64 }); scene.prepareAll();
    const cv = document.createElement('canvas'); cv.id = 'shot'; cv.width = 700; cv.height = 600; cv.style.cssText = 'position:fixed;left:0;top:0;width:700px;height:600px;z-index:99999'; document.body.appendChild(cv);
    const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; scene.draw(c, Math.floor(f.width * 16 - 350), Math.floor(f.height * 16 - 300), 700, 600, 0, []); window.__problems = problems;
  });
  await sleep(500); const problems = await page.evaluate(() => window.__problems); console.log('validator problems:', JSON.stringify(problems));
  await (await page.$('#shot')).screenshot({ path: out }); console.log('wrote', out);
} finally { await b.close(); srv.kill(); }
