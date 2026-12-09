/**
 * Targeted measurements that whole-life runs cannot isolate:
 *  - repetitionEV: the marginal value of the 1st…6th consecutive repeat of every repeatable action
 *  - arenaEV: betting EV for blind and informed strategies over many generated fight cards
 * These work on CLONED states (an analysis harness, not a bot): they may hold the clock or set intel levels on the
 * clone to isolate one mechanic. Live runs never do this.
 */
import { actionView, doAction } from '../core/actions';
import { choiceViews, choose, closeEvent } from '../core/events';
import { newRun } from '../core/run';
import { all, find } from '../core/db';
import type { RunState } from '../core/state';
import { getCard, cardView } from '../systems/arena';
import { roomView } from '../systems/dungeons';
import { candidates } from './candidates';
import { bestEventChoice } from './policy';
import { ensureBoot, runOne, CLASSES } from './sim';
import { sensibleBot } from './bots/sensible';
import { snapshot, valueDelta } from './world';
import type { BotCtx } from './bots/types';
import { hash } from '../core/rng';

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));

/** Play a sensible life up to `turn` seasons and return the live state (deterministic). */
export function midgameState(cls: string, seed: number, turn: number): RunState | undefined {
  ensureBoot();
  const bot = sensibleBot(cls);
  const s = newRun({ startAge: 16, mode: 'custom', seed, class: cls, race: 'human' });
  const ctx: BotCtx = { rng: { rng: (seed ^ hash('bot:mid')) | 0 }, mem: {} };
  for (let i = 0; i < 20000 && s.status === 'active' && (s.clock.turn < turn || s.pending || s.clock.slot !== 0); i++) {
    if (s.pending) { if (s.pending.result) closeEvent(s); else { const v = choiceViews(s); if (v.some(x => x.enabled)) choose(s, bestEventChoice(s, v, bot.weights)); else closeEvent(s); } continue; }
    if ((s.sys.dungeons as { delve?: unknown } | undefined)?.delve) return undefined;
    const d = bot.act(s, ctx);
    if (!doAction(s, d.id, d.params).ok) doAction(s, 'end_season');
  }
  return s.status === 'active' ? s : undefined;
}

const SKIP = /^(travel|fly_travel|end_season|repay_debt|use_item|alchemy_drink|smith_equip|smith_unequip|guild_join|guild_leave|academy_apply|academy_enroll|academy_drop_out|academy_leave_club|release_beast|beast_accept|beast_refuse|standing:lifestyle|appr_recall|social_dismiss|contract_accept|contract_abandon|arena_bet|arena_spare|arena_retire|magic_begin|social_found|alchemy_open_shop|alchemy_close_shop|alchemy_stock_shop|dungeon_|treat_injury|social_custodian|smith_upgrade_forge|smith_relocate_forge|standing:advance_rank|standing:coronation|guild_promotion|academy_capstone|martial_saint|appr_take)/;

export interface RepRow { action: string; cls: string; turn: number; values: number[]; gains: number[]; costs: number[]; stopped?: number }

/** Resolve any event the action started, so its EV is counted, with sensible choices. */
function settle(s: RunState) {
  for (let i = 0; i < 20 && s.pending; i++) {
    if (s.pending.result) { closeEvent(s); continue; }
    const v = choiceViews(s);
    if (!v.some(x => x.enabled)) { closeEvent(s); continue; }
    choose(s, bestEventChoice(s, v, sensibleBot(s.hero.class).weights));
  }
}
/**
 * Repeat one action 6 times in a row on a clone. The clock is held at the start of a season before each repeat (so
 * no season tick adds regen or upkeep), and per-season XP caps are cleared between repeats when `clearCaps` (this
 * isolates the repetition curve + Stagnation, which is what the "≤ 4 repeats" rule is about).
 */
export function repeatAction(base: RunState, id: string, params: unknown, clearCaps: boolean): RepRow | undefined {
  const s = clone(base);
  const row: RepRow = { action: id, cls: s.hero.class, turn: s.clock.turn, values: [], gains: [], costs: [] };
  const caps0 = { ...s.caps };
  for (let k = 0; k < 6; k++) {
    s.clock.slot = 0;
    if (clearCaps) s.caps = { ...caps0 };
    let v; try { v = actionView(s, id, params); } catch { v = undefined; }
    if (!v?.ok) { row.stopped = k; break; }
    const a = snapshot(s);
    if (!doAction(s, id, params).ok) { row.stopped = k; break; }
    settle(s);
    if (roomView(s)) { row.stopped = k + 1; break; }
    if (s.status !== 'active') { row.values.push(-1000); row.stopped = k + 1; break; }
    const d = valueDelta(a, snapshot(s));
    row.values.push(Math.round(d.total * 10) / 10);
    const gain = Math.max(0, d.gold) + Math.max(0, d.xp) + Math.max(0, d.meters) + Math.max(0, d.items) + Math.max(0, d.res);
    row.gains.push(Math.round(gain * 10) / 10);
    row.costs.push(Math.round((gain - d.total) * 10) / 10);
  }
  return row;
}

