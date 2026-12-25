/** S7: the visible end of childhood (docs/S7_SPEC.md). */
import { describe, it, expect } from 'vitest';
import { boot } from '../../core/boot';
import { actionMenu, listActionOptions, advanceMinutes, ageYears, calendar, closeEvent, DAY, deserialize, doAction, HOUR, choose, choiceViews, newRun, serialize, type RunState } from '../../core';
import { metaFor } from '../../sim/sim';
import { newOpeningRun } from '../awakening';
import { ensureSpatial, spatial } from '../spatial';
import { inChildhood, child } from '../childhood';
import { MOMENTS } from './small';

boot();
const META = metaFor('all');
type S = RunState;
const until = (s: S, hour: number) => advanceMinutes(s, ((hour - calendar(s).hour + 24) % 24) * HOUR);
export function morning(seed: number) {
  const s = newOpeningRun({ seed }, META); ensureSpatial(s); Object.assign(spatial(s)!, { map: 'millbrook', x: 19, y: 8 });
  expect(doAction(s, 'opening_wait_awakening').ok).toBe(true); expect(doAction(s, 'opening_go_home').ok).toBe(true); until(s, 10); return s;
}
const clear = (s: S) => { s.pending = undefined; s.queue = []; };
function toSixteen(s: S) { while (ageYears(s) < 16) { clear(s); advanceMinutes(s, 90 * DAY); } clear(s); }

describe('turning sixteen', () => {
  it('is marked once, hands over the purse, ends the child routines and asks for no calling', () => {
    const s = morning(5); const purse = child(s).inheritance; const gold = s.gold; const xp = s.hero.char.xp;
    toSixteen(s); expect(s.flags['grown:marked']).toBeUndefined();
    s.pending = { id: 'gr_alone' }; doAction(s, 'rest'); expect(s.flags['grown:marked']).toBeUndefined();   // never over an open scene
    s.pending = undefined; expect(doAction(s, 'rest').ok).toBe(true);
    expect(s.flags['grown:marked']).toBe(s.clock.turn); expect((s.pending as { id: string } | undefined)?.id).toMatch(/^gr_/);
    expect(s.gold).toBeGreaterThanOrEqual(gold + purse - 5); expect(child(s).inheritance).toBe(0); expect(s.hero.class).toBe(''); expect(inChildhood(s)).toBe(false);
    expect(s.hero.char.xp).toBeGreaterThanOrEqual(xp);
    const back = deserialize(serialize(s)); expect((back.pending as { id: string } | undefined)?.id).toBe((s.pending as { id: string } | undefined)?.id);
    choose(back, choiceViews(back)[0].index); closeEvent(back); doAction(back, 'rest');
    expect(back.pending?.id?.startsWith('gr_')).not.toBe(true);
    const ids = actionMenu(back).map(a => a.id);
    for (const id of ['child_lessons', 'child_play', 'child_chores', 'child_wander', 'child_practice', 'child_mentor']) expect(ids).not.toContain(id);
    expect(ids).toContain('come_of_age'); expect(ids).toContain('travel');
    expect(doAction(back, 'come_of_age', { profession: 'wizard' }).ok).toBe(true); expect(back.hero.class).toBe('wizard');
  });
  it('every action offered to a grown hero with no calling runs without an error', () => {
    for (let seed = 1; seed <= 4; seed++) {
      const s = morning(seed); toSixteen(s); doAction(s, 'rest'); clear(s);
      let ran = 0;
      for (const a of actionMenu(s)) {
        const opts = listActionOptions(s, a.id); for (const o of opts.length ? opts : [{ params: undefined }]) {
          const c = deserialize(serialize(s));
          const r = doAction(c, a.id, o.params as never); if (r.ok) ran++;
          while (c.pending) { const v = choiceViews(c).find(v => v.enabled); if (v && !c.pending.result) choose(c, v.index); closeEvent(c); }
        }
      }
      expect(ran, `seed ${seed}`).toBeGreaterThan(4);
    }
  });
  it('a week plan that crosses the birthday stops and the scene follows', () => {
    const s = morning(7); s.flags['morning:met'] = true; s.flags['morning:lesson'] = true;
    while (ageYears(s) < 15 || s.hero.ageSeasons % 4 !== 3) { clear(s); advanceMinutes(s, 90 * DAY); }
    clear(s); for (const m of MOMENTS) s.flags[`small:seen:${m.id}`] = true; s.flags['assessment:news'] = true;
    advanceMinutes(s, (90 - calendar(s).dayOfSeason - 1) * DAY); until(s, 7); clear(s);
    expect(ageYears(s)).toBe(15);
    const r = doAction(s, 'child_week', { lesson: true }); expect(r.ok, r.msg).toBe(true);
    expect(ageYears(s), r.msg).toBe(16); expect(r.msg).toContain('new season'); expect(s.flags['grown:marked']).toBeDefined(); expect(s.pending?.id).toMatch(/^gr_/);
  });
  it('an old save already past sixteen gets the transition on its next action; ordinary lives never do', () => {
    const s = morning(9); toSixteen(s); const old = deserialize(serialize(s)); expect(doAction(old, 'rest').ok).toBe(true); expect(old.flags['grown:marked']).toBeDefined();
    const o = newRun({ seed: 3, mode: 'custom', race: 'human', family: 'commoner', startAge: 10 }, META);
    for (let i = 0; i < 28; i++) { clear(o); advanceMinutes(o, 90 * DAY); }
    clear(o); doAction(o, 'end_season'); expect(o.flags['grown:marked']).toBeUndefined(); expect(inChildhood(o)).toBe(true);
  });
});
