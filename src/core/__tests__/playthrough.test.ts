/**
 * Real-content playthrough: boots the shipped world (no test fixtures) and plays whole seeded lives with a random
 * player for every class and launch race. Catches crashes, dangling ids at runtime and runs that cannot start.
 */
import { it, expect } from 'vitest';
import { boot } from '../boot';
import { all, find } from '../db';
import { newRun } from '../run';
import { newMeta } from '../meta';
import { listActions, doAction } from '../actions';
import { choiceViews, choose, closeEvent } from '../events';
import { rint, pick } from '../rng';
import { ageYears } from '../clock';
import type { RunState } from '../state';

const issues = boot();

function play(s: RunState, maxSteps: number) {
  for (let i = 0; i < maxSteps && s.status === 'active'; i++) {
    if (s.pending) {
      if (s.pending.result) closeEvent(s);
      else { const c = choiceViews(s).filter(v => v.enabled); if (c.length) choose(s, pick(s, c).index); else closeEvent(s); }
      continue;
    }
    const acts = listActions(s).filter(a => a.ok);
    if (!acts.length || rint(s, 1, 6) === 1) { doAction(s, 'end_season'); continue; }
    if (rint(s, 1, 8) === 1) { const to = pick(s, Object.keys(find('location', s.location)!.connections)); if (doAction(s, 'travel', { to }).ok) continue; }
    doAction(s, pick(s, acts).id);
  }
}

it('shipped world boots cleanly', () => {
  expect(issues).toEqual([]);
  for (const r of all('region')) expect(all('location').some(l => l.region === r.id), r.id).toBe(true);
});

const CLASSES = ['wizard', 'alchemist', 'beast_tamer', 'swordsman', 'blacksmith'];
const RACES = ['human', 'elf', 'dwarf', 'orc', 'halfling', 'beastfolk', 'dragonkin'];

for (const cls of CLASSES) {
  it(`${cls}: whole random lives in the real world run without engine errors`, () => {
    const ages: number[] = [];
    RACES.forEach((race, i) => {
      const s = newRun({ startAge: 16, mode: 'custom', seed: 1000 + i * 7 + cls.length, class: cls, race });
      expect(find('location', s.location), `${cls}/${race} starts at a real location`).toBeTruthy();
      play(s, 2500);
      ages.push(ageYears(s));
      JSON.parse(JSON.stringify(s));
    });
    expect(Math.max(...ages)).toBeGreaterThan(0);
  }, 120_000);
}

it('Undead races start in the Underworld and survive a while', () => {
  for (const race of ['revenant', 'wight', 'ghoul']) {
    const meta = { ...newMeta(), unlocks: all('metaUnlock').map(u => u.id) };
    const s = newRun({ startAge: 16, mode: 'custom', seed: 77, class: 'wizard', race }, meta);
    expect(find('location', s.location)?.region).toBe('underworld');
    play(s, 400);
  }
}, 120_000);

it('artifacts are granted once, count as items and apply their modifiers', async () => {
  const { applyEffects } = await import('../effects');
  const { collectMods } = await import('../mods');
  const s = newRun({ startAge: 16, mode: 'custom', seed: 5, class: 'wizard', race: 'human' });
  const art = all('artifact').find(a => a.mods.length)!;
  const before = collectMods(s).length;
  applyEffects(s, [{ op: 'item', id: art.id }, { op: 'artifact', id: art.id }], { scale: 1, notes: [] });
  expect(s.inventory.filter(i => i.id === art.id)).toEqual([{ id: art.id, qty: 1 }]);
  expect(collectMods(s).length).toBe(before + art.mods.length);
  expect(find('item', art.id)?.tags).toContain('artifact');
});
