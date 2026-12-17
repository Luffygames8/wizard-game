/** Fighting in the arena (§19.2): brackets, fight types, crowd favor, rewards, throwing, title, tournament, Grand Champion. */
import { all, find } from '../../core/db';
import { REG, type Ctx } from '../../core/registry';
import { applyEffects } from '../../core/effects';
import { evalCond } from '../../core/conditions';
import { COMBAT, type CombatContext } from '../../core/combat';
import { attr, resMax } from '../../core/mods';
import { chance, rand } from '../../core/rng';
import { year } from '../../core/clock';
import { getMeter } from '../../core/meters';
import { bump, log, type RunState } from '../../core/state';
import type { Effect } from '../../data/schemas';
import { rating, winProb } from './odds';
import { addM, ban } from './betting';
import {
  arenaKind, ast, BAN_SEASONS, BRACKET_FAME, BRACKET_GOLD, BRACKETS, FAME_TO_ENTER, FIGHTS_PER_SEASON, GRAND_CHAMPION_DEFENSES,
  meter, TYPE_MULT, WINS_TO_ADVANCE, type FightType, type Side,
} from './state';

type Stats = Side['stats'];
export interface Opponent { ids: string[]; name: string; stats: Stats; enemy?: string; honor: number }
export interface FightParams { type: FightType; style?: 'showy' | 'efficient'; throw?: boolean }

const add = (a: Stats, b: Partial<Stats>): Stats => ({ hp: a.hp + (b.hp ?? 0), atk: a.atk + (b.atk ?? 0), def: a.def + (b.def ?? 0), spd: a.spd + (b.spd ?? 0) });

// ------------------------------------------------------------------ readers of other systems (through core only)
/** Pit-ready beasts from Agent F's `s.sys.beasts.party` (null = beasts system absent). */
export function pitBeasts(s: RunState): { name: string; stats: Stats }[] | null {
  const b = s.sys.beasts as { party?: { name?: string; injured?: number; stats?: Stats }[] } | undefined;
  if (!b || !Array.isArray(b.party)) return null;
  return b.party.filter(x => x.stats && !(x.injured && x.injured > 0)).map(x => ({ name: x.name ?? 'beast', stats: x.stats! }));
}
function combatCtx(type: FightType): CombatContext { return { enemy: '', context: type === 'pit' ? 'arena_pit' : 'arena', deadly: type === 'death', chosen: [] }; }
export function companions(s: RunState) {
  return COMBAT.flatMap(p => p.allies?.(s, combatCtx('team')) ?? []).filter(x => x.kind === 'companion');
}
/** Fallback hero stats (only used when the combat system or a matching enemy entry is absent). */
export function heroStats(s: RunState): Stats {
  let st: Stats = {
    hp: resMax(s, 'health'), atk: attr(s, 'might') * 1.2 + attr(s, 'agility') * 0.6,
    def: attr(s, 'might') * 0.4 + attr(s, 'agility') * 0.6 + attr(s, 'willpower') * 0.3, spd: attr(s, 'agility'),
  };
  for (const p of COMBAT) if (p.id !== 'arena' && p.stats) st = add(st, p.stats(s));
  return st;
}

// ------------------------------------------------------------------ availability
export function fightAvailable(s: RunState, p?: Partial<FightParams>): true | string {
  const kind = arenaKind(s);
  if (!kind) return 'hidden';
  const a = ast(s);
  if (s.flags.arena_banned) return 'You are banned from the arena.';
  if (!p?.type) return 'Choose a fight';
  if (a.fightsThisSeason >= FIGHTS_PER_SEASON) return 'Your body needs the rest of the season to recover.';
  if (p.type !== 'pit' && (s.res.health?.cur ?? 0) < resMax(s, 'health') * 0.3) return 'You are too hurt to fight.';
  if (p.throw && (p.type === 'exhibition' || p.type === 'death')) return 'Nobody pays to throw that kind of fight.';
  const br = Math.max(0, a.bracket);
  switch (p.type) {
    case 'pit': {
      const bs = pitBeasts(s);
      if (bs === null) return 'There are no beast pits for you here.';
      return bs.length ? true : 'You have no fit beasts to send into the pit.';
    }
    case 'team': return companions(s).length ? true : 'You need a companion to fight beside you.';
    case 'death': return br >= 1 ? true : 'Death matches start at the Silver bracket.';
    case 'champion':
      if (kind !== 'grand') return 'Champion bouts are held only in the Grand Colosseum.';
      if (a.bracket < 3) return 'You must reach the Champion bracket first.';
      if (a.title.lastBoutTurn === s.clock.turn) return 'One title bout a season.';
      return true;
    default: return true;
  }
}

