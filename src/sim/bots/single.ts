/**
 * Single-minded bots: each pursues one thing and nothing else (beyond not dying of neglect). GDD §13 says none of
 * them may win more than 30% of runs.
 */
import { find } from '../../core/db';
import { pick } from '../../core/rng';
import type { RunState } from '../../core/state';
import { cardView, betLimit, arenaState } from '../../systems/arena';
import { dungeonsAt } from '../../systems/dungeons';
import { all } from '../../core/db';
import { candidatesFor, can, type Cand } from '../candidates';
import { profile } from '../policy';
import { healthFrac, resFrac, stepToward, whereService } from '../world';
import { bestContract, survival } from './common';
import { CLASS_CFG } from './sensible';
import type { Bot, Decision } from './types';

const dec = (c: Cand): Decision => ({ id: c.id, params: c.params });
const firstOf = (s: RunState, ids: string[]): Decision | undefined => {
  for (const id of ids) { const c = candidatesFor(s, id)[0]; if (c) return dec(c); }
  return undefined;
};

export const greedyGoldBot: Bot = {
  id: 'greedy_gold',
  weights: profile({ gold: 3, xp: 0.05, fame: 0.05, prestige: 0, influence: 0.1, honor: 0, infamy: -0.2, morality: 0, chain: 5, doom: -0.5, feat: 2 }),
  act(s) {
    const sv = survival(s, 0.25); if (sv) return sv;
    if (s.clock.slot === 0 && can(s, 'smith_take_order')) return { id: 'smith_take_order' };
    const bc = bestContract(s, 0.3, true); if (bc) return dec(bc.cand);
    const sell = firstOf(s, ['alchemy_sell', 'smith_sell', 'alchemy_transmute']); if (sell) return sell;
    const brew = candidatesFor(s, 'alchemy_brew')[0]; if (brew) return dec(brew);
    if (healthFrac(s) > 0.6) { const f = candidatesFor(s, 'arena_fight').find(c => c.params.type === 'duel' && c.params.style === 'efficient'); if (f) return dec(f); }
    // go where the money is: the nearest city with a contract board and an arena
    if (find('location', s.location)?.kind !== 'city') { const st = stepToward(s, all('location').filter(l => l.kind === 'city').map(l => l.id)); if (st) return { id: 'travel', params: { to: st.to } }; }
    if (can(s, 'explore')) return { id: 'explore' };
    return { id: 'end_season' };
  },
};

export const pureStudyBot: Bot = {
  id: 'pure_study',
  weights: profile({ gold: 0.3, xp: 3, chain: 5, doom: -0.5, fame: 0.05, influence: 0.05 }),
  act(s, ctx) {
    const sv = survival(s, 0.3); if (sv) return sv;
    const cfg = CLASS_CFG[s.hero.class];
    const opts = cfg.train(s, ctx.mem as any).filter(o => !/sell|arena_fight|explore/.test(o.d.id));
    // breakthroughs are part of studying
    for (const id of ['magic_breakthrough', 'martial_trial', 'alchemy_breakthrough', 'smith_masterpiece']) {
      const c = candidatesFor(s, id)[0]; if (c) opts.push({ d: dec(c), score: 50 });
    }
    opts.sort((a, b) => b.score - a.score);
    if (opts[0]) return opts[0].d;
    if (can(s, 'rest') && healthFrac(s) < 0.9) return { id: 'rest' };
    return { id: 'end_season' };
  },
};

export const combatHeavyBot: Bot = {
  id: 'combat_heavy',
  weights: profile({ fight: 2, gold: 0.5, xp: 0.5, fame: 1, death: -800 }),
  act(s) {
    const sv = survival(s, 0.3); if (sv) return sv;
    if (can(s, 'arena_spare', { spare: false })) return { id: 'arena_spare', params: { spare: false } };
    if (can(s, 'arena_retire')) return { id: 'arena_retire' };
    if (can(s, 'martial_saint')) return { id: 'martial_saint' };
    const fights = candidatesFor(s, 'arena_fight').filter(c => c.params.style === 'showy');
    const order = ['champion', 'death', 'duel', 'pit', 'team', 'exhibition'];
    fights.sort((a, b) => order.indexOf(a.params.type) - order.indexOf(b.params.type));
    if (fights[0] && healthFrac(s) > 0.5) return dec(fights[0]);
    if (s.clock.slot === 0 && can(s, 'arena_tournament')) return { id: 'arena_tournament' };
    const dg = candidatesFor(s, 'dungeon_enter');
    if (dg.length && healthFrac(s) > 0.8) return dec(dg[0]);
    const mt = candidatesFor(s, 'martial_trial')[0]; if (mt) return dec(mt);
    // travel between arenas and dungeons
    const targets = [...whereService('arena'), ...all('dungeon').map(d => d.location)];
    if (!targets.includes(s.location) || (!fights.length && !dg.length)) {
      const st = stepToward(s, targets.filter(t => t !== s.location)); if (st && resFrac(s, 'stamina') > 0.2) return { id: 'travel', params: { to: st.to } };
    }
    const drill = firstOf(s, ['martial_drill', 'magic_practice']); if (drill) return drill;
    return { id: 'rest' };
  },
};

