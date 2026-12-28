/** S19: who fights how. Talent, beast abilities, two lightning specialists and a prepared challenger, and a child's bout. */
import { describe, expect, it } from 'vitest';
import { applyEffects, doAction, newCtx, serialize } from '../../../core';
import { resume, runTrigger, submit, tapeOf } from '../../../core/commands';
import { find } from '../../../core/db';
import { fighter, simulate, type SimInput } from '../engine';
import { practiceOnly } from '../resolve';
import { beastMoves } from './compile';
import { tracks } from '../../../core/progress';
import { combatant, step, type Action, type Fight } from './rules';
import { life } from './testkit';

const use = (id: string): Action => ({ t: 'move', move: find('ability', id)!, id });
const GUARD: Action = { t: 'guard' };

describe('talent', () => {
  it('has no say of its own in a fight: equal ranks fight the same at all seven tiers', () => {
    const logs = [0, 1, 2, 3, 4, 5, 6].map(tier => {
      const s = life(); s.hero.char.talent = { martial: tier, magic: tier };
      applyEffects(s, [{ op: 'combat', enemy: 'bandit' } as never], newCtx({ source: 'test' }));
      return (s.sys.combat as { last: { log: string[] } }).last.log.join('\n');
    });
    expect(new Set(logs).size).toBe(1);
  });
});

describe('beast abilities', () => {
  const ally = { id: 'beast:1', name: 'Ash', kind: 'beast' as const, system: 'beasts', stats: { hp: 40, atk: 9, def: 4, spd: 9 }, abilities: ['ember_bite'] };
  it('did nothing under the older resolver (kept as it was for older lives)', () => {
    const input = (abilities: string[]): SimInput => ({
      hero: { ...fighter({ id: 'hero', name: 'You', side: 'hero', hp: 60, atk: 8, def: 4, spd: 8 }), crit: 0 },
      allies: [fighter({ id: 'a', name: 'Ash', side: 'ally', hp: 40, atk: 9, def: 4, spd: 9, abilities })],
      enemy: { ...fighter({ id: 'e', name: 'Foe', side: 'enemy', hp: 90, atk: 8, def: 4, spd: 7 }), level: 3, weak: [], resist: [] },
      options: [], deadly: false, autoFlee: true, takenMult: () => 1,
    });
    expect(simulate({ rng: 5 }, input(['ember_bite']), { tryUse: () => true })).toEqual(simulate({ rng: 5 }, input([]), { tryUse: () => true }));
  });
  it('are real moves in a command fight', () => {
    expect(beastMoves(ally).map(m => m.id)).toEqual(['strike', 'b_ember_bite']);
  });
});

describe('two lightning specialists and a prepared challenger', () => {
  // the same discipline, two plans: one drenches and then drinks the water off; one gathers the great light behind a full ward
  const soak = (f: Fight): string => (f.hero.status.soaked || f.field.rain ? 'copper_arc' : 'rain_call');
  const tower = (f: Fight): string => (f.round % 3 === 0 ? 'high_beacon' : f.foe.charging === 'high_beacon' ? 'high_beacon' : 'spark_draw');
  const fight = (seed: number, taken: Record<string, number>, [hp, matk]: readonly [number, number]): Fight => ({
    key: `duel:${seed}`, round: 0, deadly: false, exposed: 'hero',
    hero: combatant({ side: 'hero', name: 'Challenger', level: 6, hp: 90, atk: 17, def: 11, matk: 8, mdef: 8, spd: 11 }),
    foe: combatant({ side: 'foe', name: 'Specialist', level: 7, hp, atk: 8, def: 8, matk, mdef: 12, spd: 10 }),
    weak: [], resist: [], immune: [], absorb: [], field: {}, pool: { mana: 0, vigor: 60 }, spent: { mana: 0, vigor: 0, health: 0 },
    cap: { mana: 0, vigor: 60 }, recovered: { mana: 0, vigor: 0 }, taken, felt: {}, used: [], seen: [], revealed: false, fails: 0, log: [],
  });
  // unprepared: bare skin and plain blows. prepared: earthed leathers, the long thrust that breaks a gathering, patience behind a guard
  const careless = (): Action => use('strike');
  const careful = (f: Fight): Action => (f.foe.charging ? use('lead_line') : f.round % 4 === 3 ? GUARD : use('crosswake'));
  // two people, not one: a quick drencher, and a sturdier caller of the great light
  const DRENCHER = [90, 17] as const, CALLER = [120, 24] as const;
  const wins = (who: readonly [number, number], plan: (f: Fight) => string, hero: (f: Fight) => Action, taken: Record<string, number>) => {
    let n = 0;
    for (let seed = 0; seed < 100; seed++) {
      const f = fight(seed, taken, who);
      while (!f.over) { const id = plan(f); step(f, hero(f), use(id)); }
      n += f.over === 'won' ? 1 : 0;
    }
    return n;
  };
  it('each beats a careless challenger more often than not', () => {
    expect(wins(DRENCHER, soak, careless, {})).toBeLessThan(40);
    expect(wins(CALLER, tower, careless, {})).toBeLessThan(40);
  });
  it('and each can be beaten by preparing for them', () => {
    expect(wins(DRENCHER, soak, careful, { lightning: 0.5 })).toBeGreaterThan(60);
    expect(wins(CALLER, tower, careful, { lightning: 0.5 })).toBeGreaterThan(60);
  });
});

