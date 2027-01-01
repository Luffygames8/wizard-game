// QA: each of the twelve town customs, by touch: Opportunities, walk there, choose, reload, no repeat and no second payment.
// usage: npm run build && node scripts/customs-route.mjs [--both] [--webkit]    (CHROME_PATH for a preinstalled Chromium)
// Saves are made by make-customs-saves.ts (the matter's ending is set by hand); the game is only tapped, and the autosave only read.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { preview } from 'vite';
const req = createRequire(import.meta.url);
const kit = new URL('../tools/review/node_modules/playwright', import.meta.url).pathname;
const { chromium, webkit, devices } = req(existsSync(kit) ? kit : 'playwright');
const OUT = 'tools/review/reports/customs', PORT = 4177, KEY = 'arcane-life:run:v2:auto';
mkdirSync(OUT, { recursive: true });
const list = execFileSync('npx', ['vite-node', 'scripts/make-customs-saves.ts', `${OUT}/saves`], { encoding: 'utf8' }).trim().split('\n').map(l => l.split('\t'));
const engines = process.argv.includes('--both') ? [chromium, webkit] : process.argv.includes('--webkit') ? [webkit] : [chromium];
const shapes = [['portrait', { width: 390, height: 664 }], ['landscape', { width: 664, height: 390 }]];
const server = await preview({ preview: { host: '127.0.0.1', port: PORT, strictPort: true, open: false } });
const results = [];
let failed = 0;

async function one(browser, tag, viewport, key, title) {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], viewport });
  const p = await ctx.newPage();
  p.setDefaultTimeout(12000);
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  const sleep = ms => p.waitForTimeout(ms);
  const check = (name, ok, detail = '') => { if (!ok) failed++; results.push({ tag, key, name, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${tag}  ${key}  ${name}${ok ? '' : '  ' + String(detail).slice(0, 300)}`); };
  const run = () => p.evaluate(k => JSON.parse(localStorage.getItem(k)).run, KEY);
  const snap = () => p.evaluate(() => window.__arcane.snapshot());
  const item = name => p.getByRole('menuitem', { name }).first();
  const button = name => p.getByRole('button', { name }).first();
  const tap = async (loc, ms = 500) => { await loc.tap(); await sleep(ms); };
  const shown = async loc => (await loc.count()) > 0 && (await loc.isVisible());
  const closeAll = async () => { for (let i = 0; i < 12; i++) { const c = button(/^(Continue|Close|Close menu|I understand|Got it|Dismiss)$/).or(item('Continue')).first(); if (!(await shown(c))) return; await tap(c, 400); } };
  const enter = async () => { await tap(button(/Continue/), 800); await p.waitForFunction(() => window.__arcane); await sleep(800); await closeAll(); };
  const opportunities = async () => { await tap(button('Start menu'), 400); await tap(item('Opportunities')); return p.locator('li', { hasText: title }).first(); };
  try {
    await p.goto(`http://127.0.0.1:${PORT}/?test=1`);
    await p.evaluate(([k, v]) => { localStorage.clear(); localStorage.setItem(k, v); }, [KEY, readFileSync(`${OUT}/saves/${key}.json`, 'utf8')]);
    await p.reload(); await sleep(500); await enter();
    const gold = (await run()).gold;
    const row = await opportunities();
    const walk = row.locator('button.rpg-walk');
    check('listed in Opportunities with a walk button', (await walk.count()) > 0, (await row.count()) ? await row.innerText() : 'no row');
    await tap(walk.first());
    for (let i = 0; i < 90 && !(await snap()).scene; i++) await sleep(400);
    await sleep(400);
    const scene = (await snap()).scene;
    check('the walk opens the custom', String(scene).startsWith(`ou_custom_${key}_`), scene);
    const opts = p.locator('.rpg-dlg [role=menuitem]').filter({ hasNotText: 'Not today' });
    const box = await p.locator('.rpg-dlg').first().boundingBox();
    check('the words and at least two choices are on screen', (await opts.count()) >= 2 && box && box.y >= 0 && box.y + box.height <= viewport.height + 1, JSON.stringify(box));
    await p.screenshot({ path: `${OUT}/${tag}-${key}.png` });
    await tap(opts.first(), 700); await closeAll();
    const after = await run();
    check('the choice is recorded once', after.sys.outings.custom?.[key]?.n === 1, JSON.stringify(after.sys.outings.custom));
    check('no gold appears or goes', after.gold === gold, `${gold} -> ${after.gold}`);
    await p.reload(); await sleep(500); await enter();
    check('it survives a reload', (await run()).sys.outings.custom?.[key]?.n === 1);
    const again = await opportunities();
    check('it is not offered again this season', (await again.count()) === 0 || (await again.locator('button.rpg-walk').count()) === 0, (await again.count()) ? await again.innerText() : '');
    check('no page errors', errors.length === 0, errors.join('|'));
  } catch (e) {
    check('the route finishes', false, e.message);
    await p.screenshot({ path: `${OUT}/${tag}-${key}-stuck.png` }).catch(() => {});
  }
  await ctx.close();
}

for (const engine of engines) {
  const browser = await engine.launch(engine === chromium && process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  for (const [shape, viewport] of shapes) for (const [key, title] of list) await one(browser, `${engine.name()}-${shape}`, viewport, key, title);
  await browser.close();
}
await server.close();
writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 1));
console.log(`${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
