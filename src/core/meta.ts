/**
 * Meta progression (§3.4): stored under its own key, never inside a run save.
 * Legacy is earned at run end (win or loss) and spent on unlocks.
 */
import { all, find } from './db';
import { evalCond } from './conditions';
import type { RunState } from './state';
import type { Storage } from './save';

export const META_KEY = 'arcane-life:meta:v2';

export interface EchoRecord {
  runId: string; name: string; race: string; class: string; outcome: 'win' | 'loss'; path?: string; cause?: string;
  ageYears: number; region?: string; villain: boolean; turn: number; legacy: number; gold: number;
  /** academy / dojo / smithy this character founded (set by systems via flag "founded"), enabling the heir option */
  founded?: string; heirTaken?: boolean;
}
/** Phase 12: one page of the Chronicle, the record of every past character and what they did. */
export interface ChronicleEntry {
  runId: string; name: string; race: string; class: string; outcome: 'win' | 'loss'; path?: string; cause?: string;
  ageYears: number; legacy: number;
  /** the year the life ended, on the world calendar */
  year?: number;
  /** the life this one succeeded (Phase 11) */
  successorOf?: string;
  founded?: string;
  /** achievements earned and discovery-chain steps completed in this life (display names) */
  deeds: string[];
  /** unlocks granted or revealed and world discoveries made by this life */
  opened: string[];
}
export type UnlockState = 'hidden' | 'discovered' | 'prerequisites' | 'available' | 'completed';
export interface MetaState {
  version: 3;
  legacy: number;          // spendable
  totalLegacy: number;     // lifetime earned
  unlocks: string[];
  runs: EchoRecord[];      // most recent first, capped
  recorded: string[];      // run ids already credited (prevents double-credit on reload)
  codex: Record<string, number>; // content discovered across runs, "type:id" -> first turn seen
  ascension: { unlocked: number; best: Record<string, number> }; // best ascension won per class
  stats: Record<string, number>;
  /** Phase 12: achievement id -> run id of the life that earned it */
  achievements: Record<string, string>;
  /** run-stat totals summed over every recorded life (achievement progress) */
  totals: Record<string, number>;
  /** discovery chain id -> steps completed */
  chains: Record<string, number>;
  /** revealed unlocks (`unlock:<id>`) and world discoveries (`<tag>`) */
  discovered: string[];
  /** every past character, most recent first (not capped like `runs`) */
  chronicle: ChronicleEntry[];
}
export function newMeta(): MetaState {
  return {
    version: 3, legacy: 0, totalLegacy: 0, unlocks: [], runs: [], recorded: [], codex: {}, ascension: { unlocked: 0, best: {} }, stats: {},
    achievements: {}, totals: {}, chains: {}, discovered: [], chronicle: [],
  };
}
/** Meta v2 -> v3: owned unlocks and unspent Legacy are kept; past runs become the first Chronicle entries. */
export function migrateMeta(raw: Partial<MetaState> & { version?: number }): MetaState {
  const m = { ...newMeta(), ...raw } as MetaState;
  if ((raw.version ?? 2) < 3) {
    m.chronicle = (raw.runs ?? []).map(r => ({
      runId: r.runId, name: r.name, race: r.race, class: r.class, outcome: r.outcome, path: r.path, cause: r.cause,
      ageYears: r.ageYears, legacy: r.legacy, founded: r.founded, deeds: [], opened: [],
    }));
    m.version = 3;
  }
  return m;
}
export function loadMeta(store: Storage): MetaState {
  const raw = store.get(META_KEY);
  if (!raw) return newMeta();
  try { return migrateMeta(JSON.parse(raw) as Partial<MetaState>); } catch { return newMeta(); }
}
export function saveMeta(store: Storage, meta: MetaState) { store.set(META_KEY, JSON.stringify(meta)); }

export const isUnlocked = (meta: MetaState, key: string | undefined) => !key || meta.unlocks.includes(key);

/** Unlocks that some achievement or discovery-chain step opens. These must be discovered in play before Legacy can buy
 *  them (Phase 12: no buying undiscovered content); the rest stay plain Legacy purchases. */
export function discoverable(): Set<string> {
  const out = new Set<string>();
  for (const a of all('achievement')) for (const id of [...a.grants, ...a.reveals]) out.add(id);
  for (const c of all('discoveryChain')) for (const st of c.steps) for (const id of [...st.grants, ...st.reveals]) out.add(id);
  return out;
}
export const isRevealed = (meta: MetaState, id: string) => !discoverable().has(id) || (meta.discovered ?? []).includes(`unlock:${id}`);
export function unlockState(meta: MetaState, id: string): UnlockState {
  const u = find('metaUnlock', id);
  if (!u) return 'hidden';
  if (meta.unlocks.includes(id)) return 'completed';
  if (!isRevealed(meta, id)) return 'hidden';
  if (u.requires.some(r => !meta.unlocks.includes(r))) return 'prerequisites';
  return meta.legacy >= u.cost ? 'available' : 'discovered';
}
export function canBuy(meta: MetaState, id: string): true | string {
  const u = find('metaUnlock', id);
  if (!u) return 'Unknown unlock';
  if (meta.unlocks.includes(id)) return 'Already owned';
  if (!isRevealed(meta, id)) return 'Not yet discovered';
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
export function availableUnlocks(meta: MetaState) { return all('metaUnlock').map(u => ({ ...u, can: canBuy(meta, u.id), state: unlockState(meta, u.id) })); }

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
  meta.chronicle ??= []; meta.chronicle.unshift(chronicleEntry(s, metaProgress(meta, s)));
  return r.legacy.total;
}

