/**
 * Meta progression (§3.4): stored under its own key, never inside a run save.
 * Legacy is earned at run end (win or loss) and spent on unlocks.
 */
import { all, find } from './db';
import type { RunState } from './state';
import type { Storage } from './save';

export const META_KEY = 'arcane-life:meta:v2';

export interface EchoRecord {
  runId: string; name: string; race: string; class: string; outcome: 'win' | 'loss'; path?: string; cause?: string;
  ageYears: number; region?: string; villain: boolean; turn: number; legacy: number; gold: number;
  /** academy / dojo / smithy this character founded (set by systems via flag "founded"), enabling the heir option */
  founded?: string; heirTaken?: boolean;
}
export interface MetaState {
  version: 2;
  legacy: number;          // spendable
  totalLegacy: number;     // lifetime earned
  unlocks: string[];
  runs: EchoRecord[];      // most recent first, capped
  recorded: string[];      // run ids already credited (prevents double-credit on reload)
  codex: Record<string, number>; // content discovered across runs, "type:id" -> first turn seen
  ascension: { unlocked: number; best: Record<string, number> }; // best ascension won per class
  stats: Record<string, number>;
}
export function newMeta(): MetaState {
  return { version: 2, legacy: 0, totalLegacy: 0, unlocks: [], runs: [], recorded: [], codex: {}, ascension: { unlocked: 0, best: {} }, stats: {} };
}
export function loadMeta(store: Storage): MetaState {
  const raw = store.get(META_KEY);
  if (!raw) return newMeta();
  try { return { ...newMeta(), ...(JSON.parse(raw) as Partial<MetaState>) } as MetaState; } catch { return newMeta(); }
}
export function saveMeta(store: Storage, meta: MetaState) { store.set(META_KEY, JSON.stringify(meta)); }

export const isUnlocked = (meta: MetaState, key: string | undefined) => !key || meta.unlocks.includes(key);

export function canBuy(meta: MetaState, id: string): true | string {
  const u = find('metaUnlock', id);
  if (!u) return 'Unknown unlock';
  if (meta.unlocks.includes(id)) return 'Already owned';
  const missing = u.requires.filter(r => !meta.unlocks.includes(r));
  if (missing.length) return `Requires ${missing.map(m => find('metaUnlock', m)?.name ?? m).join(', ')}`;
  if (meta.legacy < u.cost) return `Needs ${u.cost} Legacy`;
  return true;
}
export function buyUnlock(meta: MetaState, id: string): boolean {
  if (canBuy(meta, id) !== true) return false;
  const u = find('metaUnlock', id)!;
  meta.legacy -= u.cost;
  meta.unlocks.push(id);
  return true;
}
export function availableUnlocks(meta: MetaState) { return all('metaUnlock').map(u => ({ ...u, can: canBuy(meta, u.id) })); }

/** Credit a finished run to meta exactly once. Returns the legacy awarded (0 if already recorded). */
export function recordRun(meta: MetaState, s: RunState): number {
  if (!s.result || meta.recorded.includes(s.runId)) return 0;
  const r = s.result;
  meta.recorded.push(s.runId);
  if (meta.recorded.length > 500) meta.recorded.splice(0, meta.recorded.length - 500);
  meta.legacy += r.legacy.total; meta.totalLegacy += r.legacy.total;
  meta.runs.unshift({
    runId: s.runId, name: s.hero.name, race: s.hero.race, class: s.hero.class, outcome: r.kind, path: r.path, cause: r.cause,
    ageYears: r.ageYears, region: find('location', s.location)?.region, villain: !!s.flags.villain || r.path === 'dark_lord', turn: r.turn, legacy: r.legacy.total, gold: s.gold,
    founded: typeof s.flags.founded === 'string' ? s.flags.founded : undefined,
  });
  if (meta.runs.length > 50) meta.runs.length = 50;
  for (const loc of s.discovered) meta.codex[`location:${loc}`] ??= s.clock.turn;
  for (const ev of Object.keys(s.seen)) meta.codex[`event:${ev}`] ??= s.clock.turn;
  meta.stats.runs = (meta.stats.runs ?? 0) + 1;
  if (r.kind === 'win') {
    meta.stats.wins = (meta.stats.wins ?? 0) + 1;
    meta.ascension.best[s.hero.class] = Math.max(meta.ascension.best[s.hero.class] ?? -1, s.ascension);
    // §3: ascension levels open after the first win, one level per win at your current maximum
    if (s.ascension >= meta.ascension.unlocked) meta.ascension.unlocked = Math.min(10, s.ascension + 1);
  }
  return r.legacy.total;
}
