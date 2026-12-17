import { EXP_BOND_XP } from './bonding';
import { describe, it, expect, beforeEach } from 'vitest';
import { setup, run } from '../../core/__tests__/fixture';
import {
  registerContent, registerModProvider, applyEffects, newCtx, evalCond, doAction, actionView, endSeason,
  oddsView, sourceBonus, capabilityOptions, COMBAT, activeDecks, track, addMeter, getMeter, validateContent, type RunState,
} from '../../core';
import { install, combatBeasts } from './index';
import { st, slotCap, tamerTrack, checkCap, BOND_XP, type BeastInst } from './model';
import { attemptTame, tamePlan } from './taming';
import { deathAt } from './eggs';

const beast = (id: string, o: Record<string, unknown> = {}) => ({
  id, name: id[0].toUpperCase() + id.slice(1), desc: 'd', rarity: 'common', element: 'nature',
  stats: { hp: 20, atk: 5, def: 4, spd: 6 }, abilities: [], tame: { dc: 10 }, ...o,
});

function content() {
  registerContent('powerSystem', [{
    id: 'bond', name: 'Bond', desc: 'd', resource: { id: 'bond', name: 'Bond', color: '#3c9', regenPerSeason: 10, regenOnRest: 5 },
    scope: 'perBeast', ranks: ['R0', 'R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7'], xpBase: 50, rankCurve: [1, 1, 1, 1, 1, 1, 1], breakthroughAt: [],
    sources: [{ id: 'tame', name: 'Taming', xp: 20, seasonCap: 60 }, { id: 'train', name: 'Training', xp: 10, seasonCap: 25 }], crossTrainCap: 2,
  }]);
  registerContent('class', [{
    id: 'tamer', name: 'Beast Tamer', desc: 'd', powerSystem: 'bond', attrs: { charisma: 8, willpower: 7 }, resources: { health: 40, stamina: 40, sanity: 40, bond: 30 },
    beastSlots: 6, strengths: ['beasts'], weaknesses: ['frail'], winPath: 'primordial_bond',
  }]);
  registerContent('region', [
    { id: 'vale', name: 'Vale', desc: 'd', realm: 'surface', wealth: 3, eggPool: ['wolf_egg'], laws: { illegalBeasts: ['shadow'] } },
  ]);
  registerContent('beast', [
    beast('wolf', { abilities: [{ id: 'keen_nose', name: 'Nose', desc: 'd', combat: false, utility: 'scout' }, { id: 'bite', name: 'Bite', desc: 'd', combat: true }] }),
    beast('cat', { element: 'fire', stats: { hp: 15, atk: 7, def: 3, spd: 9 } }),
    beast('owl', { element: 'air', abilities: [{ id: 'wings', name: 'Wings', desc: 'd', combat: false, utility: 'fly' }] }),
    beast('stag', { rarity: 'rare', keystone: true, tame: { dc: 12, affinity: ['tamer'] } }),
    beast('shade', { element: 'shadow', rarity: 'uncommon' }),
    beast('drake', { rarity: 'epic', element: 'fire', tame: { dc: 14, items: ['dragon_bait'] } }),
    beast('pup', { evolutions: [
      { to: 'holy_hound', bond: 3, cond: { meter: { id: 'morality', min: 20 } } },
      { to: 'hellhound', bond: 3, cond: { meter: { id: 'morality', max: -20 } } },
      { to: 'hound', bond: 3 },
    ] }),
    beast('holy_hound', { element: 'light' }), beast('hellhound', { element: 'fire' }), beast('hound'),
    beast('titan', { rarity: 'primordial', tame: { dc: 20 } }),
  ]);
  registerContent('egg', [
    { id: 'wolf_egg', name: 'Wolf Egg', desc: 'd', rarity: 'common', value: 20, hatches: [{ beast: 'wolf', weight: 3 }, { beast: 'cat', weight: 1, cond: { flag: 'never' } }], incubation: { seasons: 2, needs: ['heat', 'song'] } },
    { id: 'pup_egg', name: 'Pup Egg', desc: 'd', rarity: 'common', value: 20, hatches: [{ beast: 'pup', weight: 1 }, { beast: 'wolf', weight: 1 }], incubation: { seasons: 1, needs: [] } },
  ]);
  registerContent('item', [
    { id: 'dragon_bait', name: 'Bait', desc: 'd', kind: 'trade', value: 5 },
    { id: 'kibble', name: 'Kibble', desc: 'd', kind: 'food', value: 2, tags: ['beast_food'] },
    { id: 'brazier', name: 'Brazier', desc: 'd', kind: 'tool', value: 10, tags: ['heat'] },
  ]);
}

