import { it, expect, beforeEach, describe } from 'vitest';
import { setup, run } from '../../core/__tests__/fixture';
import { registerContent, validateContent } from '../../core/db';
import { registerEffect, registerOddsRevealer, REG } from '../../core/registry';
import { applyEffects, newCtx } from '../../core/effects';
import { evalCond } from '../../core/conditions';
import { doAction, actionView } from '../../core/actions';
import { rand } from '../../core/rng';
import { registerCombatProvider } from '../../core/combat';
import type { RunState } from '../../core/state';
import { install } from './index';
import { generateCard, getCard, cardView, intelLevel } from './card';
import { resolveBout, payoutMult, trueEv, effectiveP } from './odds';
import { caught } from './betting';
import { ast, BET_LIMIT, GRAND_CHAMPION_DEFENSES, PERMANENT, SPONSOR, type Bout } from './state';

const F = (id: string, bracket: string, k: number, honor = 0) => ({
  id, name: id, desc: 'd', race: 'human', class: 'swordsman', bracket, honor,
  stats: { hp: Math.round(40 * k), atk: Math.round(8 * k), def: Math.round(6 * k), spd: Math.round(6 * k) },
});
const FIGHTERS = [
  ...['b1', 'b2', 'b3', 'b4', 'b5', 'b6'].map((id, i) => F(id, 'bronze', 0.8 + i * 0.1)),
  ...['s1', 's2', 's3', 's4', 's5'].map((id, i) => F(id, 'silver', 1.3 + i * 0.12)),
  ...['g1', 'g2', 'g3', 'g4'].map((id, i) => F(id, 'gold', 2 + i * 0.15, 40)),
  ...['c1', 'c2', 'c3'].map((id, i) => F(id, 'champion', 3 + i * 0.2)),
];
let combatCalls: any[] = [];
let combatWins = true;

function world() {
  setup(); install();
  registerContent('region', [
    { id: 'pious', name: 'Pious', desc: 'd', realm: 'surface', wealth: 3, laws: { gambling: false } },
  ]);
  registerContent('location', [
    { id: 'colos', name: 'Colos', desc: 'd', region: 'vale', kind: 'city', tier: 2, connections: {}, services: ['arena', 'market'], danger: 0 },
    { id: 'capital', name: 'Capital', desc: 'd', region: 'vale', kind: 'city', tier: 3, connections: {}, services: ['grand_arena'], danger: 0 },
    { id: 'chapel', name: 'Chapel', desc: 'd', region: 'pious', kind: 'town', tier: 1, connections: {}, services: ['arena'], danger: 0 },
  ]);
  registerContent('arenaFighter', FIGHTERS);
  // enemy entries with the fighters' ids let the `combat` op fight them
  registerContent('enemy', FIGHTERS.map(f => ({ id: f.id, name: f.name, desc: 'd', level: 1, stats: f.stats })));
  registerContent('enemy', ['rat', 'boar', 'wolf'].map(id => ({ id, name: id, desc: 'd', level: 1, stats: { hp: 20, atk: 4, def: 3, spd: 5 } })));
  registerContent('beast', ['rat', 'boar', 'wolf'].map((id, i) => ({
    id, name: id, desc: 'd', rarity: 'common', element: 'none', stats: { hp: 20 + i * 10, atk: 4 + i * 2, def: 3 + i, spd: 5 + i },
    abilities: [], tame: { dc: 10 },
  })));
  registerContent('arenaEvent', [{ id: 'blood_moon', name: 'Blood Moon Duel', desc: 'd', type: 'duel', rewards: [{ op: 'flag', id: 'blood_moon_win' }] }, { id: 'masked_gala', name: 'Masked Gala', desc: 'd', type: 'special' }]);
  registerContent('item', [{ id: 'nightshade', name: 'Nightshade', desc: 'd', kind: 'consumable', value: 5, tags: ['poison'] }]);
  combatCalls = []; combatWins = true;
  registerEffect('combat', (s, e, c) => { combatCalls.push(e); applyEffects(s, combatWins ? e.onWin : e.onLose, c); }, { override: true });
}
function hero(loc = 'colos', seed = 42): RunState {
  const s = run({ seed });
  s.location = loc; s.gold = 1000;
  return s;
}
beforeEach(world);

