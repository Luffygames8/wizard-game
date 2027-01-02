#!/usr/bin/env node
/**
 * The four townspeople's stories played from a new life at phone size, by D-pad and A only (Chromium touch emulation, not a phone).
 * The snapshot is read to steer and to check, never to act.      node scripts/stories-verify.mjs [--no-build]
 */
import { open } from './lib/play.mjs';
import { readFileSync } from 'node:fs';
const OUT = 'art/screens/stories';
const t = await open(OUT, 4215);
const { b, devices, check, sleep, snap, ready, hold, walk, menu, openMenu, done } = t;
const SRC = readFileSync(new URL('../src/data/spatial/millbrook.content.ts', import.meta.url), 'utf8');
const from = SRC.indexOf('rows: [', SRC.indexOf("id: 'millbrook', name"));
const ROWS = SRC.slice(from + 7, SRC.indexOf('],', from)).match(/'[^']*'/g).map(r => r.slice(1, -1));
const at = ch => { for (let y = 0; y < ROWS.length; y++) { const x = ROWS[y].indexOf(ch); if (x >= 0) return [x, y]; } };
// bench, sage, hollow log, mill wall, willow bank, heron reeds, orchard wall
const MARK = { bench: 'J', sage: 'a', hollow: 'z', wall: 'Z', willow: 'm', reeds: 'H', orchard: 'u' };

const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 664 } }); const p = await ctx.newPage();
p.on('pageerror', e => t.errors.push(String(e)));
const row = re => p.getByRole('menuitem', { name: re }).first();
const closeAll = async () => { for (let i = 0; i < 12; i++) { const c = p.getByRole('button', { name: /^(Continue|Close|Close menu)$/ }).or(p.getByRole('menuitem', { name: 'Continue' })).first(); if (!(await c.count()) || !(await c.isVisible())) return; await c.click(); await sleep(300); } };
/** stand beside a tile, face it, press A */
const approach = async (x, y) => {
  for (const [dx, dy, face] of [[0, 1, 'Move up'], [0, -1, 'Move down'], [1, 0, 'Move left'], [-1, 0, 'Move right']]) {
    if (await walk(p, [x + dx, y + dy])) { await hold(p, p.getByRole('button', { name: face }), 60); await p.getByRole('button', { name: 'Interact (A)' }).click(); await sleep(600); return true; }
  }
  return false;
};
/** open a person, take the named row, answer with the named choice (else the first) */
const ask = async (id, rowRe, choiceRe) => {
  const n = (await snap(p)).view.npcs.find(q => q.id === id);
  let ok = !!n && await approach(n.x, n.y) && (await row(rowRe).count()) > 0;
  if (ok) {
    await row(rowRe).click(); await sleep(600);
    const c = choiceRe ? row(choiceRe) : p.locator('[role=menuitem]').first();
    ok = (await c.count()) > 0; if (ok) { await c.click(); await sleep(500); }
  }
  check(`${id.split('_').pop()}: "${rowRe.source}"`, ok, `at ${(await snap(p)).view.clock}`);
  await closeAll();
};
const look = async (mark, scene) => {
  await approach(...at(MARK[mark]));
  const got = (await snap(p)).scene;
  check(`look at ${mark} opens ${scene}`, got === scene, `got ${got} at ${(await snap(p)).view.clock}`);
  if (got) { await p.locator('[role=menuitem]').first().click(); await sleep(500); }
  await closeAll();
};
const wait = async label => { await approach(...at(MARK.bench)); await row(label).click(); await sleep(800); await closeAll(); };

try {
  await p.goto(`http://localhost:4215/?test=1`); await sleep(500);
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('arcane.ui.v1', JSON.stringify({ hints: false })); }); await p.reload(); await sleep(600);
  await p.getByRole('button', { name: /^New life/ }).click(); await sleep(300); await p.getByRole('button', { name: 'Begin this life' }).click(); await ready(p);
  await menu(p, 'Wait until the awakening'); await sleep(1200); await closeAll();
  await menu(p, 'Go home and sleep until morning'); await sleep(600); await closeAll();
  await wait(/Wait an hour/); await wait(/Wait an hour/);
  // one round of jobs
  await ask('hl_miller_odo', /something to carry/);
  await ask('hl_herbalist_wren', /Hand over/);
  await ask('hl_herbalist_wren', /gather/);
  await look('sage', 'ou_pick_sage');
  await ask('hl_herbalist_wren', /herbs/);
  await ask('hl_miller_odo', /delivered/);
  await ask('hl_tamer_bramble', /looking for/);
  await look('hollow', 'ou_found');
  await ask('hl_tamer_bramble', /she is home/);
  // the four stories
  await ask('hl_miller_odo', /knocking/, /will look/);
  await ask('hl_herbalist_wren', /watching/, /after dark/);
  await ask('hl_tamer_bramble', /Sit with him/, /dawn/);
  await ask('hl_reeve_hollis', /eyes/, /find out/);
  await look('wall', 'ou_odo_2');
  await wait(/until evening/);                       // 18:00, straight off the bench
  await look('willow', 'ou_wren_2');
  await look('orchard', 'ou_hollis_2');              // the first visit: the story must come before the fireflies
  await wait(/until morning/);
  await look('reeds', 'ou_bramble_2');
  await wait(/Wait an hour/); await wait(/Wait an hour/); await wait(/Wait an hour/);
  await ask('hl_miller_odo', /what you found/, /father/);
  await ask('hl_herbalist_wren', /what you found/, /could go/);
  await ask('hl_tamer_bramble', /what you found/, /help her/);
  await ask('hl_reeve_hollis', /what you found/, /as it is/);

  await openMenu(p); await row(/Opportunities/).click(); await sleep(500);
  // finished pursuits sit folded under the usable ones: open them as a player would
  for (const h of await p.locator('details.rpg-finished:not([open]) > summary').all()) { await h.click(); await sleep(150); }
  const journal = await p.locator('body').innerText();
  check('all four are listed as finished', (journal.match(/You have their keepsake/g) ?? []).length === 4, journal);
  await p.screenshot({ path: `${OUT}/1_opportunities.png` });
  await p.getByRole('button', { name: /Back/ }).first().click(); await closeAll();
  await menu(p, 'Bag'); await p.screenshot({ path: `${OUT}/2_bag.png` });
  const equip = p.getByRole('button', { name: /^Equip/ }).first();
  check('a child can equip a keepsake', (await equip.count()) === 1 && await equip.isEnabled() && !/Children cannot/.test(await p.locator('body').innerText()), (await p.locator('body').innerText()).slice(0, 400));
} catch (e) { check('the run finished', false, e.stack); }
await done();
