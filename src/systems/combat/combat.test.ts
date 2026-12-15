import { describe, expect, it } from 'vitest';
import { setup, run } from '../../core/__tests__/fixture';
import { registerContent, validateContent } from '../../core/db';
import { registerCombatProvider, type CombatProvider } from '../../core/combat';
import { registerEffect, registerOddsRevealer } from '../../core/registry';
import { applyEffects, newCtx } from '../../core/effects';
import { doAction } from '../../core/actions';
import { spendTime } from '../../core/clock';
import type { RunState } from '../../core/state';
import injuries from '../../data/combat/injuries.content';
import { install, prepareCombat, setPlan, csys, heroLevel, heroStats, rollInjury, assassinationEffect, autoPlan, gatherOptions } from './index';
import { enemyStatsForLevel, TIER_LEVELS } from './balance';
import { simulate, fighter } from './engine';

function world() {
  setup();
  install();
  registerContent('injury', injuries.items, 'injuries');
  registerContent('enemy', [
    { id: 'rat', name: 'Rat', desc: 'd', level: 1, stats: { hp: 10, atk: 3, def: 1, spd: 3 } },
    { id: 'bandit', name: 'Bandit', desc: 'd', level: 2, stats: enemyStatsForLevel(2) },
    { id: 'ogre', name: 'Ogre', desc: 'd', level: 12, stats: enemyStatsForLevel(12), named: true, loot: 'ogre_loot' },
    { id: 'imp', name: 'Fire Imp', desc: 'd', level: 3, element: 'fire', weak: ['ice'], resist: ['fire'], evil: true, stats: enemyStatsForLevel(3) },
    { id: 'assassin', name: 'Assassin', desc: 'd', level: 10, stats: enemyStatsForLevel(10) },
  ]);
}
const fight = (s: RunState, enemy: string, extra: Record<string, unknown> = {}) => {
  const ctx = newCtx();
  applyEffects(s, [{ op: 'combat', enemy, ...extra } as never], ctx);
  return { last: csys(s).last!, ctx };
};
const swordsman = (seed = 42) => run({ class: 'swordsman', seed });

describe('combat op', () => {
  it('validates content using the op and its args', () => {
    world();
    registerContent('event', [{ id: 'e1', title: 't', text: 't', decks: ['x'], kind: 'combat', choices: [{ text: 'go', outcomes: [{ text: 'x', effects: [{ op: 'combat', enemy: 'rat', bogus: 1 }] }] }] }]);
    const issues = validateContent();
    expect(issues.some(i => i.message.includes('bad args for "combat"'))).toBe(true);
    expect(issues.filter(i => i.type === 'injury')).toEqual([]);
  });

  it('is deterministic per seed', () => {
    world();
    const a = swordsman(7), b = swordsman(7);
    const ra = fight(a, 'bandit').last, rb = fight(b, 'bandit').last;
    expect(ra.log).toEqual(rb.log);
    expect(a.res.health.cur).toBe(b.res.health.cur);
    expect(a.rng).toBe(b.rng);
    const c = swordsman(8);
    expect(fight(c, 'bandit').last.log).not.toEqual(ra.log);
  });

  it('wins easy fights, persists damage, drains stamina, records stats and flags', () => {
    world();
    const s = swordsman();
    const hp = s.res.health.cur, st = s.res.stamina.cur, gold = s.gold;
    const { last } = fight(s, 'bandit', { onWin: [{ op: 'gold', amount: 7 }] });
    expect(last.won).toBe(true);
    expect(s.gold).toBe(gold + 7);
    expect(s.res.health.cur).toBe(hp - last.damageTaken);
    expect(s.res.stamina.cur).toBeLessThan(st);
    expect(s.stats.fights).toBe(1);
    expect(s.stats.combat_wins).toBe(1);
    expect(s.flags['combat:last']).toBe('won');
    expect(last.log.length).toBeGreaterThan(2);
  });

  it('named enemies give Fame and loot through the loot op', () => {
    world();
    const looted: string[] = [];
    registerEffect('loot', (_s, e) => { looted.push(e.table); }, { override: true });
    registerCombatProvider({ id: 'god', stats: () => ({ atk: 200, def: 100, hp: 500 }) });
    const s = swordsman();
    const fame = (s.meters.fame as number) ?? 0;
    const { last } = fight(s, 'ogre');
    expect(last.won).toBe(true);
    expect(looted).toEqual(['ogre_loot']);
    expect(s.meters.fame as number).toBeGreaterThan(fame);
    expect(s.stats.named_kills).toBe(1);
  });

  it('evil enemies drain sanity; dark options add corruption', () => {
    world();
    registerCombatProvider({ id: 'dark', options: () => [{ id: 'dark:bolt', name: 'Dark Bolt', system: 'dark', kind: 'attack', power: 5, tags: ['dark'], uses: 2 }] });
    const s = swordsman();
    const san = s.res.sanity.cur;
    fight(s, 'imp');
    expect(s.res.sanity.cur).toBeLessThan(san);
    expect(s.res.corruption.cur).toBeGreaterThan(0);
  });
});

