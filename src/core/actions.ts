/**
 * Action resolution (§1, §4): time cost, diminishing returns for repetition, per-season XP caps.
 */
import { withActivity } from './activity';
import { REG, optionsOf, type Ctx } from './registry';
import type { RunState } from './state';
import { advanceMinutes, calendar, SLOT_MINUTES } from './clock';
import { modeAllows, syncMode } from './modes';
import { runLossChecks } from './run';
import { newCtx } from './effects';

/** Multiplier for the Nth consecutive repeat of the same activity (0 = first time). */
/** §1: −25% per consecutive repeat, floored at 10%. */
export const REPEAT_CURVE = [1, 0.75, 0.5, 0.25, 0.1];
export function repeatMult(repeats: number) { return REPEAT_CURVE[Math.min(repeats, REPEAT_CURVE.length - 1)]; }
/** Register a repetition of `key` and return the gain multiplier to use (the consecutive-repeat curve; §1). */
export function noteActivity(s: RunState, key: string | undefined): number {
  if (!key) return 1;
  if (s.fatigue.last === key) s.fatigue.repeats++;
  else { s.fatigue.last = key; s.fatigue.repeats = 0; }
  return repeatMult(s.fatigue.repeats);
}
/**
 * Per-season cap for an XP source (§4). Returns how much of `amount` is allowed and records it.
 * e.g. capped(s, 'school:fire:study', 30, 60)
 */
export function capped(s: RunState, key: string, amount: number, cap: number): number {
  const used = s.caps[`xp:${key}`] ?? 0;
  const allowed = Math.max(0, Math.min(amount, cap - used));
  s.caps[`xp:${key}`] = used + allowed;
  return allowed;
}

export interface ActionView { id: string; name: string; category: string; desc?: string; slots: number; /** duration in minutes */ minutes: number; ok: boolean; why?: string; repeatMult: number; hasOptions?: boolean }

export function actionView(s: RunState, id: string, params?: unknown): ActionView {
  const a = REG.actions.get(id);
  if (!a) throw new Error(`unknown action "${id}"`);
  const minutes = actionMinutes(s, a, params);
  const slots = minutes / SLOT_MINUTES;
  const mode = s.status === 'active' && !s.pending && !s.sys.fight ? modeAllows(s, a) : true;
  const av = s.status !== 'active' ? 'The run is over.' : s.sys.fight ? 'A fight is under way.' : s.pending ? 'Finish the current event first.' : mode !== true ? mode : a.available ? a.available(s, params) : true;
  const fk = typeof a.fatigueKey === 'function' ? a.fatigueKey(s, params) : a.fatigueKey;
  const next = fk && s.fatigue.last === fk ? s.fatigue.repeats + 1 : 0;
  return { id, name: a.name, category: a.category, desc: typeof a.desc === 'function' ? a.desc(s) : a.desc, slots, minutes, ok: av === true, why: av === true ? undefined : av, repeatMult: repeatMult(next), hasOptions: !!optionsOf(id) };
}
export function listActions(s: RunState): ActionView[] {
  return [...REG.actions.keys()].filter(id => !REG.actions.get(id)!.unlisted).map(id => actionView(s, id)).filter(v => v.ok || v.why !== 'hidden');
}

export interface ActionOptionView extends ActionView { label: string; params: unknown; hint?: string; group?: string }
/** Every parameter choice an action offers right now, each with its own availability, reason and time cost. */
export function listActionOptions(s: RunState, id: string): ActionOptionView[] {
  const fn = optionsOf(id);
  if (!fn) return [];
  return fn(s).map(o => ({ ...actionView(s, id, o.params), label: o.label, params: o.params, hint: o.hint, group: o.group }))
    .filter(v => v.ok || v.why !== 'hidden');
}
export interface ActionMenuEntry extends ActionView { options?: ActionOptionView[]; /** usable without choosing an option */ bareOk?: boolean }
/**
 * Menu for a UI: like listActions, but actions with options are shown when any option is usable (even if the bare
 * action says "Choose …" or is hidden without params), and carry their options.
 */
