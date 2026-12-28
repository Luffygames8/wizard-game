/** S19 round rules, including a regression case for each fault the engine audit reproduced. */
import { describe, expect, it } from 'vitest';
import { applyEffects, newCtx, serialize } from '../../../core';
import { resume, runTrigger, submit } from '../../../core/commands';
import { find } from '../../../core/db';
import { life } from './testkit';
import { combatant, step, type Action, type Fight, type Move } from './rules';
import type { FightView } from './fight';

const move = (id: string) => find('ability', id)!;
const use = (id: string): Action => ({ t: 'move', move: move(id), id });
const fight = (over: Partial<Fight> = {}): Fight => ({
  key: 'k', round: 0, deadly: false, exposed: 'hero',
  hero: combatant({ side: 'hero', name: 'You', level: 5, hp: 500, atk: 10, def: 10, spd: 10 }),
  foe: combatant({ side: 'foe', name: 'Foe', level: 5, hp: 5000, atk: 10, def: 10, spd: 5 }),
  weak: [], resist: [], immune: [], absorb: [], field: {}, pool: { mana: 40, vigor: 40 }, spent: { mana: 0, vigor: 0, health: 0 },
  cap: { mana: 40, vigor: 40 }, recovered: { mana: 0, vigor: 0 }, taken: {}, felt: {}, used: [], seen: [], revealed: false, fails: 0, log: [], ...over,
});

describe('round rules', () => {
  it('a broken gathering costs the enemy the round and cannot be restarted at once', () => {
    const f = fight();
    step(f, { t: 'guard' }, use('e_crown'));
    expect(f.foe.charging).toBe('e_crown');
    step(f, use('strike'), use('e_crown'));
    expect(f.foe.charging).toBeUndefined();
    expect(f.foe.barred?.id).toBe('e_crown');
    expect(f.log.join()).toMatch(/thrown off/);
  });
  it('control runs out and leaves a gap: it cannot be kept on for good', () => {
    const f = fight(); let held = 0, most = 0;
    for (let i = 0; i < 24; i++) { step(f, use('hollow_name'), { t: 'wait' }); held = f.foe.status.silenced ? held + 1 : 0; most = Math.max(most, held); }
    expect(most).toBeLessThanOrEqual(2);
  });
  it('silence stops an enemy’s spells', () => {
    const f = fight(); f.foe.status.silenced = 2;
    const before = f.hero.hp;
    step(f, { t: 'wait' }, use('e_bolt'));
    expect(f.hero.hp).toBe(before);
  });
  it('guarding wins back at most half of what was spent', () => {
    const f = fight({ pool: { mana: 22, vigor: 40 }, spent: { mana: 18, vigor: 0, health: 0 } });
    for (let i = 0; i < 20; i++) step(f, { t: 'guard' }, { t: 'wait' });
    expect(f.pool.mana).toBe(31);
  });
  it('no ability leaves a pool fuller than it began', () => {
    const f = fight();
    step(f, use('second_wind'), { t: 'wait' });
    expect(f.pool).toEqual({ mana: 40, vigor: 40 });
  });
  it('the hero’s resistances count against what comes in', () => {
    const plain = fight(), guarded = fight({ taken: { fire: 0.5 } });
    step(plain, { t: 'wait' }, use('e_flame')); step(guarded, { t: 'wait' }, use('e_flame'));
    expect(guarded.hero.hp).toBeGreaterThan(plain.hero.hp);
  });
  it('a weakness named by manner of blow counts, not only by element', () => {
    const plain = fight(), weak = fight({ weak: ['melee'] });
    step(plain, use('strike'), { t: 'wait' }); step(weak, use('strike'), { t: 'wait' });
    expect(weak.foe.hp).toBeLessThan(plain.foe.hp);
  });
  it('a burning thing cannot knit itself', () => {
    const f = fight(); f.foe.hp = 100; f.foe.status.burning = 3;
    step(f, { t: 'wait' }, use('e_knit'));
    expect(f.foe.hp).toBeLessThan(100);
  });
  it('a gathered blow is let go by doing anything else', () => {
    const f = fight(); const beacon: Move = move('high_beacon');
    step(f, { t: 'move', move: beacon, id: beacon.id }, { t: 'wait' });
    expect(f.hero.charging).toBe('high_beacon');
    step(f, { t: 'guard' }, { t: 'wait' });
    expect(f.hero.charging).toBeUndefined();
  });
});

describe('fights and the life around them', () => {
  it('leaves the life’s own random stream where it was, however it was played', () => {
    for (const cmd of ['strike', 'flee', 'guard']) {
      const s = life(); const at = s.rng;
      let r = runTrigger(s, { kind: 'test:fight', args: [['bandit'], false] });
      let first = true;
      while (r.state === 'paused') {
        const v = r.view as FightView | { kind: 'prepare' };
        const offers = v.kind === 'fight' ? v.offers : [];
        submit(s, (s.sys.fight as { cmds: unknown[] }).cmds.length, first ? { t: 'prepare', ids: [] } : offers.find(o => o.cmd.t === cmd && !o.why)?.cmd ?? offers[0].cmd);
        first = false; r = resume(s);
      }
      expect(s.rng).toBe(at);
    }
  });
  it('drops a damaged record instead of locking the life', () => {
    for (const bad of [5, { v: 1, cmds: [] }, { v: 1, trigger: { kind: 'action' }, cmds: [] }, {}]) {
      const s = life(); s.sys.fight = bad;
      expect(resume(s).state).toBe('failed'); expect(s.sys.fight).toBeUndefined();
    }
  });
  it('remembers only what was really seen', () => {
    const s = life(); applyEffects(s, [{ op: 'combat', enemy: 'wolf' } as never], newCtx({ source: 'test' }));
    const book = (s.sys['fight:book'] as { known?: Record<string, string[]> }).known?.wolf ?? [];
    const lines = (s.sys.combat as { last: { log: string[] } }).last.log.join('\n');
    for (const id of book) expect(lines).toContain(move(id).name);
    expect(serialize(s, 1)).toBeTruthy();
  });
});