beforeEach(() => { setup(); install(); content(); });
const give = (s: RunState, id: string, bond?: number) => applyEffects(s, [{ op: 'beast', id, bond } as never], newCtx());
const party = (s: RunState) => st(s).party.map(b => b.def);
/** Roadmap Phase 6: deeper bonds need shared experiences; give a beast plenty of every kind. */
const seasoned = (s: RunState) => { for (const b of st(s).party) b.exp = { combat: 20, habitat: 20, element: 20, trust: 20, ritual: 20, travel: 20 }; };

describe('party cap (§2.5)', () => {
  it('Tamer 6, others 1, keystone +1, hard cap 6', () => {
    const t = run({ class: 'tamer' });
    expect(slotCap(t)).toBe(6);
    const w = run();
    expect(slotCap(w)).toBe(1);
    give(w, 'stag');
    expect(slotCap(w)).toBe(2);          // keystone bonded → +1
    give(w, 'wolf');
    expect(party(w)).toEqual(['stag', 'wolf']);
    give(t, 'stag');
    expect(slotCap(t)).toBe(6);          // hard cap
    registerModProvider('agentA', () => [{ target: 'beastSlots', add: 10 }]);
    expect(slotCap(w)).toBe(6);
  });

  it('a full party makes new beasts wait: accept after releasing, refuse, or they leave at season end', () => {
    const s = run();
    give(s, 'wolf'); give(s, 'cat');
    expect(party(s)).toEqual(['wolf']);
    expect(st(s).waiting.map(b => b.def)).toEqual(['cat']);
    expect(doAction(s, 'beast_accept').ok).toBe(false);
    expect(doAction(s, 'release_beast', { beast: 'wolf' }).ok).toBe(true);
    expect(s.flags['released:wolf']).toBe(1);
    expect(doAction(s, 'beast_accept').ok).toBe(true);
    expect(party(s)).toEqual(['cat']);
    give(s, 'owl');
    expect(doAction(s, 'beast_refuse').ok).toBe(true);
    give(s, 'owl');
    endSeason(s);
    expect(st(s).waiting).toEqual([]);
  });

  it('losing a keystone forces the excess to flee at season end (unless released first)', () => {
    const s = run();
    s.gold = 500;
    give(s, 'stag'); give(s, 'wolf');
    doAction(s, 'release_beast', { beast: 'stag' });
    expect(party(s)).toEqual(['wolf']);   // releasing the keystone itself keeps you within the cap
    expect(s.flags.beasts_over_cap).toBeUndefined();
    const s2 = run(); s2.gold = 500;
    give(s2, 'stag'); give(s2, 'wolf');
    s2.hero.beastSlots = 0;               // e.g. a curse: cap drops below the party
    checkCap(s2);
    const bs = st(s2);
    expect(bs.overCap).toBe(s2.clock.turn);
    endSeason(s2);
    expect(party(s2)).toEqual(['stag']);  // lowest-loyalty non-keystone fled
    expect(bs.party.length).toBeLessThanOrEqual(slotCap(s2));
    expect(Object.values(bs.lost).some(l => l.how === 'fled')).toBe(true);
  });
});