export function actionMenu(s: RunState): ActionMenuEntry[] {
  const out: ActionMenuEntry[] = [];
  for (const id of REG.actions.keys()) {
    if (REG.actions.get(id)!.unlisted) continue;
    const v: ActionMenuEntry = actionView(s, id);
    if (v.hasOptions) {
      let opts: ActionOptionView[] = [];
      try { opts = listActionOptions(s, id); } catch { opts = []; }
      v.options = opts; v.bareOk = v.ok;
      const okOpts = opts.filter(o => o.ok);
      if (okOpts.length) { v.ok = true; v.why = undefined; v.slots = Math.min(...okOpts.map(o => o.slots)); v.minutes = Math.min(...okOpts.map(o => o.minutes)); }
      else if (v.why === 'hidden') continue;
      else if (!v.ok && opts.length) v.why = opts[0].why ?? v.why;
    } else if (!v.ok && v.why === 'hidden') continue;
    out.push(v);
  }
  return out;
}

/**
 * The action being performed right now, with the place it started from. An action's `run` may move the hero (travel sets the destination) BEFORE its duration is
 * spent, so anything that fires while the time passes (a season hook at midnight) needs this to know the hero is still on the road. Ephemeral: never saved. `began` is the hour it started.
 */
let inFlight: { id: string; params: unknown; from: string; began: number } | null = null;
export const actionInFlight = () => inFlight;

/** Perform an action: check availability, apply diminishing returns, run it, spend time, run post-action hooks and loss checks. */
export function doAction(s: RunState, id: string, params?: unknown): { ok: boolean; msg?: string; ctx?: Ctx } {
  const a = REG.actions.get(id);
  if (!a) return { ok: false, msg: `unknown action ${id}` };
  const view = actionView(s, id, params);
  if (!view.ok) return { ok: false, msg: view.why };
  const fk = typeof a.fatigueKey === 'function' ? a.fatigueKey(s, params) : a.fatigueKey;
  const ctx = newCtx({ scale: noteActivity(s, fk), source: id });
  // one committed decision: the Activity Log reads what it changed (nothing is written for a refused action)
  const outer = inFlight; inFlight = { id, params, from: s.location, began: calendar(s).hour };
  try { return withActivity(s, { kind: 'action', id, category: a.category, params }, () => {
    const r = a.run(s, params, ctx);
    if (!r.ok) return { ok: false, msg: r.msg } as { ok: boolean; msg?: string; ctx?: Ctx };
    s.stats.actions = (s.stats.actions ?? 0) + 1;
    syncMode(s);
    advanceMinutes(s, view.minutes);
    afterChange(s);
    return { ok: true, msg: r.msg, ctx };
  }, { commitIf: r => r.ok }); } finally { inFlight = outer; }
}
/** Run after anything that changes state outside an action (event choices, effects from UI). */
export function afterChange(s: RunState) {
  syncMode(s);
  if (s.status !== 'active') return;
  for (const h of REG.postAction) { h.fn(s); if (s.status !== 'active') return; }
  syncMode(s);
  runLossChecks(s);
}

/** Default duration of an action that used to cost no time. */
export const QUICK_ACTION_MINUTES = 15;
/** Duration of an action in minutes: its own `minutes` function if it has one, else its block cost. */
export function actionMinutes(s: RunState, a: { slots: number | ((s: RunState, p: any) => number); minutes?: number | ((s: RunState, p: any) => number) }, params?: unknown) {
  if (a.minutes !== undefined) return Math.max(0, Math.round(typeof a.minutes === 'function' ? a.minutes(s, params) : a.minutes));
  const slots = typeof a.slots === 'function' ? a.slots(s, params) : a.slots;
  // quick actions (a purchase, a word, a drink) are not free: they take a short real duration
  if (slots <= 0) return QUICK_ACTION_MINUTES;
  return Math.max(0, Math.round(slots * SLOT_MINUTES));
}

export interface PlannedBlockResult { done: number; stopped?: 'event' | 'refused' | 'ended' | 'mode'; msg?: string }
/**
 * Planned block (roadmap §5.1): repeat an action up to `times` times ("study fire magic every morning for a
 * month"), stopping early when an event interrupts, the action is refused, the mode changes or the run ends.
 */
export function runPlannedBlock(s: RunState, id: string, params: unknown, times: number): PlannedBlockResult {
  const mode = s.gameMode;
  let done = 0;
  for (; done < times; done++) {
    if (s.status !== 'active') return { done, stopped: 'ended' };
    if (s.pending) return { done, stopped: 'event' };
    if (s.gameMode !== mode) return { done, stopped: 'mode' };
    const r = doAction(s, id, params);
    if (!r.ok) return { done, stopped: 'refused', msg: r.msg };
  }
  if (s.pending) return { done, stopped: 'event' };
  return { done };
}
