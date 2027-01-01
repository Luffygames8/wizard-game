import { beforeAll, describe, expect, it } from 'vitest';
import { advanceMinutes, all, calendar, choiceViews, choose, closeEvent, HOUR, startEvent, type RunState } from '../../core';
import { boot } from '../../core/boot';
import { deserialize, serialize } from '../../core/save';
import { metaFor } from '../../sim/sim';
import { newOpeningRun } from '../awakening';
import { LEANS, leanOf, TEMPER_AT } from '../../data/story/temper';
import { MOMENTS } from './small';
import { guardianId } from './index';

beforeAll(() => { expect(boot()).toEqual([]); });
const child = () => { const s = newOpeningRun({ seed: 11 }, metaFor('all')); s.location = 'millbrook'; return s; };
const answer = (s: RunState, scene: string, i: number) => { startEvent(s, scene, guardianId(s)!); choose(s, choiceViews(s)[i].index); return s.pending!.result!.notes.join(' / '); };
const closeness = (s: RunState) => s.relations[guardianId(s)!]?.value ?? 0;

describe('who a child is growing into', () => {
  it('every choice of every small and yearly moment leans one way', () => {
    for (const e of all('event').filter(e => /^(sm|yr)_/.test(e.id))) e.choices.forEach((c, i) => {
      const fx = (c.outcomes as { effects?: { op: string }[] }[])[0].effects ?? [];
      expect(fx.some(f => f.op === 'temper'), `${e.id} ${i}`).toBe(true);
    });
    for (const m of MOMENTS.filter(m => !m.recall)) expect(leanOf(m.id, 0), m.id).toBeTruthy();
    expect(Object.values(LEANS).every(v => /^[kbcq]{2,3}$/.test(v))).toBe(true);
  });
  it('a warm answer brings them closer and leaves one mark; another leaves two', () => {
    const a = child(), b = child(), start = closeness(a);
    expect(answer(a, 'sm_loaf', 0)).toContain('Kind +1'); expect(closeness(a)).toBe(start + 3);
    expect(answer(b, 'sm_loaf', 1)).toContain('Careful +2'); expect(closeness(b)).toBe(start);
  });
  it.each([0, 1])('at the mark something comes of it, once, and survives a reload (choice %i)', pick => {
    let s = child(); const scenes = ['sm_boots', 'sm_roof', 'yr_bread'];   // choice 0, 1, 0 lean careful
    for (const [scene, i] of [['sm_boots', 0], ['sm_roof', 2], ['yr_bread', 0]] as const) { answer(s, scene, i); closeEvent(s); }
    expect(scenes.length).toBe(3); expect(Number(s.flags['temper:careful'])).toBeGreaterThanOrEqual(1);
    s.flags['temper:careful'] = TEMPER_AT - 1; answer(s, 'sm_loaf', 1); closeEvent(s);
    expect(s.pending?.id).toBe('temper_careful');
    s = deserialize(serialize(s, 0)); const before = closeness(s); choose(s, choiceViews(s)[pick].index); closeEvent(s);
    if (pick === 0) expect(JSON.stringify(s)).toContain('keepsake_child_thimble'); else expect(closeness(s)).toBe(before + 8);
    advanceMinutes(s, ((10 - calendar(s).hour + 24) % 24) * HOUR); answer(s, 'sm_loaf', 1); closeEvent(s); expect(s.pending).toBeFalsy();
  });
});