const SOCIAL_ACTS = ['social_introduce', 'social_secrets', 'social_lend_influence', 'social_learn', 'social_companion', 'social_rumors', 'social_vouch', 'social_gift', 'social_visit'];
export const socialBot: Bot = {
  id: 'social',
  weights: profile({ gold: 0.3, influence: 3, fame: 1, prestige: 1, reputation: 1, xp: 0.1, chain: 5, doom: -0.5 }),
  act(s, ctx) {
    const sv = survival(s, 0.3); if (sv) return sv;
    for (const id of SOCIAL_ACTS) {
      const cs = candidatesFor(s, id).filter(c => id !== 'social_gift' || s.gold > 40);
      if (cs.length) return dec(pick(ctx.rng, cs));
    }
    if (can(s, 'standing:host_gala')) return { id: 'standing:host_gala' };
    // meet new people in other settlements
    const towns = all('location').filter(l => (l.kind === 'city' || l.kind === 'town') && l.id !== s.location).map(l => l.id);
    const st = stepToward(s, [pick(ctx.rng, towns)]); if (st) return { id: 'travel', params: { to: st.to } };
    return { id: 'end_season' };
  },
};

/** Gambler: lives at the arena, bets blind on every card (favourite or a coin flip), borrows from sharks when broke. */
export function gamblerBot(informed = false): Bot {
  return {
    id: informed ? 'gambler_informed' : 'gambler',
    weights: profile({ gold: 2, chain: 5, doom: -0.5 }),
    act(s, ctx) {
      const sv = survival(s, 0.25); if (sv) return sv;
      const card = cardView(s);
      if (!card) {
        const st = stepToward(s, whereService('arena')); if (st) return { id: 'travel', params: { to: st.to } };
        return { id: 'end_season' };
      }
      const a = arenaState(s) as { betsThisSeason: number };
      if (informed) {
        // scout both sides of a couple of bouts first, then bet only on a believed edge
        const unscouted = card.bouts.flatMap(b => (['a', 'b'] as const).filter(sd => b[sd].intel < 2).map(sd => ({ bout: b.i, side: sd })));
        const scouted = (ctx.mem.scoutTurn === s.clock.turn ? ctx.mem.scouts : 0) as number;
        if (unscouted.length && scouted < 2 && s.gold >= 5 && can(s, 'arena_scout', unscouted[0])) {
          ctx.mem.scoutTurn = s.clock.turn; ctx.mem.scouts = scouted + 1;
          return { id: 'arena_scout', params: unscouted[0] };
        }
      }
      if (a.betsThisSeason < 3 && s.gold > 2) {
        const stake = Math.max(1, Math.min(betLimit(s), Math.floor(s.gold * 0.3)));
        let pickB: { bout: number; side: 'a' | 'b' } | undefined;
        if (informed) {
          let best = 0;
          for (const b of card.bouts) for (const sd of ['a', 'b'] as const) {
            const v = b[sd];
            const p = v.exact ?? (v.lo !== undefined ? v.lo : undefined);
            if (p === undefined) continue;
            const ev = p * v.odds - 1;
            if (ev > best) { best = ev; pickB = { bout: b.i, side: sd }; }
          }
        } else {
          const b = pick(ctx.rng, card.bouts);
          pickB = { bout: b.i, side: ctx.rng.rng % 2 ? (b.a.odds <= b.b.odds ? 'a' : 'b') : pick(ctx.rng, ['a', 'b'] as const) };
        }
        if (pickB) {
          const p = { bout: pickB.bout, kind: 'winner', pick: pickB.side, stake };
          if (can(s, 'arena_bet', p)) return { id: 'arena_bet', params: p };
        }
      }
      if (s.gold < 10 && !informed) { for (const amt of [100, 50, 20]) if (can(s, 'arena_loan', { amount: amt })) return { id: 'arena_loan', params: { amount: amt } }; }
      if (can(s, 'arena_listen') && ctx.mem.listenTurn !== s.clock.turn) { ctx.mem.listenTurn = s.clock.turn; return { id: 'arena_listen' }; }
      return { id: 'end_season' };
    },
  };
}
void dungeonsAt;
