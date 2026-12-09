/** Run saves: 3 slots + autosave, versioned, exportable as a text code. Meta lives elsewhere (meta.ts). */
import type { RunState } from './state';

export interface Storage { get(k: string): string | null; set(k: string, v: string): void; remove(k: string): void; keys(): string[] }

export function memoryStorage(init: Record<string, string> = {}): Storage {
  const m = new Map(Object.entries(init));
  return { get: k => m.get(k) ?? null, set: (k, v) => void m.set(k, v), remove: k => void m.delete(k), keys: () => [...m.keys()] };
}
export function browserStorage(): Storage {
  try {
    const ls = globalThis.localStorage;
    ls.setItem('__probe', '1'); ls.removeItem('__probe');
    return { get: k => ls.getItem(k), set: (k, v) => ls.setItem(k, v), remove: k => ls.removeItem(k), keys: () => Object.keys(ls) };
  } catch { return memoryStorage(); }
}

export const SAVE_VERSION = 2;
export const SLOTS = ['auto', '1', '2', '3'] as const;
export type Slot = (typeof SLOTS)[number];
const key = (slot: Slot) => `arcane-life:run:v2:${slot}`;

export interface SaveFile { format: 'arcane-life'; version: number; savedAt: number; summary: SaveSummary; run: RunState }
export interface SaveSummary { name: string; class: string; race: string; turn: number; ageYears: number; status: RunState['status'] }

/** Migrations from older save versions, keyed by the version they upgrade FROM. */
const MIGRATIONS: Record<number, (f: any) => any> = {};

export function summarize(s: RunState): SaveSummary {
  return { name: s.hero.name, class: s.hero.class, race: s.hero.race, turn: s.clock.turn, ageYears: Math.floor(s.hero.ageSeasons / 4), status: s.status };
}
export function serialize(s: RunState, now = Date.now()): string {
  const f: SaveFile = { format: 'arcane-life', version: SAVE_VERSION, savedAt: now, summary: summarize(s), run: s };
  return JSON.stringify(f);
}
export function deserialize(text: string): RunState {
  let f = JSON.parse(text);
  if (!f || f.format !== 'arcane-life') {
    if (f && f.version === undefined && f.hero) throw new Error('This is a version 1 (classic) save. Load it from the Classic mode.');
    throw new Error('Not an Arcane Life save.');
  }
  while (f.version < SAVE_VERSION) {
    const m = MIGRATIONS[f.version];
    if (!m) throw new Error(`Cannot upgrade save from version ${f.version}.`);
    f = m(f);
  }
  if (f.version > SAVE_VERSION) throw new Error('This save comes from a newer version of the game.');
  const r = f.run as RunState;
  if (!r || r.version !== 2 || !r.hero || !r.clock) throw new Error('Save is damaged.');
  return r;
}
export function saveRun(store: Storage, slot: Slot, s: RunState) { store.set(key(slot), serialize(s)); }
export function loadRun(store: Storage, slot: Slot): RunState | null { const t = store.get(key(slot)); return t ? deserialize(t) : null; }
export function deleteRun(store: Storage, slot: Slot) { store.remove(key(slot)); }
export function listSlots(store: Storage): { slot: Slot; summary?: SaveSummary; savedAt?: number; error?: string }[] {
  return SLOTS.map(slot => {
    const t = store.get(key(slot));
    if (!t) return { slot };
    try { const f = JSON.parse(t) as SaveFile; return { slot, summary: f.summary, savedAt: f.savedAt }; } catch { return { slot, error: 'damaged' }; }
  });
}
/** Portable text code (base64 of UTF-8 JSON). */
export function exportCode(s: RunState): string {
  const bytes = new TextEncoder().encode(serialize(s));
  let bin = ''; bytes.forEach(b => (bin += String.fromCharCode(b)));
  return btoa(bin);
}
export function importCode(code: string): RunState {
  const trimmed = code.trim();
  if (trimmed.startsWith('{')) return deserialize(trimmed);
  const bin = atob(trimmed.replace(/\s+/g, ''));
  const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
  return deserialize(new TextDecoder().decode(bytes));
}