describe('ops and conditions', () => {
  it('beast / beastCount conditions', () => {
    const s = run({ class: 'tamer' });
    give(s, 'wolf'); give(s, 'stag');
    expect(evalCond(s, { beast: { id: 'wolf' } })).toBe(true);
    expect(evalCond(s, { beast: { element: 'fire' } })).toBe(false);
    expect(evalCond(s, { beast: { rarity: 'rare' } })).toBe(true);
    expect(evalCond(s, { beast: { rarity: 'epic' } })).toBe(false);
    expect(evalCond(s, { beast: { ability: 'scout' } })).toBe(true);
    expect(evalCond(s, { beastCount: { min: 2, max: 2 } })).toBe(true);
    expect(evalCond(s, { beastCount: { min: 3 } })).toBe(false);
  });
  it('egg "*" rolls from the region pool; content validation accepts all ops', () => {
    const s = run();
    applyEffects(s, [{ op: 'egg', id: '*' } as never]);
    expect(st(s).eggs.map(e => e.def)).toEqual(['wolf_egg']);
    registerContent('event', [{ id: 'ev_b', title: 't', text: 't', decks: ['any'], kind: 'beast', cond: { beast: { element: 'fire' }, beastCount: { min: 1 } }, choices: [{ text: 'x', outcomes: [{ text: 'y', effects: [
      { op: 'beast', id: 'wolf', bond: 2 }, { op: 'egg', id: '*' }, { op: 'tame', beast: 'cat', dcMod: -2 }, { op: 'beastBond', amount: 5, beast: '*' }] }] }] }]);
    expect(validateContent().filter(i => i.id === 'ev_b')).toEqual([]);
    registerContent('event', [{ id: 'ev_bad', title: 't', text: 't', decks: ['any'], kind: 'beast', choices: [{ text: 'x', outcomes: [{ text: 'y', effects: [{ op: 'beast', bond: 9 }] }] }] }]);
    expect(validateContent().some(i => i.id === 'ev_bad')).toBe(true);
  });
  it('beastBond raises bond with per-season caps; evolution branches by Morality', () => {
    const good = run(); addMeter(good, 'morality', 50); give(good, 'pup');
    const evil = run(); addMeter(evil, 'morality', -50); give(evil, 'pup');
    const plain = run(); give(plain, 'pup');
    for (const s of [good, evil, plain]) {
      seasoned(s);
      for (let i = 0; i < 6; i++) { s.gold = 100; applyEffects(s, [{ op: 'beastBond', amount: 40 } as never]); endSeason(s); }
    }
    expect(party(good)).toEqual(['holy_hound']);
    expect(party(evil)).toEqual(['hellhound']);
    expect(party(plain)).toEqual(['hound']);
    expect(evalCond(good, { beast: { id: 'pup' } })).toBe(true); // history counts
    const s = run(); give(s, 'wolf');
    applyEffects(s, [{ op: 'beastBond', amount: 100 } as never]);
    expect(st(s).party[0].bond).toBe(2);   // event source capped at 40/season
    expect(st(s).party[0].bondXp).toBe(40 - BOND_XP[1]);
  });
  it('non-Tamers top out at Bond 3 (plus half Tamer rank)', () => {
    const s = run(); give(s, 'wolf'); seasoned(s);
    for (let i = 0; i < 8; i++) { applyEffects(s, [{ op: 'beastBond', amount: 40 } as never]); endSeason(s); s.gold = 100; }
    expect(st(s).party[0].bond).toBe(3);
    const t = run({ class: 'tamer' }); give(t, 'wolf'); seasoned(t);
    for (let i = 0; i < 8; i++) { applyEffects(t, [{ op: 'beastBond', amount: 40 } as never]); endSeason(t); t.gold = 100; }
    expect(st(t).party[0].bond).toBe(5);
  });
});

