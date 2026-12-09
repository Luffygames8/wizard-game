import { it, expect, beforeEach, describe } from 'vitest';
import {
  applyEffects, newCtx, evalCond, doAction, actionView, spendTime, track, capabilityOptions, COMBAT, newCtx as ctx0,
  validateContent, registerContent, find,
} from '../../core';
import { world, alchemist, run } from './testkit';
import { recordAccomplishment } from '../../core';
import { alc, rank, TRACK, tolerance } from './state';
import { sumProps, satisfies, discoveryCandidates, selectIngredients, gatherPool } from './props';
import { experiment, mishap, mishapWeights, breakthroughNeeds } from './craft';
import { sellPrice } from './market';
import { addToxicity } from './toxicity';

beforeEach(world);

const give = (s: ReturnType<typeof alchemist>, items: Record<string, number>) =>
  applyEffects(s, Object.entries(items).map(([id, qty]) => ({ op: 'ingredient' as const, id, qty })));

describe('ops and conditions', () => {
  it('ingredient/potion ops add and remove, with affordability', () => {
    const s = alchemist();
    applyEffects(s, [{ op: 'ingredient', id: 'moonpetal', qty: 3 }, { op: 'potion', id: 'fire_bomb', qty: 2 }]);
    applyEffects(s, [{ op: 'ingredient', id: 'moonpetal', qty: -1 }, { op: 'potion', id: 'fire_bomb', qty: -5 }]);
    expect(alc(s).ingredients.moonpetal).toBe(2);
    expect(alc(s).potions.fire_bomb).toBeUndefined();
    expect(doAction(s, 'alchemy_drink', { potion: 'fire_bomb' }).ok).toBe(false);
    // ingredient "*" rolls from the local pool
    applyEffects(s, [{ op: 'ingredient', id: '*', qty: 4 }]);
    expect(Object.values(alc(s).ingredients).reduce((a, b) => a + b, 0)).toBe(6);
  });
  it('learnRecipe / recipe / alchemyRank / alchemyXp', () => {
    const s = alchemist();
    expect(rank(s)).toBe(1); // alchemists start as Novices
    expect(evalCond(s, { alchemyRank: { min: 1 } })).toBe(true);
    expect(evalCond(s, { alchemyRank: { min: 2 } })).toBe(false);
    expect(evalCond(s, { recipe: 'r_healing' })).toBe(false);
    applyEffects(s, [{ op: 'learnRecipe', recipe: 'r_healing' }]);
    expect(evalCond(s, { recipe: 'r_healing' })).toBe(true);
    applyEffects(s, [{ op: 'alchemyXp', amount: 200, source: 'study' }]);
    expect(rank(s)).toBe(1); // study alone cannot prove a rank
    recordAccomplishment(s, TRACK, 'an examination');
    expect(rank(s)).toBe(2);
    // non-alchemists have no ceiling, but every rank past the first still needs proof
    const w = run();
    applyEffects(w, [{ op: 'alchemyXp', amount: 5000 }]);
    expect(rank(w)).toBe(1);
    for (let i = 0; i < 4; i++) { recordAccomplishment(w, TRACK, 'a commission'); applyEffects(w, [{ op: 'alchemyXp', amount: 5000 }]); }
    expect(rank(w)).toBe(2); // past the old cap only through the Journeyman trial (a breakthrough)
    expect(track(w, TRACK)?.gate).toBe('trial');
  });
  it('op schemas validate content', () => {
    registerContent('event', [{ id: 'bad_alc', title: 't', text: 't', decks: ['any'], kind: 'ingredient', choices: [
      { text: 'x', outcomes: [{ text: 'y', effects: [{ op: 'potion', idd: 'x' }] }] }] }]);
    expect(validateContent().some(i => i.id === 'bad_alc' && i.message.includes('potion'))).toBe(true);
  });
});