// ------------------------------------------------------------------ opponents
function fromFighter(f: { id: string; name: string; stats: Stats; honor: number }): Opponent {
  return { ids: [f.id], name: f.name, stats: { ...f.stats }, enemy: find('enemy', f.id) || find('arenaFighter', f.id) ? f.id : undefined, honor: f.honor };
}
function genOpp(s: RunState, br: number): Opponent {
  const m = [1, 1.5, 2.2, 3][br], j = () => 0.85 + rand(s) * 0.3;
  return { ids: [], name: ['a scarred pit-fighter', 'a hungry newcomer', 'a veteran gladiator', 'a famed champion'][br], stats: { hp: Math.round(40 * m * j()), atk: Math.round(8 * m * j()), def: Math.round(6 * m * j()), spd: Math.round(6 * m * j()) }, honor: 0 };
}
export function chooseOpponent(s: RunState, type: FightType, br: number): Opponent {
  const dead = new Set(ast(s).deadFighters);
  if (type === 'pit') {
    const want = [['common', 'uncommon'], ['uncommon', 'rare'], ['rare', 'epic'], ['epic', 'mythic', 'legendary']][br];
    let pool = all('beast').filter(b => want.includes(b.rarity));
    if (!pool.length) pool = all('beast');
    if (pool.length) {
      const b = pool[Math.floor(rand(s) * pool.length)];
      return { ids: [b.id], name: b.name, stats: { ...b.stats }, enemy: find('enemy', b.id) || find('beast', b.id) ? b.id : undefined, honor: 0 };
    }
    return genOpp(s, br);
  }
  const bracket = BRACKETS[type === 'champion' ? 3 : type === 'exhibition' ? Math.floor(rand(s) * (br + 1)) : br];
  const pool = all('arenaFighter').filter(f => f.bracket === bracket && !dead.has(f.id));
  if (!pool.length) return genOpp(s, BRACKETS.indexOf(bracket));
  if (type === 'champion' && !ast(s).title.held) return fromFighter([...pool].sort((x, y) => rating(y.stats) - rating(x.stats))[0]);
  const one = () => fromFighter(pool[Math.floor(rand(s) * pool.length)]);
  if (type !== 'team') return one();
  const x = one(), y = one();
  return { ids: [...x.ids, ...y.ids], name: x.ids[0] === y.ids[0] ? x.name : `${x.name} & ${y.name}`, stats: add(x.stats, y.stats), enemy: x.enemy, honor: Math.min(x.honor, y.honor) };
}

// ------------------------------------------------------------------ one fight
/** Run one fight through the `combat` op (Agent L) when it and a matching enemy entry exist, else a simple fallback. */
export function resolveFight(s: RunState, type: FightType, style: 'showy' | 'efficient', opp: Opponent, ctx: Ctx): boolean {
  const a = ast(s);
  a.current = { type, style };
  const deadly = type === 'death';
  let won: boolean;
  try {
    if (opp.enemy && REG.effects.has('combat')) {
      delete s.flags._arena_won;
      const eff = { op: 'combat', enemy: opp.enemy, context: type === 'pit' ? 'arena_pit' : 'arena', deadly, onWin: [{ op: 'flag', id: '_arena_won' }] } as Effect;
      applyEffects(s, [eff], ctx);
      won = !!s.flags._arena_won;
      delete s.flags._arena_won;
    } else {
      let mine = heroStats(s);
      if (type === 'team') for (const c of companions(s)) mine = add(mine, c.stats);
      if (type === 'pit') mine = (pitBeasts(s) ?? []).map(b => b.stats).sort((x, y) => rating(y) - rating(x))[0] ?? mine;
      const p = winProb(rating(mine), rating(opp.stats)) * (style === 'showy' ? 0.85 : 1);
      won = chance(s, p);
      if (!won && type !== 'pit' && type !== 'exhibition') {
        const hp = s.res.health;
        if (hp) {
          if (deadly && chance(s, 0.5)) hp.cur = 0;
          else hp.cur = Math.max(1, hp.cur - Math.round(resMax(s, 'health') * (deadly ? 0.6 : 0.25)));
        }
      }
    }
  } finally { a.current = undefined; }
  return won;
}

