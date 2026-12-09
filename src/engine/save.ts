import type { GameState } from './types';
import { age } from './core';
import { LOC } from '../data/locations';
import { ageStage, ensureItemInstances, syncMode } from './foundations';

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
  try { const d = JSON.parse(raw); return migrateSave(d.state); } catch { return null; }
}
export function deleteSlot(n: number) { store()?.removeItem(KEY(n)); delete mem[KEY(n)]; }
export interface SlotMeta { slot: number; name: string; desc: string; savedAt: number }
export function listSlots(): (SlotMeta | null)[] {
  const out: (SlotMeta | null)[] = [];
  for (let i = 1; i <= SLOTS; i++) {
    const raw = store()?.getItem(KEY(i)) ?? mem[KEY(i)];
    if (!raw) { out.push(null); continue; }
    try {
      const d = JSON.parse(raw); const s = migrateSave(d.state);
      if (!s) { out.push(null); continue; }
      out.push({ slot: i, name: s.player.name, savedAt: d.savedAt,
        desc: s.phase === 'ended' ? 'Life complete' : `${s.player.race} · age ${age(s)} · ${s.phase} · ${LOC[s.location]?.name ?? ''}` });
    } catch { out.push(null); }
  }
  return out;
}
export function validate(s: unknown): s is GameState {
  const g = s as unknown as {
    version?: number;
    player?: { name?: unknown };
    rng?: unknown;
    location?: string;
  };
  return !!g && (g.version === 1 || g.version === 3) &&
    typeof g.player?.name === 'string' && typeof g.rng === 'number' &&
    !!g.location && !!LOC[g.location];
}
export function migrateSave(raw: unknown): GameState | null {
  if (!validate(raw)) return null;
  const s = structuredClone(raw) as GameState;
  const legacyVersion = (s as unknown as { version: number }).version;
  if (legacyVersion === 1) {
    s.version = 3;
    s.mode = s.phase === 'childhood' ? 'childhood' : s.phase === 'academy' ? 'academy'
      : s.phase === 'ended' ? 'ended' : s.combat ? 'dungeon' : 'world';
    s.calendar = s.calendar ?? {
      minuteOfDay: 480,
      dayOfYear: s.day % 365,
      year: Math.floor(s.day / 365),
      plannedBlock: 'morning',
    };
    s.calamity = s.calamity ?? {
      started: age(s) >= 15,
      progress: 0,
      triggeredAge: age(s) >= 15 ? age(s) : undefined,
      triggerAge: 15 + ((s.seed >>> 0) % 8),
      paceMultiplier: 1,
    };
    s.player.itemInstances = s.player.itemInstances ?? [];
    s.player.ageStage = s.player.ageStage ?? ageStage(age(s));
    s.player.traits = s.player.traits ?? [];
    s.player.gifts = s.player.gifts ?? [];
    s.player.achievements = s.player.achievements ?? [];
    s.player.disciplines = s.player.disciplines ?? {};
  }
  ensureItemInstances(s);
  s.guild ??= { rank: 0, reputation: 0, contracts: 0, nonCombatContributions: 0, rivalIds: [], partyIds: [], specialAssignments: [] };
  s.factions ??= {};
  s.knownRecipes ??= [];
  s.journalEntries ??= [];
  s.discoveries ??= [];
  s.folktales ??= [];
  s.monsterEcology ??= {};
  s.innateTraits ??= [];
  s.awakenedPaths ??= [];
  s.hybridClasses ??= [];
  s.victory ??= { secured: false, continuing: false, legacyAwarded: false, institutionalContinuity: [] };
  s.meta ??= { achievements: [], hiddenAchievements: [], discoveries: [], chronicle: [], legacy: 0 };
  if (s.academy) {
    s.academy.year ??= Math.ceil(s.academy.term / 2);
    s.academy.breaks ??= 0;
    s.academy.status ??= 'enrolled';
    s.academy.facultyQuality ??= 1;
    s.academy.departments ??= [];
  }
  syncMode(s);
  return s as GameState;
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
  const migrated = migrateSave(s);
  if (!migrated) throw new Error('This file is not a valid Arcane Life save.');
  return migrated;
}
const LAST = 'arcane-life:last';
export function setLastSlot(n: number) { try { localStorage.setItem(LAST, String(n)); } catch { mem[LAST] = String(n); } }
export function getLastSlot(): number | null { try { const v = localStorage.getItem(LAST); return v ? +v : null; } catch { return mem[LAST] ? +mem[LAST] : null; } }