describe('providers', () => {
  it('uses provider stats, options (paying costs, calling onUse), allies and after hooks', () => {
    world();
    const used: string[] = []; const after: unknown[] = [];
    const p: CombatProvider = {
      id: 'magic',
      stats: () => ({ atk: 5 }),
      options: () => [{ id: 'spell:frost', name: 'Frost Lance', system: 'magic', kind: 'attack', element: 'ice', power: 10, uses: 3, cost: [{ op: 'res', id: 'mana', amount: -5 }] }],
      allies: () => [{ id: 'beast:wolf', name: 'Wolf', kind: 'beast', system: 'beasts', stats: { hp: 30, atk: 8, def: 2, spd: 9 }, abilities: [] }],
      onUse: (_s, id) => { used.push(id); },
      after: (_s, r) => { after.push(r); },
    };
    registerCombatProvider(p);
    const s = swordsman();
    s.res.mana = { cur: 50, max: 50 };
    const base = heroStats(s).atk;
    expect(base).toBeGreaterThan(0);
    const { last } = fight(s, 'imp');
    expect(used.length).toBeGreaterThan(0);
    expect(s.res.mana.cur).toBe(50 - 5 * used.length);
    expect(last.usedOptions).toContain('spell:frost');
    expect(last.log.some(l => l.includes('(weak!)'))).toBe(true);
    expect(last.log.some(l => l.startsWith('Wolf'))).toBe(true);
    expect(after).toHaveLength(1);
  });

  it('cannot use options it cannot afford', () => {
    world();
    registerCombatProvider({ id: 'm', options: () => [{ id: 'x', name: 'X', system: 'm', kind: 'attack', power: 10, cost: [{ op: 'res', id: 'mana', amount: -500 }] }] });
    const s = swordsman();
    s.res.mana = { cur: 5, max: 50 };
    const v = prepareCombat(s, 'bandit');
    expect(v.options[0].available).toBe(false);
    expect(fight(s, 'bandit').last.usedOptions).toEqual([]);
  });

  it('injury modifiers weaken or block options', () => {
    world();
    registerCombatProvider({ id: 'c', options: () => [
      { id: 'bow', name: 'Bow', system: 'c', kind: 'attack', power: 10, tags: ['ranged'] },
      { id: 'breath', name: 'Breath', system: 'c', kind: 'buff', power: 10, tags: ['breath'] },
    ] });
    const s = swordsman();
    s.injuries.push('lost_eye', 'ruined_lungs');
    const opts = gatherOptions(s, { enemy: 'rat', chosen: [] });
    expect(opts.find(o => o.id === 'bow')!.eff).toBe(6);
    expect(opts.find(o => o.id === 'breath')!.available).toBe(false);
  });
});

describe('plans', () => {
  const kit = () => registerCombatProvider({ id: 'kit', options: () => [
    { id: 'a1', name: 'Slash', system: 'kit', kind: 'attack', power: 6 },
    { id: 'h1', name: 'Salve', system: 'kit', kind: 'heal', power: 20 },
    { id: 'b1', name: 'Roar', system: 'kit', kind: 'buff', power: 6 },
    { id: 'c1', name: 'Net', system: 'kit', kind: 'control', power: 10 },
    { id: 'f1', name: 'Smoke', system: 'kit', kind: 'flee', power: 20 },
  ] });

  it('auto plan picks sensible options up to the limit and never flee', () => {
    world(); kit();
    const s = swordsman();
    const v = prepareCombat(s, 'bandit');
    expect(v.maxPicks).toBe(2);
    expect(v.autoPlan).toEqual(['h1', 'a1']);
    expect(autoPlan(v.options, v.enemy, 4)).toEqual(['h1', 'a1', 'c1', 'b1']);
    expect(['certain', 'likely', 'even', 'risky', 'long shot']).toContain(v.estimate.text);
  });

  it('prepareCombat is pure', () => {
    world(); kit();
    const s = swordsman();
    const before = JSON.stringify({ ...s, sys: {} });
    prepareCombat(s, 'ogre');
    expect(JSON.stringify({ ...s, sys: {} })).toBe(before);
  });

  it('a stored plan is used once; limits and stale plans are enforced', () => {
    world(); kit();
    const s = swordsman();
    expect(setPlan(s, 'bandit', ['a1', 'b1', 'c1']).ok).toBe(false);
    expect(setPlan(s, 'bandit', ['nope']).ok).toBe(false);
    expect(setPlan(s, 'bandit', ['b1']).ok).toBe(true);
    const { last } = fight(s, 'bandit');
    expect(last.usedOptions).toEqual(['b1']);
    expect(last.log).toContain('You fight as you planned.');
    expect(csys(s).plan).toBeUndefined();
    // stale (other season) → auto plan
    setPlan(s, 'bandit', ['b1']);
    spendTime(s, 4);
    const r2 = fight(s, 'bandit').last;
    expect(r2.log).not.toContain('You fight as you planned.');
    // mismatched enemy → auto plan
    setPlan(s, 'rat', ['b1']);
    expect(fight(s, 'bandit').last.usedOptions).not.toEqual(['b1']);
  });

  it('exact odds when a revealer grants them', () => {
    world();
    registerOddsRevealer((_s, c) => (c.label === 'combat' ? 'exact' : null));
    const v = prepareCombat(swordsman(), 'bandit');
    expect(v.estimate.exact).toBe(true);
    expect(v.estimate.text).toMatch(/%$/);
  });
});