describe('a child’s bout', () => {
  const child = () => { const s = life(11, 52); s.location = 'millbrook'; s.gameMode = 'childhood'; return s; };
  it('is fought by command, pays nothing and leaves no lasting hurt', () => {
    const s = child(); const gold = s.gold;
    let r = runTrigger(s, { kind: 'action', args: ['child_spar'] });
    expect(r.state).toBe('paused');
    submit(s, tapeOf(s)!.cmds.length, { t: 'auto' }); r = resume(s);
    expect(r.state).toBe('done');
    expect(s.gold).toBe(gold); expect(s.stats.kills ?? 0).toBe(0); expect(s.injuries).toEqual([]); expect(s.status).toBe('active');
  });
  it('is not offered to a life under the older rules', () => {
    const s = child(); delete s.flags['combat:command']; const before = serialize(s, 1);
    expect(doAction(s, 'child_spar').ok).toBe(false); expect(serialize(s, 1)).toBe(before);
  });
});

describe('practice pays nothing that could be farmed', () => {
  it('drops rewards however they are wrapped', () => {
    const out = practiceOnly([
      { op: 'gold', amount: 50 }, { op: 'item', id: 'healing_potion', qty: 2 }, { op: 'martialXp', amount: 9 }, { op: 'flag', id: 'won_bout' },
      { op: 'if', cond: { flag: 'x' }, then: [{ op: 'gold', amount: 5 }, { op: 'log', text: 'Well fought.' }] },
      { op: 'random', options: [{ weight: 1, effects: [{ op: 'loot', table: 't' }] }] },
    ] as never);
    expect(JSON.stringify(out)).not.toMatch(/gold|healing|martialXp|loot/);
    expect(JSON.stringify(out)).toContain('won_bout');
    expect(JSON.stringify(out)).toContain('Well fought.');
  });
  it('the sparring partner is never drawn by chance', () => {
    expect(find('enemy', 'spar_partner')!.roaming).toBe(false);
  });
});

describe('what a fight may not do quietly', () => {
  it('a practice bout leaves no mark a feat would read as a real fight', () => {
    const s = life(3, 12);
    applyEffects(s, [{ op: 'combat', enemy: 'spar_partner', context: 'spar' } as never], newCtx({ source: 'sim' }));
    expect(s.flags['combat:last']).toBeUndefined();
    expect(s.flags['combat:last_enemy']).toBeUndefined();
  });
});

describe('companions, ambush and passives', () => {
  const fighter2 = (hp: number) => ({ side: 'foe' as const, name: 'X', level: 5, hp, max: hp, atk: 60, def: 5, spd: 30 });
  it('says when a companion falls while guarding you', () => {
    let said = 0;
    for (let seed = 0; seed < 60; seed++) {
      const f: Fight = { key: `c:${seed}`, round: 0, deadly: true, hero: combatant({ side: 'hero', name: 'H', level: 5, hp: 200, max: 200, atk: 10, def: 5, spd: 5 }),
        beast: combatant({ side: 'beast', name: 'Ash', level: 5, hp: 6, max: 10, atk: 5, def: 0, spd: 5, passives: ['intercept'] }), foe: combatant(fighter2(200)),
        exposed: 'hero', weak: [], resist: [], immune: [], absorb: [], field: {}, pool: { mana: 0, vigor: 0 }, spent: { mana: 0, vigor: 0, health: 0 },
        used: [], seen: [], revealed: false, fails: 0, log: [], cap: { mana: 0, vigor: 0 }, recovered: { mana: 0, vigor: 0 }, felt: {}, taken: {} };
      step(f, { t: 'wait' }, use('e_blow'));
      if (f.beast!.hp <= 0) { said++; expect(f.log).toContain('Ash goes down.'); }
    }
    expect(said).toBeGreaterThan(0);
  });
  const ambushed = (s: ReturnType<typeof life>) => {
    const r = runTrigger(s, { kind: 'test:ambush', args: [] });
    return r.state === 'paused' ? (r.view as { kind: string; risks?: string[] }) : undefined;
  };
  it('an ambush gives no time to prepare unless a keen eye catches it', () => {
    expect(ambushed(life())!.kind).toBe('fight');
    const sharp = life(); tracks(sharp).martial = { system: 'martial', rank: 3, xp: 0, mult: 1, capBonus: 0, ready: false };
    sharp.sys['fight:book'] = { passives: ['keen_eye'] };
    const view = ambushed(sharp)!;
    expect(view.kind).toBe('prepare');
    expect(view.risks!.length).toBeGreaterThan(0);
  });
});
