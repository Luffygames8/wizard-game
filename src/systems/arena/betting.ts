/** Betting, information edge actions, fixing, loan sharks, settlement and suspicion (§19.1). */
import { find } from '../../core/db';
import { addMeter } from '../../core/meters';
import { applyEffects, newCtx } from '../../core/effects';
import { rollCheck } from '../../core/checks';
import { drawEvent } from '../../core/events';
import { REG, type Ctx } from '../../core/registry';
import { chance, rand } from '../../core/rng';
import { bump, log, type RunState } from '../../core/state';
import { getCard, INTEL, sideKey } from './card';
import { payoutMult, resolveBout } from './odds';
import {
  ast, BAN_SEASONS, BETS_PER_SEASON, betLimit, BRACKETS, BRIBE_COST, PERMANENT, SHARK_LIMIT_MULT, SHARK_RATE,
  type Bet, type BetKind, type Card, type Method,
} from './state';

/** Change a standing meter if that meter exists in content. */
export function addM(s: RunState, id: string, amount: number, ctx?: Ctx) {
  if (!find('meter', id) || !amount) return 0;
  const d = addMeter(s, id, amount);
  if (ctx && Math.round(d)) ctx.notes.push(`${find('meter', id)!.name} ${d > 0 ? '+' : ''}${Math.round(d)}`);
  return d;
}
export function ban(s: RunState, seasons: number, why: string) {
  const a = ast(s);
  a.bannedUntil = Math.max(a.bannedUntil, seasons >= PERMANENT ? PERMANENT : s.clock.turn + seasons);
  s.flags.arena_banned = true;
  if (a.title.held) { a.title.held = false; a.title.defenses = 0; }
  log(s, `${why} You are banned from the arenas${a.bannedUntil >= PERMANENT ? ' for life' : ` for ${seasons} seasons`}.`, 'bad');
}

// ------------------------------------------------------------------ bets
export interface BetParams { bout: number; kind: BetKind; pick: string; stake: number }
export function betAvailable(s: RunState, p?: Partial<BetParams>): true | string {
  const card = getCard(s);
  if (!card) return 'hidden';
  if (s.flags.arena_banned) return 'You are banned from the arena.';
  const a = ast(s);
  if (a.betsThisSeason >= BETS_PER_SEASON) return `The bookmakers take at most ${BETS_PER_SEASON} wagers from you a season.`;
  if (!p || p.bout === undefined) return 'Choose a bout';
  const b = card.bouts[p.bout];
  if (!b) return 'No such bout';
  const stake = Math.floor(p.stake ?? 0);
  if (stake < 1) return 'Choose a stake';
  const lim = betLimit(s);
  if (stake > lim) return `The house won't take more than ${lim} gold from someone of your station.`;
  if (stake > s.gold) return 'Not enough gold';
  const odds = betOdds(card, p.bout, p.kind ?? 'winner', p.pick ?? '');
  if (!odds) return 'That line is not offered';
  return true;
}
export function betOdds(card: Card, bout: number, kind: BetKind, pick: string): number {
  const b = card.bouts[bout];
  if (!b) return 0;
  if (kind === 'winner') return pick === 'a' || pick === 'b' ? b.odds[pick] : 0;
  if (kind === 'method') return b.methodOdds[pick as Method] ?? 0;
  return b.upset.odds;
}
export function placeBet(s: RunState, p: BetParams): string {
  const card = getCard(s)!;
  const a = ast(s);
  const stake = Math.floor(p.stake);
  const odds = betOdds(card, p.bout, p.kind, p.pick);
  s.gold -= stake;
  a.betsThisSeason++;
  a.bets.push({ card: card.key, loc: card.loc, turn: card.turn, bout: p.bout, kind: p.kind, pick: p.kind === 'upset' ? card.bouts[p.bout].upset.side : p.pick, stake, odds });
  bump(s, 'arenaBets'); bump(s, 'arenaStaked', stake);
  return `You stake ${stake} gold at ${odds.toFixed(2)}.`;
}

