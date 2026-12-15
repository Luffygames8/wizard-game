/** UI-side glue: boot once, storage, meta, saves and small formatting helpers. No React here. */
import {
  browserStorage, loadMeta, saveMeta, saveRun, loadRun, deleteRun, listSlots, recordRun, find,
  type RunState, type MetaState, type Effect,
} from '../../core';
import { boot } from '../../core/boot';
import { formatDuration, SLOT_MINUTES } from '../../core/clock';

export const bootIssues = boot();
export const store = browserStorage();
/** False when the page blocks localStorage (some sandboxed viewers): saves then live in memory only and are lost on reload. */
export const storagePersistent = (() => { try { const ls = globalThis.localStorage; ls.setItem('__probe', '1'); ls.removeItem('__probe'); return true; } catch { return false; } })();

let meta: MetaState = loadMeta(store);
export const getMeta = () => meta;
export function persistMeta() { try { saveMeta(store, meta); } catch { /* storage full: keep playing */ } }
export function reloadMeta() { meta = loadMeta(store); return meta; }

export function hasContinue(): boolean {
  const auto = listSlots(store).find(x => x.slot === 'auto');
  return !!auto?.summary && auto.summary.status !== 'ended';
}
export function continueSummary() { return listSlots(store).find(x => x.slot === 'auto')?.summary; }
export function loadAuto(): RunState | null { return loadRun(store, 'auto'); }
export function autosave(s: RunState) {
  try {
    if (s.status === 'ended') deleteRun(store, 'auto');
    else saveRun(store, 'auto', s);
  } catch { /* quota or private mode: ignore */ }
}
/** Credit a finished life to meta once; returns legacy awarded (0 if already recorded). */
export function finishLife(s: RunState): number {
  const n = recordRun(meta, s);
  persistMeta();
  try { deleteRun(store, 'auto'); } catch { /* ignore */ }
  return n;
}

// ---------------------------------------------------------------- formatting
export const nameOf = (type: string, id: string | undefined) => {
  if (!id) return '';
  const d = find(type as 'item', id) as { name?: string } | undefined;
  return d?.name ?? id.replace(/_/g, ' ');
};
export const nice = (s: string) => s.replace(/[_:]/g, ' ');
export const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);

/** Short human text for one effect (costs on choices). */
export function effectText(e: Effect): string {
  const x = e as unknown as Record<string, unknown> & { op: string };
  const amt = typeof x.amount === 'number' ? x.amount : typeof x.qty === 'number' ? x.qty : undefined;
  switch (x.op) {
    case 'gold': return `${amt !== undefined ? signed(amt) : ''} gold`;
    case 'res': return `${amt !== undefined ? signed(amt) : ''} ${nice(String(x.id))}`;
    case 'meter': return `${amt !== undefined ? signed(amt) : ''} ${nameOf('meter', String(x.id))}`;
    case 'item': return `${amt !== undefined ? signed(amt) : '+1'} ${nameOf('item', String(x.id))}`;
    case 'potion': return `${amt !== undefined ? signed(amt) : '+1'} ${nameOf('potion', String(x.id))}`;
    case 'ingredient': return `${amt !== undefined ? signed(amt) : '+1'} ${nameOf('ingredient', String(x.id))}`;
    case 'material': return `${amt !== undefined ? signed(amt) : '+1'} ${nameOf('material', String(x.id))}`;
    case 'time': return `${amt ?? ''} time`;
    default: return nice(x.op);
  }
}
export const costText = (c: Effect[] | undefined) => (c?.length ? c.map(effectText).join(', ') : '');

export const CATEGORY_NAMES: Record<string, string> = {
  self: 'Self', world: 'World', work: 'Work', social: 'People', lineage: 'Lineage', magic: 'Magic', martial: 'Martial',
  alchemy: 'Alchemy', smithing: 'Forge', gear: 'Gear', beasts: 'Beasts', dungeon: 'Dungeon', arena: 'Arena', guild: 'Guild',
  academy: 'Academy', business: 'Business', trade: 'Trade', lore: 'Lore', paths: 'Marks and paths', victory: 'Victory', court: 'Court', crown: 'Crown', society: 'Society', influence: 'Influence', temple: 'Temple',
};
/** Tabs in the action panel: several categories share one tab. */
export const ACTION_TABS: { id: string; name: string; cats: string[] }[] = [
  { id: 'main', name: 'Main', cats: ['self', 'world', 'work', 'dungeon'] },
  { id: 'craft', name: 'Craft', cats: ['magic', 'martial', 'alchemy', 'smithing', 'gear', 'beasts'] },
  { id: 'people', name: 'People', cats: ['social', 'lineage'] },
  { id: 'places', name: 'Places', cats: ['guild', 'academy', 'arena', 'temple', 'court', 'crown', 'society', 'influence'] },
];
/** Time cost of an action: whole slots as before, anything shorter (minute-based durations) as a clock duration. */
export const slotText = (n: number) => (n <= 0 ? 'free' : n >= 4 ? 'season' : Number.isInteger(n) ? `${n} slot${n === 1 ? '' : 's'}` : formatDuration(Math.round(n * SLOT_MINUTES)));
