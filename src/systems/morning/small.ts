/**
 * S5 "Small Events" (opening-test lives only; docs/S5_SPEC.md): at most one moment a week, each once, chosen from a stream derived from the seed and the week so a reload gives
 * the same one and no other stream moves. State is two flags; the pay is inside the scenes (+1 routine time at most).
 */
import { z } from 'zod';
import { actionInFlight, addRel, ageYears, calendar, seasonName, isOpeningLife, pick, chance, registerEffect, registerPostAction, startEvent, withDerivedRng, type RunState } from '../../core';
import { awakeningState, CEREMONY_SITE } from '../awakening';
import { isChildTime } from './afterschool';
import { ADULTS } from './people';
import { ASKED } from '../../data/story/temper.later.content';
import { TEMPERS, TEMPER_AT, TEMPER_NAME, type Temper } from '../../data/story/temper';

export type Who = 'guardian' | 'teacher' | 'classmate' | `adult:${string}`;
export interface Moment { id: string; who: Who; when?: (s: RunState) => boolean; /** S8: opens from this age */ age?: number; /** S8: speaks from what this person kept under this key */ recall?: string }
/** S8: the fewest days between two of the older moments, so a year's worth is spread across the year. */
export const YEARS_GAP = 45;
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
  // S8: the years between. Those with a teacher need the schoolroom; the rest are open to a child who never sits a lesson
  // what a leaning gets asked of it at fourteen (data/story/temper.later.ts)
  ...TEMPERS.map(way => { const w = ASKED[way].adult; return { id: `asked_${way}`, age: 14, who: (w === 'teacher' ? 'teacher' : `adult:${adult(w)}`) as Who, when: (s: RunState) => !!s.flags[`temper:done:${way}`] && (w !== 'teacher' || lesson(s)) }; }),
  ...([
    ['yr_wall', 'guardian', 10], ['yr_den', 'classmate', 10], ['yr_river', 'odo', 10],
    ['yr_p_well', 'guardian', 11], ['yr_p_sick', 'classmate', 12], ['yr_p_fight', 'classmate', 13], ['yr_p_lost', 'guardian', 14],
    ['yr_bread', 'guardian', 11], ['yr_race', 'classmate', 11], ['yr_letter', 'guardian', 11],
    ['yr_slip', 'wren', 12], ['yr_question', 'teacher', 12], ['yr_accounts', 'guardian', 12], ['yr_dare', 'classmate', 12],
    ['yr_river_back', 'odo', 13, 'river'], ['yr_gone', 'classmate', 13], ['yr_small_one', 'guardian', 13], ['yr_boundary', 'hollis', 13], ['yr_night', 'guardian', 13],
    ['yr_wall_back', 'guardian', 14, 'wall'], ['yr_quarrel', 'guardian', 14], ['yr_apprentice', 'classmate', 14], ['yr_lamed', 'bramble', 14],
    ['yr_den_back', 'classmate', 15, 'den'], ['yr_slip_back', 'wren', 15, 'slip'], ['yr_question_back', 'teacher', 15, 'question'],
    ['yr_advice', 'guardian', 15], ['yr_last', 'classmate', 15], ['yr_teach_me', 'teacher', 15],
  ] as [string, string, number, string?][]).map(([id, w, age, recall]) => {
    const person = w === 'guardian' || w === 'teacher' || w === 'classmate';
    return { id, age, recall, who: (person ? w : `adult:${adult(w)}`) as Who, when: person ? (w === 'teacher' ? lesson : undefined) : known(adult(w)) };
  }),
];
/** The chance that a week with something possible brings it. */
export const WEEKLY = 0.4;

let speakerOf: (s: RunState, who: Who) => string | undefined = () => undefined;
const dayOf = (s: RunState) => s.clock.turn * 90 + calendar(s).dayOfSeason;
/** The scene a moment opens for this child: for a recalling one, the variant of what that person kept. */
export const sceneOf = (s: RunState, m: Moment, npc: string) => (m.recall ? `${m.id}_${(s.flags[`know:${npc}:${m.recall}`] as string | undefined) ?? 'none'}` : m.id);
const weekKey = (s: RunState) => `${s.clock.turn}:${Math.floor((calendar(s).dayOfSeason - 1) / 7)}`;
const inTown = (s: RunState, id: string | undefined) => !!id && !!s.npcs[id]?.alive && s.npcs[id].location === CEREMONY_SITE.location;

