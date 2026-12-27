/** S15.1: ways into the trade without a forge of one's own. Opening-test lives only. */
import { describe, expect, it } from 'vitest';
import { boot } from '../../core/boot';
import { newRun } from '../../core/run';
import { actionView, doAction } from '../../core/actions';
import { endSeason } from '../../core/clock';
import { serialize, deserialize } from '../../core/save';
import { allItems, tracks } from '../../core';
import { smithBonus } from './state';
import { benchFee, nearestForge, orderTerms, shiftWage } from './forge';

boot();

const life = (location = 'duskhallow', opening = true, cls = 'blacksmith') => {
  const s = newRun({ mode: 'custom', seed: 7, startAge: 20, class: cls, race: 'human' });
  if (opening) { s.flags['opening:life'] = true; s.flags['grown:marked'] = true; }
  s.flags.forge = 0; s.gold = 0; s.location = location;
  return s;
};
const iron = (s: ReturnType<typeof life>) => allItems(s).find(v => v.category === 'material' && v.id === 'iron')?.qty ?? 0;

describe('a shift at a workshop', () => {
  it('pays a person with nothing, once a season, frees the bench and builds no name', () => {
    const s = life();
    expect(actionView(s, 'smith_forge', { kind: 'weapon', template: 'dagger', material: 'iron' }).ok).toBe(false);
    expect(doAction(s, 'smith_workshop_shift').ok).toBe(true);
    expect(s.gold).toBe(14);
    expect(shiftWage(s)).toBe(14);
    expect(actionView(s, 'smith_workshop_shift').why).toMatch(/this season/);
    expect(iron(s)).toBeGreaterThanOrEqual(2);
    expect(doAction(s, 'smith_forge', { kind: 'weapon', template: 'dagger', material: 'iron' }).ok).toBe(true);
    expect(s.sys.career).toBeUndefined();
    s.pending = undefined; endSeason(s);
    expect(actionView(s, 'smith_forge', { kind: 'weapon', template: 'dagger', material: 'iron' }).why).toMatch(/no forge/);
    expect(actionView(s, 'smith_workshop_shift').ok).toBe(true);
  });
  it('teaches somebody who never held a hammer, and does not rank them up without proof', () => {
    const s = life('duskhallow', true, 'wizard');
    for (let i = 0; i < 40; i++) { expect(doAction(s, 'smith_workshop_shift').ok).toBe(true); s.clock.turn++; s.clock.slot = 0; s.res.stamina.cur = s.res.stamina.max; }
    expect(tracks(s).smithing.rank).toBeLessThanOrEqual(1);
  });
  it('says where to go from a village with no public forge', () => {
    const s = life('millbrook');
    expect(actionView(s, 'smith_workshop_shift').why).toContain(nearestForge(s));
    expect(nearestForge(s)).not.toBe('far away');
  });
});

describe('what a workshop teaches', () => {
  it('shows a journeyman one fine pattern every fourth shift, and a novice none', () => {
    const work = (s: ReturnType<typeof life>, n: number) => { for (let i = 0; i < n; i++) { expect(doAction(s, 'smith_workshop_shift').ok).toBe(true); s.clock.turn++; s.clock.slot = 0; s.res.stamina.cur = s.res.stamina.max; } };
    const novice = life(); work(novice, 8);
    expect((novice.sys.smithing as { blueprints?: string[] }).blueprints).toBeUndefined();
    const s = life(); work(s, 1); tracks(s).smithing.rank = 2; work(s, 3);
    expect((s.sys.smithing as { blueprints?: string[] }).blueprints).toBeUndefined();
    work(s, 1);
    expect((s.sys.smithing as { blueprints?: string[] }).blueprints).toEqual(['steel_sword']);
    work(s, 4);
    expect((s.sys.smithing as { blueprints?: string[] }).blueprints).toEqual(['steel_sword', 'studded_leather']);
  });
});

describe('a hired bench', () => {
  it('costs a fee, lasts the season in that town, and pays less than one’s own fire', () => {
    const s = life(); s.gold = 100;
    expect(doAction(s, 'smith_hire_bench').ok).toBe(true);
    expect(s.gold).toBe(100 - benchFee(s));
    const hired = orderTerms(s).pay;
    const r = deserialize(serialize(s, 1));
    expect(doAction(s, 'smith_take_order').ok).toBe(true);
    const own = life(); own.flags.forge = 1;
    expect(orderTerms(own).pay).toBeGreaterThan(hired);
    expect(actionView(r, 'smith_hire_bench').why).toMatch(/until the season ends/);
    r.location = 'hammerdeep';
    expect(actionView(r, 'smith_hire_bench').why ?? '').not.toMatch(/until the season ends/);
  });
  it('does no Unique work', () => {
    const s = life(); s.gold = 100; doAction(s, 'smith_hire_bench');
    tracks(s).smithing.rank = 3;
    expect(actionView(s, 'smith_start_unique', { base: 'dagger', material: 'iron' }).why).toMatch(/no forge/);
  });
});

it('a cold forge left in the same town adds nothing beyond the bench', () => {
  const s = life(); s.gold = 100; tracks(s).smithing ??= { system: 'smithing', rank: 1, xp: 0 } as never;
  expect(doAction(s, 'smith_hire_bench').ok).toBe(true);
  const bare = smithBonus(s);
  s.flags.forge = 6; (s.sys.smithing as { forge: { cold: boolean; location?: string } }).forge = { cold: true, unpaid: 1, location: s.location } as never;
  expect(smithBonus(s)).toBe(bare);
});

it('ordinary lives are offered neither', () => {
  const s = life('duskhallow', false); s.gold = 100;
  expect(actionView(s, 'smith_hire_bench').ok).toBe(false);
  expect(actionView(s, 'smith_workshop_shift').ok).toBe(false);
  expect(actionView(s, 'smith_forge', { kind: 'weapon', template: 'dagger', material: 'iron' }).why).toMatch(/no forge/);
});