// ------------------------------------------------------------------ information
/** Scout one side of a bout: a check decides how much you learn. Repeated scouting (low ctx.scale) learns less. */
export function scout(s: RunState, p: { bout: number; side: 'a' | 'b' }, ctx: Ctx): string {
  const card = getCard(s)!;
  const r = rollCheck(s, { dc: 12, using: [{ attr: 'intellect' }, { attr: 'agility' }, { attr: 'charisma' }], label: 'arena_scout' });
  let lvl: number = r.tier === 'crit' ? INTEL.exact : r.tier === 'success' ? INTEL.scouted : INTEL.rumor;
  if (ctx.scale < 0.5) lvl = Math.min(lvl, INTEL.rumor);
  const k = sideKey(p.bout, p.side);
  card.intel[k] = Math.max(card.intel[k] ?? 0, lvl);
  bump(s, 'arenaScouted');
  const name = card.bouts[p.bout][p.side].name;
  return lvl === INTEL.exact ? `You learn everything about ${name}'s condition.` : lvl === INTEL.scouted ? `You get a good read on ${name}.` : `You pick up only gossip about ${name}.`;
}
/** Listen to arena gossip: rumor-level intel on two random sides of this season's card. */
export function listen(s: RunState): string {
  const card = getCard(s)!;
  const keys = card.bouts.flatMap(b => [sideKey(b.i, 'a'), sideKey(b.i, 'b')]).filter(k => !(card.intel[k] > 0));
  const got: string[] = [];
  for (let i = 0; i < 2 && keys.length; i++) {
    const k = keys.splice(Math.floor(rand(s) * keys.length), 1)[0];
    card.intel[k] = INTEL.rumor;
    const [bi, sd] = k.split(':');
    got.push(card.bouts[+bi][sd as 'a' | 'b'].name);
  }
  return got.length ? `The stands buzz about ${got.join(' and ')}.` : 'Nothing new in the stands.';
}

// ------------------------------------------------------------------ fixing (a crime)
export interface FixParams { bout: number; side: 'a' | 'b'; method: 'bribe' | 'poison' }
export function poisonItem(s: RunState) {
  return s.inventory.find(i => i.qty > 0 && (find('item', i.id)?.tags.includes('poison') ?? false));
}
export function fixAvailable(s: RunState, p?: Partial<FixParams>): true | string {
  const card = getCard(s);
  if (!card) return 'hidden';
  if (s.flags.arena_banned) return 'You are banned from the arena.';
  if (!p || p.bout === undefined || !p.side) return 'Choose a bout and the side that must lose';
  const b = card.bouts[p.bout];
  if (!b) return 'No such bout';
  if (b.fix) return 'That bout is already arranged.';
  if (p.method === 'poison') return poisonItem(s) ? true : 'You need a poison.';
  if (s.gold < bribeCost(card, p.bout)) return 'Not enough gold for the bribe';
  return true;
}
export const bribeCost = (card: Card, bout: number) => BRIBE_COST[BRACKETS.indexOf(card.bouts[bout].bracket)];
export function fixBout(s: RunState, p: FixParams, ctx: Ctx): string {
  const card = getCard(s)!;
  const b = card.bouts[p.bout];
  const a = ast(s);
  const victim = b[p.side];
  a.fixesTotal++;
  bump(s, 'arenaFixes');
  let ok: boolean;
  if (p.method === 'bribe') {
    const cost = bribeCost(card, p.bout);
    s.gold -= cost; ctx.notes.push(`−${cost} gold`);
    const honor = Math.max(0, ...victim.ids.map(id => find('arenaFighter', id)?.honor ?? 0));
    ok = rollCheck(s, { dc: 10 + Math.floor(honor / 10), using: [{ attr: 'charisma' }], label: 'arena_bribe' }).tier !== 'fail';
    addM(s, 'infamy', 3, ctx);
    if (!ok) {
      log(s, `${victim.name} pockets nothing and refuses your offer.`, 'bad');
      if (chance(s, 0.3)) caught(s, 'bribe', `${victim.name} reports your bribe to the arena masters.`, ctx);
      return 'The bribe is refused.';
    }
  } else {
    const it = poisonItem(s)!;
    applyEffects(s, [{ op: 'item', id: it.id, qty: -1 }], ctx);
    addM(s, 'infamy', 5, ctx); addM(s, 'morality', -6, ctx);
    ok = rollCheck(s, { dc: 14, using: [{ attr: 'agility' }, { alchemy: true }], label: 'arena_poison' }).tier !== 'fail';
    if (!ok) {
      if (chance(s, 0.5)) caught(s, 'poison', `A handler sees you near ${victim.name}'s water skin.`, ctx);
      return 'You could not get close enough.';
    }
  }
  b.fix = { side: p.side, kind: p.method };
  a.fixes.push({ card: card.key, loc: card.loc, turn: card.turn, bout: p.bout, kind: p.method });
  return `${victim.name} will not win this one.`;
}
/**
 * Getting caught fixing: Honor and Fame loss, Infamy, a ban. Repeat offenders stand trial:
 * a Charisma/Influence plea, and if that fails an escape attempt; failing both is execution.
 */