export function repetitionEV(seeds = [11, 12], turns = [20, 60], clearCaps = true): RepRow[] {
  const rows: RepRow[] = [];
  for (const cls of CLASSES) for (const seed of seeds) for (const turn of turns) {
    const s = midgameState(cls, seed, turn);
    if (!s) continue;
    const seen = new Set<string>();
    for (const c of candidates(s)) {
      if (SKIP.test(c.id) || seen.has(c.id)) continue;
      seen.add(c.id);
      const r = repeatAction(s, c.id, c.params, clearCaps);
      if (r) rows.push(r);
    }
  }
  return rows;
}
/** Collapse rows per action: mean value of each repeat index; flag positive EV at repeats 5–6. */
export function repetitionTable(rows: RepRow[]) {
  const by: Record<string, RepRow[]> = {};
  for (const r of rows) (by[r.action] ??= []).push(r);
  return Object.entries(by).map(([action, rs]) => {
    const mean = (k: number) => { const v = rs.map(r => r.values[k]).filter(x => x !== undefined); return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : null; };
    const ev = [0, 1, 2, 3, 4, 5].map(mean);
    const flag = (ev[4] ?? -1) > 0 || (ev[5] ?? -1) > 0;
    return { action, samples: rs.length, ev, flag, classes: [...new Set(rs.map(r => r.cls))].join(',') };
  }).sort((a, b) => Number(b.flag) - Number(a.flag) || (b.ev[5] ?? -99) - (a.ev[5] ?? -99));
}

// ---------------------------------------------------------------- arena betting
export interface ArenaEv { bouts: number; blindFavourite: number; blindUnderdog: number; blindCoin: number; method: number; upset: number;
  exactBetRate: number; exactEv: number; scoutedBetRate: number; scoutedEv: number; rumorBetRate: number; rumorEv: number;
  scoutedMidBetRate: number; scoutedMidEv: number; rumorMidBetRate: number; rumorMidEv: number }
/** EV per gold staked, over many generated cards (true win chance read from the card for the analysis only). */
export function arenaEV(seeds = 40, turnsPer = 12): ArenaEv {
  ensureBoot();
  const locs = all('location').filter(l => l.services.some(x => x === 'arena' || x === 'grand_arena')).map(l => l.id);
  const acc = { n: 0, fav: 0, dog: 0, coin: 0, meth: 0, methN: 0, up: 0, ex: 0, exN: 0, sc: 0, scN: 0, ru: 0, ruN: 0, scm: 0, scmN: 0, rum: 0, rumN: 0 };
  for (let seed = 1; seed <= seeds; seed++) {
    const s0 = newRun({ startAge: 16, mode: 'custom', seed: 9000 + seed, class: 'swordsman', race: 'human' });
    for (let t = 0; t < turnsPer; t++) for (const loc of locs) {
      const s = clone(s0); s.clock.turn = t * 3 + seed; s.location = loc;
      const card = getCard(s, loc); if (!card) continue;
      for (const b of card.bouts) {
        const pa = b.p, pb = 1 - b.p;
        const evA = pa * b.odds.a - 1, evB = pb * b.odds.b - 1;
        const favA = b.odds.a <= b.odds.b;
        acc.n++; acc.fav += favA ? evA : evB; acc.dog += favA ? evB : evA; acc.coin += (evA + evB) / 2;
        for (const m of ['ko', 'yield', 'death'] as const) if (b.methodOdds[m] > 0) { acc.meth += b.methodTrue[m] * b.methodOdds[m] - 1; acc.methN++; }
        const upP = b.upset.side === 'a' ? pa * b.methodTrue.ko : pb * b.methodTrue.ko;
        acc.up += upP * b.upset.odds - 1;
        // exact intel: bet the side with positive EV, if any
        const bestEx = Math.max(evA, evB); if (bestEx > 0) { acc.ex += bestEx; acc.exN++; }
        // scouted / rumor ranges (the range the player is shown): bet when the low end still beats the odds
        for (const lvl of [2, 1]) {
          const c2 = clone(s); const card2 = getCard(c2, loc)!; card2.intel[`${b.i}:a`] = lvl; card2.intel[`${b.i}:b`] = lvl;
          const bv = cardView(c2, loc)!.bouts.find(x => x.i === b.i)!;
          let pickEv: number | undefined, midEv: number | undefined, midBest = 0;
          for (const sd of ['a', 'b'] as const) {
            const v = bv[sd]; if (v.lo === undefined || v.hi === undefined) continue;
            const ev = sd === 'a' ? evA : evB;
            if (v.lo * v.odds > 1 && (pickEv === undefined || ev > pickEv)) pickEv = ev;
            const believed = ((v.lo + v.hi) / 2) * v.odds - 1;
            if (believed > midBest) { midBest = believed; midEv = ev; }
          }
          if (pickEv !== undefined) { if (lvl === 2) { acc.sc += pickEv; acc.scN++; } else { acc.ru += pickEv; acc.ruN++; } }
          if (midEv !== undefined) { if (lvl === 2) { acc.scm += midEv; acc.scmN++; } else { acc.rum += midEv; acc.rumN++; } }
        }
      }
    }
  }
  const r = (x: number, n: number) => (n ? Math.round((x / n) * 1000) / 10 : 0);
  return { bouts: acc.n, blindFavourite: r(acc.fav, acc.n), blindUnderdog: r(acc.dog, acc.n), blindCoin: r(acc.coin, acc.n), method: r(acc.meth, acc.methN), upset: r(acc.up, acc.n),
    exactBetRate: r(acc.exN, acc.n), exactEv: r(acc.ex, acc.exN), scoutedBetRate: r(acc.scN, acc.n), scoutedEv: r(acc.sc, acc.scN), rumorBetRate: r(acc.ruN, acc.n), rumorEv: r(acc.ru, acc.ruN),
    scoutedMidBetRate: r(acc.scmN, acc.n), scoutedMidEv: r(acc.scm, acc.scmN), rumorMidBetRate: r(acc.rumN, acc.n), rumorMidEv: r(acc.rum, acc.rumN) };
}
void find; void runOne;
