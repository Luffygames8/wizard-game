// A new ten-year-old, by touch only: awakening, plan to midnight, Opportunities, walk to Odo, the mill choice, save and reload.
// usage: npm run build && node scripts/newlife-route.mjs [--both] [--webkit]    (CHROME_PATH for a preinstalled Chromium)
// `window.__arcane.snapshot()` and the autosave are only READ; every input is a tap on a visible control.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { preview } from 'vite';
const req = createRequire(import.meta.url);
const kit = new URL('../tools/review/node_modules/playwright', import.meta.url).pathname;
const { chromium, webkit, devices } = req(existsSync(kit) ? kit : 'playwright');
const OUT = 'tools/review/reports/newlife', PORT = 4176;
mkdirSync(OUT, { recursive: true });
const engines = process.argv.includes('--both') ? [chromium, webkit] : process.argv.includes('--webkit') ? [webkit] : [chromium];
const shapes = [['portrait', { width: 390, height: 664 }], ['landscape', { width: 664, height: 390 }]];
const server = await preview({ preview: { host: '127.0.0.1', port: PORT, strictPort: true, open: false } });
const results = [];
let failed = 0;

async function route(engine, shape, viewport) {
  const tag = `${engine.name()}-${shape}`;
  const browser = await engine.launch(engine === chromium && process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  const ctx = await browser.newContext({ ...devices['iPhone 13'], viewport });
  const p = await ctx.newPage();
  p.setDefaultTimeout(12000);
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  const sleep = ms => p.waitForTimeout(ms);
  const check = (name, ok, detail = '') => { if (!ok) failed++; results.push({ tag, name, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${tag}  ${name}${ok ? '' : '  ' + String(detail).slice(0, 300)}`); };
  const snap = () => p.evaluate(() => window.__arcane.snapshot());
  const run = () => p.evaluate(() => JSON.parse(localStorage.getItem('arcane-life:run:v2:auto')).run);
  const when = async () => { const r = await run(); return `${r.clock.turn}:${r.clock.slot}:${r.clock.minute ?? 0}`; };
  const item = name => p.getByRole('menuitem', { name }).first();
  const button = name => p.getByRole('button', { name }).first();
  const tap = async (loc, ms = 600) => { await loc.tap(); await sleep(ms); };
  const shown = async loc => (await loc.count()) > 0 && (await loc.isVisible());
  /** close pages, cards and passing dialogues the way a player would, taking the way out where one is offered */
  const settle = async () => {
    for (let i = 0; i < 24; i++) {
      const next = button(/^(Continue|Close|Close menu|I understand|Got it|Dismiss)$/).or(item('Continue')).first();
      if (await shown(next)) { await tap(next, 400); continue; }
      const choices = p.locator('.rpg-dlg [role=menuitem]:not([aria-disabled=true])');
      if (!(await choices.count())) return;
      const out = item(/^(Not now|Not today|Nod)$/);
      await tap((await out.count()) ? out : choices.first(), 500);
    }
  };
  const menu = async name => { await tap(button('Start menu'), 400); await tap(item(name)); };
  const dialogue = async () => ((await p.locator('.rpg-dlg').count()) ? (await p.locator('.rpg-dlg').first().innerText()).replace(/\s+/g, ' ') : '');
  /** wait for a walk to end in a scene or a person's choices */
  const arrive = async () => { for (let i = 0; i < 80; i++) { await sleep(500); if ((await snap()).scene || (await p.locator('.rpg-dlg [role=menuitem], [role=menu] [role=menuitem]').count())) break; } await sleep(500); };
  const walkRow = async (rowTitle, label) => {
    await menu('Opportunities');
    const row = p.locator('li', { hasText: rowTitle }).first();
    const btn = row.locator('button', { hasText: label });
    const found = await btn.count();
    return { found, text: found ? await btn.first().innerText() : (await row.count()) ? await row.innerText() : '(no row)', btn: btn.first() };
  };
  /** tap the map tile (or toward it while it is off screen) until its choices open */
  const openTile = async (tx, ty, wanted) => {
    for (let i = 0; i < 14; i++) {
      if (await shown(wanted)) return;
      const [x, y] = await p.evaluate(([tx, ty]) => { const st = window.__arcane.renderStats(); const cv = document.querySelector('canvas.world-canvas').getBoundingClientRect(); const k = cv.width / st.logicalW;
        return [cv.left + ((tx + 0.5) * st.tilePx - st.cam.x) * k, cv.top + ((ty + 0.5) * st.tilePx - st.cam.y) * k]; }, [tx, ty]);
      // stay in the middle of the screen, clear of the controls; a far tile is walked toward in steps
      const cx = Math.min(Math.max(x, viewport.width * .28), viewport.width * .72), cy = Math.min(Math.max(y, viewport.height * .2), viewport.height * .58);
      await p.touchscreen.tap(cx, cy); await sleep(2500);
      if (!(await shown(wanted))) await settle();
    }
  };
  const openBench = () => openTile(19, 18, item(/Wait an hour/));
  const shot = name => p.screenshot({ path: `${OUT}/${tag}-${name}.png` });
  try {
    await p.goto(`http://127.0.0.1:${PORT}/?test=1`);
    await tap(button(/^New life/));
    await tap(button(/^Begin this life/), 1500);
    await p.waitForFunction(() => window.__arcane);
    check('a new life is ten years old', Math.floor((await run()).hero.ageSeasons / 4) === 10, (await run()).hero.ageSeasons);
    await sleep(4000);
    await menu(/Wait until the awakening/);
    await sleep(2000); await settle();
    await menu(/Go home and sleep/);
    await sleep(2000); await settle();

    // plan a stretch of childhood: a routine always ends at 06:00
    await menu(/Plan your time/);
    for (let i = 0; i < 3 && !/season/i.test(await item(/^For/).innerText()); i++) await tap(item(/^For/), 300);
    await tap(item(/Let the time pass|Live the week/), 1500); await settle();
    check('planned time ends in the morning', (await snap()).view.hour === 6, (await snap()).view.clock);

    // midnight is reached as a player would: wait on the bench into the evening, then hour by hour
    await openBench(); await tap(item(/until evening/), 900); await settle();
    for (let i = 0; i < 12 && (await snap()).view.hour !== 0; i++) { await openBench(); await tap(item(/Wait an hour/), 900); await settle(); }
    check('the child is out at midnight', (await snap()).view.hour === 0, (await snap()).view.clock);

    // browsing changes nothing
    const before = await when();
    for (const page of ['Opportunities', 'Character', 'Map', 'Journal']) { await menu(page); await tap(button(/Back/), 400); await settle(); }
    check('looking through the menus does not move the clock', (await when()) === before, `${before} -> ${await when()}`);

    const odo = await walkRow('Something in the mill race', /Walk to Odo/);
    await shot('diary');
    check('the diary offers a walk to Odo in the morning', odo.found > 0 && /in the morning/.test(odo.text), odo.text);
    check('reading the diary does not move the clock', (await when()) === before);
    await tap(odo.btn, 500); await arrive();
    let s = await snap();
    await shot('odo');
    const atOdo = await item(/Ask about the thumping/).count();
    check('the walk arrives after dawn', s.view.hour >= 6 && s.view.hour < 9, s.view.clock);
    check('Odo is there to ask', atOdo > 0, (await p.locator('[role=menuitem]').allInnerTexts()).join('|'));
    await tap(item(/Ask about the thumping/));
    await tap(item(/I will look/));
    await settle();

    const mill = await walkRow('Something in the mill race', /Walk there/);
    check('the diary then offers the walk to the mill wall', mill.found > 0, mill.text);
    await tap(mill.btn, 500); await arrive();
    check('the mill wall opens the choice', (await snap()).scene === 'ou_otter_find', (await snap()).scene ?? (await dialogue()));
    await shot('mill-choice');
    const pre = await run();
    await tap(item(/Build them a holt/), 900);
    await settle();
    const paid = await run();
    const gains = r => JSON.stringify({ gold: r.gold, rel: r.relations, hero: r.hero, otter: r.sys.outings?.otter, items: r.inventory ?? r.items });
    check('the choice is recorded and gives something', paid.sys.outings?.otter?.pick === 'holt' && gains(pre) !== gains(paid), JSON.stringify(paid.sys.outings?.otter));

    await menu('Save'); await shot('save'); await settle();
    await tap(button(/Back/), 400).catch(() => {}); await settle();
    await p.reload(); await sleep(1000);
    await tap(button(/^Continue/), 1500); await p.waitForFunction(() => window.__arcane); await sleep(1500); await settle();
    const after = await run();
    check('reload keeps the choice, the gains and the hour', gains(after) === gains(paid) && JSON.stringify(after.clock) === JSON.stringify(paid.clock), `${JSON.stringify(paid.clock)} -> ${JSON.stringify(after.clock)}`);
    await tap(button('Interact (A)'), 900);
    check('the mill wall does not open the same choice again', (await snap()).scene !== 'ou_otter_find', (await snap()).scene);
    // something else may lie at the same wall by now (a spring find does); opening it pays nothing, and answering it never pays the otters again
    check('and pays nothing more', gains(await run()) === gains(paid));
    await settle();
    check('the otter choice stays as it was made', JSON.stringify((await run()).sys.outings?.otter) === JSON.stringify(paid.sys.outings?.otter));
    await shot('end');
  } catch (e) {
    check('route completed', false, e.message.split('\n').slice(0, 6).join(' '));
    await shot('failure').catch(() => {});
  } finally {
    check('no page errors', !errors.length, errors.join(' | '));
    await browser.close();
  }
}

try {
  for (const engine of engines) for (const [shape, viewport] of shapes) {
    try { await route(engine, shape, viewport); }
    catch (e) { failed++; results.push({ tag: `${engine.name()}-${shape}`, name: 'engine starts', ok: false, detail: e.message.split('\n')[0] }); console.log(`FAIL  ${engine.name()}-${shape}  ${e.message.split('\n')[0]}`); }
  }
} finally {
  writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 2));
  await new Promise(done => server.httpServer.close(done));
}
console.log(`${results.filter(r => r.ok).length} passed, ${failed} failed`);
// QA: the key moments (old save, end of life, heir after reload) run in the same engines, so CI covers them in WebKit too
if (process.argv.includes('--both')) {
  try { execFileSync('node', [new URL('./keymoments.mjs', import.meta.url).pathname, '--both'], { stdio: 'inherit' }); } catch { failed++; }
}
process.exit(failed ? 1 : 0);