describe('loss, death, injuries', () => {
  it('deadly loss kills: the run ends in death', () => {
    world();
    const s = run({ class: 'wizard' });
    const { last } = fight(s, 'ogre', { deadly: true, onLose: [{ op: 'flag', id: 'lost_ogre' }] });
    expect(last.won).toBe(false);
    expect(last.died).toBe(true);
    expect(s.status).toBe('ended');
    expect(s.result?.cause).toBe('death');
    expect(s.result?.text).toContain('Ogre');
  });

  it('a death ward saves you once', () => {
    world();
    const s = run({ class: 'wizard' });
    s.flags.death_ward = true;
    const { last } = fight(s, 'ogre', { deadly: true });
    expect(s.status).toBe('active');
    expect(last.died).toBe(false);
    expect(s.res.health.cur).toBeGreaterThan(0);
    expect(s.flags.death_ward).toBeUndefined();
  });

  it('non-deadly loss leaves you alive at low health, runs onLose, often injured', () => {
    world();
    let injured = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const s = run({ class: 'wizard', seed });
      const { last } = fight(s, 'ogre', { onLose: [{ op: 'flag', id: 'beaten' }] });
      expect(s.status).toBe('active');
      expect(s.res.health.cur).toBeGreaterThan(0);
      if (!last.fled) { expect(s.flags.beaten).toBe(true); expect(s.stats.combat_losses).toBe(1); }
      if (s.injuries.length) { injured++; expect(last.injury).toBe(s.injuries[0]); }
    }
    expect(injured).toBeGreaterThan(3);
  });

  it('injuries are themed, persist, and can be treated or mend', () => {
    world();
    const s = swordsman();
    const hits: Record<string, number> = {};
    const fire = { id: 'imp', name: 'x', desc: 'x', level: 3, element: 'fire', weak: [], resist: [], named: false, evil: false, stats: { hp: 1, atk: 1, def: 1, spd: 1 } } as const;
    for (let i = 0; i < 200; i++) { const id = rollInjury(s, fire as never)!; hits[id] = (hits[id] ?? 0) + 1; }
    expect(hits.burn_scars).toBeGreaterThan(30);

    applyEffects(s, [{ op: 'injury', id: 'shattered_hand' }]);
    const save = JSON.parse(JSON.stringify(s)) as RunState;
    expect(save.injuries).toContain('shattered_hand');
    // cure needs temple + 120 gold; the fixture town has temple:sun
    expect(doAction(s, 'treat_injury', { injury: 'shattered_hand' }).ok).toBe(false);
    s.gold = 200;
    expect(doAction(s, 'treat_injury', { injury: 'shattered_hand' }).ok).toBe(true);
    expect(s.injuries).not.toContain('shattered_hand');
    expect(s.gold).toBe(80);
    // no-cure injury
    s.injuries.push('lost_fingers');
    expect(doAction(s, 'treat_injury', { injury: 'lost_fingers' }).ok).toBe(false);
    // non-permanent injuries mend over seasons
    s.injuries.push('broken_leg');
    for (let i = 0; i < 40 && s.injuries.includes('broken_leg'); i++) spendTime(s, 4);
    expect(s.injuries).not.toContain('broken_leg');
    expect(s.injuries).toContain('lost_fingers');
  });
});

