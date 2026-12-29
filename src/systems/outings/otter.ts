/**
 * The mill race: one short outing. Ask, look, decide what becomes of an otter and her young; the town looks different for it at dusk, and it comes up again
 * the next season. Once a life; nothing expires. Words in src/data/outings/otter.content.ts.
 */
import { calendar, isOpeningLife, type RunState } from '../../core';
import { awakeningState } from '../awakening';
import type { OutingState, OtterPick } from './state';
import type { Opportunity } from './types';

const ODO = 'hl_miller_odo', WREN = 'hl_herbalist_wren';
/** where the otters can be watched at dusk, by what was chosen: a tile for Wren, and another if the hero is on it */
const WATCH: Partial<Record<OtterPick, readonly [readonly [number, number], readonly [number, number]]>> = { holt: [[24, 12], [22, 12]], move: [[30, 34], [30, 35]] };
export const DUSK = [17, 21] as const;

/** The hero has done the town a turn already, or has lived here long enough since the first morning to have heard the talk: not on the first day. */
/** a New Life begins on the last evening of turn 3; this is five days past the awakening, counted in days from the calendar's start */
const HEARD_FROM = 4 * 90 + 6;
const known = (s: RunState) => !!s.sys.outings || (isOpeningLife(s) && !!awakeningState(s)?.people.hero && s.clock.turn * 90 + calendar(s).dayOfSeason >= HEARD_FROM);
const later = (s: RunState, o: OutingState) => o.otter?.at !== undefined && s.clock.turn > o.otter.at;
const step = (o: OutingState) => o.otter?.step ?? 0;

export function otterAsk(s: RunState, o: OutingState, npc: string) {
  if (npc !== ODO || !known(s)) return undefined;
  if (!step(o)) return { id: 'otter', label: 'Ask about the thumping', scene: 'ou_otter_ask' };
  return step(o) === 2 && o.otter!.pick === 'flush' && later(s, o) ? { id: 'otter', label: 'Ask how the race is', scene: 'ou_otter_after_flush' } : undefined;
}
export function otterLook(s: RunState, o: OutingState, spot: string): string | undefined {
  if (step(o) === 1 && spot === 'mill_wall') return 'ou_otter_find';
  if (step(o) !== 2 || !later(s, o)) return undefined;
  if (o.otter!.pick === 'holt' && spot === 'mill_wall') return 'ou_otter_after_holt';
  return o.otter!.pick === 'move' && spot === 'willow_bank' ? 'ou_otter_after_move' : undefined;
}
/** Wren comes down at dusk to watch them, wherever they ended up. Only while Wren is still in town. */
export function otterWatcher(s: RunState, o: OutingState): { at: readonly [readonly [number, number], readonly [number, number]]; id: string } | undefined {
  const spot = step(o) >= 2 && o.otter?.pick ? WATCH[o.otter.pick] : undefined, h = calendar(s).hour, n = s.npcs[WREN];
  return spot && h >= DUSK[0] && h < DUSK[1] && n?.alive && n.location === 'millbrook' ? { at: spot, id: WREN } : undefined;
}

/** `lead` is set only while the thing can be taken up this minute. */
export function otterRow(s: RunState, o: OutingState): { row: Omit<Opportunity, 'place'>; npc?: string } | undefined {
  if (!known(s)) return undefined;
  const at = step(o), pick = o.otter?.pick, h = calendar(s).hour, inTown = s.location === 'millbrook', odo = s.npcs[ODO];
  const odoUp = !!odo?.alive && odo.location === 'millbrook' && h >= 6 && h < 22;
  const base = { id: 'otter', kind: 'mystery' as const, title: 'Something in the mill race', reward: 'Your say in what becomes of it' };
  const lead = (on: boolean, text: string) => (on && inTown ? { lead: text } : {});
  if (at === 0) return { npc: ODO, row: { ...base, where: 'At his stall', state: 'open', hint: 'Ask Odo about the thumping', ...lead(odoUp, 'Something has been thumping in the mill race') } };
  if (at === 1) return { row: { ...base, where: 'Behind the mill', state: 'active', hint: 'Look from the mill wall', ...lead(true, 'The thumping behind the mill is still waiting') } };
  if (at === 3) return { row: { ...base, title: 'The otters', where: 'Done', state: 'done', hint: pick === 'flush' ? 'Settled' : 'Wren watches them at dusk' } };
  const due = later(s, o), where = pick === 'flush' ? 'At his stall' : pick === 'holt' ? 'Behind the mill' : 'Over the bridge';
  return { npc: pick === 'flush' ? ODO : undefined, row: { ...base, title: 'The otters', where: due ? where : pick === 'flush' ? 'Around the mill' : where,
    state: due ? 'open' : 'waiting', hint: due ? (pick === 'flush' ? 'Ask Odo how the race is' : 'Go and see how they are') : pick === 'flush' ? 'The race is clear' : 'Wren watches them at dusk',
    ...lead(due && (pick !== 'flush' || odoUp), pick === 'flush' ? 'Odo has something to say about the race' : 'The young otters will have grown') } };
}
