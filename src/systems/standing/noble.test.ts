import { describe, it, expect, beforeEach } from 'vitest';
import { applyEffects, newCtx, evalCond, getMeter, setMeter, doAction, actionView, modded } from '../../core';
import { world, hero, season } from './testWorld';
import { st, rankOrder } from './state';
import { influenceIncome, taxIncome } from './noble';
import { titleEarned } from './feats';

beforeEach(() => world());
const fx = (s: any, effs: any[]) => applyEffects(s, effs, newCtx());

describe('noble rank', () => {
  it('nobleRank op and condition', () => {
    const s = hero();
    expect(evalCond(s, { nobleRank: { min: 'knight' } })).toBe(false);
    fx(s, [{ op: 'nobleRank', to: 'baron' }]);
    expect(rankOrder(s)).toBe(2);
    expect(evalCond(s, { nobleRank: { min: 'knight' } })).toBe(true);
    expect(evalCond(s, { nobleRank: { min: 'count' } })).toBe(false);
    expect(fx(s, [{ op: 'nobleRank', to: 'emperor' }]).notes.join()).toContain('unknown');
    expect(rankOrder(s)).toBe(2);
  });
  it('rank feats auto-grant (knighted)', () => {
    const s = hero();
    fx(s, [{ op: 'nobleRank', to: 'knight' }]);
    doAction(s, 'rest');
    expect(evalCond(s, { feat: 'knighted' })).toBe(true);
  });
  it('pays Influence and taxes each season; hoarded Influence lapses', () => {
    const s = hero();
    fx(s, [{ op: 'nobleRank', to: 'count' }]);
    expect(influenceIncome(s)).toBe(7);
    expect(taxIncome(s)).toBe(70);
    const g = s.gold, i = getMeter(s, 'influence');
    season(s);
    expect(getMeter(s, 'influence') - i).toBe(7);
    expect(s.gold).toBeGreaterThan(g + 30); // 70 tax minus lifestyle upkeep
    setMeter(s, 'influence', 400); // cap for a count = 160
    season(s);
    expect(getMeter(s, 'influence')).toBeLessThan(400);
    expect(st(s).ledger.influenceLapsed).toBeGreaterThan(0);
  });
  it('honor affects noble trust (influence income)', () => {
    const s = hero();
    fx(s, [{ op: 'nobleRank', to: 'knight' }]);
    const base = influenceIncome(s);
    setMeter(s, 'honor', 50);
    expect(influenceIncome(s)).toBe(base + 1);
    setMeter(s, 'honor', -60);
    expect(influenceIncome(s)).toBe(base - 1);
  });
  it('advance_rank needs court, requirements and cost', () => {
    const s = hero();
    expect(actionView(s, 'standing:advance_rank').why).toBe('Only at a court');
    s.location = 'capital';
    expect(actionView(s, 'standing:advance_rank').ok).toBe(false);
    setMeter(s, 'fame', 120); setMeter(s, 'influence', 30); s.gold = 200;
    expect(doAction(s, 'standing:advance_rank').ok).toBe(true);
    expect(rankOrder(s)).toBe(1);
    expect(getMeter(s, 'influence')).toBe(10);
    expect(s.gold).toBe(50);
  });
});

describe('obligations', () => {
  it('appear for nobles, can be fulfilled, and missing them costs Honor, Influence and finally rank', () => {
    const s = hero();
    fx(s, [{ op: 'nobleRank', to: 'baron' }]);
    s.gold = 5000; setMeter(s, 'influence', 30);
    season(s);
    const o = st(s).obligation!;
    expect(o).toBeTruthy();
    s.location = 'capital';
    expect(doAction(s, 'standing:fulfill_obligation').ok).toBe(true);
    expect(st(s).obligation).toBeUndefined();
    // now ignore three in a row
    let missed = 0;
    for (let i = 0; i < 20 && rankOrder(s) === 2; i++) { const h = getMeter(s, 'honor'); season(s); if (getMeter(s, 'honor') < h) missed++; }
    expect(missed).toBe(3);
    expect(rankOrder(s)).toBe(1);
  });
  it('an event can fulfill via flag obligation_met', () => {
    const s = hero();
    fx(s, [{ op: 'nobleRank', to: 'knight' }]);
    season(s);
    expect(st(s).obligation).toBeTruthy();
    s.flags.obligation_met = true;
    doAction(s, 'rest');
    expect(st(s).obligation).toBeUndefined();
    expect(s.flags.obligation_met).toBeUndefined();
  });
  it('threat deck keys grow with rank', async () => {
    const { activeDecks } = await import('../../core');
    const s = hero();
    expect(activeDecks(s).has('threat:knight')).toBe(false);
    fx(s, [{ op: 'nobleRank', to: 'duke' }]);
    expect(activeDecks(s).has('threat:duke')).toBe(true);
    expect(activeDecks(s).has('noble:duke')).toBe(true);
    s.location = 'capital';
    expect(activeDecks(s).has('court')).toBe(true);
  });
});

