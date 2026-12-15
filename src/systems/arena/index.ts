/**
 * Agent K — Colosseum & gambling (§19).
 * Op `arenaInvite`, condition `arenaBracket`, actions (arena_*), season hooks, combat provider ('arena'), deck provider.
 */
import { z } from 'zod';
import { installOptions } from './options';
import {
  registerAction, registerCondition, registerDeckProvider, registerEffect, registerSeasonHook,
} from '../../core/registry';
import { registerCombatProvider } from '../../core/combat';
import { applyEffects } from '../../core/effects';
import { log } from '../../core/state';
import { getCard } from './card';
import {
  betAvailable, borrow, fixAvailable, fixBout, listen as listenRumors, placeBet, scout, settle, sharkAvailable, type BetParams, type FixParams,
} from './betting';
import {
  fight, fightAvailable, retire, retireAvailable, spare, tournament, tournamentAvailable, tryAdvance, type FightParams,
} from './fighting';
import {
  arenaKind, ast, bracketIndex, BRACKETS, FIGHT_TYPES, gamblingAllowed, SPONSOR, TITLE_SPONSOR, PERMANENT,
} from './state';

const O = 'arena';
const BracketZ = z.enum(BRACKETS);

export function install() {
  installOptions();
  // ------------------------------------------------------------ op & condition
  registerEffect('arenaInvite', (s, e, c) => {
    const a = ast(s);
    const to = bracketIndex(e.bracket ?? 'bronze');
    s.flags.arena_invited = true;
    if (to > a.bracket) {
      a.bracket = to; a.winsInBracket = 0;
      c.notes.push(`Invited to the ${BRACKETS[to]} bracket`);
      log(s, `An arena master invites you to fight in the ${BRACKETS[to]} bracket.`, 'good');
    }
  }, { owner: O, schema: z.object({ op: z.literal('arenaInvite'), bracket: BracketZ.optional() }).strict() });
  registerCondition('arenaBracket', (s, a: { min?: string }) => {
    const b = ast(s).bracket;
    return b >= 0 && b >= bracketIndex(a.min ?? 'bronze');
  }, { owner: O, schema: z.object({ min: BracketZ.optional() }).strict() });

  // ------------------------------------------------------------ betting & information
  registerAction<BetParams>({
    id: 'arena_bet', name: 'Place a wager', category: 'arena', slots: 0,
    desc: 'Bet on this season\'s fight card. The house always takes its cut; only knowledge beats it.',
    available: (s, p) => {
      if (!arenaKind(s)) return 'hidden';
      if (!gamblingAllowed(s)) return 'Gambling is outlawed here.';
      return betAvailable(s, p);
    },
    run: (s, p) => ({ ok: true, msg: placeBet(s, p) }),
  });
  registerAction<{ bout: number; side: 'a' | 'b' }>({
    id: 'arena_scout', name: 'Scout a fighter', category: 'arena', slots: 1, fatigueKey: 'arena_scout',
    desc: 'Watch a fighter train and talk to their handlers. Costs a little silver for drinks.',
    available: (s, p) => {
      const card = getCard(s);
      if (!card) return 'hidden';
      if (!p || !card.bouts[p.bout] || (p.side !== 'a' && p.side !== 'b')) return 'Choose a fighter';
      return s.gold >= 5 ? true : 'You need 5 gold for drinks and bribes.';
    },
    run: (s, p, ctx) => { s.gold -= 5; return { ok: true, msg: scout(s, p, ctx) }; },
  });
  registerAction({
    id: 'arena_listen', name: 'Listen in the stands', category: 'arena', slots: 1, fatigueKey: 'arena_listen',
    desc: 'Gossip and rumors about this season\'s fighters.',
    available: s => (getCard(s) ? true : 'hidden'),
    run: s => ({ ok: true, msg: listenRumors(s) }),
  });
  registerAction<FixParams>({
    id: 'arena_fix', name: 'Fix a bout', category: 'arena', slots: 1,
    desc: 'Bribe or poison a fighter so they lose. A crime: Infamy, and ruin if you are caught.',
    available: (s, p) => fixAvailable(s, p),
    run: (s, p, ctx) => ({ ok: true, msg: fixBout(s, p, ctx) }),
  });
  registerAction<{ amount: number }>({
    id: 'arena_loan', name: 'Borrow from a loan shark', category: 'arena', slots: 0,
    desc: 'Easy money near the betting windows. You owe 30% more, and debt left unpaid ends lives.',
    available: (s, p) => sharkAvailable(s, p),
    run: (s, p) => ({ ok: true, msg: borrow(s, Math.floor(p.amount)) }),
  });

  // ------------------------------------------------------------ fighting
  registerAction<FightParams>({
    id: 'arena_fight', name: 'Fight in the arena', category: 'arena', fatigueKey: 'arena_fight',
    desc: 'Duel, team fight, beast pit, death match, exhibition or title bout. Showy fighting wins Fame even in defeat.',
    slots: (_s, p) => (p?.type === 'death' ? 2 : 1),
    available: (s, p) => {
      if (p?.type && !(FIGHT_TYPES as readonly string[]).includes(p.type)) return 'Unknown fight type';
      return fightAvailable(s, p);
    },
    run: (s, p, ctx) => ({ ok: true, msg: fight(s, p, ctx) }),
  });
  registerAction<{ spare: boolean }>({
    id: 'arena_spare', name: 'Spare or finish your foe', category: 'arena', slots: 0,
    available: s => { const o = ast(s).spareOffer; return o && o.turn === s.clock.turn ? true : 'hidden'; },
    run: (s, p, ctx) => ({ ok: true, msg: spare(s, p?.spare !== false, ctx) }),
  });
  registerAction<{ style?: 'showy' | 'efficient' }>({
    id: 'arena_tournament', name: 'Enter the royal tournament', category: 'arena', slots: 4, fatigueKey: 'arena_tournament',
    desc: 'Once a year, in summer, at the Grand Colosseum. Three rounds; the winner earns a Great feat and may be knighted.',
    available: s => tournamentAvailable(s),
    run: (s, p, ctx) => ({ ok: true, msg: tournament(s, p?.style ?? 'efficient', ctx) }),
  });
  registerAction({
    id: 'arena_retire', name: 'Retire undefeated', category: 'arena', slots: 0,
    desc: 'Lay down the Champion\'s title while still unbeaten and become Grand Champion.',
    available: s => retireAvailable(s),
    run: (s, _p, ctx) => ({ ok: true, msg: retire(s, ctx) }),
  });

  // ------------------------------------------------------------ hooks
  registerSeasonHook('arena:settle', 600, settle);
  registerSeasonHook('arena:season', 610, s => {
    const a = ast(s);
    a.fightsThisSeason = 0; a.betsThisSeason = 0; a.spareOffer = undefined;
    if (s.flags.arena_banned && a.bannedUntil <= s.clock.turn) { delete s.flags.arena_banned; log(s, 'Your arena ban is lifted.', 'info'); }
    if (a.sharkLent > 0 && s.debt.amount <= 0) a.sharkLent = 0;
    // sponsors pay while you are ranked (Silver+) and active (fought in the last 4 seasons)
    const banned = a.bannedUntil > s.clock.turn;
    if (!banned && a.bracket >= 1 && s.clock.turn - a.lastFightTurn <= 4) {
      const pay = SPONSOR[a.bracket] + (a.title.held ? TITLE_SPONSOR : 0);
      if (pay > 0) { applyEffects(s, [{ op: 'gold', amount: pay }]); log(s, `Your arena sponsors pay ${pay} gold.`, 'gold'); }
    }
    tryAdvance(s); // Fame may have caught up with wins
  });
  /** deck keys: 'arena' at any arena; 'arena_suspicion' while the house is watching you */
  registerDeckProvider(s => {
    if (!arenaKind(s)) return [];
    const a = ast(s);
    return a.suspicionUntil > s.clock.turn || a.streak >= 3 ? ['arena', 'arena_suspicion'] : ['arena'];
  });
  /** crowd favor: a showy fighter takes risks (lower defense) */
  registerCombatProvider({
    id: 'arena',
    stats: s => ((s.sys.arena as { current?: { style: string } } | undefined)?.current?.style === 'showy' ? { def: -3, atk: -1 } : {}),
  });
}

export { cardView, getCard } from './card';
export { nextBracketNeeds } from './fighting';
export { ast as arenaState, betLimit } from './state';
export { PERMANENT };
