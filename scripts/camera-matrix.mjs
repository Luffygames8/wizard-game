#!/usr/bin/env node
/**
 * Camera and orientation matrix (Stage 4A, A6): for a set of devices and viewports, portrait and landscape, load the art test in headless Chromium and MEASURE
 * the real canvas, scale, tiles shown, tile and hero size in css px, and how much of the picture the touch controls cover.
 *   node scripts/camera-matrix.mjs <out.json> [--no-build] [--mintiles N] [--shots DIR]
 * Viewports are emulated (css size, dpr); real browsers lose space to chrome and safe areas that headless Chromium cannot reproduce: those rows are marked.
 */
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url); const { chromium, devices } = require('playwright');
const out = process.argv[2]; if (!out) { console.error('usage: camera-matrix.mjs <out.json>'); process.exit(2); }
const policy = process.argv.includes('--camera') ? process.argv[process.argv.indexOf('--camera') + 1] : 'orientation';   // orientation (default policy) | legacy | uncapped
const mt = process.argv.includes('--mintiles') ? process.argv[process.argv.indexOf('--mintiles') + 1] : null; const shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null; if (shots) mkdirSync(shots, { recursive: true });
const PORT = 4185; if (!process.argv.includes('--no-build') && spawnSync('npm', ['run', 'build'], { stdio: 'ignore' }).status !== 0) process.exit(2);
const srv = spawn('npx', ['vite', 'preview', '--port', String(PORT)], { stdio: 'ignore' }); const sleep = ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; i < 40; i++) { try { if ((await fetch(`http://localhost:${PORT}/`)).ok) break; } catch { /* wait */ } await sleep(250); }
// name, css width x height as the page sees it (portrait), dpr, note
const DEVICES = [
  ['320x568 @2 (small, full screen)', 320, 568, 2, ''], ['iPhone SE 375x667 @2 (full screen)', 375, 667, 2, ''], ['iPhone 13 390x844 @3 (full screen / home-screen app)', 390, 844, 3, ''],
  ['iPhone 13 390x664 @3 (browser chrome, as used in all screenshots)', 390, 664, 3, 'typical in-browser'], ['Android 360x740 @3 (full screen)', 360, 740, 3, ''], ['Android 360x640 @3 (browser chrome)', 360, 640, 3, 'typical in-browser'],
  ['Pixel-class 412x915 @2.625 (full screen)', 412, 915, 2.625, ''], ['large phone 430x932 @3 (full screen)', 430, 932, 3, ''], ['iPad 768x1024 @2', 768, 1024, 2, ''], ['iPad Pro 1024x1366 @2', 1024, 1366, 2, ''], ['embedded viewer 390x560 @3 (assumed artifact frame, UNVERIFIED size)', 390, 560, 3, 'size assumed'],
  // landscape in a phone browser: the short side is the HEIGHT left after the browser's bars (sizes assumed from typical Safari/Chrome, UNVERIFIED on hardware)
  // the Claude artifact viewer in landscape, measured from the owner's phone screenshot: side safe areas (47 css px each) and a ~78 css px header leave about 750 x 290 css px of a 844 x 390 phone
  ['artifact viewer landscape 750x290 @3 (iPhone-class, from the owner screenshot)', 750, 290, 3, 'measured from a screenshot', 'landscape', [390, 844]], ['artifact viewer landscape 750x280 @3', 750, 280, 3, 'assumed', 'landscape', [390, 844]], ['artifact viewer landscape 590x250 @2 (iPhone SE-class, assumed)', 590, 250, 2, 'assumed', 'landscape', [375, 667]], ['artifact viewer landscape 640x290 @3 (smaller Android, assumed)', 640, 290, 3, 'assumed', 'landscape', [360, 740]],
  ['iPhone 13 landscape in browser 844x340 @3', 844, 340, 3, 'landscape only; height after browser bars assumed', 'landscape', [390, 844]], ['iPhone 13 landscape in browser 844x300 @3', 844, 300, 3, 'landscape only; assumed', 'landscape', [390, 844]],
  ['Android landscape in browser 740x320 @3', 740, 320, 3, 'landscape only; assumed', 'landscape', [360, 740]], ['iPhone SE landscape in browser 667x310 @2', 667, 310, 2, 'landscape only; assumed', 'landscape', [375, 667]],
];
const b = await chromium.launch(); const rows = [];
try {
  for (const [name, w, h, dpr, note, only, scr] of DEVICES) for (const orient of only ? [only] : ['portrait', 'landscape']) {
    const vp = only ? { width: w, height: h } : orient === 'portrait' ? { width: w, height: h } : { width: h, height: w };
    const ctx = await b.newContext({ viewport: vp, screen: scr ? { width: scr[0], height: scr[1] } : { width: Math.min(w, h), height: Math.max(w, h) }, deviceScaleFactor: dpr, isMobile: true, hasTouch: true, userAgent: devices['iPhone 13'].userAgent, reducedMotion: 'reduce' }); const p = await ctx.newPage();
    await p.goto(`http://localhost:${PORT}/?test=1&kit=1&camera=${policy}${mt ? `&mintiles=${mt}` : ''}${process.argv.includes('--landmin') ? `&landmin=${process.argv[process.argv.indexOf('--landmin') + 1]}` : ''}`); await p.getByRole('button', { name: /Art integration test/ }).click();
    await p.waitForFunction(() => window.__arcane && window.__arcane.renderStats().logicalW > 0, null, { timeout: 30000 }); await sleep(1800);
    const m = await p.evaluate(() => {
      const st = window.__arcane.renderStats(); const cv = document.querySelector('canvas.world-canvas').getBoundingClientRect();
      const rects = [...document.querySelectorAll('.world-controls .ctl, .world-controls .pad-btn, .world-controls .act-btn')].map(e => e.getBoundingClientRect()).filter(r => r.width > 0);
      // coverage = area of the union of control boxes inside the canvas (rasterised at 4 css px)
      const gw = Math.ceil(cv.width / 4), gh = Math.ceil(cv.height / 4); const g = new Uint8Array(gw * gh); let cov = 0;
      for (const r of rects) for (let y = Math.max(0, Math.floor((r.top - cv.top) / 4)); y < Math.min(gh, Math.ceil((r.bottom - cv.top) / 4)); y++) for (let x = Math.max(0, Math.floor((r.left - cv.left) / 4)); x < Math.min(gw, Math.ceil((r.right - cv.left) / 4)); x++) if (!g[y * gw + x]) { g[y * gw + x] = 1; cov++; }
      const cx = cv.left + cv.width / 2, cy = cv.top + cv.height / 2; // the camera keeps the hero here unless the map edge clamps it
      const heroUnder = rects.some(r => cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom);
      // free height above the topmost control that overlaps the hero's column, and below the hero to the first control
      const col = rects.filter(r => cx >= r.left - 18 && cx <= r.right + 18); const firstCtlBelow = col.length ? Math.min(...col.map(r => r.top)) : cv.bottom;
      // pairs of control boxes that overlap (the container boxes are not counted: only the buttons the player presses)
      const btns = [...document.querySelectorAll('.pad-btn, .act-btn, .ctl-start')].map(e => [e.className.toString().split(' ').find(c => /pad-|act-|ctl-start/.test(c)), e.getBoundingClientRect()]); const overlaps = [];
      for (let i = 0; i < btns.length; i++) for (let j = i + 1; j < btns.length; j++) { const a = btns[i][1], b = btns[j][1]; const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (w > 1 && h > 1) overlaps.push(`${btns[i][0]}+${btns[j][0]}`); }
      const minBtn = Math.round(Math.min(...btns.map(([, r]) => Math.min(r.width, r.height))));
      return { overlaps, minBtn, rule: st.rule, k: st.scale, canvasCss: [Math.round(cv.width), Math.round(cv.height)], logical: [st.logicalW, st.logicalH], coveragePct: +(100 * cov / (gw * gh)).toFixed(1), heroCentreUnderControl: heroUnder, freeCssBelowHeroToControl: Math.round(firstCtlBelow - cy), controlBoxes: rects.length };
    });
    const tileCss = 32 * m.k / dpr; const row = { policy, rule: m.rule, device: name, orientation: orient, viewportCss: [vp.width, vp.height], dpr, note, k: m.k, tileCss: +tileCss.toFixed(1), tilesShown: [+(m.logical[0] / 32).toFixed(1), +(m.logical[1] / 32).toFixed(1)], heroVisibleCss: +(36 * m.k / dpr).toFixed(0), controlCoveragePct: m.coveragePct, buttonOverlaps: m.overlaps, minButtonCss: m.minBtn, heroCentreUnderControl: m.heroCentreUnderControl, freeBelowHeroToControlTiles: +(m.freeCssBelowHeroToControl / tileCss).toFixed(1), canvasCss: m.canvasCss, minTilesShort: mt ? Number(mt) : 11 };
    rows.push(row); if (shots) await p.screenshot({ path: `${shots}/${name.replace(/[^a-z0-9]+/gi, '_').slice(0, 40)}_${orient}${mt ? '_mt' + mt : ''}.png` });
    await ctx.close();
  }
} finally { await b.close(); srv.kill(); }
writeFileSync(out, JSON.stringify({ when: new Date().toISOString(), rule: 'k = floor(shortSideDevicePx / (32 x minTilesShort)); camera = whole window / k', rows }, null, 1) + '\n');
console.table(rows.map(r => ({ device: r.device.slice(0, 44), o: r.orientation.slice(0, 4), k: r.k, tileCss: r.tileCss, tiles: r.tilesShown.join('x'), heroCss: r.heroVisibleCss, ctlCov: r.controlCoveragePct + '%', heroUnder: r.heroCentreUnderControl, freeBelow: r.freeBelowHeroToControlTiles })));