describe('property math', () => {
  it('sums vectors and matches recipe inputs', () => {
    expect(sumProps(['moonpetal', 'moonpetal', 'ember_root'])).toEqual({ lunar: 4, vital: 2, heat: 2, volatile: 1 });
    const bomb = find('recipe', 'r_fire_bomb')!;
    expect(satisfies(bomb, ['ember_root', 'thunder_salt'])).toBe(true);   // heat 3, volatile 5
    expect(satisfies(bomb, ['ember_root', 'ember_root'])).toBe(false);   // volatile 2
    const smoke = find('recipe', 'r_dreamsmoke')!;
    expect(satisfies(smoke, ['moonpetal', 'moonpetal'])).toBe(false);     // needs nightshade
    expect(satisfies(smoke, ['moonpetal', 'nightshade'])).toBe(true);
  });
  it('auto-selects ingredients for property recipes', () => {
    const s = alchemist();
    give(s, { bloodmoss: 1, moonpetal: 3 });
    const r = find('recipe', 'r_healing')!;
    expect(selectIngredients(s, r)).toEqual(['bloodmoss']);
    applyEffects(s, [{ op: 'ingredient', id: 'bloodmoss', qty: -1 }]);
    expect(selectIngredients(s, r)).toEqual(['moonpetal', 'moonpetal', 'moonpetal']);
    expect(selectIngredients(s, r, ['moonpetal'])).toBeNull();
  });
  it('discovery candidates respect rank and known recipes', () => {
    const s = alchemist();
    expect(discoveryCandidates(s, ['ember_root', 'thunder_salt']).map(r => r.id)).toEqual(['r_fire_bomb']);
    alc(s).recipes.push('r_fire_bomb');
    expect(discoveryCandidates(s, ['ember_root', 'thunder_salt'])).toEqual([]);
    expect(discoveryCandidates(s, ['star_iron', 'phoenix_ash']).map(r => r.id)).not.toContain('r_stone'); // not discoverable
  });
});

describe('gathering', () => {
  it('depends on region pool, ingredient regions and seasons', () => {
    const s = alchemist();
    expect(gatherPool(s).map(i => i.id).sort()).toEqual(['ember_root', 'moonpetal']); // spring, in town
    spendTime(s, 12); // winter
    expect(gatherPool(s).map(i => i.id)).toContain('snow_lily');
    s.location = 'woods';
    expect(gatherPool(s).map(i => i.id)).toContain('bloodmoss');
  });
  it('gather action yields ingredients and diminishes when repeated', () => {
    const s = alchemist();
    s.location = 'woods';
    const total = () => Object.values(alc(s).ingredients).reduce((a, b) => a + b, 0);
    const gains: number[] = [];
    for (let i = 0; i < 6; i++) { const b = total(); s.res.health.cur = 40; expect(doAction(s, 'alchemy_gather').ok).toBe(true); gains.push(total() - b); }
    expect(gains[0]).toBeGreaterThan(0);
    expect(gains[5]).toBe(0);
  });
});

describe('brewing', () => {
  it('brews a known recipe reliably, costs focus and time, gives XP', () => {
    const s = alchemist();
    applyEffects(s, [{ op: 'learnRecipe', recipe: 'r_healing' }]);
    give(s, { bloodmoss: 2 });
    const xp0 = track(s, TRACK)!.xp;
    expect(doAction(s, 'alchemy_brew', { recipe: 'r_healing', batches: 2 }).ok).toBe(true);
    expect(alc(s).ingredients.bloodmoss).toBeUndefined();
    expect(alc(s).potions.healing_draught).toBeGreaterThanOrEqual(1);
    expect(s.res.focus.cur).toBe(32);
    expect(s.clock.slot).toBe(2);
    expect(track(s, TRACK)!.xp).toBeGreaterThan(xp0);
    expect(actionView(s, 'alchemy_brew', { recipe: 'r_fire_bomb' }).why).toBe('You do not know this recipe');
  });
  it("brewing the Philosopher's Stone wins the run", () => {
    const s = alchemist();
    s.sys.progress = { alchemy: { system: 'alchemy', rank: 7, xp: 0, mult: 1, capBonus: 0, ready: false } };
    applyEffects(s, [{ op: 'learnRecipe', recipe: 'r_stone' }]);
    give(s, { star_iron: 3, phoenix_ash: 3 });
    for (let i = 0; i < 3 && !s.victory; i++) doAction(s, 'alchemy_brew', { recipe: 'r_stone' });
    expect(s.status).toBe('active'); // Phase 11: the win is secured, not the end of the life
    expect(s.victory?.path).toBe('philosophers_stone');
  });
});