describe('op & condition', () => {
  it('arenaInvite raises the bracket; arenaBracket checks it', () => {
    const s = hero();
    expect(evalCond(s, { arenaBracket: {} })).toBe(false);
    applyEffects(s, [{ op: 'arenaInvite' }]);
    expect(evalCond(s, { arenaBracket: { min: 'bronze' } })).toBe(true);
    expect(evalCond(s, { arenaBracket: { min: 'silver' } })).toBe(false);
    applyEffects(s, [{ op: 'arenaInvite', bracket: 'gold' }]);
    expect(evalCond(s, { arenaBracket: { min: 'gold' } })).toBe(true);
    applyEffects(s, [{ op: 'arenaInvite', bracket: 'silver' }]); // never lowers
    expect(ast(s).bracket).toBe(2);
  });
  it('schemas reject bad args', () => {
    registerContent('event', [{ id: 'bad', title: 't', text: 't', decks: ['arena'], kind: 'arena', cond: { arenaBracket: { min: 'diamond' } },
      choices: [{ text: 'x', outcomes: [{ text: 'y', effects: [{ op: 'arenaInvite', bracket: 'tin' }] }] }] }]);
    const msgs = validateContent().filter(i => i.id === 'bad').map(i => i.message).join('|');
    expect(msgs).toMatch(/arenaInvite/);
    expect(msgs).toMatch(/arenaBracket/);
  });
});

describe('fight cards', () => {
  it('are seeded per run, place and season, and do not consume the run RNG', () => {
    const s = hero(), t = hero(), u = hero('colos', 7);
    const rng = s.rng;
    const a = getCard(s)!, b = getCard(t)!, c = getCard(u)!;
    expect(s.rng).toBe(rng);
    expect(a.bouts).toEqual(b.bouts);
    expect(JSON.stringify(a.bouts)).not.toEqual(JSON.stringify(c.bouts));
    expect(JSON.stringify(generateCard(s, 'colos', 1).bouts)).not.toEqual(JSON.stringify(a.bouts));
    expect(a.bouts).toHaveLength(4);
    expect(generateCard(s, 'capital', 0).bouts).toHaveLength(6);
    expect(getCard(hero('town'))).toBeUndefined();
  });
  it('offer all bout types over many seasons, with a house margin on every line', () => {
    const s = hero('capital');
    const types = new Set<string>();
    for (let t = 0; t < 200; t++) for (const b of generateCard(s, 'capital', t).bouts) {
      types.add(b.type);
      expect(1 / b.odds.a + 1 / b.odds.b).toBeGreaterThan(1.02); // overround (≈1.02 only at the 1.01 floor in lopsided bouts)
      expect(b.p).toBeGreaterThan(0); expect(b.p).toBeLessThan(1);
    }
    expect([...types].sort()).toEqual(['champion', 'death', 'duel', 'exhibition', 'pit', 'special', 'team']);
  });
});

/** 10,400 seeded bouts from the real card generator. */
function bouts(n = 2600): Bout[] {
  const s = hero();
  const out: Bout[] = [];
  for (let t = 0; t < n; t++) out.push(...generateCard(s, 'colos', t).bouts);
  return out;
}
function roi(bets: { b: Bout; kind: 'winner' | 'method' | 'upset'; pick: string; odds: number }[]) {
  let back = 0;
  for (const x of bets) back += payoutMult(x.b, x.kind, x.pick, resolveBout(x.b), x.odds);
  return back / bets.length - 1;
}

