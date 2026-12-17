#!/usr/bin/env node
/**
 * Touch interaction assessment (Stage 4A; ASSESSMENT ONLY, nothing here changes behaviour): which taps on the art test map and on the ordinary Millbrook map produce
 * a response, by what the tapped tile is, with real touch events on a phone-sized viewport, plus the overlay hit-test.
 *   node scripts/touch-assessment.mjs <out.json> [--no-build]
 * Experiments: A taps by tile category through the driver (planTap); B real touch coordinates (tile centres computed from the camera, tapped with touchscreen);
 * C which element receives a touch at every point of the screen (canvas, control box, plate), in portrait and landscape.
 */
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url); const { chromium, devices } = require('playwright');
const out = process.argv[2]; if (!out) { console.error('usage: touch-assessment.mjs <out.json>'); process.exit(2); }
const PORT = 4186; if (!process.argv.includes('--no-build') && spawnSync('npm', ['run', 'build'], { stdio: 'ignore' }).status !== 0) process.exit(2);
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT)], { stdio: 'ignore' }); const sleep = ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; i < 40; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* wait */ } await sleep(250); }
const b = await chromium.launch(); const result = { A: [], B: [], C: [], map: {} };
const open = async (vp, label) => { const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: vp, reducedMotion: 'reduce' }); const p = await ctx.newPage(); await p.goto(`http://localhost:${PORT}/?test=1&kit=1`); await p.getByRole('button', { name: label }).click(); await p.waitForFunction(() => window.__arcane && window.__arcane.renderStats().logicalW > 0); await sleep(1800); return [ctx, p]; };
const snap = p => p.evaluate(() => window.__arcane.snapshot());
try {
  // ---------------- A: art test map, taps through the driver, by tile category (a FRESH page per tap, so one result never contaminates the next)
  const CASES = [
    ['open grass', 8, 12], ['road', 14, 11], ['inn wall (solid, no mark)', 4, 5], ['inn wall right of the door (solid, no mark)', 8, 6], ['stall counter, the market mark tile', 12, 14], ['stall counter, right half (solid, no mark)', 13, 14],
    ['bench (facility mark)', 10, 16], ['sign (sign mark)', 8, 10], ['well (solid object, no mark)', 15, 15], ['crates (solid object, no mark)', 11, 14], ['scarecrow (solid object, no mark)', 19, 16], ['mill building (solid, no mark)', 19, 7], ['tree (solid, no mark)', 1, 1],
    ['river water (solid)', 23, 8], ['bridge deck (walkable)', 23, 11], ['garden soil (walkable)', 18, 15], ['garden fence (solid)', 17, 14], ['the cottage (solid, no mark)', 13, 4], ['the inn DOOR tile (a door mark)', 6, 8],
  ];
  for (const [what, x, y] of CASES) {
    const [ctx, p] = await open({ width: 390, height: 664 }, /Art integration test/); const v0 = (await snap(p)).view; result.map.art ??= { id: v0.map, width: v0.width, height: v0.height };
    const ok = await p.evaluate(([x, y]) => window.__arcane.tapTile(x, y), [x, y]); await sleep(300); const a = await snap(p);
    result.A.push({ map: 'art test', tile: [x, y], what, accepted: ok, heroStart: [v0.player.x, v0.player.y], heroNow: [a.view.player.x, a.view.player.y], moved: a.view.player.x !== v0.player.x || a.view.player.y !== v0.player.y, panel: a.panel, mapNow: a.view.map });
    await ctx.close();
  }
  // ---------------- A2: the ordinary Millbrook map (NPCs exist here), one page per NPC
  { const [c0, p0] = await open({ width: 390, height: 664 }, /Spatial prototype/); const v = (await snap(p0)).view; result.map.millbrook = { id: v.map, width: v.width, height: v.height, npcs: v.npcs.map(n => ({ id: n.id, x: n.x, y: n.y, role: n.role })) }; await c0.close();
    for (const n of v.npcs) { const [c2, p2] = await open({ width: 390, height: 664 }, /Spatial prototype/); const v1 = (await snap(p2)).view; const m = v1.npcs.find(q => q.id === n.id); const ok = await p2.evaluate(([x, y]) => window.__arcane.tapTile(x, y), [m.x, m.y]); await sleep(900); const a = await snap(p2); const adj = Math.abs(a.view.player.x - m.x) + Math.abs(a.view.player.y - m.y) === 1;
      result.A.push({ map: 'Millbrook', tile: [m.x, m.y], what: `NPC ${n.id} (${n.role})`, accepted: ok, heroStart: [v1.player.x, v1.player.y], heroNow: [a.view.player.x, a.view.player.y], moved: a.view.player.x !== v1.player.x || a.view.player.y !== v1.player.y, adjacentToNpc: adj, panel: a.panel }); await c2.close(); } }
  // ---------------- B: real touch at computed screen positions (coordinate conversion)
  for (const [label, vp] of [['portrait 390x664', { width: 390, height: 664 }], ['landscape 844x340', { width: 844, height: 340 }], ['landscape 664x390', { width: 664, height: 390 }], ['small 320x568', { width: 320, height: 568 }]]) {
    const [cx, pg] = await open(vp, /Art integration test/);
    for (const [ax, ay] of [[3, 11], [9, 12], [12, 11], [6, 12]]) {   // plain road tiles near the spawn (no signs, doors or objects)
      const before = await snap(pg); const hs = before.view.player; const st = await pg.evaluate(() => window.__arcane.renderStats()); const rect = await pg.evaluate(() => { const r = document.querySelector('canvas.world-canvas').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
      const lw = st.logicalW, lh = st.logicalH, T = st.tilePx; const k = rect[2] / lw; const tx = ax, ty = ay;
      const sx = rect[0] + ((tx + 0.5) * T - st.cam.x) * k, sy = rect[1] + ((ty + 0.5) * T - st.cam.y) * k;
      const inside = sx > 0 && sy > 0 && sx < vp.width && sy < vp.height; const hit = await pg.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? (e.className || e.tagName).toString().slice(0, 40) : null; }, [sx, sy]);
      let moved = null, dest = null; if (inside) { await pg.touchscreen.tap(sx, sy); await sleep(2600); const a = await snap(pg); dest = [a.view.player.x, a.view.player.y]; moved = dest[0] === tx && dest[1] === ty; }
      result.B.push({ viewport: label, heroStart: [hs.x, hs.y], canvasK: +k.toFixed(3), cam: st.cam, target: [tx, ty], screenCss: [Math.round(sx), Math.round(sy)], onScreen: inside, receivedBy: hit, arrivedAtTappedTile: moved, heroNow: dest });
      await pg.evaluate(([x, y]) => window.__arcane.tapTile(x, y), [hs.x, hs.y]);
    }
    await cx.close();
  }
  // ---------------- C: what receives a touch, over a grid, per orientation
  for (const [label, vp] of [['portrait 390x664', { width: 390, height: 664 }], ['landscape 844x340', { width: 844, height: 340 }], ['landscape 664x390', { width: 664, height: 390 }]]) {
    const [cx, pg] = await open(vp, /Art integration test/);
    const grid = await pg.evaluate(([w, h]) => { const cnt = {}; let n = 0; for (let y = 4; y < h; y += 8) for (let x = 4; x < w; x += 8) { const e = document.elementFromPoint(x, y); const k = !e ? 'none' : e.tagName === 'CANVAS' ? 'canvas (world)' : (e.className && e.className.toString()) || e.tagName; cnt[k] = (cnt[k] || 0) + 1; n++; } return Object.fromEntries(Object.entries(cnt).map(([k, v]) => [k.slice(0, 50), +(100 * v / n).toFixed(1)])); }, [vp.width, vp.height]);
    // the dpad container box versus its four buttons: area of the box that is NOT a button
    const dp = await pg.evaluate(() => { const box = document.querySelector('.dpad').getBoundingClientRect(); const bs = [...document.querySelectorAll('.pad-btn')].map(e => e.getBoundingClientRect()); const bArea = bs.reduce((a, r) => a + r.width * r.height, 0); return { box: [Math.round(box.width), Math.round(box.height)], boxArea: Math.round(box.width * box.height), buttonsArea: Math.round(bArea), deadAreaPct: +(100 * (1 - bArea / (box.width * box.height))).toFixed(1), deadPoint: (() => { const e = document.elementFromPoint(box.left + 8, box.top + 8); return e ? (e.className || e.tagName).toString() : null; })() }; });
    result.C.push({ viewport: label, share: grid, dpad: dp }); await cx.close();
  }
} finally { await b.close(); srv.kill(); }
writeFileSync(out, JSON.stringify(result, null, 1) + '\n'); console.log(JSON.stringify(result.A.map(r => `${r.map} ${r.what} @${r.tile}: accepted=${r.accepted} moved=${r.moved} panel=${r.panel} map=${r.mapNow ?? ''} ${r.adjacentToNpc === undefined ? '' : 'adjacent=' + r.adjacentToNpc}`), null, 1)); console.log(JSON.stringify(result.B.slice(0, 4))); console.log(JSON.stringify(result.B.map(r => `${r.viewport} ${r.target} on=${r.onScreen} by=${r.receivedBy} arrived=${r.arrivedAtTappedTile}`), null, 1)); console.log(JSON.stringify(result.C, null, 1));