describe('experimentation', () => {
  it('is deterministic for the same seed and mixture', () => {
    const outcome = (seed: number) => {
      const s = alchemist(seed);
      give(s, { ember_root: 1, thunder_salt: 1 });
      return [experiment(s, ['ember_root', 'thunder_salt'], newCtx()), s.res.health.cur, s.res.toxicity.cur, { ...alc(s).potions }];
    };
    for (const seed of [1, 7, 99]) expect(outcome(seed)).toEqual(outcome(seed));
  });
  it('can discover a recipe; discovery adds it and a product', () => {
    let found = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const s = alchemist(seed);
      give(s, { ember_root: 1, thunder_salt: 1 });
      const r = doAction(s, 'alchemy_experiment', { ingredients: ['ember_root', 'thunder_salt'] });
      expect(r.ok).toBe(true);
      if (alc(s).last!.outcome === 'discovered') {
        found++;
        expect(alc(s).recipes).toContain('r_fire_bomb');
        expect(alc(s).potions.fire_bomb).toBeGreaterThanOrEqual(1);
      }
      expect(Object.keys(alc(s).ingredients)).toEqual([]);
    }
    expect(found).toBeGreaterThan(0);
    expect(found).toBeLessThan(30);
  });
  it('failure branches: explosion, poison, unexpected', () => {
    const s = alchemist();
    const hp = s.res.health.cur;
    expect(mishap(s, { volatile: 4 }, newCtx(), 'explosion').kind).toBe('explosion');
    expect(s.res.health.cur).toBeLessThan(hp);
    const tox = s.res.toxicity.cur;
    mishap(s, { toxic: 3 }, newCtx(), 'poison');
    expect(s.res.toxicity.cur).toBeGreaterThan(tox);
    const u = mishap(s, {}, newCtx(), 'unexpected');
    expect(u.product).toBeDefined();
    expect(alc(s).potions[u.product!]).toBeGreaterThanOrEqual(1);
    expect(u.product).not.toBe('philosophers_stone');
    // weights follow the mixture
    const w = mishapWeights({ volatile: 5 });
    expect(w.explosion).toBeGreaterThan(w.poison);
    expect(mishapWeights({ toxic: 5 }).poison).toBeGreaterThan(mishapWeights({ toxic: 5 }).explosion);
  });
  it('a mixture that matches nothing is inert or a mishap; all outcomes occur over seeds', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const s = alchemist(seed);
      give(s, { nightshade: 2, thunder_salt: 1 });
      seen.add(experiment(s, ['nightshade', 'nightshade', 'thunder_salt'], newCtx()).outcome);
    }
    for (const o of ['inert', 'explosion', 'poison', 'unexpected']) expect(seen).toContain(o);
  });
  it('requires 2–4 held ingredients', () => {
    const s = alchemist();
    give(s, { moonpetal: 1 });
    expect(actionView(s, 'alchemy_experiment', { ingredients: ['moonpetal'] }).ok).toBe(false);
    expect(actionView(s, 'alchemy_experiment', { ingredients: ['moonpetal', 'moonpetal'] }).why).toBe('Missing ingredients');
  });
});

describe('toxicity', () => {
  it('drinking applies effects and toxicity; alchemists tolerate more', () => {
    const s = alchemist();
    s.res.health.cur = 10;
    applyEffects(s, [{ op: 'potion', id: 'healing_draught', qty: 1 }]);
    doAction(s, 'alchemy_drink', { potion: 'healing_draught' });
    expect(s.res.health.cur).toBe(25);
    expect(s.res.toxicity.cur).toBe(7); // 10 / 1.5
    const w = run();
    expect(tolerance(w)).toBe(1);
    applyEffects(w, [{ op: 'potion', id: 'healing_draught', qty: 1 }]);
    doAction(w, 'alchemy_drink', { potion: 'healing_draught' });
    expect(w.res.toxicity.cur).toBe(10);
  });
  it('toxicity 100 kills (death path)', () => {
    const s = run();
    s.res.toxicity.cur = 95;
    applyEffects(s, [{ op: 'potion', id: 'aurum_solvent', qty: 1 }]);
    doAction(s, 'alchemy_drink', { potion: 'aurum_solvent' });
    expect(s.status).toBe('ended');
    expect(s.result?.cause).toBe('toxicity');
  });
  it('high toxicity causes sickness and can leave permanent traits', () => {
    let sick = 0, traits = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const s = run({ seed });
      s.res.toxicity.cur = 85;
      s.res.health.cur = 50;
      for (let i = 0; i < 4; i++) { spendTime(s, 4); s.res.toxicity.cur = 85; s.res.health.cur = 50; }
      sick += alc(s).sickness > 0 ? 1 : 0;
      traits += alc(s).traits.length;
      for (const t of alc(s).traits) { expect(s.injuries).toContain(t); expect(s.flags[`alchemy:trait:${t}`]).toBe(true); }
    }
    expect(sick).toBeGreaterThan(20);
    expect(traits).toBeGreaterThan(0);
    // below the threshold: no sickness
    const s = run();
    addToxicity(s, 30, newCtx());
    expect(alc(s).sickness).toBe(0);
  });
});