describe('taming', () => {
  it('needs an affinity or item; consumes bait; Tamers see exact odds', () => {
    const w = run();
    expect(tamePlan(w, 'drake').ok).toBe(false);
    expect(tamePlan(w, 'stag').ok).toBe(false);
    applyEffects(w, [{ op: 'item', id: 'dragon_bait' }]);
    const plan = tamePlan(w, 'drake');
    expect(plan.ok).toBe(true);
    expect(plan.dc).toBe(14 + 6);
    expect(oddsView(w, plan.check).mode).toBe('band');
    const t = run({ class: 'tamer' });
    const tp = tamePlan(t, 'stag');
    expect(tp.ok).toBe(true);
    expect(tp.parts.affinity).toBe(-2);
    expect(tp.parts.calm).toBe(-2);            // Tamers spend Bond pool to calm
    expect(oddsView(t, tp.check).mode).toBe('exact');
    expect(oddsView(t, tamePlan(t, 'wolf').check).pSuccess).toBeGreaterThan(oddsView(w, tamePlan(w, 'wolf').check).pSuccess); // better odds
    const ctx = newCtx();
    attemptTame(w, 'drake', -40, ctx);
    expect(w.inventory.find(i => i.id === 'dragon_bait')).toBeUndefined();
    expect(party(w)).toEqual(['drake']);
  });
  it('failure injures you or angers the beast (harder next time)', () => {
    let angered = 0, hurt = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const s = run({ seed });
      const hp = s.res.health.cur;
      const tier = attemptTame(s, 'wolf', 60, newCtx());
      if (tier !== 'fail') continue;
      if (st(s).angered.wolf !== undefined) { angered++; expect(tamePlan(s, 'wolf').parts.angered).toBe(4); }
      else { hurt++; expect(s.res.health.cur).toBeLessThan(hp); }
    }
    expect(angered).toBeGreaterThan(0); expect(hurt).toBeGreaterThan(0);
  });
  it('a released beast remembers you (lower DC, old bond, released flag, beast_memory deck)', () => {
    const s = run({ class: 'tamer' });
    give(s, 'wolf', 3);
    doAction(s, 'release_beast', { beast: 'wolf' });
    expect(s.flags['released:wolf']).toBe(3);
    expect(activeDecks(s).has('beast_memory')).toBe(true);
    expect(tamePlan(s, 'wolf').parts.memory).toBe(-6);
    attemptTame(s, 'wolf', -40, newCtx());
    expect(st(s).party[0].bond).toBe(3);
    expect(s.flags['released:wolf']).toBeUndefined();
  });
  it('tame action needs an encounter flag and consumes it', () => {
    const s = run({ class: 'tamer' });
    expect(actionView(s, 'tame_beast').why).toBe('hidden');
    s.flags['encounter:wolf'] = true;
    expect(doAction(s, 'tame_beast').ok).toBe(true);
    if (st(s).trust.wolf === undefined) expect(s.flags['encounter:wolf']).toBeUndefined();
    s.flags['encounter:cat'] = true;
    endSeason(s);
    expect(s.flags['encounter:cat']).toBeUndefined();
  });
  it('taming a Primordial beast wins the run when the win path exists', () => {
    registerContent('winPath', [{ id: 'primordial_bond', name: 'Primordial', desc: 'd', legacy: 100 }]);
    const s = run({ class: 'tamer' });
    s.flags['encounter:titan'] = true;
    const plan = tamePlan(s, 'titan');
    expect(plan.dc).toBe(20 + 15 - 2);
    attemptTame(s, 'titan', -60, newCtx());
    doAction(s, 'rest');
    expect(s.status).toBe('active'); // Phase 11: the win is secured, not the end of the life
    expect(s.victory?.path).toBe('primordial_bond');
  });
});

