import { describe, it, expect, beforeEach } from 'vitest';
import { applyEffects, newCtx, evalCond, getMeter, setMeter, doAction, modded, registerContent, validateContent } from '../../core';
import { world, hero } from './testWorld';
import { featCount, titleEarned } from './feats';
import { st } from './state';

beforeEach(() => world());
const fx = (s: any, effs: any[]) => applyEffects(s, effs, newCtx());

describe('feats', () => {
  it('grants once, with Fame by tier, Legacy to stat and meter, and rewards', () => {
    const s = hero();
    const fame0 = getMeter(s, 'fame');
    fx(s, [{ op: 'feat', id: 'paragon' }]);
    expect(getMeter(s, 'fame') - fame0).toBe(40);
    expect(s.stats.feat_legacy).toBe(10);
    expect(getMeter(s, 'legacy')).toBe(10);
    expect(getMeter(s, 'prestige')).toBe(20); // reward
    fx(s, [{ op: 'feat', id: 'paragon' }]);
    expect(getMeter(s, 'fame') - fame0).toBe(40);
    expect(s.stats.feats).toBe(1);
    expect(evalCond(s, { feat: 'paragon' })).toBe(true);
    expect(evalCond(s, { feat: 'jailbreak' })).toBe(false);
  });
  it('fame per tier: minor 5, notable 15, great 40, legendary 100', () => {
    registerContent('feat', [
      { id: 'f_min', name: 'a', desc: 'd', tier: 'minor' }, { id: 'f_not', name: 'a', desc: 'd', tier: 'notable' },
      { id: 'f_gr', name: 'a', desc: 'd', tier: 'great' }, { id: 'f_leg', name: 'a', desc: 'd', tier: 'legendary' },
    ]);
    const s = hero();
    const out: number[] = [];
    for (const id of ['f_min', 'f_not', 'f_gr', 'f_leg']) { const b = getMeter(s, 'fame'); fx(s, [{ op: 'feat', id }]); out.push(getMeter(s, 'fame') - b); }
    expect(out).toEqual([5, 15, 40, 100]);
    expect(featCount(s, 'great')).toBe(2); // great + legendary
    expect(featCount(s, 'minor')).toBe(4);
  });
  it('unknown feat is a harmless no-op', () => {
    const s = hero();
    const c = fx(s, [{ op: 'feat', id: 'nope' }]);
    expect(c.notes.join()).toContain('unknown feat');
  });
  it('auto-grants triggered feats after an action', () => {
    const s = hero();
    setMeter(s, 'fame', 30);
    expect(evalCond(s, { feat: 'made_a_name' })).toBe(false);
    doAction(s, 'rest');
    expect(evalCond(s, { feat: 'made_a_name' })).toBe(true);
  });
});

describe('titles', () => {
  it('run start grants Wanderer', () => {
    const s = hero();
    expect(evalCond(s, { title: 'wanderer' })).toBe(true);
    expect(st(s).held.adventurer).toBe('wanderer');
  });
  it('Seasoned Adventurer needs BOTH 200 Fame and 3 Great feats', () => {
    registerContent('feat', [1, 2, 3].map(i => ({ id: `g${i}`, name: 'g', desc: 'd', tier: 'great' as const })));
    const s = hero();
    setMeter(s, 'fame', 250);
    doAction(s, 'rest');
    expect(titleEarned(s, 'adventurer')).toBe(true);
    expect(titleEarned(s, 'seasoned_adventurer')).toBe(false); // fame alone is not enough
    fx(s, [{ op: 'feat', id: 'g1' }, { op: 'feat', id: 'g2' }]);
    doAction(s, 'rest');
    expect(titleEarned(s, 'seasoned_adventurer')).toBe(false);
    fx(s, [{ op: 'feat', id: 'g3' }]);
    doAction(s, 'rest');
    expect(titleEarned(s, 'seasoned_adventurer')).toBe(true);
    expect(st(s).held.adventurer).toBe('seasoned_adventurer');

    // feats alone are not enough either
    const t = hero({ seed: 7 });
    fx(t, [{ op: 'feat', id: 'g1' }, { op: 'feat', id: 'g2' }, { op: 'feat', id: 'g3' }]);
    setMeter(t, 'fame', 150);
    doAction(t, 'rest');
    expect(titleEarned(t, 'seasoned_adventurer')).toBe(false);
  });
  it('Hero vs Infamous by Morality; Hero holders do not drift to Infamous', () => {
    registerContent('feat', [{ id: 'leg', name: 'l', desc: 'd', tier: 'legendary' }, { id: 'g1', name: 'g', desc: 'd', tier: 'great' }, { id: 'g2', name: 'g', desc: 'd', tier: 'great' }]);
    const good = hero();
    fx(good, [{ op: 'feat', id: 'leg' }, { op: 'feat', id: 'g1' }, { op: 'feat', id: 'g2' }]);
    setMeter(good, 'fame', 600); setMeter(good, 'morality', 10);
    doAction(good, 'rest');
    expect(titleEarned(good, 'hero')).toBe(true);
    expect(titleEarned(good, 'infamous')).toBe(false);
    expect(titleEarned(good, 'adventurer')).toBe(true); // lower rungs still count
    setMeter(good, 'morality', -50);
    doAction(good, 'end_season');
    expect(titleEarned(good, 'infamous')).toBe(false);

    const bad = hero({ seed: 9 });
    fx(bad, [{ op: 'feat', id: 'leg' }, { op: 'feat', id: 'g1' }, { op: 'feat', id: 'g2' }]);
    setMeter(bad, 'fame', 600); setMeter(bad, 'morality', -20);
    doAction(bad, 'rest');
    expect(titleEarned(bad, 'infamous')).toBe(true);
    expect(titleEarned(bad, 'hero')).toBe(false);
  });
  it('held titles provide modifiers; superseded ones do not stack', () => {
    const s = hero();
    const base = modded(s, 'price:buy', 100);
    setMeter(s, 'fame', 60);
    doAction(s, 'rest');
    expect(modded(s, 'price:buy', 100)).toBeCloseTo(base * 0.98);
    fx(s, [{ op: 'title', id: 'legend' }]);
    expect(evalCond(s, { title: 'legend' })).toBe(true);
    expect(modded(s, 'price:buy', 100)).toBeCloseTo(base * 0.92);
    expect(modded(s, 'standing:influence', 0)).toBe(4);
  });
  it('class tracks use other systems’ conditions and are class-locked', () => {
    const s = hero({ class: 'swordsman' });
    setMeter(s, 'fame', 30);
    s.flags['stub:martialLevel'] = 3;
    doAction(s, 'rest');
    expect(titleEarned(s, 'blade')).toBe(true);
    const w = hero({ class: 'wizard', seed: 3 });
    setMeter(w, 'fame', 30); w.flags['stub:martialLevel'] = 3;
    doAction(w, 'rest');
    expect(titleEarned(w, 'blade')).toBe(false);
  });
  it('titles whose conditions belong to absent systems are simply not granted', () => {
    world({ stubs: false });
    const s = hero({ class: 'swordsman' });
    setMeter(s, 'fame', 500);
    expect(() => doAction(s, 'rest')).not.toThrow();
    expect(titleEarned(s, 'blade')).toBe(false);
  });
  it('all standing content validates (with stubbed foreign conditions)', () => {
    const issues = validateContent().filter(i => i.file.startsWith('standing/'));
    expect(issues).toEqual([]);
  });
});
