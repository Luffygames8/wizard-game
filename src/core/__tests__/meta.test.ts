import { it, expect, beforeEach, describe } from 'vitest';
import { setup, run } from './fixture';
import { registerContent } from '../db';
import { achievementView, newMeta, recordRun, migrateMeta, canBuy, buyUnlock, unlockState, achievementProgress, loadMeta, saveMeta, type MetaState } from '../meta';
import { endRun } from '../run';
import { evalCond } from '../conditions';
import { memoryStorage } from '../save';

beforeEach(() => {
  setup();
  registerContent('metaUnlock', [
    { id: 'race_hidden', name: 'Race: Hidden', desc: 'd', cost: 20, kind: 'race', target: 'x' },
    { id: 'race_after', name: 'Race: After', desc: 'd', cost: 10, kind: 'race', target: 'y', requires: ['race_hidden'] },
    { id: 'gift_free', name: 'Gift', desc: 'd', cost: 50, kind: 'reroll', target: 'z' },
  ], 'test');
  registerContent('achievement', [
    { id: 'a_old', name: 'Old', desc: 'd', cond: { age: { min: 30 } }, reveals: ['race_hidden'] },
    { id: 'a_rich', name: 'Rich', desc: 'd', hidden: true, cond: { gold: { min: 500 } }, grants: ['gift_free'] },
    { id: 'a_lives', name: 'Lives', desc: 'd', progress: { stat: 'lives', target: 3 } },
  ]);
  registerContent('discoveryChain', [{ id: 'c', name: 'Chain', desc: 'd', steps: [
    { id: 'c1', name: 'One', text: 't', cond: { flag: 'clue' } },
    { id: 'c2', name: 'Two', text: 't', cond: { flag: 'clue' }, world: ['old_tower'] },
  ] }]);
});

/** Finish a life with the given state tweaks and credit it. */
function life(meta: MetaState, f: (s: ReturnType<typeof run>) => void = () => {}, seed = 1) {
  const s = run({ seed }, meta); f(s); endRun(s, 'loss', 'death'); recordRun(meta, s); return s;
}

describe('meta v3 (Phase 12)', () => {
  it('migrates v2: owned unlocks and unspent Legacy are kept; past runs become Chronicle entries', () => {
    const v2 = { version: 2, legacy: 33, totalLegacy: 90, unlocks: ['class_secret'], recorded: ['r1'], codex: {}, ascension: { unlocked: 0, best: {} }, stats: {},
      runs: [{ runId: 'r1', name: 'Old Ana', race: 'human', class: 'wizard', outcome: 'loss', cause: 'death', ageYears: 40, villain: false, turn: 80, legacy: 90, gold: 3 }] };
    const store = memoryStorage(); store.set('arcane-life:meta:v2', JSON.stringify(v2));
    const m = loadMeta(store);
    expect(m.version).toBe(3); expect(m.legacy).toBe(33); expect(m.unlocks).toEqual(['class_secret']);
    expect(m.chronicle).toEqual([expect.objectContaining({ runId: 'r1', name: 'Old Ana', ageYears: 40, deeds: [] })]);
    expect(m.achievements).toEqual({}); expect(m.discovered).toEqual([]);
    saveMeta(store, m); expect(loadMeta(store)).toEqual(m);
    expect(migrateMeta(m)).toEqual(m);   // v3 is left alone
  });
  it('undiscovered content cannot be bought; a discovery in one life opens it for later ones', () => {
    const meta = newMeta(); meta.legacy = 1000;
    expect(unlockState(meta, 'race_hidden')).toBe('hidden');
    expect(canBuy(meta, 'race_hidden')).toBe('Not yet discovered');
    expect(buyUnlock(meta, 'race_hidden')).toBe(false);
    expect(unlockState(meta, 'class_secret')).toBe('available'); // plain Legacy unlocks are unchanged
    life(meta, s => { s.hero.ageSeasons = 31 * 4; });
    expect(meta.achievements.a_old).toBeDefined();
    expect(unlockState(meta, 'race_hidden')).toBe('available');
    expect(unlockState(meta, 'race_after')).toBe('prerequisites');
    meta.legacy = 5; expect(unlockState(meta, 'race_hidden')).toBe('discovered');
    meta.legacy = 1000; expect(buyUnlock(meta, 'race_hidden')).toBe(true);
    expect(unlockState(meta, 'race_hidden')).toBe('completed');
  });
  it('an accomplishment grants its unlock once; no unlock is granted twice', () => {
    const meta = newMeta();
    life(meta, s => { s.gold = 600; });
    expect(meta.unlocks.filter(u => u === 'gift_free')).toHaveLength(1);
    const before = meta.chronicle[0];
    expect(before.deeds).toEqual(['Rich']); expect(before.opened).toEqual(['Unlocked: Gift']);
    life(meta, s => { s.gold = 900; }, 2);
    expect(meta.unlocks.filter(u => u === 'gift_free')).toHaveLength(1);
    expect(meta.chronicle[0].deeds).toEqual([]);
    expect(meta.achievements.a_rich).toBe(before.runId);
  });
  it('hidden achievements stay hidden until earned', () => {
    const meta = newMeta();
    expect(achievementView(meta, 'a_rich')).toEqual({ name: '???', desc: 'A hidden achievement.', earned: false });
    expect(achievementView(meta, 'a_old')?.name).toBe('Old');
    life(meta, s => { s.gold = 600; });
    expect(achievementView(meta, 'a_rich')).toMatchObject({ name: 'Rich', earned: true });
  });
  it('achievement progress sums over lives', () => {
    const meta = newMeta();
    life(meta); life(meta, undefined, 2);
    expect(achievementProgress(meta, 'a_lives')).toEqual({ have: 2, target: 3 });
    expect(meta.achievements.a_lives).toBeUndefined();
    life(meta, undefined, 3);
    expect(meta.achievements.a_lives).toBeDefined();
  });
  it('a discovery chain advances one step per life, and its world discovery changes later lives', () => {
    const meta = newMeta();
    life(meta, s => { s.flags.clue = true; });
    expect(meta.chains.c).toBe(1);                     // both steps' conditions held, but one life makes one step
    const second = run({ seed: 5 }, meta);
    expect(evalCond(second, { metaKnown: 'old_tower' })).toBe(false);
    life(meta, s => { s.flags.clue = true; }, 6);
    expect(meta.chains.c).toBe(2); expect(meta.discovered).toContain('old_tower');
    const later = run({ seed: 7 }, meta);
    expect(later.flags['meta:old_tower']).toBe(true);
    expect(evalCond(later, { metaKnown: 'old_tower' })).toBe(true);
    life(meta, s => { s.flags.clue = true; }, 8);
    expect(meta.chains.c).toBe(2); expect(meta.discovered.filter(d => d === 'old_tower')).toHaveLength(1);
  });
  it('the Chronicle records every life once, with its deeds and its succession', () => {
    const meta = newMeta();
    const s = run({ seed: 3 }, meta); s.flags.successor_of = 'Old Ana'; s.flags.clue = true;
    endRun(s, 'loss', 'fever'); recordRun(meta, s); recordRun(meta, s);
    expect(meta.chronicle).toHaveLength(1);
    expect(meta.chronicle[0]).toMatchObject({ name: 'Test', cause: 'fever', successorOf: 'Old Ana', deeds: ['Chain: One'] });
    expect(meta.chronicle[0].year).toBe(s.clock.startYear);
  });
});
