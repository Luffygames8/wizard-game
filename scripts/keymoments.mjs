// QA: the moments that must never break, by touch: an old save opens, plays and survives reload; a life ends, the app is closed, and the heir is still chosen.
// usage: npm run build && node scripts/keymoments.mjs [--both] [--webkit]    (CHROME_PATH for a preinstalled Chromium)
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { preview } from 'vite';
const req = createRequire(import.meta.url);
const kit = new URL('../tools/review/node_modules/playwright', import.meta.url).pathname;
const { chromium, webkit, devices } = req(existsSync(kit) ? kit : 'playwright');
const OUT = 'tools/review/reports/keymoments', PORT = 4178, KEY = 'arcane-life:run:v2:auto';
mkdirSync(OUT, { recursive: true });
execFileSync('npx', ['vite-node', 'scripts/make-heir-save.ts', `${OUT}/saves`]);
const engines = process.argv.includes('--both') ? [chromium, webkit] : process.argv.includes('--webkit') ? [webkit] : [chromium];
const shapes = [['portrait', { width: 390, height: 664 }], ['landscape', { width: 664, height: 390 }]];
const server = await preview({ preview: { host: '127.0.0.1', port: PORT, strictPort: true, open: false } });
let failed = 0, passed = 0;

async function one(browser, tag, viewport) {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], viewport });
  const p = await ctx.newPage(); p.setDefaultTimeout(12000);
  const errors = []; p.on('pageerror', e => errors.push(e.message));
  const sleep = ms => p.waitForTimeout(ms);
  const check = (name, ok, detail = '') => { if (ok) passed++; else failed++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${tag}  ${name}${ok ? '' : '  ' + String(detail).slice(0, 300)}`); };
  const stored = () => p.evaluate(k => localStorage.getItem(k), KEY);
  const run = async () => JSON.parse((await stored()) ?? 'null')?.run;
  const button = name => p.getByRole('button', { name }).first();
  const item = name => p.getByRole('menuitem', { name }).first();
  const tap = async (loc, ms = 700) => { await loc.tap(); await sleep(ms); };
  const shown = async loc => (await loc.count()) > 0 && (await loc.isVisible());
  const closeAll = async () => { for (let i = 0; i < 12; i++) { const c = button(/^(Continue|Close|Close menu|I understand|Got it|Dismiss)$/).or(item('Continue')).first(); if (!(await shown(c))) return; await tap(c, 400); } };
  const world = async () => { await p.waitForFunction(() => window.__arcane); await sleep(800); await closeAll(); };
  const install = async text => { await p.reload(); await sleep(500); await p.evaluate(([k, v]) => { localStorage.clear(); localStorage.setItem(k, v); }, [KEY, text]); await p.reload(); await sleep(700); };
  try {
    await p.goto(`http://127.0.0.1:${PORT}/?test=1`); await sleep(500);
    // an old save (made by an earlier build's own code)
    const old = readFileSync(new URL('./qa-saves/a39566f-adult.json', import.meta.url), 'utf8');
    await install(old); await tap(button(/^Continue/)); await world();
    const before = await run();
    check('an old save opens', before?.status === 'active', before?.status);
    await tap(button('Start menu'), 400); await tap(item(/^(Let the season pass|Plan your time)/));
    if (await shown(item(/Let the time pass/))) await tap(item(/Let the time pass/));
    await sleep(800); await closeAll();
    const moved = await run();
    check('it plays on', moved.clock.turn > before.clock.turn || !!moved.pending, `${before.clock.turn} -> ${moved.clock.turn}`);
    await p.reload(); await sleep(700); await tap(button(/^Continue/)); await p.waitForFunction(() => window.__arcane);
    check('and survives reload', (await run()).clock.turn === moved.clock.turn);
    // the end of a life, the app closed on the end screen, then the heir
    await install(readFileSync(`${OUT}/saves/heir.json`, 'utf8')); await tap(button(/^Continue/)); await p.waitForFunction(() => window.__arcane); await sleep(800);
    await tap(item(/End my story/), 1500);
    const heir = () => button(/^Continue as/);
    check('the end screen offers an heir', await shown(heir()));
    await p.reload(); await sleep(900);
    check('after closing the app the title offers Continue', await shown(button(/^Continue/)));
    await tap(button(/^Continue/), 900);
    check('and the heir is still offered', await shown(heir()));
    await p.screenshot({ path: `${OUT}/${tag}-heirs.png` });
    const who = (await heir().innerText()).replace(/^Continue as /, '').split(',')[0];
    await tap(heir(), 2000); await world();
    check('the heir is in the world', (await run())?.hero.name === who && (await run()).status === 'active', (await run())?.hero.name);
    await p.reload(); await sleep(700); await tap(button(/^Continue/)); await world();
    check('and still is after reload', (await run()).hero.name === who);
    await p.screenshot({ path: `${OUT}/${tag}-heir-world.png` });
    check('no page errors', !errors.length, errors.join(' | '));
  } catch (e) { check('route completed', false, e.message.split('\n').slice(0, 4).join(' ')); await p.screenshot({ path: `${OUT}/${tag}-failure.png` }).catch(() => {}); }
  await ctx.close();
}

for (const engine of engines) {
  const browser = await engine.launch(engine === chromium && process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  for (const [shape, viewport] of shapes) await one(browser, `${engine.name()}-${shape}`, viewport);
  await browser.close();
}
writeFileSync(`${OUT}/results.txt`, `${passed} passed, ${failed} failed\n`);
console.log(`\n${passed} passed, ${failed} failed`);
await new Promise(done => server.httpServer.close(done));
process.exit(failed ? 1 : 0);