describe('allies and fleeing', () => {
  it('allies can be downed', () => {
    world();
    registerCombatProvider({ id: 'pets', allies: () => [{ id: 'beast:mouse', name: 'Mouse', kind: 'beast', system: 'beasts', stats: { hp: 1, atk: 1, def: 0, spd: 1 }, abilities: ['guard'] }] });
    let downed = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const s = swordsman(seed);
      if (fight(s, 'bandit').last.alliesDown.includes('beast:mouse')) downed++;
    }
    expect(downed).toBeGreaterThan(5);
  });

  it('flee options and auto-flee let you escape non-deadly fights', () => {
    world();
    registerContent('enemy', [{ id: 'brute', name: 'Brute', desc: 'd', level: 5, stats: { hp: 300, atk: 8, def: 10, spd: 4 } }]);
    let fled = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const s = run({ class: 'wizard', seed });
      const { last } = fight(s, 'brute', { onLose: [{ op: 'flag', id: 'beaten' }] });
      if (last.fled) { fled++; expect(s.flags['combat:last']).toBe('fled'); expect(s.flags.beaten).toBeUndefined(); }
    }
    expect(fled).toBeGreaterThan(0);
  });

  it('no auto-flee in deadly fights; plan can disable auto-flee', () => {
    world();
    for (let seed = 1; seed <= 10; seed++) {
      const s = run({ class: 'wizard', seed });
      s.flags.death_ward = true;
      expect(fight(s, 'ogre', { deadly: true }).last.fled).toBe(false);
    }
    const s = run({ class: 'wizard' });
    setPlan(s, 'ogre', [], { autoFlee: false });
    expect(fight(s, 'ogre').last.fled).toBe(false);
  });

  it('engine: flee option escapes', () => {
    const hero = { ...fighter({ id: 'h', name: 'H', side: 'hero', hp: 10, atk: 1, def: 0, spd: 50 }), maxHp: 100, crit: 0 };
    const enemy = { ...fighter({ id: 'e', name: 'E', side: 'enemy', hp: 999, atk: 1, def: 99, spd: 1 }), level: 1, weak: [], resist: [] };
    const out = simulate({ rng: 3 }, { hero, enemy, allies: [], deadly: false, autoFlee: false, takenMult: () => 1,
      options: [{ id: 'f', name: 'Smoke', system: 'x', kind: 'flee', power: 50, eff: 50, left: 3 }] }, { tryUse: () => true });
    expect(out.fled).toBe(true);
  });
});

describe('assassination', () => {
  it('a present Sworn Ally intervenes', () => {
    world();
    const s = swordsman();
    s.npcs.ally = { id: 'ally', name: 'Brannoc', race: 'human', role: 'guard', location: s.location, morality: 0, honor: 0, skills: { martial: 8 }, values: [], personality: [], likes: [], alive: true, generated: false, seed: 1 };
    s.relations.ally = { value: 90, loyalty: 0, lastTurn: 0, tags: [] };
    applyEffects(s, [assassinationEffect('assassin')], newCtx());
    const last = csys(s).last!;
    expect(last.context).toBe('assassination');
    expect(last.swornAlly).toBe('ally');
    expect(last.log.some(l => l.includes('Brannoc'))).toBe(true);
  });

  it('assassin contracts strike from the season hook', () => {
    world();
    const s = swordsman();
    s.flags.assassin_contract = 'rat';
    for (let i = 0; i < 30 && s.flags.assassin_contract; i++) spendTime(s, 4);
    expect(s.flags.assassin_contract).toBeUndefined();
    expect(csys(s).last?.context).toBe('assassination');
  });
});

describe('balance', () => {
  it('level-appropriate fights are usually won; two tiers above usually lost', () => {
    world();
    const s0 = swordsman();
    const L = Math.max(1, heroLevel(s0));
    registerContent('enemy', [
      { id: 'peer', name: 'Peer', desc: 'd', level: L, stats: enemyStatsForLevel(L) },
      { id: 'above', name: 'Above', desc: 'd', level: L + 2 * TIER_LEVELS, stats: enemyStatsForLevel(L + 2 * TIER_LEVELS) },
    ]);
    let peerWins = 0, aboveWins = 0, cost = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const a = swordsman(seed);
      const r = fight(a, 'peer').last; if (r.won) { peerWins++; cost += r.damageTaken; }
      const b = swordsman(seed);
      if (fight(b, 'above').last.won) aboveWins++;
    }
    expect(peerWins / 40).toBeGreaterThan(0.6);
    expect(cost / Math.max(1, peerWins)).toBeGreaterThan(5);
    expect(aboveWins / 40).toBeLessThan(0.3);
  });
});
