import type { Attr } from '../data/schemas';

/** Runtime state of one run (one character's life). Plain JSON: cloned, saved and replayed. */
export interface Res { cur: number; max: number }
export interface Stack {
  id: string; qty: number;
  /** item-system fields (roadmap §5.4); stacks of ordinary goods share them */
  quality?: string; condition?: number; prov?: import('./items').Provenance[];
}
export interface LogEntry { turn: number; text: string; tone?: 'good' | 'bad' | 'info' | 'gold' }

export interface NpcRuntime {
  id: string; defId?: string; name: string; race: string; class?: string; role: string; location: string; faction?: string;
  morality: number; honor: number; skills: Record<string, number>; values: string[]; personality: string[]; likes: string[];
  alive: boolean; generated: boolean; seed: number;
  /** lineage tree: who trained this NPC (hero id is "hero") */
  mentor?: string; generation?: number;
  /** set when this NPC is an Echo of a former run */
  echo?: 'legend' | 'ghost' | 'villain';
  /** world-calendar turn of birth (negative = before the run began); see core/npcage */
  bornTurn?: number;
  /** a child who has not yet grown into their adult skills */
  young?: boolean;
  diedTurn?: number;
  /** innate traits inherited from a mentor or parent (roadmap §6.21) */
  traits?: string[]; traitsRolled?: boolean;
}
export interface Relation { value: number; loyalty: number; lastTurn: number; tags: string[] }

export interface PendingEvent {
  id: string; npc?: string;
  /** set after a choice resolves; UI shows it, then calls closeEvent */
  result?: { text: string; notes: string[]; tone: 'good' | 'bad' | 'info'; tier?: CheckTier; roll?: { die: number; bonus: number; dc: number } };
}
export type CheckTier = 'crit' | 'success' | 'partial' | 'fail';
export interface Scheduled { event: string; due: number; location?: string }

export interface RunResult {
  kind: 'win' | 'loss'; path?: string; cause?: string; text: string; turn: number; ageYears: number;
  legacy: { total: number; parts: Record<string, number> };
}

export interface RunState {
  version: 11;
  runId: string; seed: number; rng: number;
  mode: 'preset' | 'custom' | 'random';
  status: 'prologue' | 'active' | 'ended';
  /** turn = seasons elapsed since the run started; slot = time slots used this season (0..SLOTS_PER_SEASON) */
  clock: { turn: number; slot: number; startYear: number; /** minutes used inside the current block */ minute: number };
  /** current game mode (world, dungeon, academy...), derived by core/modes and stored for saves and the UI */
  gameMode: string;
  hero: {
    name: string; class: string; race: string; lineage?: string; background?: string; family?: string; /** purchasable perk (formerly "talent") */ gift?: string; flaw?: string;
    birthplace: string; ageSeasons: number; attrs: Record<Attr, number>; beastSlots: number;
    /** level, talent, affinities, traits, achievements, education (core/character) */
    char: import('./character').CharacterModel;
  };
  res: Record<string, Res>;
  gold: number;
  debt: { amount: number; overdue: number };
  location: string;
  discovered: string[];
  /** global meters hold a number; keyed meters (reputation, piety, guild rank) hold key -> number */
  meters: Record<string, number | Record<string, number>>;
  calamity: {
    id: string; doom: number; stage: number;
    /** the doom clock runs only once world events trigger the Calamity (owner decision) */
    started: boolean;
    /** age (years) at which the trigger chain fires if nothing earlier does */
    triggerAge: number;
    /** story-pace minutes accrued this season (minutes x mode pace) */
    pace: number;
  };
  ascension: number;
  inventory: Stack[];
  injuries: string[];
  flags: Record<string, number | boolean | string>;
  chains: Record<string, string>;
  npcs: Record<string, NpcRuntime>;
  relations: Record<string, Relation>;
  scheduled: Scheduled[];
  /** event id -> turn last resolved */
  seen: Record<string, number>;
  /** consecutive-repeat tracking for diminishing returns (§1) */
  fatigue: { last?: string; repeats: number };
  /** per-season tallies for XP-source caps (§4); reset every season */
  caps: Record<string, number>;
  pending?: PendingEvent;
  /** events queued to start right after the current one closes */
  queue: string[];
  /** private state for each Phase 2 system, keyed by system name (each system owns its key) */
  sys: Record<string, unknown>;
  log: LogEntry[];
  stats: Record<string, number>;
  nextId: number;
  result?: RunResult;
  /** Phase 11: a secured victory (kept whatever happens next); the life goes on until death or the player ends it */
  victory?: { path: string; text: string; turn: number; ageYears: number };
  /** true while the end-or-continue choice after a fresh victory is open */
  victoryChoice?: boolean;
}

export function sys<T>(s: RunState, key: string, init: () => T): T {
  if (s.sys[key] === undefined) s.sys[key] = init();
  return s.sys[key] as T;
}
export function newId(s: RunState, prefix: string) { return `${prefix}${s.nextId++}`; }
export function log(s: RunState, text: string, tone?: LogEntry['tone']) {
  s.log.unshift({ turn: s.clock.turn, text, tone });
  if (s.log.length > 120) s.log.length = 120;
}
export function bump(s: RunState, stat: string, n = 1) { s.stats[stat] = (s.stats[stat] ?? 0) + n; }