describe('eggs', () => {
  it('hatches when needs are met; incubate action provides heat (item) and song', () => {
    const s = run();
    applyEffects(s, [{ op: 'egg', id: 'wolf_egg' } as never, { op: 'item', id: 'brazier' }]);
    for (let i = 0; i < 2; i++) { expect(doAction(s, 'incubate_eggs').ok).toBe(true); endSeason(s); }
    expect(st(s).eggs).toEqual([]);
    expect(party(s)).toEqual(['wolf']);
    expect(st(s).party[0].loyalty).toBeGreaterThanOrEqual(80);
    expect(st(s).party[0].traits).not.toContain('stunted');
  });
  it('neglect: a neglected egg goes cold and never hatches', () => {
    const s = run();
    applyEffects(s, [{ op: 'egg', id: 'wolf_egg' } as never]);
    expect(deathAt({ incubation: { seasons: 2, needs: ['heat', 'song'] } } as never)).toBe(3);
    endSeason(s); endSeason(s);
    expect(st(s).eggs).toEqual([]);
    expect(party(s)).toEqual([]);
    expect(s.stats.eggsLost).toBe(1);
  });
  it('partial neglect can produce a wrong (stunted) hatch', () => {
    let stunted = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const s = run({ seed });
      applyEffects(s, [{ op: 'egg', id: 'wolf_egg' } as never]);
      doAction(s, 'incubate_eggs'); endSeason(s);       // song only (no heat): neglect 1, still progresses
      s.flags['incubate:heat'] = true;                  // an event warms it
      doAction(s, 'incubate_eggs'); endSeason(s);
      const b = st(s).party[0] ?? st(s).waiting[0];
      if (b?.traits.includes('stunted')) stunted++;
    }
    expect(stunted).toBeGreaterThan(0);
  });
  it('breeding needs Tamer rank 4 and two Bond 3 beasts; the egg inherits', () => {
    const s = run({ class: 'tamer' });
    s.gold = 200;
    give(s, 'pup', 3); give(s, 'wolf', 3);
    // pup at bond 3 evolves into hound; base form is still pup
    expect(actionView(s, 'breed_beasts').why).toBe('Requires Tamer rank 4');
    track(s, 'tamer')!.rank = 4;
    expect(doAction(s, 'breed_beasts').ok).toBe(true);
    const egg = st(s).eggs[0];
    expect(egg.def).toBe('pup_egg');
    expect(egg.parents).toEqual(['pup', 'wolf']);
    expect(doAction(s, 'breed_beasts').ok).toBe(false); // cooldown
    endSeason(s);
    expect(st(s).party.length).toBe(3);
  });
});

describe('upkeep', () => {
  // Replaces the old feeding tests (roadmap Phase 6, owner decision: no beast needs food).
  it('no beast ever needs food: a penniless keeper keeps every beast, loyal and unharmed', () => {
    const s = run();
    give(s, 'wolf');
    const loyal = st(s).party[0].loyalty;
    s.gold = 0;
    for (let i = 0; i < 8; i++) endSeason(s);
    expect(st(s).party.length).toBe(1);
    expect(st(s).party[0].loyalty).toBeGreaterThanOrEqual(loyal);
    expect(s.gold).toBe(0);
  });
  it('there is no feeding action', () => {
    const s = run();
    give(s, 'wolf');
    expect(doAction(s, 'feed_beasts').ok).toBe(false);
  });
  it('illegal beasts draw Infamy and fines or confiscation', () => {
    const s = run();
    give(s, 'shade');
    expect(activeDecks(s).has('beast_illegal')).toBe(true);
    for (let i = 0; i < 8 && st(s).party.length; i++) { s.gold = 0; s.res.health.cur = 30; endSeason(s); st(s).party.forEach(b => (b.loyalty = 100)); }
    expect(getMeter(s, 'infamy')).toBeGreaterThan(0);
    expect(st(s).lost.shade?.how).toBe('confiscated');
  });
});

