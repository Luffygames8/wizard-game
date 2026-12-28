/**
 * Command tape (S19). A fight that needs the player cannot suspend the effects around it, so the whole decision that led to it (the "trigger") is run
 * on a copy until a command is missing. The real life keeps only {trigger, commands}; each new command is appended, saved, and the trigger run again
 * from the start. When it finishes, the copy becomes the life. A reload therefore arrives at the same place, and nothing is applied twice.
 * With no session (tests, simulator, automatic play) the same engine is never asked and never pauses.
 */
import type { RunState } from './state';
import { log } from './state';
import { hash } from './rng';
import { doAction } from './actions';
import { choose } from './events';

export interface Command { t: string; id?: string; ids?: string[]; passives?: string[] }
export interface Trigger { kind: string; args: unknown[] }
/** `digest` fingerprints what the player was shown when the command was given, so a replay that drifts is caught rather than applied. */
export interface TapeEntry { cmd: Command; digest: number }
export interface Tape { v: 1; trigger: Trigger; cmds: TapeEntry[]; digest: number }
export type TriggerResult =
  | { state: 'done'; result: unknown; settled: unknown[] }
  | { state: 'paused'; view: unknown; settled: unknown[] }
  | { state: 'failed'; msg: string };

interface Session { cmds: TapeEntry[]; i: number; view?: unknown; paused: boolean; settled: unknown[] }
/** Keyed by the state object, not global: a preview that runs a real action on its own copy must not be paused. */
const SESSIONS = new WeakMap<RunState, Session>();
export class CombatPause extends Error { constructor() { super('a command is needed'); } }
export class ReplayError extends Error {}
/** The command was not allowed where it was given: it is dropped and the fight stays as it was. */
export class CommandError extends Error {}

const TRIGGERS = new Map<string, (s: RunState, args: unknown[]) => unknown>();
export const registerTrigger = (kind: string, fn: (s: RunState, args: unknown[]) => unknown) => { TRIGGERS.set(kind, fn); };
/** In-memory state that lives beside a run (not in its save) is carried to the copy and back. */
const CARRIERS = new Set<(from: RunState, to: RunState) => void>();
export const registerCarrier = (fn: (from: RunState, to: RunState) => void) => { CARRIERS.add(fn); };

export const tapeOf = (s: RunState) => s.sys.fight as Tape | undefined;
export const fightOpen = (s: RunState) => s.sys.fight !== undefined;
export const commanded = (s: RunState) => SESSIONS.has(s);

/** For the engine: the next recorded command; undefined with no session (decide automatically). Throws CombatPause when the player must choose. */
export function askCommand(s: RunState, view: () => unknown): Command | undefined {
  const ses = SESSIONS.get(s); if (!ses) return undefined;
  const v = view();
  const next = ses.cmds[ses.i];
  if (!next) { ses.view = v; ses.paused = true; throw new CombatPause(); }
  if (next.digest !== digest(v)) throw new ReplayError('the recorded fight no longer matches');
  ses.i++;
  return next.cmd;
}
/** A fight finished inside this trigger: its report is handed back even if a later fight of the same trigger pauses. */
export const reportSettled = (s: RunState, report: unknown) => { SESSIONS.get(s)?.settled.push(report); };

const digest = (v: unknown) => hash(JSON.stringify(v));
const copy = (s: RunState): RunState => JSON.parse(JSON.stringify(s)) as RunState;
const carry = (from: RunState, to: RunState) => { for (const c of CARRIERS) c(from, to); };
/** The life keeps its identity (the interface holds this object). */
function adopt(s: RunState, from: RunState) {
  for (const k of Object.keys(s)) delete (s as unknown as Record<string, unknown>)[k];
  Object.assign(s, from);
  carry(from, s);
}

function run(s: RunState, trigger: Trigger, cmds: TapeEntry[]): TriggerResult & { badCommand?: boolean } {
  const fn = TRIGGERS.get(trigger.kind);
  if (!fn) return { state: 'failed', msg: 'This cannot be resumed.' };
  const work = copy(s); delete work.sys.fight;
  carry(s, work);
  const ses: Session = { cmds, i: 0, paused: false, settled: [] };
  SESSIONS.set(work, ses);
  try {
    const result = fn(work, trigger.args);
    // something swallowed the pause: nothing of this run may be kept
    if (ses.paused) return { state: 'failed', msg: 'That could not be carried out.' };
    if (ses.i < cmds.length) return { state: 'failed', msg: 'This fight could not be restored.' };
    SESSIONS.delete(work);
    adopt(s, work);
    return { state: 'done', result, settled: ses.settled };
  } catch (e) {
    if (e instanceof CombatPause) return { state: 'paused', view: ses.view, settled: ses.settled };
    if (e instanceof CommandError) return { state: 'failed', msg: e.message, badCommand: true };
    console.error(e);
    return { state: 'failed', msg: e instanceof ReplayError ? 'This fight could not be restored; nothing has changed.' : `Error: ${(e as Error).message}` };
  } finally { SESSIONS.delete(work); }
}

/** Carry out a decision that may lead into a fight. */
export function runTrigger(s: RunState, given: Trigger): TriggerResult {
  // the record must say exactly what was run: trailing blanks would come back from storage as something else
  const args = [...given.args]; while (args.length && args[args.length - 1] === undefined) args.pop();
  const trigger: Trigger = { kind: given.kind, args };
  if (fightOpen(s)) return { state: 'failed', msg: 'A fight is under way.' };
  const r = run(s, trigger, []);
  if (r.state === 'paused') s.sys.fight = { v: 1, trigger: JSON.parse(JSON.stringify(trigger)), cmds: [], digest: digest(r.view) } satisfies Tape;
  return r;
}
/** Record the next command. Save before calling `resume`. A command already recorded (same index) is refused. */
export function submit(s: RunState, index: number, cmd: Command): boolean {
  const t = tapeOf(s);
  if (!t || index !== t.cmds.length || !t.digest) return false;
  t.cmds.push({ cmd: { ...cmd }, digest: t.digest });
  t.digest = 0;
  return true;
}
/** Play the recorded commands: after `submit`, and when a saved life with an open fight is loaded. */
export function resume(s: RunState): TriggerResult {
  const t = tapeOf(s);
  if (t === undefined) return { state: 'failed', msg: 'There is no fight.' };
  // a damaged record is dropped: the life is as it was before the fight began
  if (typeof t !== 'object' || !t || typeof t.trigger?.kind !== 'string' || !Array.isArray(t.trigger.args) || !Array.isArray(t.cmds) || t.cmds.some(c => !c?.cmd)) {
    delete s.sys.fight;
    return { state: 'failed', msg: 'This fight could not be restored; nothing has changed.' };
  }
  const r = run(s, t.trigger, t.cmds);
  if (r.state === 'paused') { t.digest = digest(r.view); return r; }
  if (r.state === 'failed') {
    // an illegal command is taken back; a fight that cannot be restored is let go, leaving the life as it was before it
    if (r.badCommand) { const last = t.cmds.pop(); if (last) t.digest = last.digest; }
    else delete s.sys.fight;
  }
  return r;
}

registerTrigger('action', (s, [id, params]) => {
  const r = doAction(s, id as string, params);
  if (r.ok && r.msg) log(s, r.msg, 'info');
  return { ok: r.ok, msg: r.msg };
});
registerTrigger('choice', (s, [index]) => { choose(s, index as number); return { ok: true }; });