export function caught(s: RunState, kind: 'bribe' | 'poison', why: string, ctx: Ctx = newCtx()) {
  const a = ast(s);
  a.caughtFixing++;
  bump(s, 'arenaFixesCaught');
  addM(s, 'honor', kind === 'poison' ? -20 : -15, ctx);
  addM(s, 'infamy', 10, ctx);
  addM(s, 'fame', -10, ctx);
  if (a.caughtFixing === 1) { ban(s, BAN_SEASONS, why); return; }
  ban(s, PERMANENT, why);
  log(s, 'As a repeat offender you are dragged before the magistrates.', 'bad');
  const plea = rollCheck(s, { dc: 14 + 2 * a.caughtFixing, using: [{ attr: 'charisma' }, { meter: 'influence', per: 0.1 }], label: 'arena_trial' });
  if (plea.tier === 'crit' || plea.tier === 'success') {
    applyEffects(s, [{ op: 'pay', amount: 200, allowDebt: true }], ctx);
    log(s, 'You talk your way down to a heavy fine.', 'info');
    return;
  }
  if (plea.tier === 'partial') {
    applyEffects(s, [{ op: 'pay', amount: 500, allowDebt: true }], ctx);
    log(s, 'The court spares your neck but takes everything it can.', 'bad');
    return;
  }
  const escape = rollCheck(s, { dc: 18, using: [{ attr: 'agility' }, { attr: 'luck' }], label: 'arena_escape' });
  if (escape.tier !== 'fail') {
    s.flags.arena_fugitive = true;
    addM(s, 'infamy', 10, ctx);
    s.gold = Math.floor(s.gold / 2);
    log(s, 'You slip your chains the night before the sentence and flee, leaving half your purse behind.', 'bad');
    return;
  }
  applyEffects(s, [{ op: 'lose', cause: 'execution', text: `${s.hero.name} is hanged before the colosseum crowd as a cheat and a poisoner.` }], ctx);
}

// ------------------------------------------------------------------ loan sharks
export function sharkAvailable(s: RunState, p?: { amount?: number }): true | string {
  const r = find('region', find('location', s.location)?.region ?? '');
  const ok = !r || r.laws.gambling || r.realm === 'underworld' || !!s.flags.underworld_contacts;
  if (!ok || !getCard(s)) return 'hidden';
  const room = betLimit(s) * SHARK_LIMIT_MULT - ast(s).sharkLent;
  if (room <= 0) return 'The sharks want their money back first.';
  if (!p?.amount || p.amount < 1) return 'Choose an amount';
  if (p.amount > room) return `They will lend you at most ${room} more.`;
  return true;
}
export function borrow(s: RunState, amount: number): string {
  const owed = Math.ceil(amount * SHARK_RATE);
  s.gold += amount;
  s.debt.amount += owed;
  delete s.flags['debt:seen'];   // new borrowing is put in front of the player again
  ast(s).sharkLent += amount;
  bump(s, 'arenaLoans', amount);
  log(s, `A smiling man lends you ${amount} gold. You owe ${owed}.`, 'info');
  return `+${amount} gold, debt +${owed}.`;
}

