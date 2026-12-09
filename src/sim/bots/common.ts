/** Behaviour shared by several bots: surviving, dungeon delves, room choices, contracts, debt. */
import type { RunState } from '../../core/state';
import { get } from '../../core/db';
import { delveView, type RoomView } from '../../systems/dungeons';
import { contractView } from '../../systems/institutions';
import { believedP, healthFrac, resFrac } from '../world';
import { candidatesFor, can, type Cand } from '../candidates';
import { choiceValue, perceivedWin, type Weights } from '../policy';
import type { Decision } from './types';

export const inDelve = (s: RunState) => !!(s.sys.dungeons as { delve?: unknown } | undefined)?.delve;

/** What to do inside a dungeon between rooms. */
export function delveAction(s: RunState, risk = 1): Decision {
  const d = delveView(s);
  if (!d) return { id: 'end_season' };
  const hp = healthFrac(s);
  if (hp < 0.45 && d.supplies.potions > 0 && can(s, 'dungeon_use', { supply: 'potions' })) return { id: 'dungeon_use', params: { supply: 'potions' } };
  if (resFrac(s, 'stamina') < 0.3 && d.supplies.food > 1 && can(s, 'dungeon_use', { supply: 'food' })) return { id: 'dungeon_use', params: { supply: 'food' } };
  const low = hp < 0.5 / risk || d.supplies.torches < 1 || (d.supplies.food < 1 && d.room > 0) || resFrac(s, 'sanity') < 0.3;
  const floorEndStop = d.atFloorEnd && (hp < 0.7 / risk || (d.floor >= 3 && risk <= 1));
  if ((low || floorEndStop) && d.canExtract && can(s, 'dungeon_extract')) return { id: 'dungeon_extract' };
  if (can(s, 'dungeon_advance')) return { id: 'dungeon_advance' };
  if (can(s, 'dungeon_extract')) return { id: 'dungeon_extract' };
  if (can(s, 'dungeon_retreat')) return { id: 'dungeon_retreat' };
  return { id: 'end_season' };
}

/** Room choice by expected value; fights by perceived odds. `fightMin` is the win chance needed to fight. */
export function roomChoice(s: RunState, v: RoomView, w: Weights, fightMin = 0.55): number | string {
  const en = v.choices.filter(c => c.enabled);
  if (!en.length) return v.choices[0]?.key ?? 'leave';
  const keys = new Set(en.map(c => c.key));
  if (keys.has('fight')) {
    const deadly = v.kind !== 'combat';
    const p = v.enemy ? perceivedWin(s, v.enemy.id, deadly) : 0.5;
    const need = deadly ? Math.max(fightMin, 0.7) : fightMin;
    // content alternatives (sneak past, parley) are scored as usual
    let bestAlt: { key: number | string; val: number } | undefined;
    const room = v.id.startsWith('dg:') ? undefined : get('dungeonRoom', v.id);
    for (const c of en) if (typeof c.key === 'number' && room) {
      const val = choiceValue(s, room.choices[c.key], c.odds, w);
      if (!bestAlt || val > bestAlt.val) bestAlt = { key: c.key, val };
    }
    if (bestAlt && bestAlt.val > 0) return bestAlt.key;
    if (p >= need || !keys.has('flee')) return 'fight';
    return 'flee';
  }
  const assign = en.find(c => typeof c.key === 'string' && c.key.startsWith('assign:'));
  if (assign) return assign.key;
  if (keys.has('camp') && (healthFrac(s) < 0.75 || resFrac(s, 'stamina') < 0.5)) return 'camp';
  const room = v.id.startsWith('dg:') ? undefined : (() => { try { return get('dungeonRoom', v.id); } catch { return undefined; } })();
  let best: { key: number | string; val: number } | undefined;
  for (const c of en) {
    if (typeof c.key !== 'number' || !room) continue;
    const val = choiceValue(s, room.choices[c.key], c.odds, w);
    if (!best || val > best.val) best = { key: c.key, val };
  }
  if (best && (best.val > -5 || !keys.has('leave'))) return best.key;
  if (keys.has('leave')) return 'leave';
  return en[0].key;
}

const contractMemo = new WeakMap<RunState, { key: string; val: { cand: Cand; ev: number } | undefined }>();
/** Contract candidates ranked by expected pay × believed success, minus risk (memoised per place and season). */
export function bestContract(s: RunState, minP = 0.55, allowIllegal = false): { cand: Cand; ev: number } | undefined {
  const done = ((s.sys.institutions as { doneThisSeason?: string[] } | undefined)?.doneThisSeason ?? []).length;
  const key = `${s.clock.turn}:${s.location}:${done}:${minP}:${allowIllegal}:${Math.floor((s.res.stamina?.cur ?? 0) / 10)}`;
  const m = contractMemo.get(s);
  if (m && m.key === key) return m.val && can(s, m.val.cand.id, m.val.cand.params) ? m.val : undefined;
  const val = bestContractRaw(s, minP, allowIllegal);
  contractMemo.set(s, { key, val });
  return val;
}
function bestContractRaw(s: RunState, minP: number, allowIllegal: boolean): { cand: Cand; ev: number } | undefined {
  let best: { cand: Cand; ev: number } | undefined;
  for (const c of candidatesFor(s, 'contract_take')) {
    const v = contractView(s, c.params.contract, c.params.assignments);
    if (v.illegal && !allowIllegal) continue;
    if ((s.res.stamina?.cur ?? 0) < v.stamina) continue;
    const p = believedP(v.odds);
    if (p < minP) continue;
    const ev = (v.pay * p - (1 - p) * 4 * v.risk) / Math.max(1, v.slots) + 6 * p;
    if (!best || ev > best.ev) best = { cand: c, ev };
  }
  return best;
}

/** Minimal self-preservation used by every non-random bot. */
export function survival(s: RunState, hpMin = 0.35): Decision | undefined {
  // pay creditors once it is pressing (overdue) or affordable without going broke
  if (s.debt.amount > 0 && s.gold > 0 && (s.debt.overdue >= 3 || s.gold > s.debt.amount + 30) && can(s, 'repay_debt', {})) return { id: 'repay_debt', params: {} };
  const hp = healthFrac(s);
  if (hp < hpMin || resFrac(s, 'sanity') < 0.25 || resFrac(s, 'stamina') < 0.15) {
    for (const c of candidatesFor(s, 'use_item')) {
      const def = get('item', c.params.item);
      if (def.effects.some(e => e.op === 'res' && (e as any).id === 'health' && (e as any).amount > 0)) return { id: 'use_item', params: c.params };
    }
    if (can(s, 'standing:temple_healing', {})) return { id: 'standing:temple_healing', params: {} };
    if (can(s, 'guild_hall_rest')) return { id: 'guild_hall_rest' };
    if (can(s, 'rest')) return { id: 'rest' };
  }
  return undefined;
}