// ------------------------------------------------------------------ the fight action
export function fight(s: RunState, p: FightParams, ctx: Ctx): string {
  const a = ast(s);
  if (a.bracket < 0) { a.bracket = 0; log(s, 'You sign the Bronze bracket roll.', 'info'); }
  const br = a.bracket, type = p.type, style = p.style ?? 'efficient';
  a.fightsThisSeason++; a.lastFightTurn = s.clock.turn;
  if (type === 'champion') a.title.lastBoutTurn = s.clock.turn;
  const opp = chooseOpponent(s, type, br);
  bump(s, 'arenaFights');
  if (p.throw) return throwFight(s, type, opp, ctx);
  const won = resolveFight(s, type, style, opp, ctx);
  if (s.status !== 'active') return `${opp.name} was your last opponent.`;
  const winFame = BRACKET_FAME[br] * TYPE_MULT[type] * (style === 'showy' ? (type === 'exhibition' ? 2 : 1.5) : 1);
  if (!won) {
    a.losses++; bump(s, 'arenaLosses');
    if (style === 'showy') addM(s, 'fame', winFame * 0.5 * ctx.scale, ctx);
    if (a.title.held) {
      a.title.defenses = 0;
      if (type === 'champion') { a.title.held = false; log(s, `${opp.name} takes your title.`, 'bad'); }
    }
    return `${opp.name} beats you${style === 'showy' ? ', but the crowd loved the show' : ''}.`;
  }
  a.wins++; bump(s, 'arenaWins'); bump(s, `arenaWins_${type}`);
  applyEffects(s, [{ op: 'gold', amount: Math.round(BRACKET_GOLD[br] * TYPE_MULT[type]), scale: true }], ctx);
  addM(s, 'fame', winFame * ctx.scale, ctx);
  if (type === 'duel' || type === 'team' || type === 'champion') addM(s, 'honor', 1, ctx);
  if (br >= 2 && type !== 'exhibition') addM(s, 'prestige', (br === 3 ? 4 : 2) * ctx.scale, ctx);
  if (br >= 2 && type !== 'exhibition' && chance(s, 0.2)) prize(s, ctx);
  const ev = all('arenaEvent').find(e => e.type === type && (!e.bracket || e.bracket === BRACKETS[br]) && evalCond(s, e.cond));
  if (ev) applyEffects(s, ev.rewards, ctx);
  if (type !== 'pit' && type !== 'exhibition') a.spareOffer = { name: opp.name, type, bracket: br, turn: s.clock.turn };
  let msg = `You defeat ${opp.name}.`;
  if (type === 'champion') {
    if (!a.title.held) {
      a.title.held = true; a.title.defenses = 0; a.title.won++; bump(s, 'arenaTitles');
      grantFeat(s, 'arena_champion', ctx);
      msg += ' You are the Champion of the Grand Colosseum!';
      log(s, 'The Grand Colosseum crowns you its Champion.', 'gold');
    } else { a.title.defenses++; msg += ` Title defended (${a.title.defenses}/${GRAND_CHAMPION_DEFENSES}).`; }
  } else if (type !== 'exhibition') {
    a.winsInBracket++;
    const up = tryAdvance(s);
    if (up) msg += ` You advance to the ${up} bracket.`;
  }
  return msg;
}
export function tryAdvance(s: RunState): string | undefined {
  const a = ast(s);
  if (a.bracket < 0 || a.bracket >= 3) return undefined;
  if (a.winsInBracket < WINS_TO_ADVANCE[a.bracket]) return undefined;
  if (meter(s, 'fame') < FAME_TO_ENTER[a.bracket + 1]) return undefined;
  a.bracket++; a.winsInBracket = 0;
  const name = BRACKETS[a.bracket];
  log(s, `You rise to the ${name[0].toUpperCase() + name.slice(1)} bracket.`, 'good');
  return name;
}
/** Requirements still missing for the next bracket (UI). */
export function nextBracketNeeds(s: RunState) {
  const a = ast(s);
  if (a.bracket >= 3) return undefined;
  const b = Math.max(0, a.bracket);
  return { next: BRACKETS[a.bracket + 1], wins: Math.max(0, WINS_TO_ADVANCE[b] - a.winsInBracket), fame: Math.max(0, FAME_TO_ENTER[a.bracket + 1] - meter(s, 'fame')) };
}
function prize(s: RunState, ctx: Ctx) {
  const items = all('item').filter(i => i.tags.includes('arena_prize'));
  if (!items.length) return;
  const it = items[Math.floor(rand(s) * items.length)];
  applyEffects(s, [{ op: 'item', id: it.id }], ctx);
}
export function grantFeat(s: RunState, id: string, ctx: Ctx): boolean {
  if (!REG.effects.has('feat') || !find('feat', id)) return false;
  applyEffects(s, [{ op: 'feat', id }], ctx);
  return true;
}

