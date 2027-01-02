/**
 * The optional card that follows planned time or a finished outing: what changed, and one thing nearby worth walking to. Everything is read
 * from the game as it stands; only which leads were already offered is remembered, on the device. Ignoring it costs nothing.
 */
import { find, type RunState } from '../../core';
import { interestsView } from '../../systems/childhood';
import { ordered, type Opportunity } from '../rpg/opportunities/source';

export interface Snapshot { stages: Record<string, string>; near: Record<string, number>; gold: number; items: Record<string, number> }

export function snapshot(s: RunState): Snapshot {
  const items: Record<string, number> = {};
  for (const x of s.inventory ?? []) items[x.id] = (items[x.id] ?? 0) + x.qty;
  return {
    stages: Object.fromEntries(interestsView(s).map(i => [i.id, i.stage])),
    near: Object.fromEntries(Object.entries(s.relations).map(([id, r]) => [id, r.value])),
    gold: s.gold, items,
  };
}

export function changes(before: Snapshot, s: RunState): string[] {
  const now = snapshot(s), out: string[] = [];
  if (now.gold !== before.gold) out.push(`Gold ${now.gold > before.gold ? '+' : '\u2212'}${Math.abs(now.gold - before.gold)}.`);
  const got = Object.entries(now.items).filter(([id, n]) => n > (before.items[id] ?? 0)).map(([id]) => find('item', id)?.name).filter(Boolean);
  if (got.length) out.push(`Received: ${got.slice(0, 3).join(', ')}.`);
  out.push(...interestsView(s).filter(i => before.stages[i.id] !== i.stage).map(i => `${i.name}: now ${i.stage.toLowerCase()}.`));
  const closer = Object.entries(s.relations)
    .map(([id, r]) => ({ name: s.npcs[id]?.name, rose: r.value - (before.near[id] ?? 0) }))
    .filter(x => x.name && x.rose > 0).sort((a, b) => b.rose - a.rose).slice(0, 3).map(x => x.name);
  if (closer.length) out.push(`Closer to ${closer.join(', ')}.`);
  const further = Object.entries(s.relations)
    .map(([id, r]) => ({ name: s.npcs[id]?.name, fell: (before.near[id] ?? r.value) - r.value }))
    .filter(x => x.name && x.fell > 0).sort((a, b) => b.fell - a.fell).slice(0, 3).map(x => x.name);
  if (further.length) out.push(`Further from ${further.join(', ')}.`);
  return out;
}

/** Fields the world may set on a row; all optional. */
type Extra = Opportunity & { lead?: string; later?: string };
export const leadLine = (o: Opportunity) => (o as Extra).lead;
export const laterLine = (o: Opportunity) => (o as Extra).later ?? o.hint;

/** The rows that were under way or open before and are finished, for now or for good. */
export function finished(before: Opportunity[], after: Opportunity[]): Opportunity[] {
  return after.filter(o => (o.state === 'done' || o.state === 'waiting') && before.some(b => b.id === o.id && (b.state === 'open' || b.state === 'active')));
}

/** A row that has just come under way, or whose next step has moved somewhere else: worth offering to walk to. */
export function movedOn(before: Opportunity[], after: Opportunity[]): Opportunity | undefined {
  return after.find(o => o.state === 'active' && !before.some(b => b.id === o.id && b.state === 'active' && b.where === o.where));
}

const TIMES = 2;
/** A row at its present step. */
export const stepOf = (o: Opportunity) => `${o.id}|${leadLine(o) ?? o.hint ?? ''}`;

/**
 * One lead. Rows the world marks with a line of their own come first, otherwise whatever can be started or carried on in this town.
 * Among several, the one offered longest ago (or never), so the same one does not come back season after season.
 * `offered` lists ids, oldest first.
 */
export function planLead(list: Opportunity[], here: string, offered: string[] = [], times: Record<string, number> = {}): Opportunity | undefined {
  // a suggestion passed over twice is not made again until it has something new to say; the list still holds it
  const can = ordered(list, here).filter(o => o.place === here && (o.state === 'open' || o.state === 'active') && (times[stepOf(o)] ?? 0) < TIMES);
  const marked = can.filter(leadLine);
  return [...(marked.length ? marked : can)].sort((a, b) => offered.indexOf(a.id) - offered.indexOf(b.id))[0];
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const defaultStore = (): Store | null => { try { return globalThis.localStorage ?? null; } catch { return null; } };
const key = (runId: string) => `arcane.ui.leads.${runId}`;
export function offeredLeads(runId: string, store: Store | null = defaultStore()): string[] {
  try { const v: unknown = JSON.parse(store?.getItem(key(runId)) ?? '[]'); return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []; } catch { return []; }
}
export function noteOffered(runId: string, id: string, store: Store | null = defaultStore()) {
  try { store?.setItem(key(runId), JSON.stringify([...offeredLeads(runId, store).filter(x => x !== id), id].slice(-30))); } catch { /* not remembered */ }
}
const timesKey = (runId: string) => `arcane.ui.leadtimes.${runId}`;
export function offerTimes(runId: string, store: Store | null = defaultStore()): Record<string, number> {
  try { const v: unknown = JSON.parse(store?.getItem(timesKey(runId)) ?? '{}'); return v && typeof v === 'object' ? v as Record<string, number> : {}; } catch { return {}; }
}
export function countOffer(runId: string, step: string, store: Store | null = defaultStore()) {
  try { const t = offerTimes(runId, store); store?.setItem(timesKey(runId), JSON.stringify({ ...t, [step]: (t[step] ?? 0) + 1 })); } catch { /* not remembered */ }
}
