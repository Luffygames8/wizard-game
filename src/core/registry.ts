import { _resetActivity } from './activity';
/**
 * Engine registry: the ONLY way systems plug into the core. Every Phase 2 system registers its
 * condition leaves, effect ops, actions, season hooks, check providers, modifier providers, etc.
 * from src/systems/<name>/index.ts. Core registers its own in core/builtins.ts.
 */
import type { ZodTypeAny } from 'zod';
import type { CheckSource, Modifier, CheckDef, Effect } from '../data/schemas';
import type { RunState } from './state';
import { _resetCapabilities } from './capabilities';
import { _resetCombat } from './combat';
import { _resetDeeds } from './deeds';
import { _resetAcquaintances } from './acquaintances';

export interface Ctx {
  /** NPC bound to the current event ("$npc") */
  npc?: string;
  /** diminishing-returns multiplier for effects marked scale:true */
  scale: number;
  /** human-readable notes collected while applying effects */
  notes: string[];
  source?: string;
}
export type CondFn = (s: RunState, arg: any, ctx: Ctx) => boolean;
export type EffectFn = (s: RunState, eff: any, ctx: Ctx) => void;

export interface ActionResult { ok: boolean; msg?: string }
/** One concrete way to perform an action (a parameter choice offered to the UI / bots). */
export interface ActionOption<P = any> { label: string; params: P; hint?: string; group?: string }
export interface ActionDef<P = any> {
  id: string; name: string; category: string; desc?: string | ((s: RunState) => string);
  /** time cost in slots (4 slots = 1 season) */
  slots: number | ((s: RunState, p: P) => number);
  /** real duration in minutes; when given it replaces `slots` (roadmap §5.1: context-dependent durations) */
  minutes?: number | ((s: RunState, p: P) => number);
  /** extra modes (besides those whose rules already allow it) in which this action may be used */
  modes?: string[];
  /** availability; return a string to show why it's blocked */
  available?: (s: RunState, p: P) => true | string;
  /** consecutive repeats of the same key suffer diminishing returns (§1) */
  fatigueKey?: string | ((s: RunState, p: P) => string | undefined);
  run: (s: RunState, p: P, ctx: Ctx) => ActionResult;
  /** parameter choices for this action right now (UI pickers, bots). Availability is checked separately. */
  options?: (s: RunState) => ActionOption<P>[];
  /** performed only by acting on something in the world: never listed in a menu, not even as blocked */
  unlisted?: boolean;
}
/**
 * Attach the options provider of an action (registered before or after this call). Systems call this from their
 * options.ts; an `options` field on the ActionDef itself takes precedence.
 */
export function registerActionOptions<P = any>(id: string, fn: (s: RunState) => ActionOption<P>[]) {
  REG.actionOptions.set(id, fn as (s: RunState) => ActionOption[]);
}
/** The options provider for an action, if any. */
export function optionsOf(id: string): ((s: RunState) => ActionOption[]) | undefined {
  return REG.actions.get(id)?.options ?? REG.actionOptions.get(id);
}
export interface SeasonHook { id: string; order: number; fn: (s: RunState) => void }
export type LossCheck = (s: RunState) => { cause: string; text: string } | null;

interface Registry {
  conditions: Map<string, { fn: CondFn; schema?: ZodTypeAny; owner: string }>;
  effects: Map<string, { fn: EffectFn; schema?: ZodTypeAny; owner: string; affordable?: (s: RunState, eff: any, ctx: Ctx) => boolean }>;
  actions: Map<string, ActionDef>;
  actionOptions: Map<string, (s: RunState) => ActionOption[]>;
  seasonHooks: SeasonHook[];
  /** extra people drawn on a map (a ceremony's guardian and peers): pure functions of the run, never saved */
  presenceProviders: { id: string; fn: (s: RunState, mapId: string) => { id: string; name: string; role: string; x: number; y: number; facing: 'n' | 's' | 'e' | 'w' }[] }[];
  /** a story system's choice of scene when the hero talks to a particular person (an event id), consulted before any random draw; must be a pure function of the run */
  talkProviders: { id: string; fn: (s: RunState, npcId: string) => string | undefined }[];
  /** a story system's short scene for something on the map the hero looks at (an event id); must be a pure function of the run */
  lookProviders: { id: string; fn: (s: RunState, spot: string) => string | undefined }[];
  postAction: { id: string; fn: (s: RunState) => void }[];
  /** run when the hero walks through a door onto another map (no action is involved, so post-action hooks do not run) */
  mapArrivals: { id: string; fn: (s: RunState, mapId: string) => void }[];
  checkProviders: Map<string, (s: RunState, src: CheckSource) => number | null>;
  oddsRevealers: ((s: RunState, check: CheckDef) => 'exact' | 'band' | null)[];
  lossChecks: { id: string; fn: LossCheck }[];
  modProviders: { id: string; fn: (s: RunState) => Modifier[] }[];
  runStart: { id: string; order: number; fn: (s: RunState) => void }[];
  deckProviders: ((s: RunState) => string[])[];
  meterHooks: { meter: string; fn: (s: RunState, prev: number, next: number, key?: string, meter?: string) => void }[];
  npcResolver?: (s: RunState, sel: any) => string | undefined;
}
export const REG: Registry = {
  conditions: new Map(), effects: new Map(), actions: new Map(), actionOptions: new Map(), seasonHooks: [], presenceProviders: [], talkProviders: [], lookProviders: [], postAction: [], mapArrivals: [], checkProviders: new Map(),
  oddsRevealers: [], lossChecks: [], modProviders: [], runStart: [], deckProviders: [], meterHooks: [],
};