/** A child who never meets the teacher still gets the years' moments, from the second year on. */
const UNMET_SEASONS = 8;   // the season counter is at 4 on the first morning after the awakening
export function eligible(s: RunState): Moment[] {
  const spaced = dayOf(s) - ((s.flags['small:years'] as number | undefined) ?? -YEARS_GAP) >= YEARS_GAP;
  return MOMENTS.filter(m => !s.flags[`small:seen:${m.id}`] && (m.age === undefined || (spaced && ageYears(s) >= m.age)) && (m.when?.(s) ?? true) && inTown(s, speakerOf(s, m.who))
    // the first season's small moments, and anything from the teacher, wait until the teacher has been met; the years' moments do not
    && (!!s.flags['morning:met'] || (m.age !== undefined && s.clock.turn >= UNMET_SEASONS && m.who !== 'teacher')));
}
export const isMorning = (s: RunState) => { const h = calendar(s).hour; return h >= 6 && h < 10; };
/** A new morning may bring a moment. Called after waking or waiting, and by each day of a planned week. */
export function smallDay(s: RunState) {
  if (!isOpeningLife(s) || !awakeningState(s)?.people.hero || !isChildTime(s) || s.status !== 'active' || s.location !== CEREMONY_SITE.location) return;
  // the first year is unchanged: nothing until the teacher has been met
  if (s.pending || s.queue.length || (!s.flags['morning:met'] && s.clock.turn < UNMET_SEASONS)) return;
  // only a new morning brings one (not an hour on the bench at noon), and never the morning that brought the notice
  if (!isMorning(s) || s.flags['assessment:day'] === calendar(s).dayOfSeason + s.clock.turn * 1000) return;
  const week = weekKey(s); if (s.flags['small:week'] === week) return;
  s.flags['small:week'] = week;
  const choices = eligible(s); if (!choices.length) return;
  const m = withDerivedRng(s, `small:${week}`, () => (chance(s, WEEKLY) ? pick(s, choices) : undefined));
  if (!m) return;
  s.flags[`small:seen:${m.id}`] = true;
  if (m.age !== undefined) s.flags['small:years'] = dayOf(s);
  const who = speakerOf(s, m.who)!;
  startEvent(s, sceneOf(s, m, who), who);
}

const WAKING = ['opening_go_home', 'sleep', 'spatial_wait'];
export function installSmall(speaker: (s: RunState, who: Who) => string | undefined) {
  speakerOf = speaker;
  // who the child is growing into (data/story/temper.ts): counted in flags; at the mark, something comes of it once
  registerEffect('temper', (s, e, c) => {
    const { way, step } = e as unknown as { way: Temper; step: number }; if (!isOpeningLife(s) || !isChildTime(s)) return;
    const k = `temper:${way}`, n = ((s.flags[k] as number | undefined) ?? 0) + step; s.flags[k] = n;
    c.notes.push(`${TEMPER_NAME[way]} +${step} (${Math.min(n, TEMPER_AT)} of ${TEMPER_AT})`);
    if (n >= TEMPER_AT && !s.flags[`temper:done:${way}`]) { s.flags[`temper:done:${way}`] = true; s.queue.push(`temper_${way}`); }
  }, { owner: 'morning', schema: z.object({ op: z.literal('temper'), way: z.enum(TEMPERS as [Temper, ...Temper[]]), step: z.number().int().positive() }).strict() });
  registerEffect('temperPath', (s, e) => { s.flags[`temper:path:${(e as unknown as { way: string }).way}`] = true; }, { owner: 'morning', schema: z.object({ op: z.literal('temperPath'), way: z.enum(TEMPERS as [Temper, ...Temper[]]) }).strict() });
  registerEffect('temperClose', s => { const id = awakeningState(s)?.household[0]; if (id && s.npcs[id]?.alive) addRel(s, id, 8); }, { owner: 'morning', schema: z.object({ op: z.literal('temperClose'), way: z.string() }).strict() });
  registerEffect('smallDay', s => smallDay(s), { owner: 'morning', schema: z.object({ op: z.literal('smallDay') }).strict() });
  registerPostAction('small', s => { if (WAKING.includes(actionInFlight()?.id ?? '')) smallDay(s); });
}