// ---------------------------------------------------------------- Phase 12: accomplishments across lives
const label = (kind: string, id: string) => (kind === 'unlock' ? find('metaUnlock', id)?.name ?? id : id);
/** Grant, reveal and discover what an accomplishment opens. Nothing is granted or revealed twice. */
function gain(meta: MetaState, g: { grants: string[]; reveals: string[]; world: string[] }, opened: string[]) {
  for (const id of g.grants) if (!meta.unlocks.includes(id)) { meta.unlocks.push(id); opened.push(`Unlocked: ${label('unlock', id)}`); }
  for (const id of g.reveals) {
    if (meta.unlocks.includes(id) || meta.discovered.includes(`unlock:${id}`)) continue;
    meta.discovered.push(`unlock:${id}`); opened.push(`Discovered: ${label('unlock', id)}`);
  }
  for (const tag of g.world) if (!meta.discovered.includes(tag)) { meta.discovered.push(tag); opened.push(`World: ${tag}`); }
}
/**
 * Check every achievement and discovery chain against a finished life (called once per life by recordRun).
 * Achievements are earned once ever; a chain advances at most one step per life, so it spans several lives.
 */
export function metaProgress(meta: MetaState, s: RunState): { deeds: string[]; opened: string[] } {
  meta.achievements ??= {}; meta.totals ??= {}; meta.chains ??= {}; meta.discovered ??= [];
  const deeds: string[] = [], opened: string[] = [];
  for (const [k, v] of Object.entries(s.stats)) if (typeof v === 'number') meta.totals[k] = (meta.totals[k] ?? 0) + v;
  meta.totals.lives = (meta.totals.lives ?? 0) + 1;
  // hidden places found in this life are remembered: later lives hear of them (world generation, §6.24)
  for (const k of Object.keys(s.flags)) {
    const id = k.startsWith('dungeon:') ? k.slice(8) : undefined;
    if (id && find('dungeon', id)?.discovery === 'hidden') gain(meta, { grants: [], reveals: [], world: [`ruin:${id}`] }, opened);
  }
  for (const a of all('achievement')) {
    if (meta.achievements[a.id]) continue;
    const condOk = !a.cond || safeCond(s, a.cond);
    const progOk = !a.progress || (meta.totals[a.progress.stat] ?? 0) >= a.progress.target;
    if (!condOk || !progOk) continue;
    meta.achievements[a.id] = s.runId; deeds.push(a.name);
    gain(meta, a, opened);
  }
  for (const c of all('discoveryChain')) {
    const done = meta.chains[c.id] ?? 0;
    const step = c.steps[done];
    if (!step || !safeCond(s, step.cond)) continue;
    meta.chains[c.id] = done + 1; deeds.push(`${c.name}: ${step.name}`);
    gain(meta, step, opened);
  }
  return { deeds, opened };
}
function safeCond(s: RunState, c: Parameters<typeof evalCond>[1]) { try { return evalCond(s, c); } catch { return false; } }
/** Hidden achievements stay hidden (name and description) until earned (§6.24). */
export function achievementView(meta: MetaState, id: string): { name: string; desc: string; earned: boolean } | undefined {
  const a = find('achievement', id); if (!a) return undefined;
  const earned = !!meta.achievements?.[id];
  return a.hidden && !earned ? { name: '???', desc: 'A hidden achievement.', earned } : { name: a.name, desc: a.desc, earned };
}
/** Achievement progress for the UI: current total and target (cumulative ones only). */
export function achievementProgress(meta: MetaState, id: string): { have: number; target: number } | undefined {
  const a = find('achievement', id);
  return a?.progress ? { have: Math.min(a.progress.target, meta.totals?.[a.progress.stat] ?? 0), target: a.progress.target } : undefined;
}
function chronicleEntry(s: RunState, p: { deeds: string[]; opened: string[] }): ChronicleEntry {
  const r = s.result!;
  return {
    runId: s.runId, name: s.hero.name, race: s.hero.race, class: s.hero.class, outcome: r.kind, path: r.path, cause: r.cause,
    ageYears: r.ageYears, legacy: r.legacy.total, year: s.clock.startYear + Math.floor(s.clock.turn / 4),
    successorOf: typeof s.flags.successor_of === 'string' ? s.flags.successor_of : undefined,
    founded: typeof s.flags.founded === 'string' ? s.flags.founded : undefined, deeds: p.deeds, opened: p.opened,
  };
}
