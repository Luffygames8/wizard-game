/** S17.1: work done for others as proof of a breakthrough, original discoveries, and deeply bonded companions. */
import { describe, expect, it } from 'vitest';
import { boot } from '../../core/boot';
import { newRun } from '../../core/run';
import { actionView, doAction } from '../../core/actions';
import { serialize, deserialize } from '../../core/save';
import { firstBond, hasWork, masteryOf, openTrack, proofDiff, tracks, useWork, workShown } from '../../core';
import type { RunState } from '../../core/state';
import { mark, st, standing } from './state';

boot();
const life = (seed = 1, opening = true, cls = 'blacksmith') => {
  const s = newRun({ mode: 'custom', seed, startAge: 30, class: cls, race: 'human' });
  if (opening) { s.flags['opening:life'] = true; s.flags['grown:marked'] = true; }
  return s;
};
const awaiting = (s: RunState, key: string, system: string, rank: number) => { const t = openTrack(s, key, system, { maxRank: 7 }); t.rank = rank; t.ready = true; t.gate = 'trial'; t.maxRank = 7; return t; };

describe('work shown', () => {
  it('asks for two different jobs, hard enough, and spends each only once', () => {
    const s = life();
    expect([3, 4, 5, 6, 7].map(proofDiff)).toEqual([3, 3, 4, 4, 4]);
    workShown(s, 'smithing', 'a', 5); workShown(s, 'smithing', 'a', 5);
    expect(hasWork(s, 'smithing', 3)).toBe(false); // the same client work done again proves nothing new
    workShown(s, 'smithing', 'b', 3); workShown(s, 'smithing', 'c', 2);
    expect(hasWork(s, 'smithing', 3)).toBe(true); expect(hasWork(s, 'smithing', 6)).toBe(false);
    useWork(s, 'smithing', 3); expect(hasWork(s, 'smithing', 3)).toBe(false);
  });
  it('asks one of the two to be of the hardest kind from the sixth rank', () => {
    const s = life(6);
    workShown(s, 'smithing', 'a', 4); workShown(s, 'smithing', 'b', 4);
    expect(hasWork(s, 'smithing', 5)).toBe(true); expect(hasWork(s, 'smithing', 6)).toBe(false);
    workShown(s, 'smithing', 'c', 5);
    expect(hasWork(s, 'smithing', 7)).toBe(true);
    useWork(s, 'smithing', 7); expect(Object.keys(masteryOf(s)!.shown!.smithing)).toEqual(['b']);
  });
  it('is nothing in an ordinary life, survives a reload, and an older record without it loads', () => {
    const o = life(2, false); workShown(o, 'smithing', 'a', 5); expect(masteryOf(o)).toBeUndefined();
    const s = life(2); workShown(s, 'beasts', 'a', 4); workShown(s, 'beasts', 'b', 4);
    expect(hasWork(deserialize(serialize(s, 1)), 'bond', 4)).toBe(true);
    delete masteryOf(s)!.shown;
    expect(hasWork(deserialize(serialize(s, 1)), 'bond', 4)).toBe(false);
  });
  it('opens the judges to a smith with commissions and no masterpiece, at the ordinary difficulty', () => {
    const s = life(3); awaiting(s, 'smithing', 'smithing', 2);
    s.location = 'hammerdeep';
    expect(actionView(s, 'smith_stand_on_record').ok).toBe(false);
    workShown(s, 'smithing', 'a', 3); workShown(s, 'smithing', 'b', 4);
    const v = actionView(s, 'smith_stand_on_record');
    expect(v.why ?? '').toBe('');
    expect(doAction(s, 'smith_stand_on_record').ok).toBe(true);
    expect(hasWork(s, 'smithing', 3)).toBe(false); expect([2, 3]).toContain(tracks(s).smithing.rank);
  });
  it('lets a tamer with difficult cases be proven without a companion for it', () => {
    const s = life(4, true, 'beast_tamer'); awaiting(s, 'tamer', 'bond', 6);
    const b = s.sys.beasts as { party: unknown[] } | undefined; if (b) b.party = [];
    expect(actionView(s, 'tamer_trial').ok).toBe(false);
    workShown(s, 'beasts', 'a', 5); workShown(s, 'beasts', 'b', 4);
    expect(actionView(s, 'tamer_trial').ok).toBe(true);
    expect(doAction(s, 'tamer_trial').ok).toBe(true);
    expect(hasWork(s, 'bond', 7)).toBe(false);
    // the cases already stand on the record, so a proving without a companion adds no second accomplishment
    expect(Object.keys((s.sys.career as { marks?: { beasts?: Record<string, number> } } | undefined)?.marks?.beasts ?? {}).filter(k => k.startsWith('trial'))).toEqual([]);
  });
});

describe('a deeply bonded companion', () => {
  it('counts once for each animal and kind, for a grown keeper, and is not passed on', () => {
    const s = life(7);
    expect(firstBond(s, 'u1', 'ash_hound')).toBe(true);
    expect(firstBond(s, 'u1', 'sunhound')).toBe(false); // the same animal, evolved
    expect(firstBond(s, 'u2', 'ash_hound')).toBe(false); // another of the same kind
    expect(Object.keys(s.flags).some(k => k.startsWith('bonded'))).toBe(false); // flags go to successors; this record does not
    const child = life(8); child.hero.ageSeasons = 12 * 4;
    expect(firstBond(child, 'u1', 'ash_hound')).toBe(false);
    expect(firstBond(life(9, false), 'u1', 'ash_hound')).toBe(false);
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

describe('a remarkable case', () => {
  it('a keeper with every ordinary mark falls just short of the top, and one brilliant hardest case closes the gap', () => {
    const s = life(2, true, 'beast_tamer');
    for (const d of [2, 3, 4, 5]) for (let i = 0; i < 3; i++) mark(s, 'beasts', 'case', d);
    mark(s, 'beasts', 'bond', 4); mark(s, 'beasts', 'trial', 4); mark(s, 'beasts', 'evolve', 2);
    for (let i = 0; i < 3; i++) mark(s, 'beasts', 'peer_rearing', 2);
    st(s).done.beasts = 1;
    expect(standing(s, 'beasts')).toBe(3);
    mark(s, 'beasts', 'remedy', 5);
    expect(standing(s, 'beasts')).toBe(4);
  });
});