describe('economy', () => {
  it('selling the same potion repeatedly has diminishing returns (saturation + repeat)', () => {
    const s = alchemist();
    applyEffects(s, [{ op: 'potion', id: 'healing_draught', qty: 10 }]);
    const gains: number[] = [];
    for (let i = 0; i < 5; i++) { const g = s.gold; doAction(s, 'alchemy_sell', { kind: 'potion', id: 'healing_draught' }); gains.push(s.gold - g); }
    for (let i = 1; i < 5; i++) expect(gains[i]).toBeLessThan(gains[i - 1]);
    expect(gains[0]).toBe(12); // 20 × 0.6 × wealth 1.0
    // saturation recovers by half each season
    const sat = alc(s).saturation['vale:healing_draught'];
    spendTime(s, 4);
    expect(alc(s).saturation['vale:healing_draught']).toBeCloseTo(sat / 2);
  });
  it('a batch sale saturates per unit', () => {
    const s = alchemist();
    expect(sellPrice(s, 'potion', 'healing_draught', 3)).toBeLessThan(sellPrice(s, 'potion', 'healing_draught'));
  });
  it('brew-for-profit loop is not positive after a few repeats', () => {
    const s = alchemist();
    applyEffects(s, [{ op: 'learnRecipe', recipe: 'r_healing' }]);
    s.gold = 500;
    const net: number[] = [];
    for (let i = 0; i < 6; i++) {
      const g = s.gold;
      doAction(s, 'alchemy_buy', { kind: 'ingredient', id: 'moonpetal', qty: 3 });
      doAction(s, 'alchemy_brew', { recipe: 'r_healing' });
      if (alc(s).potions.healing_draught) doAction(s, 'alchemy_sell', { kind: 'potion', id: 'healing_draught', qty: alc(s).potions.healing_draught });
      s.res.focus.cur = 40;
      net.push(s.gold - g);
    }
    expect(net.slice(4).every(n => n <= 0)).toBe(true);
  });
  it('buying needs a market and gold; prices exceed sale prices', () => {
    const s = alchemist();
    s.gold = 0;
    expect(actionView(s, 'alchemy_buy', { kind: 'ingredient', id: 'moonpetal' }).why).toBe('Not enough gold');
    s.gold = 100;
    expect(doAction(s, 'alchemy_buy', { kind: 'ingredient', id: 'moonpetal', qty: 2 }).ok).toBe(true);
    expect(s.gold).toBe(90);
    expect(actionView(s, 'alchemy_buy', { kind: 'potion', id: 'dreamsmoke' }).why).toBe('Not sold here');
    s.location = 'woods';
    expect(actionView(s, 'alchemy_buy', { kind: 'ingredient', id: 'moonpetal' }).why).toBe('No market here');
  });
  it('illegal potions pay more, raise Infamy, and can get you caught', () => {
    expect(sellPrice(alchemist(), 'potion', 'dreamsmoke')).toBeGreaterThan(40 * 0.6);
    let caught = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const s = alchemist(seed);
      applyEffects(s, [{ op: 'potion', id: 'dreamsmoke', qty: 3 }]);
      doAction(s, 'alchemy_sell', { kind: 'potion', id: 'dreamsmoke', qty: 3 });
      expect(s.meters.infamy).toBeGreaterThanOrEqual(3);
      if ((s.meters.infamy as number) >= 8) { caught++; expect(s.gold).toBe(0); }
    }
    expect(caught).toBeGreaterThan(0);
    expect(caught).toBeLessThan(40);
  });
});