describe('betting economics', () => {
  it('blind betting loses money (simulation, ≥10k seeded bets per strategy)', () => {
    const all = bouts();
    expect(all.length).toBeGreaterThanOrEqual(10000);
    const h = { rng: 99 };
    const coin = all.map(b => { const pick = rand(h) < 0.5 ? 'a' : 'b'; return { b, kind: 'winner' as const, pick, odds: b.odds[pick as 'a' | 'b'] }; });
    const fav = all.map(b => { const pick = b.odds.a <= b.odds.b ? 'a' : 'b'; return { b, kind: 'winner' as const, pick, odds: b.odds[pick] }; });
    const dog = all.map(b => { const pick = b.odds.a > b.odds.b ? 'a' : 'b'; return { b, kind: 'winner' as const, pick, odds: b.odds[pick] }; });
    const ko = all.filter(b => b.methodOdds.ko > 0).map(b => ({ b, kind: 'method' as const, pick: 'ko', odds: b.methodOdds.ko }));
    const upset = all.filter(b => b.upset.odds > 0).map(b => ({ b, kind: 'upset' as const, pick: b.upset.side, odds: b.upset.odds }));
    const r = { coin: roi(coin), fav: roi(fav), dog: roi(dog), ko: roi(ko), upset: roi(upset) };
    expect(r.coin).toBeLessThan(-0.03);
    expect(r.fav).toBeLessThan(-0.02);
    expect(r.dog).toBeLessThan(-0.02);
    expect(r.ko).toBeLessThan(-0.05);
    expect(r.upset).toBeLessThan(0);
    // exact expectation agrees: every blind strategy is negative on average
    const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    expect(mean(coin.map(x => trueEv(x.b, 'winner', x.pick)))).toBeLessThan(-0.05);
  });
  it('a full information edge is at most slightly positive (≤ +5%)', () => {
    const all = bouts();
    const taken = all.map(b => {
      const ea = trueEv(b, 'winner', 'a'), eb = trueEv(b, 'winner', 'b');
      const pick = ea >= eb ? 'a' : 'b';
      return { b, kind: 'winner' as const, pick, odds: b.odds[pick], ev: Math.max(ea, eb) };
    }).filter(x => x.ev > 0);
    const meanEv = taken.reduce((a, x) => a + x.ev, 0) / taken.length;
    expect(taken.length).toBeGreaterThan(1000);
    expect(taken.length / all.length).toBeLessThan(0.4); // most lines are not worth betting even with perfect knowledge
    expect(meanEv).toBeGreaterThan(0);
    expect(meanEv).toBeLessThanOrEqual(0.05);
    expect(Math.max(...taken.map(x => x.ev))).toBeLessThan(0.15);
    expect(roi(taken)).toBeLessThan(0.1); // realized, with sampling noise
  });
  it('fixing a bout swings it hard', () => {
    const all = bouts(500);
    let natural = 0, fixed = 0;
    for (const b of all) {
      natural += resolveBout(b).winner === 'a' ? 1 : 0;
      fixed += resolveBout({ ...b, fix: { side: 'a', kind: 'bribe' } }).winner === 'a' ? 1 : 0;
      expect(effectiveP({ ...b, fix: { side: 'b', kind: 'poison' } })).toBeGreaterThan(b.p);
    }
    expect(fixed).toBeLessThan(natural * 0.35);
  });
});