describe('decrees', () => {
  it('need Baron and a court; apply effects once and mods while in force', () => {
    const s = hero();
    expect(actionView(s, 'standing:pass_decree', { decree: 'lower_taxes' }).why).toBe('hidden');
    fx(s, [{ op: 'nobleRank', to: 'baron' }]);
    expect(actionView(s, 'standing:pass_decree', { decree: 'lower_taxes' }).why).toBe('Only at a court');
    s.location = 'capital'; setMeter(s, 'influence', 100);
    const tax = taxIncome(s);
    expect(doAction(s, 'standing:pass_decree', { decree: 'lower_taxes' }).ok).toBe(true);
    expect(s.flags['decree:lower_taxes']).toBeTruthy();
    expect(taxIncome(s)).toBe(Math.round(tax * 0.5));
    expect(getMeter(s, 'reputation', 'vale')).toBe(15);
    expect(getMeter(s, 'influence')).toBe(85);
    expect(actionView(s, 'standing:pass_decree', { decree: 'lower_taxes' }).why).toBe('Already in force');
    expect(doAction(s, 'standing:repeal_decree', { decree: 'lower_taxes' }).ok).toBe(true);
    expect(taxIncome(s)).toBe(tax);
  });
  it('gambling decrees repeal each other; the tournament is one-off', () => {
    const s = hero();
    fx(s, [{ op: 'decree', id: 'legalize_gambling' }]);
    expect(s.flags['decree:legalize_gambling']).toBeTruthy();
    fx(s, [{ op: 'decree', id: 'ban_gambling' }]);
    expect(s.flags['decree:legalize_gambling']).toBeUndefined();
    expect(s.flags['law:gambling_banned']).toBe(true);
    const fame = getMeter(s, 'fame');
    fx(s, [{ op: 'decree', id: 'royal_tournament' }]);
    expect(getMeter(s, 'fame')).toBe(fame + 30);
    expect(s.flags['decree:royal_tournament']).toBeUndefined();
    expect(s.flags.royal_tournament).toBe(true);
  });
  it('crackdown raises your own arrest risk; fund academies boosts xp', () => {
    const s = hero();
    fx(s, [{ op: 'decree', id: 'fund_academies' }, { op: 'decree', id: 'crackdown_on_crime' }]);
    expect(modded(s, 'standing:arrest', 1)).toBeCloseTo(1.5);
    expect(modded(s, 'xp:magic', 100)).toBeCloseTo(100 * 1.05 * 1.1); // fixture human +10%
  });
});

describe('monarch', () => {
  const crown = (seed = 42) => {
    const s = hero({ seed });
    fx(s, [{ op: 'nobleRank', to: 'monarch' }]);
    s.location = 'capital'; s.gold = 5000; setMeter(s, 'influence', 500);
    return s;
  };
  it('mobilizes the realm against the calamity (with a cooldown)', () => {
    const s = crown();
    s.calamity.started = true; s.calamity.doom = 20;
    expect(doAction(s, 'standing:mobilize_realm').ok).toBe(true);
    expect(s.calamity.doom).toBeLessThan(20);
    expect(actionView(s, 'standing:mobilize_realm').ok).toBe(false);
  });
  it('declares war (deterministic per seed) with real costs', () => {
    const s = crown();
    const g = s.gold;
    expect(doAction(s, 'standing:declare_war', { target: 'faction:thieves' }).ok).toBe(true);
    expect(s.gold).not.toBe(g);
    expect(actionView(s, 'standing:declare_war', { target: 'faction:thieves' }).ok).toBe(false);
  });
  it('tyranny: villain flag, double taxes, scandal', () => {
    const s = crown();
    setMeter(s, 'prestige', 200);
    const tax = taxIncome(s);
    expect(doAction(s, 'standing:rule_as_tyrant').ok).toBe(true);
    expect(s.flags.villain).toBe(true);
    expect(taxIncome(s)).toBe(tax * 2);
    expect(getMeter(s, 'prestige')).toBeLessThan(200);
  });
  it('coronation needs legitimacy and wins the throne', () => {
    const s = crown();
    expect(actionView(s, 'standing:coronation').ok).toBe(false);
    setMeter(s, 'reputation', 40, 'vale');
    expect(doAction(s, 'standing:coronation').ok).toBe(true);
    expect(s.flags.throne_won).toBe(true);
    expect(s.status).toBe('active'); // Phase 11: the win is secured, not the end of the life
    expect(s.victory?.path).toBe('throne');
  });
  it('becoming Monarch alone is not the win', () => {
    const s = crown();
    doAction(s, 'rest');
    expect(s.status).toBe('active');
    expect(evalCond(s, { feat: 'crowned' })).toBe(true);
    expect(titleEarned(s, 'wanderer')).toBe(true);
  });
});
