/**
 * Read-only helpers the bots share: the map graph, where services live, odds words → numbers, and a simple
 * "how good is this state" value used by the repetition analysis. Nothing here mutates a RunState.
 */
import { all, find, get } from '../core/db';
import { actionView } from '../core/actions';
import { getMeter } from '../core/meters';
import { resMax } from '../core/mods';
import { tracks, xpToNext } from '../core/progress';
import { LEGEND_CHAINS } from '../core/save';
import type { RunState } from '../core/state';
import type { Cond } from '../data/schemas';

export const BAND_P: Record<string, number> = { certain: 0.97, likely: 0.8, even: 0.57, risky: 0.32, 'long shot': 0.1 };
/** What a player can believe about a success chance: the exact % if revealed, else the middle of the band. */
export function believedP(o: { mode: string; pSuccess: number; band: string } | undefined): number {
  if (!o) return 1;
  return o.mode === 'exact' ? o.pSuccess : (BAND_P[o.band] ?? 0.5);
}

export const loc = (s: RunState) => find('location', s.location);
export const services = (id: string) => find('location', id)?.services ?? [];
export const hasService = (id: string, svc: string) => services(id).some(x => x === svc || x.startsWith(svc + ':'));
export const isSettlement = (id: string) => ['city', 'town'].includes(find('location', id)?.kind ?? '');

/** Shortest-path (in slots) over the known map. Returns dist + first hop per destination. */
export function routes(s: RunState): Map<string, { dist: number; first: string }> {
  const out = new Map<string, { dist: number; first: string }>();
  const start = s.location;
  out.set(start, { dist: 0, first: start });
  const q: string[] = [start];
  // tiny graph: Bellman-ish relaxation is plenty
  for (let it = 0; it < 40 && q.length; it++) {
    const cur = q.shift()!;
    const d = out.get(cur)!;
    const l = find('location', cur);
    if (!l) continue;
    for (const [to, cost] of Object.entries(l.connections)) {
      // a player knows the map: route over every place that is not hidden (or that they have found)
      if (cost < 0 || (find('location', to)?.hidden && !s.discovered.includes(to))) continue;
      const nd = d.dist + Math.max(1, cost);
      const prev = out.get(to);
      if (!prev || prev.dist > nd) { out.set(to, { dist: nd, first: cur === start ? to : d.first }); q.push(to); }
    }
  }
  return out;
}
/** Travel params toward the nearest of `targets` (undefined if already there or unreachable). */
export function stepToward(s: RunState, targets: string[]): { to: string; dist: number } | undefined {
  if (targets.includes(s.location)) return undefined;
  const r = routes(s);
  let best: { to: string; dist: number } | undefined;
  for (const t of targets) {
    const x = r.get(t);
    if (!x || x.dist === 0) continue;
    if (actionView(s, 'travel', { to: x.first }).ok && (!best || x.dist < best.dist)) best = { to: x.first, dist: x.dist };
  }
  return best;
}
export function distanceTo(s: RunState, target: string): number { return routes(s).get(target)?.dist ?? Infinity; }

/** Locations offering a service (prefix match, e.g. "guild:smiths_forge", "arena", "academy:", "temple:"). */
export function whereService(svc: string): string[] {
  return all('location').filter(l => l.services.some(x => x === svc || x.startsWith(svc))).map(l => l.id);
}

// ---------------------------------------------------------------- chain following
/** Deck keys a location provides statically (location, kind, region, realm, its own decks). */
export function staticDecks(id: string): Set<string> {
  const l = find('location', id);
  const keys = new Set<string>();
  if (!l) return keys;
  keys.add(l.id); keys.add(`kind:${l.kind}`); l.decks.forEach(d => keys.add(d));
  if (l.kind === 'city' || l.kind === 'town') keys.add('kind:settlement');
  const r = find('region', l.region);
  if (r) { keys.add(r.id); keys.add(`realm:${r.realm}`); }
  return keys;
}
/** True when the condition REQUIRES this chain step (it is a top-level or `all` conjunct). A mention inside `any` or `not` (a hint that unlocks "from here on") does not count. */
function condMentionsChain(c: unknown, chain: string, step: string): boolean {
  if (!c || typeof c !== 'object' || Array.isArray(c)) return false;
  const o = c as Record<string, unknown>;
  const ch = o.chain as { id?: string; step?: string } | undefined;
  if (ch && ch.id === chain && ch.step === step) return true;
  const all = o.all;
  return Array.isArray(all) && all.some(x => condMentionsChain(x, chain, step));
}
const stepCache = new Map<string, string[] | null>();
/** Locations whose decks can draw the event for this chain step. null = drawable anywhere (no location deck). */
export function chainStepLocations(chain: string, step: string): string[] | null {
  const key = `${chain}:${step}`;
  if (stepCache.has(key)) return stepCache.get(key)!;
  const evs = all('event').filter(e => condMentionsChain(e.cond as Cond, chain, step));
  const locs = new Set<string>(); let anywhere = false;
  const allLocs = all('location').map(l => l.id);
  for (const e of evs) {
    let matched = false;
    for (const id of allLocs) { const d = staticDecks(id); if (e.decks.some(x => d.has(x))) { locs.add(id); matched = true; } }
    if (!matched) anywhere = true;
  }
  const res = evs.length === 0 ? null : locs.size ? [...locs] : anywhere ? null : [];
  stepCache.set(key, res);
  return res;
}
/**
 * Active (started, unfinished) chains. A player focuses on ONE legend at a time, so only the first legend taken up is the
 * main quest (`legend: true`, full expedition effort); any other legend taken up is treated like a side quest.
 */