export function registerCondition(key: string, fn: CondFn, opts: { schema?: ZodTypeAny; owner?: string; override?: boolean } = {}) {
  if (REG.conditions.has(key) && !opts.override) throw new Error(`condition "${key}" already registered by ${REG.conditions.get(key)!.owner}`);
  REG.conditions.set(key, { fn, schema: opts.schema, owner: opts.owner ?? 'unknown' });
}
export function registerEffect(op: string, fn: EffectFn, opts: { schema?: ZodTypeAny; owner?: string; override?: boolean; affordable?: (s: RunState, eff: any, ctx: Ctx) => boolean } = {}) {
  if (REG.effects.has(op) && !opts.override) throw new Error(`effect "${op}" already registered by ${REG.effects.get(op)!.owner}`);
  REG.effects.set(op, { fn, schema: opts.schema, owner: opts.owner ?? 'unknown', affordable: opts.affordable });
}
export function registerAction<P>(def: ActionDef<P>) {
  if (REG.actions.has(def.id)) throw new Error(`action "${def.id}" already registered`);
  REG.actions.set(def.id, def as ActionDef);
}
/** order: lower runs first. Core uses: 100 regen, 500 upkeep band (systems), 950 aging. */
export function registerSeasonHook(id: string, order: number, fn: (s: RunState) => void) {
  REG.seasonHooks.push({ id, order, fn }); REG.seasonHooks.sort((a, b) => a.order - b.order);
}
export function registerTalkProvider(id: string, fn: Registry['talkProviders'][number]['fn']) { REG.talkProviders.push({ id, fn }); }
export function registerLookProvider(id: string, fn: Registry['lookProviders'][number]['fn']) { REG.lookProviders.push({ id, fn }); }
export function registerPresenceProvider(id: string, fn: Registry['presenceProviders'][number]['fn']) { REG.presenceProviders.push({ id, fn }); }
export function registerMapArrival(id: string, fn: Registry['mapArrivals'][number]['fn']) { REG.mapArrivals.push({ id, fn }); }
export function registerPostAction(id: string, fn: (s: RunState) => void) { REG.postAction.push({ id, fn }); }
/** kind = the key of a CheckSource variant, e.g. "school", "martial", "beastAbility" */
export function registerCheckProvider(kind: string, fn: (s: RunState, src: any) => number | null) { REG.checkProviders.set(kind, fn); }
export function registerOddsRevealer(fn: (s: RunState, check: CheckDef) => 'exact' | 'band' | null) { REG.oddsRevealers.push(fn); }
export function registerLossCheck(id: string, fn: LossCheck) { REG.lossChecks.push({ id, fn }); }
export function registerModProvider(id: string, fn: (s: RunState) => Modifier[]) { REG.modProviders.push({ id, fn }); }
export function registerRunStart(id: string, order: number, fn: (s: RunState) => void) { REG.runStart.push({ id, order, fn }); REG.runStart.sort((a, b) => a.order - b.order); }
export function registerDeckProvider(fn: (s: RunState) => string[]) { REG.deckProviders.push(fn); }
/** meter '*' hooks every meter; the 5th argument is the meter id. */
export function registerMeterHook(meter: string, fn: (s: RunState, prev: number, next: number, key?: string, meter?: string) => void) { REG.meterHooks.push({ meter, fn }); }
export function setNpcResolver(fn: (s: RunState, sel: any) => string | undefined) { REG.npcResolver = fn; }

/** For tests: wipe all registrations (core, systems, capabilities, combat). */
export function resetRegistry() {
  _resetCapabilities(); _resetCombat(); _resetActivity(); _resetDeeds(); _resetAcquaintances();
  REG.conditions.clear(); REG.effects.clear(); REG.actions.clear(); REG.actionOptions.clear(); REG.seasonHooks.length = 0; REG.postAction.length = 0;
  REG.checkProviders.clear(); REG.oddsRevealers.length = 0; REG.lossChecks.length = 0; REG.modProviders.length = 0;
  REG.runStart.length = 0; REG.deckProviders.length = 0; REG.meterHooks.length = 0; REG.npcResolver = undefined;
}
export type { Effect };
