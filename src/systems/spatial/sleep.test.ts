/** Calendar phase A: sleeping takes hours, recovery is partial, benches wait, nothing else spends time. */
import { describe, it, expect } from 'vitest';
import { boot } from '../../core/boot';
import { newRun } from '../../core/run';
import { deserialize, serialize } from '../../core/save';
import { doAction, actionMenu, actionView } from '../../core/actions';
import { advanceMinutes, calendar, durationMinutes, formatDuration, minutesUntilHour, totalMinutes } from '../../core/clock';
import { metaFor } from '../../sim/sim';
import type { RunState } from '../../core/state';
import { ensureSpatial, spatial, interact, step } from './index';
import { SLEEP, applySleepRecovery, sleepMinutes } from './sleep';
import type { Facing } from './types';

boot();
function hero(hour: number, seed = 5): RunState {
  const s = newRun({ mode: 'custom', seed, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all'));
  s.location = 'millbrook'; advanceMinutes(s, hour * 60); ensureSpatial(s); return s;
}
const at = (s: RunState, x: number, y: number, facing: Facing, map: string) => { const st = spatial(s)!; st.map = map; st.x = x; st.y = y; st.facing = facing; };
const atBed = (s: RunState) => at(s, 10, 2, 'n', 'millbrook_inn');
const atBench = (s: RunState) => at(s, 18, 18, 'e', 'millbrook');
const hurt = (s: RunState) => { for (const id of ['health', 'stamina', 'sanity', 'mana']) if (s.res[id]) s.res[id].cur = 1; };

describe('clock vocabulary', () => {
  it('durations sum in minutes; hours format readably; minutesUntilHour is a pure clock read', () => {
    expect(durationMinutes({ hours: 8 })).toBe(480); expect(durationMinutes({ days: 1, hours: 2, minutes: 5 })).toBe(24 * 60 + 125); expect(durationMinutes({ weeks: 1 })).toBe(7 * 24 * 60);
    expect(formatDuration(7 * 60 + 30)).toBe('7 h 30 min'); expect(formatDuration(8 * 60)).toBe('8 h');
    const s = hero(20); expect(minutesUntilHour(s, 6)).toBe(10 * 60); expect(minutesUntilHour(s, 20)).toBe(24 * 60);
  });
});

describe('sleeping at a bed', () => {
  it('goes to bed in the evening and wakes at 06:00 (hours, never a planning block)', () => {
    for (const h of [18, 20, 23]) { const s = hero(h); atBed(s); const t0 = totalMinutes(s); expect(doAction(s, 'sleep', { tier: 'room' }).ok).toBe(true); expect(calendar(s).hour).toBe(6); expect(totalMinutes(s) - t0).toBe((24 + 6 - h) * 60); }
  });
  it('sleeps at least six hours when it is already late (after midnight)', () => {
    const s = hero(3); atBed(s); expect(sleepMinutes(s)).toBe(6 * 60);
    const t0 = totalMinutes(s); doAction(s, 'sleep', { tier: 'room' }); expect(totalMinutes(s) - t0).toBe(6 * 60); expect(calendar(s).hour).toBe(9);
  });
  it('refuses in the daytime, with a pointer to the bench, and costs nothing', () => {
    const s = hero(11); atBed(s); const t0 = totalMinutes(s), g = s.gold;
    const v = actionView(s, 'sleep', { tier: 'room' }); expect(v.ok).toBe(false); expect(v.why).toMatch(/bench/i);
    expect(doAction(s, 'sleep', { tier: 'room' }).ok).toBe(false); expect(totalMinutes(s)).toBe(t0); expect(s.gold).toBe(g);
  });
  it('is hidden unless a bed is in front of the hero (the menu and the bots never see it)', () => {
    const s = hero(21); expect(actionMenu(s).some(e => e.id === 'sleep')).toBe(false);
    at(s, 7, 11, 'n', 'millbrook'); expect(actionMenu(s).some(e => e.id === 'sleep')).toBe(false);
    atBed(s); expect(actionMenu(s).some(e => e.id === 'sleep')).toBe(true);
    const fresh = newRun({ mode: 'custom', seed: 3, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all'));
    expect(actionView(fresh, 'sleep', { tier: 'room' }).why).toBe('hidden');
  });
  it('a room costs gold; the free alternative is a lighter rest; a broke hero can still sleep on the floor', () => {
    const s = hero(21); atBed(s); hurt(s); s.gold = 10;
    const i = interact(s); expect(i.kind === 'facility' && i.entries[0].options?.map(o => o.label)).toEqual(['Take a room (3 gold)', 'Sleep on the common-room floor (free)']);
    const room = structuredClone(s); doAction(room, 'sleep', { tier: 'room' }); expect(room.gold).toBe(7);
    const floor = structuredClone(s); doAction(floor, 'sleep', { tier: 'floor' }); expect(floor.gold).toBe(10);
    expect(room.res.health.cur).toBeGreaterThan(floor.res.health.cur);
    s.gold = 2; expect(doAction(structuredClone(s), 'sleep', { tier: 'room' }).ok).toBe(false); expect(doAction(s, 'sleep', { tier: 'floor' }).ok).toBe(true);
  });
});

describe('audit fixes', () => {
  it('only the two offered tiers can be used: an invented tier is refused, so it cannot be a free full night', () => {
    const s = hero(21); atBed(s); s.gold = 0;
    for (const tier of ['suite', undefined, '', 'ROOM']) { const r = doAction(structuredClone(s), 'sleep', { tier } as never); expect(r.ok, String(tier)).toBe(false); }
  });
  it('a stale map from another place does not offer the bed', () => {
    const s = hero(21); atBed(s); s.location = 'aldermere'; expect(actionView(s, 'sleep', { tier: 'room' }).why).toBe('hidden');
  });
  it('formatDuration never prints 60 minutes', () => { expect(formatDuration(119.6)).toBe('2 h'); expect(formatDuration(59.7)).toBe('60 min'.replace('60 min', '1 h')); });
});

describe('what sleep restores', () => {
  it('health is partial, stamina and mana nearly or fully back, sanity moderate; corruption untouched; the max is never exceeded', () => {
    const s = hero(21); hurt(s); s.res.corruption.cur = 40; const max = (id: string) => s.res[id].max;
    applySleepRecovery(s, 1);
    expect(s.res.health.cur).toBeCloseTo(1 + Math.round(max('health') * SLEEP.health), -1); expect(s.res.health.cur).toBeLessThan(max('health'));
    expect(s.res.stamina.cur).toBe(max('stamina')); expect(s.res.mana.cur).toBe(max('mana'));
    expect(s.res.sanity.cur).toBeGreaterThan(1); expect(s.res.sanity.cur).toBeLessThan(max('sanity'));
    expect(s.res.corruption.cur).toBe(40);
    applySleepRecovery(s, 1); for (const id of ['health', 'stamina', 'sanity', 'mana']) expect(s.res[id].cur).toBeLessThanOrEqual(max(id));
  });
  it('injuries slow the healing, down to a floor; healing is never made irrelevant', () => {
    const a = hero(21); a.res.health.cur = 1; applySleepRecovery(a, 1);
    const b = hero(21); b.res.health.cur = 1; b.injuries.push('x', 'y', 'z', 'w', 'v'); applySleepRecovery(b, 1);
    expect(b.res.health.cur).toBeLessThan(a.res.health.cur); expect(b.res.health.cur).toBeGreaterThan(1);
    expect(a.res.health.cur).toBeLessThan(a.res.health.max);
  });
  it('toxicity: a mild dose clears a little, a severe one barely moves', () => {
    const a = hero(21); a.res.toxicity.cur = 20; applySleepRecovery(a, 1); expect(a.res.toxicity.cur).toBe(10);
    const b = hero(21); b.res.toxicity.cur = 70; applySleepRecovery(b, 1); expect(b.res.toxicity.cur).toBe(67);
  });
});

describe('benches wait; they do not heal', () => {
  it('a bench offers waiting only, and waiting restores nothing', () => {
    const s = hero(12); atBench(s); const i = interact(s);
    expect(i.kind).toBe('facility'); if (i.kind !== 'facility') return;
    expect(i.facility.id).toBe('bench'); expect(i.entries.map(e => e.id)).toEqual(['spatial_wait']);
    hurt(s); const before = JSON.stringify(s.res); const t0 = totalMinutes(s);
    expect(doAction(s, 'spatial_wait', { hours: 3 }).ok).toBe(true);
    expect(totalMinutes(s) - t0).toBe(180); expect(JSON.stringify(s.res)).toBe(before);
  });
  it('walking, a conversation and opening the world cost no time; only a chosen action does', () => {
    const s = hero(12); const t0 = totalMinutes(s);
    step(s, 'e'); step(s, 's'); interact(s); expect(totalMinutes(s)).toBe(t0);
  });
});

describe('no saved-state change', () => {
  it('sleeping adds no saved field and a save made after sleeping reloads identically', () => {
    const s = hero(21); atBed(s); const twin = structuredClone(s);
    doAction(s, 'sleep', { tier: 'room' });
    expect(Object.keys(s.sys)).not.toContain('sleep');                 // other systems create their own lazy state when time moves; sleep adds none
    doAction(twin, 'spatial_wait', { until: 6 });                      // same time passing without sleeping: the same set of keys
    expect(Object.keys(s.sys).sort()).toEqual(Object.keys(twin.sys).sort());
    const r = deserialize(serialize(s)); expect(r.clock).toEqual(s.clock); expect(r.gold).toBe(s.gold); expect(r.res.stamina.cur).toBe(s.res.stamina.cur);
  });
});
