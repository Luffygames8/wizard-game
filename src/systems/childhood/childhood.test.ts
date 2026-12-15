/** Roadmap Phase 2: every life starts at birth; childhood is real play. */
import { it, expect, describe } from 'vitest';
import { boot } from '../../core/boot';
import { newRun } from '../../core/run';
import { doAction, actionMenu } from '../../core/actions';
import { choiceViews, choose, closeEvent } from '../../core/events';
import { ageYears } from '../../core/clock';
import { character } from '../../core/character';
import { serialize, deserialize } from '../../core/save';
import { child, schoolingFor } from './index';
import type { RunState } from '../../core/state';

boot();
const born = (family: string, seed = 3) => newRun({ mode: 'custom', seed, race: 'human', family });
/** Play childhood like a player: take one available childhood action per step, answer events. Returns choices per year. */
function playTo(s: RunState, age: number, prefer: string[] = ['child_lessons', 'child_play', 'child_chores', 'child_wander']) {
  const perYear: Record<number, number> = {};
  let i = 0;
  while (ageYears(s) < age && s.status === 'active' && i++ < 400) {
    if (s.pending) { if (s.pending.result) closeEvent(s); else choose(s, choiceViews(s).findIndex(c => c.enabled) || 0); continue; }
    const menu = actionMenu(s).filter(a => a.ok && a.category === 'childhood' && a.id !== 'come_of_age');
    const pick = prefer.map(p => menu.find(m => m.id === p)).find(Boolean) ?? menu.find(m => m.id === 'child_grow') ?? menu[0];
    const y = ageYears(s);
    const r = pick?.options?.length ? doAction(s, pick.id, pick.options.find(o => o.ok)!.params) : doAction(s, pick!.id);
    expect(r.ok).toBe(true);
    perYear[y] = (perYear[y] ?? 0) + 1;
  }
  return perYear;
}

describe('childhood', () => {
  it('a life starts at birth with no profession, in childhood mode', () => {
    const s = born('commoner');
    expect(ageYears(s)).toBe(0); expect(s.hero.class).toBe(''); expect(s.gameMode).toBe('childhood');
    expect(Object.keys(character(s).talent).length).toBeGreaterThanOrEqual(8);
    expect(character(s).talentKnown).toEqual([]);
  });
  it('reaches age 10 with several choices a year from early childhood', () => {
    const s = born('commoner');
    const perYear = playTo(s, 10);
    expect(ageYears(s)).toBe(10);
    expect(s.status).toBe('active');
    for (let y = 4; y < 10; y++) expect(perYear[y]).toBeGreaterThanOrEqual(2);
    for (let y = 7; y < 10; y++) expect(perYear[y]).toBeGreaterThanOrEqual(4);
    expect(character(s).level).toBeGreaterThan(1);
  });
  it('children cannot take adult actions, even by direct call', () => {
    const s = born('commoner'); playTo(s, 8); s.pending = undefined;
    const r = doAction(s, 'travel', { to: s.discovered.find(d => d !== s.location) });
    expect(r.ok).toBe(false); expect(r.msg).toMatch(/Children/);
    expect(doAction(s, 'explore').ok).toBe(false);
  });
  it('two families of the same race have different childhoods', () => {
    const rich = born('noble', 9), poor = born('destitute', 9);
    expect(schoolingFor(rich).id).toBe('tutor');
    expect(['temple_school', 'home']).toContain(schoolingFor(poor).id);
    playTo(rich, 9); playTo(poor, 9);
    expect(character(rich).education.map(e => e.kind)).not.toEqual(character(poor).education.map(e => e.kind));
    expect(rich.meters.social_class).not.toEqual(poor.meters.social_class);
  });
  it('coming of age chooses a profession, keeps childhood gains and hands over the family purse', () => {
    const s = born('gentry', 4);
    playTo(s, 16, ['child_mentor', 'child_lessons', 'child_practice', 'child_play']);
    expect(ageYears(s)).toBe(16);
    const level = character(s).level, int = s.hero.attrs.intellect, inherit = child(s).inheritance;
    expect(doAction(s, 'come_of_age', { profession: 'wizard' }).ok).toBe(true);
    expect(s.hero.class).toBe('wizard'); expect(s.gameMode).toBe('world');
    expect(character(s).level).toBe(level);
    expect(s.hero.attrs.intellect).toBeGreaterThanOrEqual(int);
    expect(s.gold).toBeGreaterThanOrEqual(inherit);
    expect(s.res.stagnation).toBeUndefined(); // no stagnation resource
    const opt = actionMenu(s).find(a => a.id === 'travel')!.options!.find(o => o.ok)!;
    const tr = doAction(s, 'travel', opt.params); expect(tr.msg).toMatch(/arrive/);
  });
  it('childhood survives save and load; adults from older saves skip childhood', () => {
    const s = born('peasant', 6); playTo(s, 5);
    const r = deserialize(serialize(s));
    expect(r.gameMode).toBe('childhood'); expect(ageYears(r)).toBe(5);
    const adult = newRun({ mode: 'custom', seed: 1, startAge: 16, class: 'swordsman', race: 'human' });
    expect(adult.gameMode).toBe('world');
  });
});

import { npcAge, ageNpcs } from '../../core/npcage';
import { endSeason } from '../../core/clock';
import { generateNpc } from '../social/npcs';

describe('NPCs age with the world', () => {
  it('childhood friends are the hero\'s age, grow up alongside them and gain adult skills', () => {
    const s = born('commoner', 12);
    playTo(s, 9, ['child_play']);
    const ch = child(s);
    expect(ch.friends.length).toBeGreaterThan(0);
    const f = s.npcs[ch.friends[0]];
    const gap = npcAge(s, f) - ageYears(s);
    expect(Math.abs(gap)).toBeLessThanOrEqual(3);
    expect(f.young).toBe(true);
    const parent = s.npcs[ch.family[0]];
    const parentGap = npcAge(s, parent) - ageYears(s);
    expect(parentGap).toBeGreaterThanOrEqual(18);
    const skills0 = { ...f.skills };
    playTo(s, 19 - gap > 16 ? 19 - gap : 16);
    expect(npcAge(s, f) - ageYears(s)).toBe(gap);              // ages exactly with the world
    expect(npcAge(s, parent) - ageYears(s)).toBe(parentGap);
    if (npcAge(s, f) >= 16) {
      expect(f.young).toBe(false);
      for (const k of Object.keys(skills0)) expect(f.skills[k]).toBeGreaterThanOrEqual(skills0[k]);
    }
  });
  it('the old die of old age; NPCs without a birth date get a stable one', () => {
    const s = newRun({ mode: 'custom', seed: 2, startAge: 16, class: 'wizard', race: 'human' });
    const old = generateNpc(s, { race: 'human', age: 120 });
    const legacy = generateNpc(s, { race: 'human' }); delete legacy.bornTurn;
    const a1 = npcAge(s, legacy); expect(npcAge(s, legacy)).toBe(a1);
    for (let i = 0; i < 40 && old.alive; i++) endSeason(s);
    expect(old.alive).toBe(false); expect(old.diedTurn).toBeDefined();
    for (let i = 0; i < 8; i++) endSeason(s);
    expect(npcAge(s, legacy)).toBeGreaterThan(a1);
    void ageNpcs;
  });
});