describe('information edge', () => {
  it('without an edge you see words; scouting narrows; divination, a camp friend and beast-sense reveal', () => {
    const s = hero();
    const card = getCard(s)!;
    const v0 = cardView(s)!.bouts[0];
    expect(v0.a.intel).toBe(0);
    expect(['certain', 'likely', 'even', 'risky', 'long shot']).toContain(v0.a.text);
    expect(v0.a.exact).toBeUndefined();
    // rumor-level intel: a range that contains the truth
    card.intel['0:a'] = 1;
    const v1 = cardView(s)!.bouts[0].a;
    expect(v1.lo!).toBeLessThanOrEqual(card.bouts[0].p); expect(v1.hi!).toBeGreaterThanOrEqual(card.bouts[0].p);
    expect(v1.exact).toBeUndefined();
    // divination via an odds revealer
    registerOddsRevealer((_s, c) => (c.label === 'arena:odds' ? 'exact' : null));
    expect(cardView(s)!.bouts[1].b.exact).toBeCloseTo(1 - card.bouts[1].p);
  });
  it('a friend in the fighter\'s camp reveals that fighter only', () => {
    const s = hero();
    const card = getCard(s)!;
    const bout = card.bouts.find(b => b.a.kind === 'fighter')!;
    const fid = bout.a.ids[0];
    s.npcs.n1 = { id: 'n1', name: 'Handler', race: 'human', role: `camp:${fid}`, location: 'colos', morality: 0, honor: 0, skills: {}, values: [], personality: [], likes: [], alive: true, generated: true, seed: 1 };
    s.relations.n1 = { value: 10, loyalty: 0, lastTurn: 0, tags: [] };
    expect(intelLevel(s, card, bout, 'a').level).toBe(0);
    s.relations.n1.value = 30; // Friend
    expect(intelLevel(s, card, bout, 'a')).toEqual({ level: 3, sources: ['friend in the camp'] });
    expect(intelLevel(s, card, bout, 'b').level).toBe(0);
  });
  it('beast-sense reveals pit beasts', () => {
    const s = hero('capital');
    let card = getCard(s)!; let pit = card.bouts.find(b => b.type === 'pit');
    for (let t = 1; !pit; t++) { s.clock.turn = t; card = getCard(s)!; pit = card.bouts.find(b => b.type === 'pit'); }
    expect(intelLevel(s, card, pit, 'a').level).toBe(0);
    s.flags.beast_sense = true;
    expect(intelLevel(s, card, pit, 'a').level).toBe(3);
  });
  it('scouting costs a slot and grants intel; repeated scouting learns less', () => {
    const s = hero();
    expect(doAction(s, 'arena_scout', { bout: 0, side: 'a' }).ok).toBe(true);
    expect(s.clock.slot).toBe(1);
    expect(getCard(s)!.intel['0:a']).toBeGreaterThanOrEqual(1);
    const s2 = hero();
    s2.hero.attrs.intellect = 30; s2.hero.attrs.agility = 30;
    for (let i = 0; i < 3; i++) doAction(s2, 'arena_scout', { bout: 1, side: 'b' });
    const c = getCard(s2)!; // the 4th slot ends the season (and settles this card), so keep a reference
    doAction(s2, 'arena_scout', { bout: 2, side: 'a' }); // 4th repeat in a row: scale 0.25
    expect(c.intel['2:a']).toBe(1);
  });
  it('listening gives rumors on two sides', () => {
    const s = hero();
    doAction(s, 'arena_listen');
    expect(Object.values(getCard(s)!.intel).filter(v => v === 1)).toHaveLength(2);
  });
});