describe('transmutation', () => {
  it('needs rank and reagent; legal is taxed, illegal risks capture; yield shrinks within a season', () => {
    const s = alchemist();
    s.gold = 100;
    applyEffects(s, [{ op: 'potion', id: 'aurum_solvent', qty: 3 }]);
    expect(actionView(s, 'alchemy_transmute').why).toBe('Requires Journeyman alchemy');
    track(s, TRACK)!.rank = 4;
    expect(doAction(s, 'alchemy_transmute').ok).toBe(true);
    expect(s.meters.infamy ?? 0).toBe(0);
    let caught = 0, earned = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const t = alchemist(seed);
      t.gold = 100; track(t, TRACK)!.rank = 4; t.flags['alchemy:transmute_banned:vale'] = true;
      applyEffects(t, [{ op: 'potion', id: 'aurum_solvent', qty: 1 }]);
      doAction(t, 'alchemy_transmute');
      if ((t.meters.infamy as number) >= 10) caught++; else earned += t.gold - 90;
    }
    expect(caught).toBeGreaterThan(0);
    expect(earned).toBeGreaterThan(0);
  });
});

describe('apothecary', () => {
  it('opens, charges upkeep, earns income, sells stock, and inspections punish contraband', () => {
    const s = alchemist();
    s.gold = 300;
    expect(doAction(s, 'alchemy_open_shop').ok).toBe(true);
    expect(s.gold).toBe(180);
    applyEffects(s, [{ op: 'potion', id: 'healing_draught', qty: 2 }]);
    doAction(s, 'alchemy_stock_shop', { potion: 'healing_draught', qty: 2 });
    spendTime(s, 4);
    const last = alc(s).apothecary!.last!;
    expect(last.upkeep).toBe(28);
    expect(last.sold).toBe(2);
    expect(last.income).toBeGreaterThan(20);
    // contraband: over many seasons an inspection eventually finds it
    let busted = false;
    for (let i = 0; i < 40 && !busted; i++) {
      if (!alc(s).apothecary) break;
      alc(s).apothecary!.stock.dreamsmoke = 10;
      const inf = (s.meters.infamy as number) ?? 0;
      spendTime(s, 4);
      if ((s.meters.infamy as number) - inf >= 6) busted = true;
      s.gold = 300; s.debt.amount = 0;
    }
    expect(busted).toBe(true);
    if (alc(s).apothecary) { doAction(s, 'alchemy_close_shop'); expect(alc(s).apothecary).toBeUndefined(); }
  });
});

describe('breakthrough', () => {
  it('needs rare ingredients and a great work, then rolls', () => {
    let ok = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const s = alchemist(seed);
      track(s, TRACK)!.rank = 2; track(s, TRACK)!.ready = true;
      expect(actionView(s, 'alchemy_breakthrough').ok).toBe(false);
      expect(breakthroughNeeds(s)).toMatchObject({ rank: 3, rareCount: 2 });
      give(s, { phoenix_ash: 2 });
      applyEffects(s, [{ op: 'potion', id: 'panacea', qty: 1 }]);
      expect(doAction(s, 'alchemy_breakthrough').ok).toBe(true);
      expect(alc(s).ingredients.phoenix_ash).toBeUndefined();
      expect(alc(s).potions.panacea).toBeUndefined();
      if (rank(s) === 3) ok++;
    }
    expect(ok).toBeGreaterThan(0);
  });
});

describe('providers', () => {
  it('check, capability and combat providers', () => {
    const s = alchemist();
    applyEffects(s, [{ op: 'potion', id: 'fire_bomb', qty: 5 }, { op: 'potion', id: 'beast_mash', qty: 1 }, { op: 'potion', id: 'healing_draught', qty: 1 }]);
    expect(capabilityOptions(s, { alchemyRank: 1 }).length).toBe(1);
    expect(capabilityOptions(s, { alchemyRank: 3 }).length).toBe(0);
    expect(capabilityOptions(s, { potion: 'fire_bomb' }).map(o => o.id)).toEqual(['potion:fire_bomb']);
    expect(capabilityOptions(s, { potion: 'tag:beast_feed' }).map(o => o.id)).toEqual(['potion:beast_mash']);
    expect(capabilityOptions(s, { potion: 'kind:healing' }).length).toBe(1);
    const prov = COMBAT.find(p => p.id === 'alchemy')!;
    const opts = prov.options!(s, { enemy: 'x', chosen: [] });
    const bomb = opts.find(o => o.id === 'potion:fire_bomb')!;
    expect(bomb).toMatchObject({ kind: 'attack', power: 12, element: 'fire', uses: 3 });
    expect(opts.find(o => o.id === 'potion:healing_draught')!.kind).toBe('heal');
    applyEffects(s, bomb.cost!);
    expect(alc(s).potions.fire_bomb).toBe(4);
    prov.onUse!(s, 'potion:healing_draught', ctx0());
    expect(s.res.toxicity.cur).toBeGreaterThan(0);
  });
});
