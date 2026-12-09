/** Roadmap Phase 1: calendar, durations, planned blocks, modes, story-pace doom, v2 -> v3 migration. */
import { it, expect, describe } from 'vitest';
import { boot } from '../boot';
import { newRun, rollTriggerAge } from '../run';
import { doAction, runPlannedBlock, actionMinutes } from '../actions';
import { registerAction, REG } from '../registry';
import { advanceMinutes, totalMinutes, endSeason, calendar, SEASON_MINUTES, SLOT_MINUTES, DAY, HOUR, ageYears } from '../clock';
import { currentMode, registerMode } from '../modes';
import { serialize, deserialize } from '../save';
import { all } from '../db';
import type { RunState } from '../state';

boot();
const fresh = (seed = 7): RunState => {
  return newRun({ startAge: 16, mode: 'random', seed } as any);
};

describe('calendar', () => {
  it('advances by minutes, hours, days, seasons and years with no skipped or repeated time', () => {
    const s = fresh();
    const steps = [1, 45, HOUR * 3, DAY, DAY * 9, SLOT_MINUTES, SEASON_MINUTES, SEASON_MINUTES * 4 + 17];
    let t = totalMinutes(s); const turn0 = s.clock.turn;
    for (const m of steps) { advanceMinutes(s, m); t += m; expect(totalMinutes(s)).toBe(t); }
    expect(s.clock.turn - turn0).toBe(Math.floor(t / SEASON_MINUTES));
  });
  it('survives save and load mid-block without losing minutes', () => {
    const s = fresh(); advanceMinutes(s, 1234);
    const r = deserialize(serialize(s));
    expect(totalMinutes(r)).toBe(totalMinutes(s));
    expect(r.gameMode).toBe(s.gameMode);
    expect(calendar(r).hour).toBe(calendar(s).hour);
  });
  it('endSeason lands exactly on the next season boundary', () => {
    const s = fresh(); advanceMinutes(s, 999);
    endSeason(s);
    expect(totalMinutes(s)).toBe(SEASON_MINUTES);
  });
  it('actions can declare context-dependent durations in minutes', () => {
    if (!REG.actions.has('test:haggle')) registerAction<{ hard?: boolean }>({
      id: 'test:haggle', name: 'Haggle', category: 'world', slots: 1,
      minutes: (_s, p) => (p?.hard ? 3 * HOUR : 20), run: () => ({ ok: true }),
    });
    const s = fresh();
    expect(actionMinutes(s, REG.actions.get('test:haggle')!, {})).toBe(20);
    const t0 = totalMinutes(s);
    expect(doAction(s, 'test:haggle', { hard: true }).ok).toBe(true);
    expect(totalMinutes(s) - t0).toBe(3 * HOUR);
  });
  it('a planned block stops when an event interrupts it', () => {
    if (!REG.actions.has('test:study')) registerAction({
      id: 'test:study', name: 'Study', category: 'world', slots: 0, minutes: DAY,
      run: (s: RunState) => { s.stats.studied = (s.stats.studied ?? 0) + 1; if (s.stats.studied === 5) s.pending = { id: 'interrupt' }; return { ok: true }; },
    });
    const s = fresh();
    const r = runPlannedBlock(s, 'test:study', undefined, 30);
    expect(r.stopped).toBe('event');
    expect(r.done).toBe(5);
    expect(s.stats.studied).toBe(5);
  });
});

describe('modes', () => {
  it('derives the mode from state and enforces it in doAction', () => {
    registerMode({ id: 'test_lock', name: 'Locked', priority: 99, pace: 0.5, active: s => !!s.flags.test_lock,
      allows: (_s, a) => (a.id === 'end_season' ? true : 'Locked in.') });
    const s = fresh();
    s.flags.test_lock = true;
    expect(currentMode(s).id).toBe('test_lock');
    const r = doAction(s, 'travel', { to: s.discovered[1] });
    expect(r.ok).toBe(false); expect(r.msg).toBe('Locked in.');
    delete s.flags.test_lock;
    expect(currentMode(s).id).toBe('world');
    registerMode({ id: 'test_lock', name: 'Locked', priority: 99, pace: 1, active: () => false, allows: () => true });
  });
});

