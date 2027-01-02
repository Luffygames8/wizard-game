import { beforeAll, describe, expect, it } from 'vitest';
import { advanceMinutes, all, calendar, choiceViews, choose, closeEvent, doAction, HOUR, listActionOptions, newCtx, startEvent, type RunState } from '../../core';
import { boot } from '../../core/boot';
import { deserialize, serialize } from '../../core/save';
import { metaFor } from '../../sim/sim';
import { newOpeningRun } from '../awakening';
import { LEANS, leanOf, TEMPER_AT } from '../../data/story/temper';
import { eligible, MOMENTS } from './small';
import { apply, asks } from '../outings/rules';
import { guardianId, teacherId } from './index';

const ASKED_NPC = { kind: () => 'hl_herbalist_wren', bold: () => 'hl_miller_odo', careful: () => 'hl_reeve_hollis', curious: (s: RunState) => teacherId(s)! } as Record<string, (s: RunState) => string>;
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
    for (const m of MOMENTS.filter(m => !m.recall && !m.id.startsWith('asked_'))) expect(leanOf(m.id, 0), m.id).toBeTruthy();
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

describe('what the town does with it', () => {
  const ways = ['kind', 'bold', 'careful', 'curious'] as const;
  it('a child can wear what they were given', () => {
    const s = child(); startEvent(s, 'temper_curious', guardianId(s)!); choose(s, choiceViews(s)[0].index); closeEvent(s);
    const worn = listActionOptions(s, 'smith_equip').find(o => o.ok); expect(worn).toBeTruthy(); expect(doAction(s, 'smith_equip', worn!.params as never).ok).toBe(true);
  });
  it.each(ways)('%s: asked at fourteen only of a child who showed it, and come back to once grown', way => {
    const s = child(); s.flags['morning:met'] = true; s.flags['morning:lesson'] = true; s.flags['morning:teacher'] ??= 'hl_herbalist_wren'; s.flags[`know:${ASKED_NPC[way](s)}:mem:x`] = '1'; s.hero.ageSeasons = 14 * 4;
    const id = `asked_${way}`, has = () => eligible(s).some(m => m.id === id);
    expect(has()).toBe(false); s.flags[`temper:done:${way}`] = true; expect(has()).toBe(true);
    startEvent(s, id, ASKED_NPC[way](s)); choose(s, choiceViews(s)[0].index); closeEvent(s); expect(s.flags[`temper:path:${way}`]).toBe(true);
    const npc = ASKED_NPC[way](s), offered = () => asks(s, npc).some(a => a.id === `path_${way}`);
    expect(offered()).toBe(false); s.hero.ageSeasons = 16 * 4; expect(offered()).toBe(true);
    const was = s.relations[npc]?.value ?? 0; apply(s, `path.${way}.tie`, newCtx({ source: 'test' }));
    expect(s.relations[npc].value).toBeGreaterThan(was); expect(offered()).toBe(false);
  });
});
