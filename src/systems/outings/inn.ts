/**
 * Evenings at the Millbrook inn (words in data/outings/inn.table.ts): one traveller lodges at a time. New Life, from age eleven. What was said is this
 * hero's own (`outing:heard:inn_*`, so a successor meets everyone fresh); the travellers themselves are the world's (`inn:*`). No dice.
 */
import { ageYears, calendar, isOpeningLife, withDerivedRng, type RunState } from '../../core';
import { GUESTS, type Gift, type Guest } from '../../data/outings/inn.table';
import { generateNpc } from '../social/npcs';
import { canTake } from './wheel';
import type { Opportunity } from './types';

/** open floor by the door end; the second tile is for when the hero is on the first */
export const INN_AT = [[9, 5], [10, 5]] as const;
const FROM_AGE = 11, BACK_AFTER = 6, AWAY = 'aldermere';
const H = (k: string) => `outing:heard:inn_${k}`, AT = (k: string) => `outing:heard:inn_at_${k}`, BACKED = (k: string) => `outing:heard:inn_back_${k}`;
const may = (s: RunState) => isOpeningLife(s) && ageYears(s) >= FROM_AGE;
const current = (s: RunState) => GUESTS.find(g => g.key === s.flags['inn:cur']);
const idOf = (s: RunState, key: string) => s.flags[`inn:id:${key}`] as string | undefined;
const mix = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
const returning = (s: RunState, g: Guest) => !!s.flags[H(g.key)] && !s.flags[BACKED(g.key)] && s.clock.turn >= Number(s.flags[AT(g.key)] ?? 0) + BACK_AFTER;

/** Season hook: the one lodging moves on and another arrives. Those with something to say come first; a finished lot leaves the room to itself. */
export function lodge(s: RunState) {
  if (s.status !== 'active' || !may(s) || !s.sys.outings) return;
  const before = current(s), old = before && idOf(s, before.key);
  if (old && s.npcs[old]?.location === 'millbrook') s.npcs[old].location = AWAY;
  delete s.flags['inn:cur'];
  // round the room in an order fixed by the seed, so nobody is passed over by staying away
  const order = [...GUESTS].sort((a, b) => mix(`${s.seed}:inn:${a.key}`) - mix(`${s.seed}:inn:${b.key}`));
  const from = order.findIndex(g => g.key === (before?.key ?? s.flags['inn:last']));
  const open = order.map((_, i) => order[(from + 1 + i) % order.length]).filter(g => g !== before && (!s.flags[H(g.key)] || returning(s, g)));
  const g = open.find(x => returning(s, x)) ?? open[0] ?? (before && !s.flags[H(before.key)] ? before : undefined);
  if (!g) return;
  let id = idOf(s, g.key);
  if (!id || !s.npcs[id]?.alive) {
    // anyone long gone is replaced by someone of the same name on the same road; drawn from a stream of their own
    id = withDerivedRng(s, `inn:${g.key}:${s.clock.turn}`, () => { const n = generateNpc(s, { location: 'millbrook', age: g.age, role: 'traveler' }); n.name = g.name; n.class = undefined; return n.id; });
    s.flags[`inn:id:${g.key}`] = id;
  }
  s.npcs[id].location = 'millbrook'; s.flags['inn:cur'] = s.flags['inn:last'] = g.key;
}

const lodged = (s: RunState) => { const g = current(s), id = g && idOf(s, g.key); return g && id && may(s) && s.npcs[id]?.alive && s.npcs[id].location === 'millbrook' ? { g, id } : undefined; };
export function innStanding(s: RunState): { at: typeof INN_AT; id: string } | undefined {
  const w = lodged(s), h = calendar(s).hour;
  return w && h >= 17 ? { at: INN_AT, id: w.id } : undefined;
}
const sceneOf = (s: RunState, g: Guest) => (!s.flags[H(g.key)] ? `ou_inn_${g.key}` : returning(s, g) ? `ou_inn_${g.key}_back_${s.flags[H(g.key)]}` : undefined);
export function innAsks(s: RunState, npc: string): { id: string; label: string; scene: string }[] {
  const w = lodged(s); const scene = w && w.id === npc ? sceneOf(s, w.g) : undefined;
  return scene ? [{ id: `inn_${w!.g.key}`, label: s.flags[H(w!.g.key)] ? 'Hear how it turned out' : 'Hear what is on their mind', scene }] : [];
}
export const innTalk = (s: RunState, npc: string) => (lodged(s)?.id === npc ? 'ou_inn_talk' : undefined);

/** a word in the diary once the hero has found the room, naming who is there; no marker until they are in for the evening */
export function innRow(s: RunState): Omit<Opportunity, 'place' | 'person'> | undefined {
  const w = lodged(s);
  if (!w || !GUESTS.some(g => s.flags[H(g.key)]) || !sceneOf(s, w.g)) return undefined;
  const in_ = !!innStanding(s);
  return { id: 'inn', kind: 'mystery', title: `At the inn: ${w.g.name}`, reward: 'An evening, and whatever comes of it', where: 'The Millbrook inn, evenings', state: in_ ? 'open' : 'active',
    hint: in_ ? 'In by the fire' : 'Back after five', ...(in_ && s.location === 'millbrook' ? { lead: `${w.g.name} is at the inn`, at: { map: 'millbrook_inn', mark: 'keeper' } } : {}) };
}

export interface InnKit { give: (g: Gift) => void; warm: (npc: string) => void }
export function innStep(s: RunState, key: string, pick: string | undefined, kit: InnKit) {
  const w = lodged(s); if (!w || w.g.key !== key || !pick) return;
  if (pick === 'back') {
    if (!returning(s, w.g)) return;
    const way = w.g.ways.find(x => x.id === s.flags[H(key)]); if (!way) return;
    s.flags[BACKED(key)] = true; kit.give(way.gift); kit.warm(w.id);
    return;
  }
  const way = w.g.ways.find(x => x.id === pick);
  if (!way || s.flags[H(key)] || (way.talent && !canTake(s, way.talent))) return;
  s.flags[H(key)] = way.id; s.flags[AT(key)] = s.clock.turn; kit.give(way); kit.warm(w.id);
}
