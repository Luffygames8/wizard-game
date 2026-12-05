import type { GameState } from './types';
import { age } from './core';
import { LOC } from '../data/locations';

// Saves live in localStorage (one key per slot) with an in-memory fallback when storage is unavailable.
export const SLOTS = 5;
const KEY = (n: number) => `arcane-life:slot:${n}`;
const mem: Record<string, string> = {};
function store(): Storage | null {
  try { const t = '__t'; localStorage.setItem(t, t); localStorage.removeItem(t); return localStorage; } catch { return null; }
}
export function saveSlot(n: number, s: GameState) {
  const data = JSON.stringify({ savedAt: Date.now(), state: s });
  const st = store(); if (st) { try { st.setItem(KEY(n), data); return; } catch { /* quota */ } }
  mem[KEY(n)] = data;
}
export function loadSlot(n: number): GameState | null {
  const raw = store()?.getItem(KEY(n)) ?? mem[KEY(n)];
  if (!raw) return null;
  try { const d = JSON.parse(raw); return validate(d.state) ? d.state : null; } catch { return null; }
}
export function deleteSlot(n: number) { store()?.removeItem(KEY(n)); delete mem[KEY(n)]; }
export interface SlotMeta { slot: number; name: string; desc: string; savedAt: number }
export function listSlots(): (SlotMeta | null)[] {
  const out: (SlotMeta | null)[] = [];
  for (let i = 1; i <= SLOTS; i++) {
    const raw = store()?.getItem(KEY(i)) ?? mem[KEY(i)];
    if (!raw) { out.push(null); continue; }
    try {
      const d = JSON.parse(raw); const s = d.state as GameState;
      out.push({ slot: i, name: s.player.name, savedAt: d.savedAt,
        desc: s.phase === 'ended' ? 'Life complete' : `${s.player.race} · age ${age(s)} · ${s.phase} · ${LOC[s.location]?.name ?? ''}` });
    } catch { out.push(null); }
  }
  return out;
}
export function validate(s: unknown): s is GameState {
  const g = s as GameState;
  return !!g && g.version === 1 && typeof g.player?.name === 'string' && typeof g.rng === 'number' && !!LOC[g.location];
}
export function exportSave(s: GameState) {
  const blob = new Blob([JSON.stringify({ game: 'arcane-life', savedAt: Date.now(), state: s }, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${s.player.name.replace(/\W+/g, '_')}_age${age(s)}.arcanelife.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export async function importSave(file: File): Promise<GameState> {
  const d = JSON.parse(await file.text());
  const s = d.state ?? d;
  if (!validate(s)) throw new Error('This file is not a valid Arcane Life save.');
  return s;
}
const LAST = 'arcane-life:last';
export function setLastSlot(n: number) { try { localStorage.setItem(LAST, String(n)); } catch { mem[LAST] = String(n); } }
export function getLastSlot(): number | null { try { const v = localStorage.getItem(LAST); return v ? +v : null; } catch { return mem[LAST] ? +mem[LAST] : null; } }
