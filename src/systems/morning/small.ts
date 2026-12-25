/**
 * S5 "Small Events" (opening-test lives only; docs/S5_SPEC.md): at most one moment a week, each once, chosen from a stream derived from the seed and the week so a reload gives
 * the same one and no other stream moves. State is two flags; the pay is inside the scenes (+1 routine time at most).
 */
import { z } from 'zod';
import { actionInFlight, calendar, seasonName, isOpeningLife, pick, chance, registerEffect, registerPostAction, startEvent, withDerivedRng, type RunState } from '../../core';
import { awakeningState, CEREMONY_SITE } from '../awakening';
import { isChildTime } from './afterschool';
import { ADULTS } from './people';

export type Who = 'guardian' | 'teacher' | 'classmate' | `adult:${string}`;
export interface Moment { id: string; who: Who; when?: (s: RunState) => boolean }
const family = (s: RunState) => ({ destitute: 0, peasant: 1, commoner: 2, burgher: 3 } as Record<string, number>)[s.hero.family ?? ''] ?? 2;
const known = (npc: string) => (s: RunState) => Object.keys(s.flags).some(k => k.startsWith(`know:${npc}:mem:`));
const tried = (d?: string) => (s: RunState) => Object.keys(s.flags).some(k => k.startsWith('know:') && (d ? k.endsWith(`:sessions:${d}`) : k.includes(':sessions:')));
const lesson = (s: RunState) => !!s.flags['morning:lesson'];
const adult = (key: string) => Object.entries(ADULTS).find(([, a]) => a.key === key)![0];

export const MOMENTS: Moment[] = [
  { id: 'sm_loaf', who: 'guardian', when: s => family(s) <= 1 },
  { id: 'sm_boots', who: 'guardian', when: s => family(s) >= 2 },
  { id: 'sm_roof', who: 'guardian', when: s => family(s) <= 2 },
  { id: 'sm_ink', who: 'teacher', when: lesson },
  { id: 'sm_goose', who: 'classmate' },
  { id: 'sm_mitten', who: 'classmate' },
  { id: 'sm_wheel', who: `adult:${adult('odo')}`, when: known(adult('odo')) },
  { id: 'sm_neighbours', who: `adult:${adult('hollis')}`, when: known(adult('hollis')) },
  { id: 'sm_swarm', who: `adult:${adult('wren')}`, when: s => known(adult('wren'))(s) && ['spring', 'summer'].includes(seasonName(s)) },   // bees swarm in the warm months
  { id: 'sm_stray', who: `adult:${adult('bramble')}`, when: known(adult('bramble')) },
  { id: 'sm_oil', who: 'guardian', when: tried('faith') },
  // the teacher asks only about what they themselves have seen or been told
  { id: 'sm_asked', who: 'teacher', when: s => lesson(s) && Object.keys(s.flags).some(k => { const t = speakerOf(s, 'teacher'); return k.startsWith(`know:${t}:sessions:`) || k.startsWith(`know:${t}:interest:`); }) },
  { id: 'sm_rain', who: 'classmate', when: lesson },
];
/** The chance that a week with something possible brings it. */
export const WEEKLY = 0.6;

let speakerOf: (s: RunState, who: Who) => string | undefined = () => undefined;
const weekKey = (s: RunState) => `${s.clock.turn}:${Math.floor((calendar(s).dayOfSeason - 1) / 7)}`;
const inTown = (s: RunState, id: string | undefined) => !!id && !!s.npcs[id]?.alive && s.npcs[id].location === CEREMONY_SITE.location;

export function eligible(s: RunState): Moment[] {
  return MOMENTS.filter(m => !s.flags[`small:seen:${m.id}`] && (m.when?.(s) ?? true) && inTown(s, speakerOf(s, m.who)));
}
export const isMorning = (s: RunState) => { const h = calendar(s).hour; return h >= 6 && h < 10; };
/** A new morning may bring a moment. Called after waking or waiting, and by each day of a planned week. */
export function smallDay(s: RunState) {
  if (!isOpeningLife(s) || !awakeningState(s)?.people.hero || !isChildTime(s) || s.status !== 'active' || s.location !== CEREMONY_SITE.location) return;
  if (s.pending || s.queue.length || !s.flags['morning:met']) return;
  // only a new morning brings one (not an hour on the bench at noon), and never the morning that brought the notice
  if (!isMorning(s) || s.flags['assessment:day'] === calendar(s).dayOfSeason + s.clock.turn * 1000) return;
  const week = weekKey(s); if (s.flags['small:week'] === week) return;
  s.flags['small:week'] = week;
  const choices = eligible(s); if (!choices.length) return;
  const m = withDerivedRng(s, `small:${week}`, () => (chance(s, WEEKLY) ? pick(s, choices) : undefined));
  if (!m) return;
  s.flags[`small:seen:${m.id}`] = true;
  startEvent(s, m.id, speakerOf(s, m.who));
}

const WAKING = ['opening_go_home', 'sleep', 'spatial_wait'];
export function installSmall(speaker: (s: RunState, who: Who) => string | undefined) {
  speakerOf = speaker;
  registerEffect('smallDay', s => smallDay(s), { owner: 'morning', schema: z.object({ op: z.literal('smallDay') }).strict() });
  registerPostAction('small', s => { if (WAKING.includes(actionInFlight()?.id ?? '')) smallDay(s); });
}