describe('story-pace doom clock', () => {
  it('does not run before the trigger, then starts at the trigger age', () => {
    const s = fresh();
    expect(s.calamity.started).toBe(false);
    s.calamity.triggerAge = ageYears(s) + 1;
    endSeason(s);
    expect(s.calamity.doom).toBe(0);
    while (ageYears(s) < s.calamity.triggerAge) endSeason(s);
    expect(s.calamity.started).toBe(true);
    const d = s.calamity.doom; endSeason(s);
    expect(s.calamity.doom).toBeGreaterThan(d);
  });
  it('a character who skips the academy meets the Calamity in the same age range (§6.2)', () => {
    // the trigger age is drawn at birth from the seed alone, and the trigger fires from the calendar, in any mode
    const scholar = fresh(11), wanderer = fresh(11);
    registerMode({ id: 'test_school', name: 'School', priority: 97, pace: 0.35, active: s => !!s.flags.school, allows: () => true });
    scholar.flags.school = true;
    expect(scholar.calamity.triggerAge).toBe(wanderer.calamity.triggerAge);
    for (const s of [scholar, wanderer]) {
      while (!s.calamity.started && ageYears(s) < 30) endSeason(s);
      expect(s.flags.calamity_trigger_age).toBeGreaterThanOrEqual(15); expect(s.flags.calamity_trigger_age).toBeLessThanOrEqual(22);
    }
    expect(scholar.flags.calamity_trigger_age).toBe(wanderer.flags.calamity_trigger_age);
  });
  it('advances less during academy-paced time than during world time', () => {
    registerMode({ id: 'test_slow', name: 'Slow', priority: 98, pace: 0.35, active: s => !!s.flags.slow, allows: () => true });
    const a = fresh(3), b = fresh(3);
    a.calamity.started = b.calamity.started = true;
    b.flags.slow = true;
    endSeason(a); endSeason(b);
    expect(b.calamity.doom).toBeLessThan(a.calamity.doom);
    registerMode({ id: 'test_slow', name: 'Slow', priority: 98, pace: 1, active: () => false, allows: () => true });
  });
  it('trigger ages over 200 lives peak in the late academy years; early triggers are rare', () => {
    const ages = Array.from({ length: 200 }, (_, i) => rollTriggerAge({ seed: i * 7919 + 1 } as RunState));
    const early = ages.filter(a => a <= 16).length, late = ages.filter(a => a >= 18 && a <= 21).length;
    expect(Math.min(...ages)).toBeGreaterThanOrEqual(15); expect(Math.max(...ages)).toBeLessThanOrEqual(22);
    expect(early / 200).toBeLessThan(0.12);
    expect(late / 200).toBeGreaterThan(0.6);
  });
});

describe('save migration v2 -> v3', () => {
  it('loads a v2 save with the doom clock already running and the mode set', () => {
    const s = fresh(11) as any;
    const v2 = JSON.parse(serialize(s));
    v2.version = 2; v2.run.version = 2; delete v2.run.clock.minute; delete v2.run.gameMode;
    v2.run.calamity = { id: s.calamity.id, doom: 12, stage: 0 };
    const r = deserialize(JSON.stringify(v2));
    expect(r.version).toBe(11); expect(r.hero.char.level).toBeGreaterThanOrEqual(1); expect(r.clock.minute).toBe(0); expect(r.gameMode).toBe('world');
    expect(r.calamity.started).toBe(true); expect(r.calamity.doom).toBe(12);
    expect(doAction(r, 'end_season').ok).toBe(true);
  });
});

import { character, gainCharXp, xpForLevel, ageStageOf, CHAR_XP_WEIGHT } from '../character';
import { uniques, claimUnique, canClaimUnique } from '../uniques';
import { applyEffects } from '../effects';
import { travelMinutes, TRAVEL_DAYS_PER_STEP } from '../clock';

describe('character model', () => {
  it('a non-combat scholar levels up and gets stat points that survive save and load', () => {
    const s = fresh(21);
    gainCharXp(s, xpForLevel(1) + xpForLevel(2), 'study');
    expect(character(s).level).toBe(3);
    expect(character(s).statPoints).toBe(2);
    const a0 = s.hero.attrs.intellect;
    expect(doAction(s, 'allocate_stat', { attr: 'intellect' }).ok).toBe(true);
    const r = deserialize(serialize(s));
    expect(r.hero.attrs.intellect).toBe(a0 + 1);
    expect(character(r).statPoints).toBe(1);
  });
  it('combat is not the richest source of character XP', () => {
    expect(CHAR_XP_WEIGHT.combat).toBeLessThan(CHAR_XP_WEIGHT.study);
    expect(CHAR_XP_WEIGHT.combat).toBeLessThan(CHAR_XP_WEIGHT.research);
  });
  it('age stages follow the roadmap bands', () => {
    expect([0, 4, 7, 10, 14, 17, 40].map(ageStageOf)).toEqual(['infant', 'early_child', 'child', 'youth', 'adolescent', 'adult', 'adult']);
  });
  it('v3 saves rename talent to gift and gain a character model', () => {
    const s = fresh(5) as any;
    const f = JSON.parse(serialize(s));
    f.version = 3; f.run.version = 3; f.run.hero.talent = f.run.hero.gift ?? 'quick_study'; delete f.run.hero.gift; delete f.run.hero.char;
    const r = deserialize(JSON.stringify(f)) as any;
    expect(r.hero.talent).toBeUndefined();
    expect(r.hero.gift).toBe(f.run.hero.talent);
    expect(r.hero.char.level).toBeGreaterThanOrEqual(1);
  });
});