// ------------------------------------------------------------------ settlement (season hook)
export function settle(s: RunState) {
  const a = ast(s);
  for (const [loc, card] of Object.entries(a.cards)) {
    if (card.turn >= s.clock.turn) continue;
    const bets = a.bets.filter(b => b.card === card.key);
    const fixes = a.fixes.filter(f => f.card === card.key);
    let net = 0;
    for (const b of card.bouts) {
      b.result = resolveBout(b);
      // a fighter who loses a fight by death is gone from future cards
      if (b.result.method === 'death') {
        const loser = b[b.result.winner === 'a' ? 'b' : 'a'];
        if (loser.kind === 'fighter') for (const id of loser.ids) if (find('arenaFighter', id) && !a.deadFighters.includes(id)) a.deadFighters.push(id);
      }
    }
    for (const bet of bets) {
      const b = card.bouts[bet.bout];
      const mult = payoutMult(b, bet.kind, bet.pick, b.result!, bet.odds);
      const win = Math.floor(bet.stake * mult);
      net += win - bet.stake;
      if (win > 0) {
        s.gold += win; bump(s, 'arenaBetsWon'); bump(s, 'arenaBetWinnings', win);
        a.streak++;
        log(s, `${b.name}: your wager pays ${win} gold.`, 'gold');
      } else { a.streak = 0; log(s, `${b.name}: your ${bet.stake} gold is lost.`, 'bad'); }
    }
    a.seasonNet = net;
    for (const f of fixes) {
      const b = card.bouts[f.bout];
      const profited = bets.some(x => x.bout === f.bout && payoutMult(b, x.kind, x.pick, b.result!, x.odds) > 0);
      const p = Math.min(0.85, (f.kind === 'bribe' ? 0.2 : 0.15) + 0.1 * a.caughtFixing + (profited ? 0.15 : 0));
      if (chance(s, p)) { caught(s, f.kind, `The arena masters uncover that ${b.name} was fixed.`); if (s.status !== 'active') return; }
    }
    a.bets = a.bets.filter(b => b.card !== card.key);
    a.fixes = a.fixes.filter(f => f.card !== card.key);
    delete a.cards[loc];
    suspicion(s, net);
    if (s.status !== 'active') return;
  }
}
/** Winning streaks and big wins attract the house's suspicion or robbers (deck 'arena_suspicion'). */
export function suspicion(s: RunState, net: number) {
  const a = ast(s);
  const big = net > betLimit(s) * 3;
  if (a.streak < 3 && !big) return;
  const p = Math.min(0.6, 0.15 * Math.max(1, a.streak - 2) + (big ? 0.2 : 0));
  if (!chance(s, p)) return;
  a.streak = 0;
  bump(s, 'arenaSuspicion');
  const ev = drawEvent(s, { only: ['arena_suspicion'] });
  if (ev) { s.queue.push(ev); return; }
  if (chance(s, 0.5)) {
    a.suspicionUntil = s.clock.turn + 4;
    log(s, 'The bookmakers have noticed your luck. They halve the stakes they will take from you.', 'bad');
  } else {
    const lost = Math.floor(s.gold * 0.25);
    s.gold -= lost;
    log(s, `Thugs who saw you collect at the betting window corner you in an alley: −${lost} gold.`, 'bad');
  }
}
export const hasRevealers = () => REG.oddsRevealers.length > 0;
export type { Bet };
