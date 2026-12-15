/**
 * Per-save unique-item registry (roadmap §5.4, owner decision): every unique item exists once per life. At the start
 * of each life the world generator places each one somewhere new; within the life no chest, monster, merchant,
 * dungeon, reload or repeat clear can produce a second copy. The registry records where each one is and what has
 * happened to it (provenance).
 */
import { all, find } from './db';
import { seedFromString, pick, chance } from './rng';
import { sys, log, type RunState } from './state';

export type UniqueState = 'placed' | 'owned' | 'sold' | 'transferred' | 'lost' | 'destroyed';
export interface UniqueEntry {
  id: string; kind: 'artifact';
  state: UniqueState;
  /** where it lies while placed */
  location?: string;
  /** who holds it: "hero", an NPC id or a merchant/place id */
  owner?: string;
  history: { turn: number; event: string; by?: string }[];
}
type Registry = Record<string, UniqueEntry>;

export function uniques(s: RunState): Registry {
  return sys<Registry>(s, 'uniques', () => {
    // older saves: anything the hero already carries is owned; everything else is placed fresh
    const reg: Registry = {};
    placeInto(s, reg);
    for (const st of s.inventory) if (reg[st.id] && st.qty > 0) setState(s, reg[st.id], 'owned', 'already carried', 'hero');
    return reg;
  });
}
function placeInto(s: RunState, reg: Registry) {
  const places = all('location').filter(l => !l.hidden);
  if (!places.length) return;
  // own stream so placement differs per life but does not disturb the run's main RNG
  const h = { rng: seedFromString(`${s.seed}:uniques`) };
  for (const a of all('artifact')) {
    const realmOk = places.filter(l => a.realm === 'any' || (find('region', l.region)?.realm ?? 'surface') === a.realm);
    const at = pick(h, realmOk.length ? realmOk : places);
    reg[a.id] = { id: a.id, kind: 'artifact', state: 'placed', location: at.id, history: [{ turn: s.clock.turn, event: `placed at ${at.id}` }] };
  }
}
function setState(s: RunState, e: UniqueEntry, state: UniqueState, event: string, owner?: string) {
  e.state = state; e.owner = owner;
  if (state !== 'placed') e.location = undefined;
  e.history.push({ turn: s.clock.turn, event, by: owner });
}
/** Place every unique item for a new life. */
export function placeUniques(s: RunState) { uniques(s); }
export const isUnique = (id: string) => !!find('artifact', id);
/** Can this unique enter the hero's hands from `how` right now? Only while still placed (undiscovered) in the world. */
export function canClaimUnique(s: RunState, id: string) {
  const e = uniques(s)[id];
  return !e || e.state === 'placed';
}
/** Record the hero gaining a unique. Returns false (and grants nothing) if that would duplicate it. */
export function claimUnique(s: RunState, id: string, how = 'found'): boolean {
  const reg = uniques(s);
  const e = reg[id];
  if (!e) return true; // not a registered unique
  if (e.state !== 'placed') return false;
  setState(s, e, 'owned', how, 'hero');
  return true;
}
/** Record the hero parting with a unique: sold, given away, lost or destroyed. It never returns as a new copy. */
export function releaseUnique(s: RunState, id: string, state: Exclude<UniqueState, 'placed' | 'owned'>, to?: string) {
  const e = uniques(s)[id];
  if (!e || e.state !== 'owned') return;
  setState(s, e, state, state, to);
}
export const uniquesAt = (s: RunState, location: string) => Object.values(uniques(s)).filter(e => e.state === 'placed' && e.location === location);

/** Exploring where a unique lies can uncover it (own RNG stream per season and place). */
export function searchForUnique(s: RunState): string | undefined {
  const here = uniquesAt(s, s.location);
  if (!here.length) return undefined;
  const h = { rng: seedFromString(`${s.seed}:find:${s.clock.turn}:${s.clock.slot}:${s.location}`) };
  if (!chance(h, 0.2)) return undefined;
  const e = pick(h, here);
  return e.id;
}
export function announceUnique(s: RunState, id: string) {
  log(s, `You uncover ${find('artifact', id)?.name ?? id}. There is only one in all the world.`, 'gold');
}
