/**
 * Plays an opening childhood with nothing but what a player can do: actions and event choices. Walking is free movement, so the hero is simply put beside whoever is
 * standing on a map at that hour; waiting is the real Wait action. Used by the recruitment balance script and the full-journey tests. It never applies an effect,
 * sets a talent or reads anything a player cannot act on.
 */
import { ageYears, calendar, choiceViews, choose, closeEvent, doAction, markPos, SCHOOL, type RunState } from '../core';
import { ensureSpatial, npcsOnMap, spatial } from '../systems/spatial';
import { awakeningState, newOpeningRun } from '../systems/awakening';
import { guardianId, teacherId, voiceOf } from '../systems/morning';
import { sessionsOf, type Discipline } from '../systems/childhood';
import { weekOptions } from '../systems/morning/week';
import type { MetaState } from '../core/meta';

export const at = (s: RunState, map: string, x: number, y: number) => { ensureSpatial(s); Object.assign(spatial(s)!, { map, x, y }); };
export const waitTo = (s: RunState, hour: number) => { if (calendar(s).hour !== hour) doAction(s, 'spatial_wait', { until: hour }); };

/** Answers whatever is open, preferring the given choices in order; "this is my thing" is taken only when asked for. */
export function settle(s: RunState, wants: string[] = []) {
  for (let i = 0; i < 30 && s.pending; i++) {
    if (s.pending.result) { closeEvent(s); continue; }
    const v = choiceViews(s);
    const pick = wants.map(w => v.find(x => x.text.includes(w))).find(Boolean)
      ?? v.find(x => /my thing|Sit down|Thank you|That is all|I will think|I will answer|still trying/.test(x.text) && !/This is my thing|I want this/.test(x.text)) ?? v[0];
    choose(s, pick.index);
  }
}

/** Stand beside someone who is out at this hour; waits for another hour of the day if need be. */
export function goTo(s: RunState, npc: string, hours = [undefined, 10, 15, 19] as (number | undefined)[]): boolean {
  for (const h of hours) {
    if (h !== undefined) waitTo(s, h);
    for (const map of [SCHOOL.map, 'millbrook', 'millbrook_inn']) {
      ensureSpatial(s);
      const p = npcsOnMap(s, map).find(n => n.id === npc);
      if (p) { at(s, map, p.x + 1, p.y); return true; }
    }
  }
  return false;
}
export function talk(s: RunState, npc: string | undefined, wants: string[] = [], hours?: (number | undefined)[]): boolean {
  if (!npc || !goTo(s, npc, hours) || !doAction(s, 'spatial_talk', { npc }).ok) return false;
  settle(s, wants); return true;
}

export function newChild(seed: number, family: string, meta: MetaState): RunState {
  const s = newOpeningRun({ seed, family }, meta);
  at(s, 'millbrook', 19, 8); doAction(s, 'opening_wait_awakening'); doAction(s, 'opening_go_home'); settle(s);
  return s;
}
export const meetTeacher = (s: RunState) => talk(s, teacherId(s), ['Just say hello'], [10]);
export const meetGuardian = (s: RunState) => talk(s, guardianId(s), ['Strange', 'Quiet'], [undefined, 10, 15]);
export function lesson(s: RunState): boolean {
  waitTo(s, 10); const seat = markPos(SCHOOL.map, SCHOOL.seat)!; at(s, SCHOOL.map, seat.x + 1, seat.y);
  const ok = doAction(s, 'child_lessons').ok; settle(s, ['No, not me']); return ok;
}

const classmate = (s: RunState, voice: string) => awakeningState(s)?.peers.find(id => voiceOf(s, id) === voice);
/** Who opens each interest, when, and the choices that lead from a first hello to a first session. */
const ROUTES: Record<Discipline, { who: (s: RunState) => string | undefined; hours: number[]; wants: string[] }> = {
  research: { who: teacherId, hours: [10], wants: ['Just say hello', 'Talk about something else', 'Can we practise', 'Study'] },
  magic: { who: teacherId, hours: [10], wants: ['Just say hello', 'Talk about something else', 'Can we practise', 'Quiet attention'] },
  faith: { who: guardianId, hours: [10, 15], wants: ['May I keep the lamp', 'Sit down with them'] },
  smithing: { who: () => 'hl_miller_odo', hours: [10, 15], wants: ['Help with the mill ironwork', 'Help him check a sack', 'Tell the farmer'] },
  alchemy: { who: () => 'hl_herbalist_wren', hours: [10, 15], wants: ['Practise with the herbs', 'Look at two leaves', 'Crush one', 'soft grey-green'] },
  bond: { who: () => 'hl_tamer_bramble', hours: [10, 15], wants: ['Animals', 'Practise', 'Help', 'Sit', 'Look', 'Wait'] },
  exploration: { who: () => 'hl_reeve_hollis', hours: [10, 15], wants: ['Walk the bounds', 'Ask why she is frowning', 'hour each'] },
  martial: { who: s => classmate(s, 'cheery'), hours: [15], wants: ['Sticks on the green', 'A game on the green'] },
};
/** One real attempt at a first (or a further) session with whoever leads this interest. */
export function tryInterest(s: RunState, d: Discipline): boolean {
  const r = ROUTES[d], before = sessionsOf(s, d);
  for (let i = 0; i < 4 && sessionsOf(s, d) === before; i++) {
    const who = r.who(s);
    if (!who) return false;
    talk(s, who, r.wants, r.hours);
  }
  return sessionsOf(s, d) > before;
}

/** One week of the child's life: the planner when it offers the plan, otherwise the things it is waiting for, by hand. Returns false if the week could not be planned. */
export function liveOneWeek(s: RunState, interest: Discipline | undefined, lessons: boolean): boolean {
  settle(s);
  if (interest) { const o = weekOptions(s); if (typeof o === 'string' || !o.interests.some(x => x.id === interest)) { tryInterest(s, interest); settle(s); } }
  let plan = weekOptions(s);
  if (typeof plan === 'string' && plan !== 'hidden') { lesson(s); settle(s); plan = weekOptions(s); }
  const can = typeof plan === 'string' ? undefined : plan;
  const want = { lesson: !!can?.lessonOffered && lessons, ...(interest && can?.interests.some(x => x.id === interest) ? { interest } : {}) };
  const ok = !!can && (want.lesson || !!want.interest) && doAction(s, 'child_week', want).ok;
  if (!ok) { const age = ageYears(s); for (let i = 0; i < 7 && ageYears(s) - age < 1; i++) { waitTo(s, 22); if (!doAction(s, 'opening_go_home').ok) doAction(s, 'spatial_wait', { hours: 24 }); } }
  settle(s);
  return ok;
}