describe('placing bets', () => {
  it('limits scale with Social Class', () => {
    const s = hero();
    s.meters.social_class = 0;
    expect(doAction(s, 'arena_bet', { bout: 0, kind: 'winner', pick: 'a', stake: BET_LIMIT[0] + 1 }).ok).toBe(false);
    expect(doAction(s, 'arena_bet', { bout: 0, kind: 'winner', pick: 'a', stake: BET_LIMIT[0] }).ok).toBe(true);
    s.meters.social_class = 4;
    expect(doAction(s, 'arena_bet', { bout: 0, kind: 'winner', pick: 'a', stake: 300 }).ok).toBe(true);
    s.meters.social_class = 1;
    expect(doAction(s, 'arena_bet', { bout: 0, kind: 'winner', pick: 'a', stake: 300 }).msg).toMatch(/station/);
  });
  it('allows 3 bets a season, settles at season end and pays the locked odds', () => {
    const s = hero();
    s.meters.social_class = 6;
    const card = getCard(s)!;
    const g0 = s.gold;
    for (let i = 0; i < 3; i++) expect(doAction(s, 'arena_bet', { bout: i, kind: 'winner', pick: 'a', stake: 100 }).ok).toBe(true);
    expect(doAction(s, 'arena_bet', { bout: 3, kind: 'winner', pick: 'a', stake: 100 }).ok).toBe(false);
    expect(s.gold).toBe(g0 - 300);
    const expected = [0, 1, 2].reduce((a, i) => { const b = card.bouts[i]; return a + Math.floor(100 * payoutMult(b, 'winner', 'a', resolveBout(b), b.odds.a)); }, 0);
    const gold = s.gold;
    doAction(s, 'end_season');
    expect(ast(s).bets).toHaveLength(0);
    expect(s.gold).toBeGreaterThanOrEqual(gold + expected); // + possibly sponsor income (none here)
    expect(s.gold - gold - expected).toBe(0);
    expect(s.stats.arenaBets).toBe(3);
  });
  it('is blocked where gambling is outlawed (but fighting is not)', () => {
    const s = hero('chapel');
    expect(actionView(s, 'arena_bet', { bout: 0, kind: 'winner', pick: 'a', stake: 5 }).why).toMatch(/outlawed/);
    expect(actionView(s, 'arena_loan', { amount: 10 }).why).toBe('hidden');
    expect(actionView(s, 'arena_fight', { type: 'duel' }).ok).toBe(true);
  });
  it('loan sharks add core debt (which can default the run)', () => {
    const s = hero();
    s.gold = 0;
    expect(doAction(s, 'arena_loan', { amount: 50 }).ok).toBe(true);
    expect(s.gold).toBe(50);
    expect(s.debt.amount).toBe(65);
    expect(doAction(s, 'arena_loan', { amount: 10000 }).ok).toBe(false);
  });
  it('winning streaks draw the arena_suspicion deck', () => {
    registerContent('event', [{ id: 'house_watch', title: 'Watched', text: 't', decks: ['arena_suspicion'], kind: 'arena', choices: [{ text: 'ok', outcomes: [{ text: 'ok', effects: [] }] }] }]);
    let hits = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const s = hero('colos', seed);
      ast(s).streak = 6;
      ast(s).bets.push({ card: getCard(s)!.key, loc: 'colos', turn: 0, bout: 0, kind: 'winner', pick: 'a', stake: 1, odds: 1.01 });
      doAction(s, 'end_season');
      if (s.queue.includes('house_watch') || s.pending?.id === 'house_watch') hits++;
    }
    expect(hits).toBeGreaterThan(3);
  });
});

