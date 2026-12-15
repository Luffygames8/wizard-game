/**
 * Shared decision helpers: score an event/room choice by reading its content (costs, check odds the player can see,
 * outcome effects) with a per-bot weight profile. Combat effects use the combat system's public estimate.
 */
import { find, get } from '../core/db';
import { evalCond } from '../core/conditions';
import { newCtx } from '../core/effects';
import type { RunState } from '../core/state';
import type { ChoiceView } from '../core/events';
import type { Choice, Effect, Outcome } from '../data/schemas';
import { prepareCombat } from '../systems/combat';
import { BAND_P, believedP, healthFrac } from './world';

export interface Weights {
  gold: number; health: number; sanity: number; stamina: number; corruption: number; toxicity: number;
  xp: number; fame: number; prestige: number; influence: number; honor: number; infamy: number; morality: number; reputation: number;
  chain: number; doom: number; feat: number; item: number; injury: number; death: number; slot: number; debt: number; win: number;
  /** combat appetite: >1 likes fights, <1 avoids */
  fight: number;
}
export const SENSIBLE: Weights = {
  gold: 1, health: 1.2, sanity: 0.8, stamina: 0.2, corruption: -4, toxicity: -1.2, xp: 0.6, fame: 0.6, prestige: 0.3, influence: 0.8, honor: 0.4,
  infamy: -2, morality: 0.3, reputation: 0.3, chain: 60, doom: -6, feat: 25, item: 6, injury: -40, death: -3000, slot: -4, debt: -1.3, win: 100000, fight: 1,
};
export const profile = (over: Partial<Weights>): Weights => ({ ...SENSIBLE, ...over });

const XP_OPS = new Set(['schoolXp', 'martialXp', 'styleXp', 'alchemyXp', 'smithXp', 'beastBond', 'xp']);
const GRANT_OPS = new Set(['learnSchool', 'learnStyle', 'learnRecipe', 'learnSpell', 'beast', 'egg', 'weapon', 'artifact', 'tame', 'enroll', 'joinGuild', 'arenaInvite', 'crossTrain']);

/** Combat win chance as the player perceives it (band unless exact). Cached per (enemy, turn). */
const combatCache = new Map<string, number>();
export function perceivedWin(s: RunState, enemy: string, deadly: boolean): number {
  const key = `${s.runId}:${s.clock.turn}:${enemy}:${deadly}:${Math.round(healthFrac(s) * 10)}`;
  const c = combatCache.get(key);
  if (c !== undefined) return c;
  let p = 0.5;
  try { const e = prepareCombat(s, enemy, undefined, deadly).estimate; p = e.exact ? e.pWin : (BAND_P[e.band] ?? 0.5); } catch { p = 0.3; }
  if (combatCache.size > 5000) combatCache.clear();
  combatCache.set(key, p);
  return p;
}

