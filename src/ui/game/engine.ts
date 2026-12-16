/** UI-side glue: boot once, storage, meta, saves and small formatting helpers. No React here. */
import {
  browserStorage, loadMeta, saveMeta, saveRun, deleteRun, recordRun, find,
  type RunState, type Slot, type MetaState, type Effect,
} from '../../core';
import { boot } from '../../core/boot';
import { continueSlot, loadSlot, describeSlots, ACTIVE_KEY } from './saves';
import { formatDuration, SLOT_MINUTES } from '../../core/clock';

export const bootIssues = boot();
export const store = browserStorage();
/** False when the page blocks localStorage (some sandboxed viewers): saves then live in memory only and are lost on reload. */
export const storagePersistent = (() => { try { const ls = globalThis.localStorage; ls.setItem('__probe', '1'); ls.removeItem('__probe'); return true; } catch { return false; } })();

let meta: MetaState = loadMeta(store);
export const getMeta = () => meta;
export function persistMeta() { try { saveMeta(store, meta); } catch { /* storage full: keep playing */ } }
export function reloadMeta() { meta = loadMeta(store); return meta; }

/**
 * The slot the life being played saves into. A new life uses the autosave; loading a slot makes it the one that is kept up to date, so playing a
 * loaded life never overwrites a different life stored elsewhere. Held in memory only: Continue picks the most recently written slot after a reload.
 */
let activeSlot: Slot = 'auto';
export const getActiveSlot = () => activeSlot;
export const setActiveSlot = (slot: Slot) => { activeSlot = slot; try { store.set(ACTIVE_KEY, slot); } catch { /* storage blocked: Continue falls back to the newest slot */ } };

export function hasContinue(): boolean { return !!continueSlot(store); }
export function continueSummary() { const c = continueSlot(store); return c && { name: c.name!, race: c.race!, className: c.className!, ageYears: c.ageYears!, slot: c.slot }; }
/** Loads the slot Continue points at and makes it the active slot. */
export function loadAuto(): RunState | null { const c = continueSlot(store); if (!c) return null; const s = loadSlot(store, c.slot); setActiveSlot(c.slot); return s; }
/** Loads a chosen slot and makes it the active slot. Throws a readable error and changes nothing if it cannot be loaded. */
export function loadChosen(slot: Slot): RunState { const s = loadSlot(store, slot); setActiveSlot(slot); return s; }
/** True when starting a new life would replace a life that only the autosave holds. */
export function autoHoldsLife(): boolean { return describeSlots(store).find(x => x.slot === 'auto')?.state !== 'empty'; }
export function autosave(s: RunState) {
  try {
    // A finished life clears the autosave; in a manual slot the ended state is written, so the dead life shows as ended and cannot be continued.
    if (s.status === 'ended' && activeSlot === 'auto') deleteRun(store, 'auto');
    else saveRun(store, activeSlot, s);
  } catch { /* quota or private mode: ignore */ }
}
/** Writes the current moment to a manual slot as a checkpoint; the active slot does not change. Returns an error text, or null on success. */
export function saveToSlot(s: RunState, slot: Slot): string | null {
  try { saveRun(store, slot, s); return null; } catch (e) { return `Could not save: ${(e as Error).message || 'storage is full or blocked'}.`; }
}
/** Credit a finished life to meta once; returns legacy awarded (0 if already recorded). */
export function finishLife(s: RunState): number {
  const n = recordRun(meta, s);
  persistMeta();
  try { if (activeSlot === 'auto') deleteRun(store, 'auto'); } catch { /* ignore */ }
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
