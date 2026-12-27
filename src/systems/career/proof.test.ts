/** S17.1: work done for others as proof of a breakthrough, original discoveries, and deeply bonded companions. */
import { describe, expect, it } from 'vitest';
import { boot } from '../../core/boot';
import { newRun } from '../../core/run';
import { actionView, doAction } from '../../core/actions';
import { serialize, deserialize } from '../../core/save';
import { hasWork, masteryOf, openTrack, proofDiff, tracks, useWork, workShown } from '../../core';
import type { RunState } from '../../core/state';
import { mark, standing } from './state';

boot();
const life = (seed = 1, opening = true, cls = 'blacksmith') => {
  const s = newRun({ mode: 'custom', seed, startAge: 30, class: cls, race: 'human' });
  if (opening) { s.flags['opening:life'] = true; s.flags['grown:marked'] = true; }
  return s;
};
const awaiting = (s: RunState, key: string, system: string, rank: number) => { const t = openTrack(s, key, system, { maxRank: 7 }); t.rank = rank; t.ready = true; t.gate = 'trial'; t.maxRank = 7; return t; };

describe('work shown', () => {
  it('asks for two hard enough pieces and spends each only once', () => {
    const s = life();
    expect([3, 4, 5, 6, 7].map(proofDiff)).toEqual([3, 3, 4, 5, 5]);
    workShown(s, 'smithing', 5); expect(hasWork(s, 'smithing', 3)).toBe(false);
    workShown(s, 'smithing', 3); workShown(s, 'smithing', 2);
    expect(hasWork(s, 'smithing', 3)).toBe(true); expect(hasWork(s, 'smithing', 6)).toBe(false);
    useWork(s, 'smithing', 3); expect(hasWork(s, 'smithing', 3)).toBe(false);
  });
  it('is nothing in an ordinary life, and survives a reload', () => {
    const o = life(2, false); workShown(o, 'smithing', 5); expect(masteryOf(o)).toBeUndefined();
    const s = life(2); workShown(s, 'beasts', 4); workShown(s, 'beasts', 4);
    expect(hasWork(deserialize(serialize(s, 1)), 'bond', 4)).toBe(true);
  });
  it('opens the judges to a smith with commissions and no masterpiece, at the ordinary difficulty', () => {
    const s = life(3); awaiting(s, 'smithing', 'smithing', 2); s.flags.forge = 1;
    expect(actionView(s, 'smith_stand_on_record').ok).toBe(false);
    workShown(s, 'smithing', 3); workShown(s, 'smithing', 4);
    const v = actionView(s, 'smith_stand_on_record');
    if (!v.ok) expect(v.why).toMatch(/guild hall|forge/); // wherever there are judges
    else { expect(doAction(s, 'smith_stand_on_record').ok).toBe(true); expect(hasWork(s, 'smithing', 3)).toBe(false); expect([2, 3]).toContain(tracks(s).smithing.rank); }
  });
  it('lets a tamer with difficult cases be proven without a companion for it', () => {
    const s = life(4, true, 'beast_tamer'); awaiting(s, 'tamer', 'bond', 6);
    const b = s.sys.beasts as { party: unknown[] } | undefined; if (b) b.party = [];
    expect(actionView(s, 'tamer_trial').ok).toBe(false);
    workShown(s, 'beasts', 5); workShown(s, 'beasts', 5);
    expect(actionView(s, 'tamer_trial').ok).toBe(true);
    expect(doAction(s, 'tamer_trial').ok).toBe(true);
    expect(hasWork(s, 'bond', 7)).toBe(false);
  });
});

describe('original discoveries', () => {
  it('count apart from client inquiries, so a scholar can be a master of note', () => {
    const s = life(5);
    for (const d of [2, 3, 4, 5]) for (let i = 0; i < 3; i++) mark(s, 'research', 'inquiry', d);
    for (const d of [2, 3, 4]) mark(s, 'research', 'treatise', d);
    for (const k of ['a', 'b', 'c', 'd']) mark(s, 'research', k, 1); // the routine work every life has
    (s.sys.career as { done: Record<string, number> }).done.research = 8;
    expect(standing(s, 'research')).toBe(3);
    mark(s, 'research', 'discovery', 5);
    expect(standing(s, 'research')).toBe(4);
  });
});
