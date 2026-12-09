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
  return newRun({ mode: 'random', seed } as any);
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
    expect(r.version).toBe(3); expect(r.clock.minute).toBe(0); expect(r.gameMode).toBe('world');
    expect(r.calamity.started).toBe(true); expect(r.calamity.doom).toBe(12);
    expect(doAction(r, 'end_season').ok).toBe(true);
  });
});