export function effectsValue(s: RunState, effs: readonly Effect[] | undefined, w: Weights, depth = 0): number {
  if (!effs || depth > 4) return 0;
  let v = 0;
  for (const e of effs as any[]) {
    switch (e.op) {
      case 'gold': v += e.amount * w.gold; break;
      case 'debt': v += e.amount * w.debt; break;
      case 'res': {
        const k = e.id as string;
        const wt = k === 'health' ? w.health * (healthFrac(s) < 0.4 ? 2.5 : 1) : k === 'sanity' ? w.sanity : k === 'stamina' ? w.stamina : k === 'corruption' ? w.corruption : k === 'toxicity' ? w.toxicity : 0.1;
        v += e.amount * wt; break;
      }
      case 'resMax': v += e.amount * 1.5; break;
      case 'attr': v += e.amount * 20; break;
      case 'meter': {
        const k = e.id as string;
        const wt = (w as any)[k] ?? 0.1;
        v += e.amount * wt; break;
      }
      case 'feat': v += w.feat; break;
      case 'title': v += w.feat / 2; break;
      case 'item': case 'potion': case 'ingredient': case 'material': v += (e.qty ?? 1) * w.item * (e.qty < 0 ? 1 : 1); break;
      case 'injury': v += w.injury; break;
      case 'cure': v += 30; break;
      case 'time': v += (e.slots ?? 1) * w.slot; break;
      case 'age': v -= (e.seasons ?? 0) * 20; break;
      case 'doom': v += e.amount * w.doom; break;
      case 'chain': v += e.to === 'failed' ? -w.chain / 2 : w.chain; break;
      case 'win': v += w.win; break;
      case 'lose': v += w.death; break;
      case 'discover': v += 8; break;
      case 'loot': v += 15 * (e.rolls ?? 1); break;
      case 'random': {
        const opts = (e.options ?? []) as { weight: number; effects: Effect[] }[];
        const tw = opts.reduce((a, o) => a + o.weight, 0) || 1;
        v += opts.reduce((a, o) => a + (o.weight / tw) * effectsValue(s, o.effects, w, depth + 1), 0); break;
      }
      case 'if': {
        let ok = false; try { ok = evalCond(s, e.cond, newCtx()); } catch { ok = false; }
        v += effectsValue(s, ok ? e.then : e.else, w, depth + 1); break;
      }
      case 'combat': {
        if (!find('enemy', e.enemy)) break;
        const p = perceivedWin(s, e.enemy, !!e.deadly);
        const win = effectsValue(s, e.onWin, w, depth + 1) + 20;
        const lose = effectsValue(s, e.onLose, w, depth + 1) - 25;
        v += (p * win + (1 - p) * lose) * w.fight + (e.deadly ? (1 - p) * 0.5 * w.death * 0.5 : 0);
        break;
      }
      default:
        if (XP_OPS.has(e.op)) v += (e.amount ?? 10) * w.xp;
        else if (GRANT_OPS.has(e.op)) v += 15;
    }
  }
  return v;
}
function outcomesValue(s: RunState, list: Outcome[] | undefined, w: Weights, npc?: string): number {
  const ok = (list ?? []).filter(o => { try { return evalCond(s, o.cond, newCtx({ npc })); } catch { return false; } });
  if (!ok.length) return 0;
  const tw = ok.reduce((a, o) => a + (o.weight ?? 1), 0);
  return ok.reduce((a, o) => a + ((o.weight ?? 1) / tw) * effectsValue(s, o.effects as Effect[], w), 0);
}
/** Expected value of a content choice from the player's point of view. */
export function choiceValue(s: RunState, c: Choice, odds: ChoiceView['odds'], w: Weights, npc?: string): number {
  let v = effectsValue(s, c.cost as Effect[], w);
  if (Array.isArray(c.outcomes)) return v + outcomesValue(s, c.outcomes, w, npc);
  const o = c.outcomes;
  const p = believedP(odds);
  const pCrit = odds?.mode === 'exact' ? odds.odds.crit : Math.min(p, 0.05);
  const pPart = odds?.mode === 'exact' ? odds.odds.partial : Math.min(1 - p, 0.2);
  const pFail = Math.max(0, 1 - p - pPart);
  const succ = outcomesValue(s, o.success, w, npc);
  const crit = o.crit ? outcomesValue(s, o.crit, w, npc) : succ;
  const part = o.partial ? outcomesValue(s, o.partial, w, npc) : outcomesValue(s, o.fail, w, npc);
  const fail = outcomesValue(s, o.fail, w, npc);
  return v + pCrit * crit + (p - pCrit) * succ + pPart * part + pFail * fail;
}

/** Pick the best enabled choice for the pending core event. */
export function bestEventChoice(s: RunState, views: ChoiceView[], w: Weights): number {
  const ev = get('event', s.pending!.id);
  let best = -Infinity, idx = views.find(v => v.enabled)?.index ?? 0;
  for (const v of views) {
    if (!v.enabled) continue;
    const val = choiceValue(s, ev.choices[v.index], v.odds, w, s.pending?.npc);
    if (val > best) { best = val; idx = v.index; }
  }
  return idx;
}