describe('fixing', () => {
  it('a bribe is a crime: costs gold, raises Infamy, may be uncovered at settlement', () => {
    let caughtN = 0, fixedN = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const s = hero('colos', seed);
      s.hero.attrs.charisma = 20;
      const inf0 = s.meters.infamy as number;
      expect(doAction(s, 'arena_fix', { bout: 0, side: 'a', method: 'bribe' }).ok).toBe(true);
      expect(s.meters.infamy as number).toBeGreaterThan(inf0);
      if (getCard(s)!.bouts[0].fix) fixedN++;
      doAction(s, 'end_season');
      if (ast(s).caughtFixing) { caughtN++; expect(s.flags.arena_banned).toBe(true); expect(s.meters.honor as number).toBeLessThan(0); }
    }
    expect(fixedN).toBeGreaterThan(40);
    expect(caughtN).toBeGreaterThan(3);
    expect(caughtN).toBeLessThan(40);
  });
  it('poison needs a poison item and consumes it', () => {
    const s = hero();
    expect(actionView(s, 'arena_fix', { bout: 0, side: 'b', method: 'poison' }).why).toMatch(/poison/);
    s.inventory.push({ id: 'nightshade', qty: 1 });
    expect(doAction(s, 'arena_fix', { bout: 0, side: 'b', method: 'poison' }).ok).toBe(true);
    expect(s.inventory.find(i => i.id === 'nightshade')).toBeUndefined();
  });
  it('repeat offenders stand trial and can be executed', () => {
    let executed = 0, survived = 0;
    for (let seed = 1; seed <= 80; seed++) {
      const s = hero('colos', seed);
      s.hero.attrs.charisma = 1; s.hero.attrs.agility = 1; s.hero.attrs.luck = 1;
      caught(s, 'bribe', 'x');
      expect(s.status).toBe('active'); // first offence: a ban only
      expect(ast(s).bannedUntil).toBe(s.clock.turn + 8);
      caught(s, 'poison', 'y');
      expect(ast(s).bannedUntil).toBe(PERMANENT);
      if (s.status === 'ended') { executed++; expect(s.result?.cause).toBe('execution'); } else survived++;
    }
    expect(executed).toBeGreaterThan(20);
    expect(survived).toBeGreaterThan(0);
  });
});