describe('providers', () => {
  it('beastAbility check/capability and beast-sense odds at Tamer rank 3', () => {
    const s = run();
    expect(sourceBonus(s, { beastAbility: 'scout' })).toBeNull();
    give(s, 'wolf', 2);
    expect(sourceBonus(s, { beastAbility: 'scout' })).toBe(3);
    expect(capabilityOptions(s, { beastAbility: 'scout' })[0].system).toBe('beasts');
    const check = { dc: 14, using: [{ beastAbility: 'scout' }] };
    expect(oddsView(s, check).mode).toBe('band');
    tamerTrack(s)!.rank = 3;
    expect(oddsView(s, check).mode).toBe('exact');
    expect(oddsView(s, { dc: 14, using: [{ attr: 'might' as const }] }).mode).toBe('band');
  });
  it('combat allies scale with bond; downed beasts are hurt; wins give bond', () => {
    const s = run({ class: 'tamer' });
    give(s, 'wolf', 1); give(s, 'cat', 5);
    const p = COMBAT.find(c => c.id === 'beasts')!;
    const allies = p.allies!(s, { enemy: 'x', chosen: [] });
    const wolf = allies.find(a => a.name === 'Wolf')!, cat = allies.find(a => a.name === 'Cat')!;
    expect(wolf.stats.hp).toBe(16);   // 20 × 0.8
    expect(cat.stats.atk).toBe(11);   // 7 × 1.6
    const wolfI = st(s).party.find(b => b.def === 'wolf')!;
    p.after!(s, { won: true, fled: false, rounds: 3, enemy: 'x', usedOptions: [], alliesDown: [`beast:${wolfI.uid}`], damageTaken: 3 }, newCtx());
    expect(wolfI.injured).toBe(2);
    expect(combatBeasts(s).map(b => b.def)).toEqual(['cat']);
  });
  it('scouting gives +2 on checks here this season; fly travel', () => {
    const s = run();
    give(s, 'wolf');
    const before = oddsView(s, { dc: 14, using: [{ attr: 'might' }] }).bonus;
    expect(doAction(s, 'scout_with_beast').ok).toBe(true);
    expect(oddsView(s, { dc: 14, using: [{ attr: 'might' }] }).bonus).toBe(before + 2);
    const o = run({ seed: 3 });
    expect(actionView(o, 'fly_travel').why).toBe('hidden');
    give(o, 'owl', 2);
    expect(o.location).toBe('town');
    expect(doAction(o, 'fly_travel', { to: 'woods' }).ok).toBe(true);
    expect(o.location).toBe('woods');
  });
});

describe('anti-grind & determinism', () => {
  it('training a beast repeatedly hits the season cap and diminishing returns', () => {
    const s = run({ class: 'tamer' });
    give(s, 'wolf');
    const b = st(s).party[0] as BeastInst;
    const gains: number[] = [];
    for (let i = 0; i < 5; i++) {
      s.res.stamina.cur = 40;
      const xp = () => BOND_XP.slice(0, b.bond).reduce((a, x) => a + x, 0) + b.bondXp;
      const before = xp();
      doAction(s, 'train_beast');
      gains.push(xp() - before);
    }
    expect(gains[1]).toBeLessThan(gains[0]);
    // per-season cap on generic training (20), plus at most one trust experience a season (roadmap Phase 6)
    expect(gains.slice(0, 4).reduce((a, x) => a + x, 0)).toBeLessThanOrEqual(20 + Math.ceil(EXP_BOND_XP.trust * 1.5 * 1.25 * 1.2));
    expect(gains[3]).toBe(0);
    expect(gains[4]).toBeLessThanOrEqual(1);   // new season, but the 5th repeat is at 10%
  });
  it('same seed and actions give identical state', () => {
    const play = () => {
      const s = run({ class: 'tamer', seed: 99 });
      s.gold = 100;
      give(s, 'wolf'); applyEffects(s, [{ op: 'egg', id: '*' } as never]);
      for (let i = 0; i < 6; i++) { s.flags['encounter:cat'] = true; doAction(s, 'tame_beast'); doAction(s, 'incubate_eggs'); doAction(s, 'train_beast'); endSeason(s); }
      return JSON.stringify(s.sys.beasts) + s.rng;
    };
    expect(play()).toBe(play());
  });
});
