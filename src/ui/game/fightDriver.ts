/**
 * The one way the interface takes a decision that may lead to a fight. A life made for command combat runs it on the command tape, so it
 * can stop for the player; an older life calls the engine exactly as before.
 */
import { choose, doAction, type RunState } from '../../core';
import { resume, runTrigger, submit, tapeOf, type Command, type Trigger, type TriggerResult } from '../../core/commands';
import { chooseRoom } from '../../systems/dungeons';
import type { LastFight } from '../../systems/combat/resolve';
import type { View } from '../rpg/FightScreen';

export interface Driven { ok: boolean; msg?: string; notes?: string[] }
export interface FightState { view?: View; index: number; report?: LastFight[] }
const commanded = (s: RunState) => !!s.flags['combat:command'];

const direct = (s: RunState, t: Trigger): Driven => {
  if (t.kind === 'action') { const r = doAction(s, t.args[0] as string, t.args[1]); return { ok: r.ok, msg: r.msg, notes: r.ctx?.notes }; }
  if (t.kind === 'choice') choose(s, t.args[0] as number); else chooseRoom(s, t.args[0] as number);
  return { ok: true };
};
export function take(s: RunState, r: TriggerResult): { done?: Driven; fight: FightState | null } {
  const settled = r.state === 'failed' ? [] : (r.settled as LastFight[]);
  if (r.state === 'paused') return { fight: { view: r.view as View, index: tapeOf(s)!.cmds.length, report: settled.length ? settled : undefined } };
  if (r.state === 'failed') return { done: { ok: false, msg: r.msg }, fight: null };
  return { done: r.result as Driven, fight: settled.length ? { index: 0, report: settled } : null };
}
/** `stored` is true when the engine has already logged the action's message itself. */
export function decide(s: RunState, t: Trigger): { done?: Driven; fight: FightState | null; stored: boolean } {
  if (!commanded(s)) return { done: direct(s, t), fight: null, stored: false };
  return { ...take(s, runTrigger(s, t)), stored: true };
}
/** Record the command, save it, then play it: closing the game in between loses nothing. */
export function command(s: RunState, index: number, cmd: Command, save: () => void): { done?: Driven; fight: FightState | null } | undefined {
  if (!submit(s, index, cmd)) return undefined;
  save();
  const r = resume(s);
  // a refused command leaves the fight where it was
  if (r.state === 'failed' && tapeOf(s)) return { done: { ok: false, msg: r.msg }, fight: take(s, resume(s)).fight };
  return take(s, r);
}
/** A loaded life with a fight open goes back into it. */
export const reopen = (s: RunState) => (tapeOf(s) ? take(s, resume(s)) : undefined);