describe('fighting', () => {
  it('uses the combat op with context "arena", deadly only for death matches', () => {
    const s = hero();
    expect(doAction(s, 'arena_fight', { type: 'duel' }).ok).toBe(true);
    expect(combatCalls[0]).toMatchObject({ op: 'combat', context: 'arena', deadly: false });
    expect(s.stats.arenaWins).toBe(1);
    expect(s.flags.blood_moon_win).toBe(true); // ArenaEvent rewards
    expect(actionView(s, 'arena_fight', { type: 'death' }).why).toMatch(/Silver/);
    applyEffects(s, [{ op: 'arenaInvite', bracket: 'silver' }]);
    expect(doAction(s, 'arena_fight', { type: 'death' }).ok).toBe(true);
    expect(combatCalls[1]).toMatchObject({ deadly: true, context: 'arena' });
    expect(s.clock.slot).toBe(3); // duel 1 + death 2
    expect(actionView(s, 'arena_fight', { type: 'duel' }).why).toMatch(/recover/); // 2 fights a season
  });
  it('bracket advancement needs both wins and Fame', () => {
    const s = hero();
    for (let i = 0; i < 3; i++) { doAction(s, 'arena_fight', { type: 'duel' }); doAction(s, 'end_season'); s.res.health.cur = s.res.health.max; }
    expect(ast(s).winsInBracket).toBeGreaterThanOrEqual(3);
    expect(ast(s).bracket).toBe(0); // Fame below 20
    s.meters.fame = 25;
    doAction(s, 'arena_fight', { type: 'duel' });
    expect(ast(s).bracket).toBe(1);
    expect(evalCond(s, { arenaBracket: { min: 'silver' } })).toBe(true);
    expect(ast(s).winsInBracket).toBe(0);
  });
  it('crowd favor: showy wins Fame even in defeat, efficient does not', () => {
    combatWins = false;
    const a = hero(), b = hero();
    doAction(a, 'arena_fight', { type: 'duel', style: 'showy' });
    doAction(b, 'arena_fight', { type: 'duel', style: 'efficient' });
    expect(a.meters.fame as number).toBeGreaterThan(0);
    expect(b.meters.fame).toBe(0);
    expect(a.stats.arenaLosses).toBe(1);
  });
  it('showy fighting lowers win chance (combat stats and fallback)', () => {
    REG.effects.delete('combat');
    const winsFor = (style: 'showy' | 'efficient') => {
      let w = 0;
      for (let seed = 1; seed <= 300; seed++) { const s = hero('colos', seed); doAction(s, 'arena_fight', { type: 'duel', style }); w += s.stats.arenaWins ?? 0; }
      return w;
    };
    expect(winsFor('showy')).toBeLessThan(winsFor('efficient'));
  });
  it('sparing a yielded foe gives Honor; finishing them costs it', () => {
    const s = hero(), t = hero();
    doAction(s, 'arena_fight', { type: 'duel' }); doAction(t, 'arena_fight', { type: 'duel' });
    const h0 = s.meters.honor as number;
    expect(doAction(s, 'arena_spare', { spare: true }).ok).toBe(true);
    expect(s.meters.honor as number).toBeGreaterThan(h0);
    expect(actionView(s, 'arena_spare').why).toBe('hidden');
    doAction(t, 'arena_spare', { spare: false });
    expect(t.meters.honor as number).toBeLessThan(h0);
    expect(t.meters.infamy as number).toBeGreaterThan(0);
  });
  it('throwing a fight pays now, costs Honor, and is sometimes discovered', () => {
    let banned = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const s = hero('colos', seed);
      s.gold = 0;
      doAction(s, 'arena_fight', { type: 'duel', throw: true });
      expect(s.gold).toBeGreaterThan(0);
      expect(s.meters.honor as number).toBeLessThan(0);
      if (s.flags.arena_banned) banned++;
    }
    expect(combatCalls).toHaveLength(0);
    expect(banned).toBeGreaterThan(3); expect(banned).toBeLessThan(30);
  });
  it('beast pits need the beasts system; team fights need companions', () => {
    const s = hero();
    expect(actionView(s, 'arena_fight', { type: 'pit' }).why).toMatch(/no beast pits/);
    s.sys.beasts = { party: [] };
    expect(actionView(s, 'arena_fight', { type: 'pit' }).why).toMatch(/no fit beasts/);
    (s.sys.beasts as any).party.push({ name: 'Fang', injured: 0, stats: { hp: 30, atk: 6, def: 4, spd: 6 } });
    expect(doAction(s, 'arena_fight', { type: 'pit' }).ok).toBe(true);
    expect(combatCalls[0].context).toBe('arena_pit');
    expect(actionView(s, 'arena_fight', { type: 'team' }).why).toMatch(/companion/);
    registerCombatProvider({ id: 'pals', allies: () => [{ id: 'x', name: 'Pal', kind: 'companion', system: 'social', stats: { hp: 30, atk: 5, def: 5, spd: 5 }, abilities: [] }] });
    expect(actionView(s, 'arena_fight', { type: 'team' }).ok).toBe(true);
  });
  it('repeated fighting pays less (diminishing returns)', () => {
    const s = hero();
    applyEffects(s, [{ op: 'arenaInvite', bracket: 'silver' }]);
    const gains: number[] = [];
    for (let i = 0; i < 5; i++) {
      const g = s.gold; doAction(s, 'arena_fight', { type: 'duel' }); gains.push(s.gold - g);
      ast(s).fightsThisSeason = 0; s.res.health.cur = s.res.health.max;
    }
    expect(gains[4]).toBeLessThan(gains[0] * 0.3);
  });
  it('sponsors pay Silver+ fighters who stay active', () => {
    const s = hero();
    applyEffects(s, [{ op: 'arenaInvite', bracket: 'gold' }]);
    doAction(s, 'arena_fight', { type: 'duel' });
    const g = s.gold;
    doAction(s, 'end_season');
    expect(s.gold).toBeGreaterThanOrEqual(g + SPONSOR[2]); // Phase 4: was a literal 30 (sponsor table retuned)
  });
});

