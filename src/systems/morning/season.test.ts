/** The first season over years (integrated audit): a child is not betrayed by the people the season brings close, a bond at the ceiling does not drift, and a successor sees no one else's interests. */
import { describe, it, expect } from 'vitest';
import { boot } from '../../core/boot';
import { actionMenu, addRel, advanceMinutes, calendar, DAY, doAction, HOUR, newRun, type RunState } from '../../core';
import { metaFor } from '../../sim/sim';
import { newOpeningRun } from '../awakening';
import { ensureSpatial, spatial } from '../spatial';
import { interestsView } from '../childhood';
import { ledgerOf, routineGain } from '../childhood/ledger';
import { guardianId, teacherId } from './index';

boot();
const META = metaFor('all');
type S = RunState;
const until = (s: S, hour: number) => advanceMinutes(s, ((hour - calendar(s).hour + 24) % 24) * HOUR);
function morning(seed: number) {
  const s = newOpeningRun({ seed }, META); ensureSpatial(s); Object.assign(spatial(s)!, { map: 'millbrook', x: 19, y: 8 });
  expect(doAction(s, 'opening_wait_awakening').ok).toBe(true); expect(doAction(s, 'opening_go_home').ok).toBe(true); until(s, 10); return s;
}
const close = (s: S) => ['hl_miller_odo', 'hl_herbalist_wren', guardianId(s)!, teacherId(s)!].filter(Boolean);
const years = (s: S, n: number) => { for (let i = 0; i < n * 4; i++) { s.pending = undefined; s.queue = []; advanceMinutes(s, 90 * DAY); } };

describe('the season over years', () => {
  it('nobody betrays or preys on the child up to sixteen, however close', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const s = morning(seed); for (const id of close(s)) addRel(s, id, 50 - (s.relations[id]?.value ?? 0));
      expect(s.hero.ageSeasons).toBeLessThanOrEqual(44); while (s.hero.ageSeasons < 64) years(s, 0.25); expect(s.stats.betrayals ?? 0, `seed ${seed}`).toBe(0);
      expect(Object.keys(s.flags).filter(f => f.startsWith('duel_challenge'))).toEqual([]);
    }
  });
  it('time spent with someone at the ceiling keeps the bond from counting as neglected', () => {
    const s = morning(3); const id = guardianId(s)!; addRel(s, id, 75 - s.relations[id].value);
    for (let i = 0; i < 16; i++) { s.pending = undefined; s.queue = []; advanceMinutes(s, 90 * DAY); routineGain(s, ledgerOf(s, s.sys.childhood as object), id, 1); }
    expect(s.relations[id].value).toBe(75);
  });
  it('interests belong to the one who lived them; ordinary menus never list the week plan', () => {
    const s = morning(3); s.flags['practise:focus'] = 'faith'; expect(interestsView(s)).toHaveLength(1);
    delete (s.sys.awakening as { people: Record<string, unknown> }).people.hero; expect(interestsView(s)).toEqual([]);
    const o = newRun({ seed: 11, mode: 'custom', race: 'human', family: 'commoner', startAge: 10 }, META);
    expect(actionMenu(o).map(a => a.id)).not.toContain('child_week');
  });
});