describe('unique items', () => {
  it('each life places every artifact, in different places across lives', () => {
    const a = uniques(fresh(1)), b = uniques(fresh(2));
    const ids = Object.keys(a);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids.every(id => a[id].state === 'placed' && a[id].location)).toBe(true);
    expect(ids.some(id => a[id].location !== b[id].location)).toBe(true);
  });
  it('a unique can be gained once per life; selling or losing it never produces a second copy', () => {
    const s = fresh(4);
    const id = Object.keys(uniques(s))[0];
    applyEffects(s, [{ op: 'artifact', id }]);
    expect(s.inventory.filter(i => i.id === id).length).toBe(1);
    applyEffects(s, [{ op: 'item', id, qty: -1 }]);
    expect(uniques(s)[id].state).toBe('transferred');
    applyEffects(s, [{ op: 'artifact', id }]);
    expect(s.inventory.some(i => i.id === id)).toBe(false);
    expect(canClaimUnique(s, id)).toBe(false);
    expect(claimUnique(s, id)).toBe(false);
    expect(uniques(s)[id].history.length).toBeGreaterThanOrEqual(3);
  });
});

describe('durations', () => {
  it('travel time depends on distance and mount speed', () => {
    expect(travelMinutes(2)).toBe(2 * travelMinutes(1));
    expect(travelMinutes(2, 4)).toBeLessThan(travelMinutes(2));
    expect(travelMinutes(1)).toBe(TRAVEL_DAYS_PER_STEP * DAY);
  });
});

import { allItems, sellItem, canSellItem } from '../items';
import { find } from '../db';

describe('one item system', () => {
  const market = (s: RunState) => { s.location = all('location').find(l => l.services.includes('market'))!.id; };
  it('lists core goods, gear, materials, potions and ingredients in one shape and sells any of them', () => {
    const s = fresh(31); market(s);
    const item = all('item').find(i => i.kind === 'trade' || i.kind === 'gem')!;
    applyEffects(s, [{ op: 'item', id: item.id, qty: 2 }]);
    applyEffects(s, [{ op: 'material', id: all('material')[0].id, qty: 3 } as any]);
    applyEffects(s, [{ op: 'ingredient', id: all('ingredient')[0].id, qty: 2 } as any]);
    const items = allItems(s);
    const holders = new Set(items.map(v => v.holder));
    expect(holders.has('core')).toBe(true); expect(holders.has('smithing')).toBe(true);
    for (const v of items) { expect(v.ref).toContain(':'); expect(v.condition).toBeGreaterThan(0); expect(Array.isArray(v.provenance)).toBe(true); }
    const core = items.find(v => v.id === item.id)!;
    expect(core.provenance.length).toBe(1);
    const g0 = s.gold;
    for (const v of items.filter(v => canSellItem(s, v.ref) === true)) expect(sellItem(s, v.ref, 1).ok).toBe(true);
    expect(s.gold).toBeGreaterThan(g0);
  });
  it('selling a unique records the sale and it can never be gained again this life', () => {
    const s = fresh(32); market(s);
    const id = Object.keys(uniques(s))[1];
    applyEffects(s, [{ op: 'artifact', id }]);
    const v = allItems(s).find(x => x.id === id)!;
    expect(v.unique).toBe(true);
    expect(sellItem(s, v.ref).ok).toBe(true);
    expect(uniques(s)[id].state).toBe('sold');
    applyEffects(s, [{ op: 'artifact', id }]);
    expect(allItems(s).some(x => x.id === id)).toBe(false);
    expect(find('artifact', id)).toBeDefined();
  });
});