describe('Grand Champion and the royal tournament', () => {
  it('win the title, defend it N times without loss, then retire undefeated', () => {
    const s = hero('capital');
    expect(actionView(s, 'arena_fight', { type: 'champion' }).ok).toBe(false);
    applyEffects(s, [{ op: 'arenaInvite', bracket: 'champion' }]);
    expect(doAction(s, 'arena_fight', { type: 'champion' }).ok).toBe(true);
    expect(ast(s).title.held).toBe(true);
    expect(actionView(s, 'arena_fight', { type: 'champion' }).why).toMatch(/One title bout/);
    expect(actionView(s, 'arena_retire').ok).toBe(false);
    // a loss resets the defense count
    doAction(s, 'end_season'); doAction(s, 'arena_fight', { type: 'champion' });
    combatWins = false; doAction(s, 'end_season'); s.res.health.cur = s.res.health.max;
    doAction(s, 'arena_fight', { type: 'duel' });
    expect(ast(s).title.defenses).toBe(0);
    combatWins = true;
    for (let i = 0; i < GRAND_CHAMPION_DEFENSES; i++) { doAction(s, 'end_season'); s.res.health.cur = s.res.health.max; doAction(s, 'arena_fight', { type: 'champion' }); }
    expect(ast(s).title.defenses).toBe(GRAND_CHAMPION_DEFENSES);
    expect(doAction(s, 'arena_retire').ok).toBe(true);
    expect(s.status).toBe('active'); // Phase 11: the win is secured, not the end of the life
    expect(s.victory?.path).toBe('grand_champion');
  });
  it('losing a title bout loses the title', () => {
    const s = hero('capital');
    applyEffects(s, [{ op: 'arenaInvite', bracket: 'champion' }]);
    doAction(s, 'arena_fight', { type: 'champion' });
    doAction(s, 'end_season'); combatWins = false;
    doAction(s, 'arena_fight', { type: 'champion' });
    expect(ast(s).title.held).toBe(false);
    expect(actionView(s, 'arena_retire').why).toBe('hidden');
  });
  it('the royal tournament runs once a year in summer and can grant a Great feat and knighthood', () => {
    const feats: string[] = [], ranks: string[] = [];
    registerEffect('feat', (_s, e) => { feats.push(e.id); }, { override: true });
    registerEffect('nobleRank', (s, e) => { ranks.push(e.to); s.meters.noble_rank = 1; }, { override: true });
    registerContent('feat', [{ id: 'royal_tournament', name: 'Royal Champion', desc: 'd', tier: 'great' }]);
    registerContent('nobleRank', [{ id: 'knight', name: 'Knight', order: 1, desc: 'd', influence: 1, tax: 0, obligations: ['serve'] }]);
    const s = hero('capital');
    applyEffects(s, [{ op: 'arenaInvite', bracket: 'silver' }]);
    expect(actionView(s, 'arena_tournament').why).toMatch(/summer/);
    s.clock.turn = 1; // summer
    s.meters.honor = 20;
    expect(doAction(s, 'arena_tournament').ok).toBe(true);
    expect(combatCalls).toHaveLength(3);
    expect(feats).toEqual(['royal_tournament']);
    expect(ranks).toEqual(['knight']);
    expect(s.stats.arenaTournamentWins).toBe(1);
    expect(s.meters.prestige as number).toBeGreaterThanOrEqual(14); // 15, minus a season of decay
    expect(s.clock.turn).toBe(2); // took the whole season
    s.clock.turn = 5;
    expect(actionView(s, 'arena_tournament').ok).toBe(true); // next summer
  });
});

it('determinism: same seed and actions give the same run', () => {
  const play = () => {
    const s = hero('colos', 1234);
    s.meters.social_class = 4;
    doAction(s, 'arena_scout', { bout: 0, side: 'a' });
    doAction(s, 'arena_bet', { bout: 0, kind: 'winner', pick: 'a', stake: 50 });
    doAction(s, 'arena_bet', { bout: 1, kind: 'method', pick: 'yield', stake: 50 });
    doAction(s, 'arena_fight', { type: 'duel', style: 'showy' });
    doAction(s, 'end_season');
    return JSON.stringify([s.gold, s.meters, s.sys.arena, s.rng]);
  };
  expect(play()).toEqual(play());
});
