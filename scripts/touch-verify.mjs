#!/usr/bin/env node
/**
 * Stage 4A.2 touch verification with REAL touch events (headless Chromium, phone emulation): every interactive sprite is tapped at different parts, in portrait and
 * landscape, plus the D-pad gaps, camera scroll, map edge, interrupted and replaced approaches, an orientation change mid-approach, people, and control taps.
 *   node scripts/touch-verify.mjs [out.json] [--no-build]       exits non-zero when any check fails
 * Map pixels of sprite parts are computed from the sprite frames and placement (the same numbers the game uses), then mapped to the screen through the live camera.
 */
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url); const { chromium, devices } = require('playwright');
const out = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : null; const PORT = 4187;
if (!process.argv.includes('--no-build') && spawnSync('npm', ['run', 'build'], { stdio: 'ignore' }).status !== 0) process.exit(2);
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT)], { stdio: 'ignore' }); const sleep = ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; i < 40; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* wait */ } await sleep(250); }
const ENV = JSON.parse(readFileSync('src/art/millbrook/env.json', 'utf8')).frames;
/** map pixel of a point on a sprite: tile (tx, ty), offset (ox, oy), sprite pixel (sx, sy) */
const onSprite = (frame, tx, ty, sx, sy, ox = 0, oy = 0) => { const f = ENV[frame]; return [tx * 32 + 16 + ox - f.ax + sx, ty * 32 + 32 + oy - f.ay + sy]; };
const results = []; const check = (name, ok, detail = '') => { results.push({ name, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`); };
const b = await chromium.launch();
const open = async (label, vp = { width: 390, height: 664 }, screen = { width: 390, height: 844 }, extra = '') => {
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: vp, screen, reducedMotion: 'reduce' }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:${PORT}/?test=1&kit=1${extra}`); await p.getByRole('button', { name: label }).click(); await p.waitForFunction(() => window.__arcane && window.__arcane.renderStats().logicalW > 0); await sleep(1700); return [ctx, p, errs];
};
const snap = p => p.evaluate(() => window.__arcane.snapshot());
const toScreen = (p, mx, my) => p.evaluate(([mx, my]) => { const st = window.__arcane.renderStats(); const cv = document.querySelector('canvas.world-canvas').getBoundingClientRect(); const k = cv.width / st.logicalW; return [cv.left + (mx - st.cam.x) * k, cv.top + (my - st.cam.y) * k]; }, [mx, my]);
/** touch the map pixel; returns what element received it */
const touch = async (p, mx, my) => { const [x, y] = await toScreen(p, mx, my); const vpz = p.viewportSize(); const on = x >= 0 && y >= 0 && x < vpz.width && y < vpz.height; const hit = await p.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e ? (e.tagName === 'CANVAS' ? 'canvas' : (e.className || e.tagName).toString()) : null; }, [x, y]); await p.touchscreen.tap(x, y); return { x, y, hit, on }; };
const where = async p => { const s = await snap(p); return { map: s.view.map, x: s.view.player.x, y: s.view.player.y, facing: s.view.player.facing, panel: s.panel }; };
const notice = p => p.evaluate(() => document.querySelector('.world-notice')?.textContent ?? null);
const adj = (w, tx, ty) => Math.abs(w.x - tx) + Math.abs(w.y - ty) === 1;
/** hold a finger down for ms (a quick tap releases a D-pad button before its first step) */
const press = async (p, x, y, ms = 260) => { const c = await p.context().newCDPSession(p); await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await sleep(ms); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await c.detach(); };
/** walk the hero to the first candidate tile from which the map pixel is on screen AND not under a control, so a negative check really touches the world */
const settle = async (p, mx, my, cands) => { for (const [x, y] of cands) { await near(p, x, y); await sleep(1200); const [sx, sy] = await toScreen(p, mx, my); const vz = p.viewportSize(); const hit = await p.evaluate(([x, y]) => document.elementFromPoint(x, y)?.tagName, [sx, sy]); if (sx >= 0 && sy >= 0 && sx < vz.width && sy < vz.height && hit === 'CANVAS') return true; } return false; };
const near = async (p, x, y) => { await p.evaluate(([x, y]) => window.__arcane.tapTile(x, y), [x, y]); await sleep(300); };   // walk the hero to a tile so the sprite under test is on screen

