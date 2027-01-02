/** S8 "The years between" (docs/S8_SPEC.md): moments that open with age, remember choices, and leave no long silence, with or without school. */
import { describe, it, expect } from 'vitest';
import { boot } from '../../core/boot';
import { advanceMinutes, ageYears, calendar, choiceViews, choose, closeEvent, DAY, find, HOUR, type RunState } from '../../core';
import { MOMENTS, sceneOf, smallDay } from './small';
import { morning } from './grown.test.helpers';

boot();
type S = RunState;
const clear = (s: S, pickAt = 0) => { while (s.pending) { const v = choiceViews(s); if (v.length) choose(s, v[pickAt % v.length].index); closeEvent(s); } };
const day = (s: S) => s.clock.turn * 90 + calendar(s).dayOfSeason;

/** Live week by week to sixteen; returns what arrived, with its day and age. */
function childhood(s: S, pickAt = 0) {
  const got: { id: string; day: number; age: number }[] = [];
  while (ageYears(s) < 16) {
    s.pending = undefined; s.queue = []; advanceMinutes(s, 7 * DAY); advanceMinutes(s, ((8 - calendar(s).hour + 24) % 24) * HOUR); s.pending = undefined; s.queue = []; smallDay(s);
    const p = (s as S).pending; if (p) { got.push({ id: p.id, day: day(s), age: ageYears(s) }); clear(s, pickAt); }
  }
  return got;
}
const known = (s: S) => { for (const id of ['hl_miller_odo', 'hl_reeve_hollis', 'hl_herbalist_wren', 'hl_tamer_bramble']) s.flags[`know:${id}:mem:x`] = 'y'; return s; };

describe('the years between', () => {
  it('every older moment has a scene for every memory it could speak from', () => {
    for (const m of MOMENTS.filter(m => m.age !== undefined)) {
      for (const id of m.recall ? [`${m.id}_none`] : [m.id]) expect(find('event', id), id).toBeTruthy();
      if (m.recall) {
        const values = new Set<string>(['none']);
        for (const o of MOMENTS) { const e = find('event', o.id); for (const c of e?.choices ?? []) for (const out of c.outcomes as { effects?: { op: string; key?: string; value?: string }[] }[]) for (const fx of out.effects ?? []) if (fx.op === 'remember' && fx.key === m.recall) values.add(fx.value!); }
        expect(values.size, m.id).toBeGreaterThan(1);
        for (const v of values) expect(find('event', `${m.id}_${v}`), `${m.id}_${v}`).toBeTruthy();
      }
    }
  });
  it('arrives from its age on, spread out, never twice', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const s = known(morning(seed)); s.flags['morning:lesson'] = true; s.flags['morning:met'] = true;
      const got = childhood(s, seed);
      expect(new Set(got.map(g => g.id)).size).toBe(got.length);
      const older = got.filter(g => g.id.startsWith('yr_'));
      expect(older.length, `seed ${seed}`).toBeGreaterThanOrEqual(18);
      for (const g of older) expect(g.age).toBeGreaterThanOrEqual(MOMENTS.find(m => g.id === m.id || (m.recall && g.id.startsWith(`${m.id}_`)))!.age!);
      for (let i = 1; i < older.length; i++) expect(older[i].day - older[i - 1].day).toBeGreaterThanOrEqual(45);
      for (let i = 1; i < got.length; i++) expect(got[i].day - got[i - 1].day, `quiet stretch before ${got[i].id} (seed ${seed})`).toBeLessThanOrEqual(240);
    }
  });
  it('a child who never sits a lesson and knows nobody still has something most years', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const s = morning(seed); s.flags['morning:met'] = true;
      const got = childhood(s); for (const age of [11, 12, 13, 14, 15]) expect(got.filter(g => g.age === age).length, `seed ${seed} age ${age}`).toBeGreaterThan(0);
      expect(got.some(g => /question|teach_me/.test(g.id))).toBe(false);
    }
  });
  it('a child who never meets the teacher is left the first year alone, then has the years that follow', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const s = morning(seed);
      const got = childhood(s); for (const age of [12, 13, 14, 15]) expect(got.filter(g => g.age === age).length, `seed ${seed} age ${age}`).toBeGreaterThan(0);
      expect(got.every(g => /^(yr|temper|asked)_/.test(g.id))).toBe(true); expect(got.some(g => /question|teach_me/.test(g.id))).toBe(false);
    }
  });
  it('speaks from what was chosen', () => {
    const s = known(morning(2)); const m = MOMENTS.find(m => m.id === 'yr_wall_back')!; const who = 'x';
    expect(sceneOf(s, m, who)).toBe('yr_wall_back_none'); s.flags[`know:${who}:wall`] = 'pretty'; expect(sceneOf(s, m, who)).toBe('yr_wall_back_pretty');
  });
});
