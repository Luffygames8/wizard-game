/**
 * Save slots for the interface: what each slot holds, which one to continue, and safe import and export. No React and no module state: every
 * function takes the storage, so it is tested with an in-memory store. The save format itself is untouched (core/save.ts); this reads it only
 * through the real loader, so an old save is migrated exactly as it is when the game loads it.
 */
import { successors } from '../../systems/succession';
import { deserialize, importCode, slotKey, SLOTS, find, formatTime, type Slot, type RunState, type Storage } from '../../core';

export const SLOT_NAMES: Record<Slot, string> = { auto: 'Autosave', '1': 'Slot 1', '2': 'Slot 2', '3': 'Slot 3' };
/** Device-local note of the slot the current life saves into (not part of any save). Continue prefers it, so a checkpoint saved by hand is not mistaken for the life's own slot. */
export const ACTIVE_KEY = 'arcane-life:active-slot';
export const MANUAL_SLOTS: Slot[] = ['1', '2', '3'];
const KEY = slotKey;
/** Imports larger than this are refused before parsing (a real save is well under a megabyte). */
export const MAX_IMPORT_CHARS = 8_000_000;

/** What a life looks like on a slot card. Everything comes from the saved state itself; nothing is invented. */
export interface LifeInfo { name: string; race: string; className: string; ageYears: number; location: string; when: string; runId: string; ended: boolean; /** the life is over but an apprentice can still take it on */ heirs?: boolean }
export interface SlotInfo extends Partial<LifeInfo> { slot: Slot; state: 'empty' | 'ok' | 'ended' | 'damaged'; savedAt?: number; error?: string }

const display = (type: 'race' | 'class' | 'location', id: string) => (find(type, id) as { name?: string } | undefined)?.name ?? id.replace(/_/g, ' ');

/** Throws if the state is too broken to describe, which is how a damaged save is told from a good one. */
export function describeRun(s: RunState): LifeInfo {
  if (!s || typeof s.runId !== 'string' || typeof s.hero?.name !== 'string' || typeof s.clock?.turn !== 'number') throw new Error('The save is missing parts of the character.');
  return {
    name: s.hero.name, race: display('race', s.hero.race), className: s.hero.class ? display('class', s.hero.class) : '', ageYears: Math.floor(s.hero.ageSeasons / 4),
    location: display('location', s.location), when: formatTime(s), runId: s.runId, ended: s.status === 'ended', ...(s.status === 'ended' && successors(s).length ? { heirs: true } : {}),
  };
}

/** A readable reason for any load or import failure. */
export function friendlyError(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e);
  if (/JSON|Unexpected token|Unexpected end|not valid|atob|InvalidCharacter|string did not match/i.test(m)) return 'That is not a saved life: the text is incomplete or has been changed.';
  return m.endsWith('.') ? m : `${m}.`;
}

export function describeSlots(store: Storage): SlotInfo[] {
  return SLOTS.map((slot): SlotInfo => {
    const t = store.get(KEY(slot));
    if (!t) return { slot, state: 'empty' };
    let savedAt: number | undefined;
    try { savedAt = (JSON.parse(t) as { savedAt?: number }).savedAt; } catch { /* reported below */ }
    try {
      const info = describeRun(deserialize(t));
      return { slot, state: info.ended ? 'ended' : 'ok', savedAt, ...info };
    } catch (e) { return { slot, state: 'damaged', savedAt, error: friendlyError(e) }; }
  });
}

/** The slot Continue loads: the most recently written life that can still be played, or carried on by an apprentice. */
export function continueSlot(store: Storage): SlotInfo | null {
  const ok = describeSlots(store).filter(x => x.state === 'ok' || x.heirs);
  if (!ok.length) return null;
  const pref = ok.find(x => x.slot === store.get(ACTIVE_KEY));
  if (pref) return pref;
  return ok.reduce((a, b) => ((b.savedAt ?? 0) > (a.savedAt ?? 0) ? b : a));
}

export function loadSlot(store: Storage, slot: Slot): RunState {
  const t = store.get(KEY(slot));
  if (!t) throw new Error(`${SLOT_NAMES[slot]} is empty.`);
  try { const s = deserialize(t); describeRun(s); return s; } catch (e) { throw new Error(friendlyError(e)); }
}

/** The stored text exactly as saved (works even for a damaged slot, so it can still be rescued). */
export function exportText(store: Storage, slot: Slot): string | null { return store.get(KEY(slot)); }

export interface ImportPreview { run: RunState; info: LifeInfo }
/**
 * Validates pasted or file text WITHOUT touching any slot: the same loader and migrations as a normal load, then a check that the life can be
 * described. Throws a readable error for anything else. A life that has already ended is refused (there is nothing to continue).
 */
export function previewImport(text: string): ImportPreview {
  if (!text || !text.trim()) throw new Error('There is nothing to import: paste the saved text or choose a file first.');
  if (text.length > MAX_IMPORT_CHARS) throw new Error('That text is far too large to be a saved life.');
  let run: RunState;
  try { run = importCode(text); } catch (e) { throw new Error(friendlyError(e)); }
  let info: LifeInfo;
  try { info = describeRun(run); } catch (e) { throw new Error(friendlyError(e)); }
  if (info.ended) throw new Error('That life has already ended, so there is nothing to continue.');
  return { run, info };
}

/** Sentence for a slot card: who, where, when. */
export function lifeLine(i: Partial<LifeInfo>): string { return `${i.name}, ${[i.race, i.className].filter(Boolean).join(' ')}, age ${i.ageYears}`; }
export function placeLine(i: Partial<LifeInfo>): string { return `${i.location} · ${i.when}`; }
