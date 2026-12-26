/** S13: the route an opening-test child takes to the Ossuary: a letter through a door, the road, terms, a break at home and a degree before sixteen. */
import { describe, expect, it } from 'vitest';
import { boot } from '../../core/boot';
import { advanceMinutes, calendar, doAction, HOUR, serialize, deserialize, ageYears } from '../../core';
import { endSeason } from '../../core/clock';
import { metaFor } from '../../sim/sim';
import { newOpeningRun } from '../awakening';
import { ensureSpatial, spatial } from '../spatial';
import { deliver } from './intake';
import { st } from './state';
import { campusOf } from './campus';
import { onBreak } from './academylife';
import { career, answer, well } from './campus.testkit';
import type { RunState } from '../../core/state';

boot();
const ID = 'ossuary_athenaeum';
const setOut = (door?: string, seed = 3) => {
  const s = newOpeningRun({ seed }, metaFor('all')); ensureSpatial(s); Object.assign(spatial(s)!, { map: 'millbrook', x: 19, y: 8 });
  doAction(s, 'opening_wait_awakening'); doAction(s, 'opening_go_home'); advanceMinutes(s, ((10 - calendar(s).hour + 24) % 24) * HOUR);
  s.pending = undefined; s.queue = [];
  deliver(s, ID, door); s.pending = undefined; s.queue = [];
  const r = doAction(s, 'academy_set_out', { academy: ID });
  expect(r.ok, r.msg).toBe(true);
  return s;
};

describe('an opening child at the Ossuary', () => {
  it('takes the path of the door the letter came through', () => {
    expect(campusOf(setOut('archive'))!.path).toBe('archivists');
    expect(campusOf(setOut('remembrancers'))!.path).toBe('remembrancers');
    expect(campusOf(setOut())!.path).toBe('scholarship');
  });
  it('can study from arrival to a degree, go home in a break, and stays a child', () => {
    let s = setOut('remembrancers');
    let wentHome = false;
    for (let round = 0; round < 40 && st(s).academy; round++) {
      s = career(s, { path: 'remembrancers', reload: true }, x => !!st(x).academy && onBreak(x, st(x).academy!) && !x.pending && !wentHome, 200);
      if (!st(s).academy) break;
      if (!wentHome && onBreak(s, st(s).academy!)) {
        const r = doAction(s, 'academy_go_home'); expect(r.ok, r.msg).toBe(true);
        wentHome = true;
        for (let i = 0; i < 4 && s.pending; i++) answer(s);
        while (st(s).academy && onBreak(s, st(s).academy!)) { well(s); s.pending = undefined; endSeason(s); }
        const back = doAction(s, 'academy_travel_back'); expect(back.ok, back.msg).toBe(true);
        for (let i = 0; i < 4 && s.pending; i++) answer(s);
      }
    }
    expect(wentHome).toBe(true);
    expect(!!s.flags[`graduated:${ID}`], JSON.stringify([st(s).academy, campusOf(s)!.term])).toBe(true);
    expect(ageYears(s)).toBeLessThan(16);
    expect(s.location).toBe('millbrook');
    expect(st(s).home).toBeUndefined();
    expect(s.hero.class === 'none' || !s.flags.calling).toBeTruthy();
    expect(serialize(deserialize(serialize(s, 1)), 1)).toBe(serialize(s, 1));
  });
});