export function activeChains(s: RunState): { id: string; step: string; legend: boolean }[] {
  const live = Object.entries(s.chains).filter(([, st]) => st !== 'done' && st !== 'failed');
  const main = live.find(([id]) => LEGEND_CHAINS.includes(id))?.[0];
  return live.map(([id, step]) => ({ id, step, legend: id === main })).sort((a, b) => Number(b.legend) - Number(a.legend));
}

// ---------------------------------------------------------------- state value (for repetition EV)
export const RES_VALUE: Record<string, number> = { health: 1, stamina: 0.3, sanity: 0.5, mana: 0.15, focus: 0.15, heat: 0.15, vigor: 0.15, bond: 0.15, corruption: -3, toxicity: -1, };
export const METER_VALUE: Record<string, number> = { fame: 1, prestige: 0.5, influence: 1, honor: 0.5, infamy: -2, piety: 0.3 };
export const XP_VALUE = 1; // 1 gold per XP point
export interface Snapshot { gold: number; debt: number; res: Record<string, number>; meters: Record<string, number>; xp: Record<string, { rank: number; xp: number; need: number }>; items: number }
export function snapshot(s: RunState): Snapshot {
  const res: Record<string, number> = {};
  for (const id of Object.keys(RES_VALUE)) if (s.res[id]) res[id] = s.res[id].cur;
  const meters: Record<string, number> = {};
  for (const id of Object.keys(METER_VALUE)) if (find('meter', id)) meters[id] = getMeter(s, id);
  const xp: Snapshot['xp'] = {};
  for (const [k, t] of Object.entries(tracks(s))) xp[k] = { rank: t.rank, xp: t.xp, need: xpToNext(s, t) };
  const items = s.inventory.reduce((a, i) => a + i.qty * (find('item', i.id)?.value ?? 0), 0);
  return { gold: s.gold, debt: s.debt.amount, res, meters, xp, items };
}
/** Value gained between two snapshots, in gold-equivalents. */
export function valueDelta(a: Snapshot, b: Snapshot): { total: number; gold: number; xp: number; res: number; meters: number; items: number } {
  const gold = (b.gold - b.debt) - (a.gold - a.debt);
  let xp = 0;
  for (const [k, t] of Object.entries(b.xp)) {
    const o = a.xp[k];
    if (!o) { xp += t.xp; continue; }
    xp += t.rank === o.rank ? t.xp - o.xp : (o.need - o.xp) + t.xp + Math.max(0, t.rank - o.rank - 1) * o.need;
  }
  xp *= XP_VALUE;
  let res = 0;
  for (const [k, w] of Object.entries(RES_VALUE)) res += ((b.res[k] ?? 0) - (a.res[k] ?? 0)) * w;
  let meters = 0;
  for (const [k, w] of Object.entries(METER_VALUE)) meters += ((b.meters[k] ?? 0) - (a.meters[k] ?? 0)) * w;
  const items = (b.items - a.items) * 0.5;
  return { total: gold + xp + res + meters + items, gold, xp, res, meters, items };
}

export const healthFrac = (s: RunState) => (s.res.health?.cur ?? 0) / Math.max(1, resMax(s, 'health'));
export const resFrac = (s: RunState, id: string) => (s.res[id] ? s.res[id].cur / Math.max(1, resMax(s, id)) : 1);
export const meter = (s: RunState, id: string, key?: string) => (find('meter', id) ? getMeter(s, id, key) : 0);
export const className = (id: string) => get('class', id).name;