try {
  for (const [orient, vp, screen] of [['portrait', { width: 390, height: 664 }, { width: 390, height: 844 }], ['landscape', { width: 844, height: 340 }, { width: 390, height: 844 }]]) {
    const O = `[${orient}] `;
    // ---- the inn doorway: the door panel and the entrance steps enter; roof, walls, windows, sign board, flower boxes do not
    for (const [name, sx, sy] of [['door panel', 92, 150], ['door arch top', 92, 134], ['entrance steps', 92, 178], ['step edge', 80, 184]]) {
      const [ctx, p, errs] = await open(/Art integration test/, vp, screen); const [mx, my] = onSprite('inn', 6, 8, sx, sy); const t = await touch(p, mx, my); await sleep(2600); const w = await where(p);
      check(`${O}inn ${name} approaches and enters`, w.map === 'millbrook_mill_inn' && t.on && t.hit === 'canvas' && !errs.length, `tap hit ${t.hit}, map ${w.map}`); await ctx.close();
    }
    for (const [name, sx, sy] of [['roof', 92, 50], ['chimney', 130, 30], ['left window', 45, 140], ['right window', 140, 140], ['sign board', 92, 105], ['left flower box', 50, 155], ['wall left of the door', 60, 150], ['wall right of the door', 125, 150]]) {
      const [ctx, p] = await open(/Art integration test/, vp, screen); const [mx, my] = onSprite('inn', 6, 8, sx, sy); await settle(p, mx, my, [[10, 6], [10, 3], [14, 7], [10, 9], [3, 9], [10, 11]]); const before = await where(p); const tt = await touch(p, mx, my); await sleep(1800); const w = await where(p);
      check(`${O}inn ${name} does NOT enter and does not move the hero (the touch really landed on the world)`, tt.on && tt.hit === 'canvas' && w.map === 'millbrook_mill' && w.x === before.x && w.y === before.y && !w.panel && !(await notice(p)), `map ${w.map}, hero ${w.x},${w.y}, notice ${await notice(p)}`); await ctx.close();
    }
    // ---- the market stall: canopy, counter and merchandise all open the shop; a transparent corner of the sprite is just the ground behind it
    for (const [name, sx, sy] of [['canopy', 36, 8], ['canopy edge', 66, 14], ['counter front', 36, 54], ['counter right end', 66, 54]]) {
      const [ctx, p] = await open(/Art integration test/, vp, screen); await near(p, 14, 12); const [mx, my] = onSprite('stall', 12, 14, sx, sy, 16); await touch(p, mx, my); await sleep(3200); const w = await where(p);
      check(`${O}stall ${name}: approaches and opens the shop`, w.panel === 'interact' && adj(w, 12, 14), `panel ${w.panel}, hero ${w.x},${w.y} facing ${w.facing}`); await ctx.close();
    }
    for (const [name, frame, ox] of [['apples', 'goods_apples', 4], ['bread', 'goods_bread', 32]]) { const [ctx, p] = await open(/Art integration test/, vp, screen); await near(p, 14, 12); const f = ENV[frame]; const [mx, my] = onSprite(frame, 12, 14, Math.floor(f.w / 2), Math.floor(f.h / 2), ox, -9); await touch(p, mx, my); await sleep(3200); const w = await where(p);
      check(`${O}stall merchandise (${name}): approaches and opens the shop`, w.panel === 'interact' && adj(w, 12, 14), `panel ${w.panel}, hero ${w.x},${w.y}`); await ctx.close(); }
    { const [ctx, p] = await open(/Art integration test/, vp, screen); await near(p, 14, 12); const [mx, my] = onSprite('stall', 12, 14, 0, 0, 16); const t = await touch(p, mx, my); await sleep(2200); const w = await where(p);   // top-left corner pixel of the sprite box: transparent
      check(`${O}stall transparent corner is not the stall: it is ordinary ground (a plain walk, no shop)`, !w.panel && t.hit === 'canvas', `panel ${w.panel}, hero ${w.x},${w.y}`); await ctx.close(); }
    // ---- the other interactive objects
    for (const [name, frame, tx, ty, sx, sy, kind] of [['bench', 'bench', 10, 16, 19, 15, 'interact'], ['sign', 'signpost', 8, 10, 13, 14, 'interact']]) {
      const [ctx, p] = await open(/Art integration test/, vp, screen); await near(p, 10, 12); const [mx, my] = onSprite(frame, tx, ty, sx, sy); await touch(p, mx, my); await sleep(3200); const w = await where(p);
      check(`${O}${name}: approaches and interacts`, w.panel === kind && adj(w, tx, ty), `panel ${w.panel}, hero ${w.x},${w.y}`); await ctx.close();
    }
    // ---- inert decoration and buildings with no interaction stay inert (no panel, no move), with no text
    for (const [name, mx, my] of [['well', 15 * 32 + 16, 15 * 32 + 20], ['crates', 11 * 32 + 16, 14 * 32 + 16], ['scarecrow', 19 * 32 + 16, 16 * 32 + 12], ['mill', 19 * 32 + 16, 7 * 32 + 16], ['cottage', 13 * 32 + 16, 4 * 32 + 16], ['river', 23 * 32 + 16, 8 * 32 + 16]]) {
      const [ctx, p] = await open(/Art integration test/, vp, screen); await settle(p, mx, my, [[Math.max(2, Math.round(mx / 32) - 2), 12], [10, 6], [10, 3], [14, 9], [18, 10], [10, 11]]); const before = await where(p); const tt = await touch(p, mx, my); await sleep(1500); const w = await where(p);
      check(`${O}${name}: inert (no panel, no walk, no text; the touch landed on the world)`, tt.on && tt.hit === 'canvas' && !w.panel && w.x === before.x && w.y === before.y && !(await notice(p)), `panel ${w.panel}, hero ${w.x},${w.y}`); await ctx.close();
    }
  }
  for (const [orient, vp, screen] of [['portrait', { width: 390, height: 664 }, { width: 390, height: 844 }], ['landscape', { width: 844, height: 340 }, { width: 390, height: 844 }]]) {
    // an entrance the artwork shows but the game does not support yet: walk to the front of it and say so (nothing is entered)
    for (const [name, sx, sy] of [['door panel', 62, 120], ['door arch', 62, 100], ['door step', 62, 142]]) {
      const [ctx, p] = await open(/Art integration test/, vp, screen); const [mx, my] = onSprite('cottage', 13, 6, sx, sy); await settle(p, mx, my, [[10, 8], [14, 9], [10, 6], [16, 8], [10, 11]]); const tt = await touch(p, mx, my); await sleep(250); const said = await notice(p); await sleep(3500); const w = await where(p);
      check(`[${orient}] cottage ${name}: says it is not available yet, walks to the front of the door, enters nothing`, tt.on && tt.hit === 'canvas' && /Not available/.test(said ?? '') && w.map === 'millbrook_mill' && !w.panel && w.x === 13 && w.y === 7, `notice ${said}, map ${w.map}, hero ${w.x},${w.y}`); await ctx.close();
    }
  }
  // ---- bridge traversal: tap the far bank; the hero crosses on the one-row deck (every sampled position on the crossing is row 11) and arrives
  { const [ctx, p] = await open(/Art integration test/, { width: 390, height: 664 }, { width: 390, height: 844 }); await p.evaluate(() => window.__arcane.tapTile(19, 11)); await sleep(3500);
    await p.evaluate(() => { window.__arcane.tapTile(27, 11); return 1; }); const seen = []; for (let i = 0; i < 40; i++) { const w = await where(p); seen.push([w.x, w.y]); await sleep(120); } const w = await where(p);
    const onDeck = seen.filter(([x]) => x >= 22 && x <= 24); check('bridge traversal west to east: the hero crosses the deck (x 22-24) only on row 11 and arrives on the east bank', onDeck.length > 0 && onDeck.every(([, y]) => y === 11) && w.x === 27, `samples on deck ${onDeck.length}, hero ${w.x},${w.y}`);
    await p.evaluate(() => window.__arcane.tapTile(19, 11)); await sleep(5000); const w2 = await where(p); check('and back: the hero returns across the bridge to the west bank', w2.x === 19 && w2.y === 11, `hero ${w2.x},${w2.y}`);
    // manual steps: stepping north or south off the deck at the middle is blocked (water)
    await p.evaluate(() => window.__arcane.tapTile(23, 11)); await sleep(3500); const n = await p.evaluate(() => window.__arcane.step('n')); const s = await p.evaluate(() => window.__arcane.step('s')); const w3 = await where(p);
    check('on the deck, stepping north or south is blocked (open water on both sides) and the hero stays on the planks', /blocked/.test(String(n)) && /blocked/.test(String(s)) && w3.x === 23 && w3.y === 11, `n ${n}, s ${s}, hero ${w3.x},${w3.y}`); await ctx.close(); }
  // ---- D-pad: the gaps let taps through, the buttons never also tap the world, A and Start do not either
  { const [ctx, p] = await open(/Art integration test/, { width: 664, height: 390 }, { width: 390, height: 844 });
    const hits = await p.evaluate(() => { const box = document.querySelector('.dpad').getBoundingClientRect(); const cell = box.width / 3; const pt = (cx, cy) => { const e = document.elementFromPoint(box.left + cell * cx, box.top + cell * cy); return e ? (e.tagName === 'CANVAS' ? 'canvas' : (e.className || e.tagName).toString()) : null; }; return { corners: [pt(0.5, 0.5), pt(2.5, 0.5), pt(0.5, 2.5), pt(2.5, 2.5)], centre: pt(1.5, 1.5), north: pt(1.5, 0.5), west: pt(0.5, 1.5) }; });
    check('D-pad: the four empty corner cells and the centre reach the world; the four buttons stay buttons', hits.corners.every(h => h === 'canvas') && hits.centre === 'canvas' && /pad-n/.test(hits.north) && /pad-w/.test(hits.west), JSON.stringify(hits));
    await p.evaluate(() => { window.__gap = 0; document.querySelector('canvas.world-canvas').addEventListener('pointerdown', () => { window.__gap++; }, true); });
    const cells = await p.evaluate(() => { const box = document.querySelector('.dpad').getBoundingClientRect(); const c = box.width / 3; return [[0.5, 0.5], [2.5, 0.5], [0.5, 2.5], [2.5, 2.5]].map(([i, j]) => [box.left + c * i, box.top + c * j]); });
    for (const [x, y] of cells) { await p.touchscreen.tap(x, y); await sleep(250); }
    check('real touches in the four empty D-pad cells each reach the world (four world taps)', (await p.evaluate(() => window.__gap)) === 4, `world taps ${await p.evaluate(() => window.__gap)}`);
    await p.evaluate(() => { window.__worldTaps = 0; document.querySelector('canvas.world-canvas').addEventListener('pointerdown', () => { window.__worldTaps++; }, true); });
    const rect = async sel => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
    const before = await where(p); const [ex, ey] = await rect('.pad-e'); await press(p, ex, ey, 300); await sleep(400); const after = await where(p);
    check('tapping a D-pad button moves the hero and sends NO tap to the world', (await p.evaluate(() => window.__worldTaps)) === 0 && after.x > before.x, `world taps ${await p.evaluate(() => window.__worldTaps)}, hero ${before.x} to ${after.x}`);
    const [ax, ay] = await rect('.act-a'); await p.touchscreen.tap(ax, ay); await sleep(300); const [bx, by] = await rect('.act-b'); await p.touchscreen.tap(bx, by); await sleep(300); const [sx, sy] = await rect('.ctl-start'); await p.touchscreen.tap(sx, sy); await sleep(500);
    check('tapping A, B and Start never sends a tap to the world (and Start opens the menu)', (await p.evaluate(() => window.__worldTaps)) === 0 && (await p.locator('.rpg-start').count()) === 1, `world taps ${await p.evaluate(() => window.__worldTaps)}`);
    await ctx.close(); }
  { const [ctx, p] = await open(/Art integration test/, { width: 390, height: 664 }, { width: 390, height: 844 });   // the same gap check in portrait
    await p.evaluate(() => { window.__gap = 0; document.querySelector('canvas.world-canvas').addEventListener('pointerdown', () => { window.__gap++; }, true); });
    const cells = await p.evaluate(() => { const box = document.querySelector('.dpad').getBoundingClientRect(); const c = box.width / 3; return [[0.5, 0.5], [2.5, 0.5], [0.5, 2.5], [2.5, 2.5]].map(([i, j]) => [box.left + c * i, box.top + c * j]); });
    for (const [x, y] of cells) { await p.touchscreen.tap(x, y); await sleep(250); }
    check('[portrait] real touches in the four empty D-pad cells each reach the world (four world taps)', (await p.evaluate(() => window.__gap)) === 4, `world taps ${await p.evaluate(() => window.__gap)}`); await ctx.close(); }
  // ---- camera scrolled: tap targets after the camera has moved (landscape shows about 26 tiles, so move to the east side first)
  { const [ctx, p] = await open(/Art integration test/, { width: 844, height: 340 }, { width: 390, height: 844 }); await p.evaluate(() => window.__arcane.tapTile(18, 10)); await sleep(3500);
    const cam = (await p.evaluate(() => window.__arcane.renderStats().cam)); const [mx, my] = onSprite('stall', 12, 14, 36, 54, 16); const t = await touch(p, mx, my); await sleep(3500); const w = await where(p);
    check('camera scrolled (hero moved east): the stall still opens from a touch on its counter', w.panel === 'interact' && adj(w, 12, 14), `cam ${JSON.stringify(cam)}, hero ${w.x},${w.y}, panel ${w.panel}`); await ctx.close(); }
  // ---- map edge: touching the black margin beyond the map does nothing
  { const [ctx, p] = await open(/Art integration test/, { width: 844, height: 340 }, { width: 390, height: 844 }); const before = await where(p);
    const margin = await p.evaluate(() => { const st = window.__arcane.renderStats(); return st.cam.x < 0 ? { left: true } : { left: false, cam: st.cam }; });
    const [x, y] = await p.evaluate(() => { const cv = document.querySelector('canvas.world-canvas').getBoundingClientRect(); return [cv.left + 6, cv.top + cv.height / 2]; }); await p.touchscreen.tap(x, y); await sleep(1200); const w = await where(p);
    check('a touch at the far screen edge (outside or at the edge of the map) never throws, opens nothing and gives no message', w.map === before.map && !w.panel && !(await notice(p)), JSON.stringify({ margin, hero: [w.x, w.y] })); await ctx.close(); }
  // ---- interrupted and replaced approaches
  { const [ctx, p] = await open(/Art integration test/, { width: 844, height: 340 }, { width: 390, height: 844 }); await p.evaluate(() => window.__arcane.tapTile(18, 10)); await sleep(3500);
    const [mx, my] = onSprite('inn', 6, 8, 92, 150); await touch(p, mx, my); await sleep(500); const rect = async sel => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
    const [sx, sy] = await rect('.pad-s'); await p.touchscreen.tap(sx, sy); await sleep(3500); const w = await where(p);
    check('a D-pad press during an approach to the inn cancels it: the hero does not enter', w.map === 'millbrook_mill' && w.x > 6, `map ${w.map}, hero ${w.x},${w.y}`); await ctx.close(); }
  { const [ctx, p] = await open(/Art integration test/, { width: 844, height: 340 }, { width: 390, height: 844 }); await p.evaluate(() => window.__arcane.tapTile(18, 10)); await sleep(3500);
    const [dx, dy] = onSprite('inn', 6, 8, 92, 150); await touch(p, dx, dy); await sleep(600); const [bx, by] = onSprite('bench', 10, 16, 19, 15); await touch(p, bx, by); await sleep(4500); const w = await where(p);
    check('a new destination replaces the old one: the walk to the inn becomes a walk to the bench and only the bench opens', w.map === 'millbrook_mill' && w.panel === 'interact' && adj(w, 10, 16), `map ${w.map}, hero ${w.x},${w.y}, panel ${w.panel}`); await ctx.close(); }
  { const [ctx, p] = await open(/Art integration test/, { width: 844, height: 340 }, { width: 390, height: 844 }); await p.evaluate(() => window.__arcane.tapTile(18, 10)); await sleep(3500);
    const [mx, my] = onSprite('stall', 12, 14, 36, 54, 16); await touch(p, mx, my); await sleep(500); await p.keyboard.press('ArrowRight'); await sleep(250); await p.keyboard.up('ArrowRight'); await sleep(3000); const w = await where(p);
    check('a key press during an approach to the stall cancels it (no shop opens)', !w.panel, `hero ${w.x},${w.y}, panel ${w.panel}`); await ctx.close(); }
  // ---- orientation change in the middle of an approach: the approach finishes
  { const [ctx, p] = await open(/Art integration test/, { width: 390, height: 664 }, { width: 390, height: 844 }); await p.evaluate(() => window.__arcane.tapTile(18, 10)); await sleep(3500);
    const [mx, my] = onSprite('stall', 12, 14, 36, 54, 16); await touch(p, mx, my); await sleep(400); await p.setViewportSize({ width: 844, height: 340 }); await sleep(4500); const w = await where(p);
    check('rotating in the middle of an approach to the stall: the approach still ends at the shop', w.panel === 'interact' && adj(w, 12, 14), `hero ${w.x},${w.y}, panel ${w.panel}`); await ctx.close(); }
  // ---- people: a touch on the figure, including the head, approaches and starts the conversation (the ordinary Millbrook map has people)
  for (const [orient, vp, screen] of [['portrait', { width: 390, height: 664 }, { width: 390, height: 844 }], ['landscape', { width: 844, height: 340 }, { width: 390, height: 844 }]]) {
    for (const part of ['body', 'head']) {
      const [ctx, p] = await open(/Spatial prototype/, vp, screen); const s0 = await snap(p); const n = [...s0.view.npcs].sort((a, b) => Math.abs(a.x - s0.view.player.x) + Math.abs(a.y - s0.view.player.y) - Math.abs(b.x - s0.view.player.x) - Math.abs(b.y - s0.view.player.y))[0]; const T = await p.evaluate(() => window.__arcane.renderStats().tilePx);
      const mx = n.x * T + T / 2, my = part === 'head' ? n.y * T - Math.round(T * 0.12) : n.y * T + T * 0.6; await settle(p, mx, my, [[n.x + 4, n.y], [n.x - 3, n.y], [n.x, n.y + 3], [n.x + 3, n.y + 2]]); await touch(p, mx, my); await sleep(4500); const w = await where(p); const s1 = await snap(p); const still = s1.view.npcs.find(q => q.id === n.id);
      check(`[${orient}] a person (${n.id}): a touch on the ${part} approaches and starts the conversation`, w.panel === 'interact' && still && adj(w, still.x, still.y), `panel ${w.panel}, hero ${w.x},${w.y}, npc ${still?.x},${still?.y}`); await ctx.close();
    }
  }
} finally { await b.close(); srv.kill(); }
const failed = results.filter(r => !r.ok); console.log(`\n${results.length - failed.length}/${results.length} touch checks passed`);
if (out) writeFileSync(out, JSON.stringify({ when: new Date().toISOString(), passed: results.length - failed.length, total: results.length, results }, null, 1) + '\n');
process.exit(failed.length ? 1 : 0);