/** Post-win choice: spare the yielded foe (Honor) or finish them (crowd's bloodlust: Fame, Infamy, Honor loss). */
export function spare(s: RunState, doSpare: boolean, ctx: Ctx): string {
  const a = ast(s);
  const o = a.spareOffer!;
  a.spareOffer = undefined;
  if (doSpare) {
    addM(s, 'honor', o.type === 'death' ? 5 : 3, ctx); addM(s, 'morality', 2, ctx);
    bump(s, 'arenaSpared');
    return `You lower your blade and help ${o.name} up. The honorable remember it.`;
  }
  addM(s, 'fame', BRACKET_FAME[o.bracket] * 0.5, ctx);
  addM(s, 'honor', -8, ctx); addM(s, 'infamy', 4, ctx); addM(s, 'morality', -5, ctx);
  bump(s, 'arenaKills');
  return `You finish ${o.name} as the crowd howls.`;
}

/** Throwing a fight for a gambler's purse: gold now, Honor loss; ban and Fame loss if discovered. */
function throwFight(s: RunState, type: FightType, opp: Opponent, ctx: Ctx): string {
  const a = ast(s);
  const br = a.bracket;
  a.throwsTotal++; a.losses++; bump(s, 'arenaThrown'); bump(s, 'arenaLosses');
  applyEffects(s, [{ op: 'gold', amount: Math.round(BRACKET_GOLD[br] * TYPE_MULT[type] * 2) }], ctx);
  addM(s, 'honor', -6, ctx);
  if (a.title.held) { a.title.defenses = 0; if (type === 'champion') a.title.held = false; }
  if (chance(s, Math.min(0.8, 0.25 + 0.15 * a.throwsCaught))) {
    a.throwsCaught++;
    addM(s, 'fame', -10 * (br + 1), ctx); addM(s, 'honor', -6, ctx);
    ban(s, BAN_SEASONS * a.throwsCaught, 'The arena masters prove you threw the fight.');
    return `You go down to ${opp.name} on cue — and are found out.`;
  }
  return `You go down to ${opp.name} on cue. Nobody seems to notice.`;
}

// ------------------------------------------------------------------ royal tournament & Grand Champion
export const TOURNAMENT_SEASON = 'summer';
export function tournamentAvailable(s: RunState): true | string {
  if (arenaKind(s) !== 'grand') return 'hidden';
  const a = ast(s);
  if (s.flags.arena_banned) return 'You are banned from the arena.';
  if (!evalCond(s, { season: TOURNAMENT_SEASON })) return 'The royal tournament is held each summer.';
  if (a.tournamentYear === year(s)) return 'You already entered this year.';
  if (a.bracket < 1) return 'Only Silver bracket fighters and above are invited.';
  if ((s.res.health?.cur ?? 0) < resMax(s, 'health') * 0.5) return 'You are too hurt to enter.';
  return true;
}
export function tournament(s: RunState, style: 'showy' | 'efficient', ctx: Ctx): string {
  const a = ast(s);
  a.tournamentYear = year(s);
  bump(s, 'arenaTournaments');
  const rounds: [FightType, number][] = [['duel', 2], ['duel', 2], ['duel', 3]];
  let n = 0;
  for (const [type, br] of rounds) {
    const opp = chooseOpponent(s, type, br);
    if (!resolveFight(s, type, style, opp, ctx) || s.status !== 'active') break;
    n++;
    addM(s, 'fame', 8 * ctx.scale * (style === 'showy' ? 1.5 : 1), ctx);
  }
  if (s.status !== 'active') return 'The tournament was your last.';
  if (n < rounds.length) return `You are knocked out in round ${n + 1} of the royal tournament.`;
  bump(s, 'arenaTournamentWins');
  applyEffects(s, [{ op: 'gold', amount: 500 }], ctx);
  addM(s, 'prestige', 15, ctx);
  if (!grantFeat(s, 'royal_tournament', ctx)) addM(s, 'fame', 40, ctx); // a Great feat is worth 40 Fame
  let knight = '';
  if (REG.effects.has('nobleRank') && find('nobleRank', 'knight') && find('meter', 'noble_rank') && getMeter(s, 'noble_rank') < 1 && meter(s, 'honor') >= 10) {
    applyEffects(s, [{ op: 'nobleRank', to: 'knight' }], ctx);
    knight = ' The monarch dubs you a Knight of the realm.';
  }
  log(s, `You win the royal tournament!${knight}`, 'gold');
  return `You win the royal tournament!${knight}`;
}
export function retireAvailable(s: RunState): true | string {
  const a = ast(s);
  if (!a.title.held) return 'hidden';
  if (a.title.defenses < GRAND_CHAMPION_DEFENSES) return `Defend your title ${GRAND_CHAMPION_DEFENSES - a.title.defenses} more time(s) without a loss first.`;
  return true;
}
export function retire(s: RunState, ctx: Ctx): string {
  bump(s, 'arenaGrandChampion');
  applyEffects(s, [{ op: 'win', path: 'grand_champion', text: `${s.hero.name} hangs up their blade as the undefeated Grand Champion of the Colosseum.` }], ctx);
  return 'You retire undefeated.';
}
