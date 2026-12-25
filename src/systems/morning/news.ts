/**
 * S6 "News of the Assessment" (opening-test lives only; docs/S6_SPEC.md). One announcement, then people may be asked about it. No dates, no examination, no random draws; state is `assessment:*` flags.
 */
import { z } from 'zod';
import { actionInFlight, calendar, isOpeningLife, log, registerEffect, registerPostAction, SEASON_MINUTES, startEvent, type RunState } from '../../core';
import { awakeningState, CEREMONY_SITE } from '../awakening';
import { isChildTime } from './afterschool';
import { isMorning } from './small';

export const NEWS_DAY = 60;
const WAKING = ['opening_go_home', 'sleep', 'spatial_wait'];
let teacherOf: (s: RunState) => string | undefined = () => undefined;
let guardianOf: (s: RunState) => string | undefined = () => undefined;
const inTown = (s: RunState, id: string | undefined) => !!id && !!s.npcs[id]?.alive && s.npcs[id].location === CEREMONY_SITE.location;

/** The season the hero's first year began: the turn of the awakening boundary. */
const firstTurn = (s: RunState) => {
  const c = Object.values(awakeningState(s)?.cohorts ?? {}).find(c => c.members.includes('hero'));
  return c ? Math.round(c.atMinute / SEASON_MINUTES) : undefined;
};
export function newsDue(s: RunState): boolean {
  if (!isOpeningLife(s) || s.flags['assessment:news'] || s.status !== 'active' || s.location !== CEREMONY_SITE.location) return false;
  const first = firstTurn(s); if (first === undefined) return false;
  return s.clock.turn > first || (s.clock.turn === first && calendar(s).dayOfSeason >= NEWS_DAY);
}
export function newsDay(s: RunState) {
  if (!newsDue(s) || s.pending || s.queue.length) return;
  if (!isMorning(s)) return;
  const teacher = teacherOf(s), guardian = guardianOf(s);
  // the teacher does not seek out a child they have never met: the household brings it
  const who = inTown(s, teacher) && s.flags['morning:met'] ? teacher : inTown(s, guardian) ? guardian : undefined; if (!who) return;
  s.flags['assessment:news'] = true; s.flags['assessment:day'] = calendar(s).dayOfSeason + s.clock.turn * 1000;
  log(s, 'News: a World Awakening Assessment has been announced.', 'info');
  // a guardian who brought it has already heard the answer
  if (who === guardian) s.flags['assessment:home'] = true;
  startEvent(s, who === teacher ? 'wa_news' : 'wa_news_home', who);
}
/** What a person says about the notice when talked to, once. Only in place of ordinary talk. */
export function newsScene(s: RunState, npcId: string, base: string | undefined): string | undefined {
  if (!s.flags['assessment:news']) return undefined;
  if (npcId === guardianOf(s) && s.flags['assessment:feeling'] && !s.flags['assessment:home'] && /^m_guard_(known|again)/.test(base ?? '')) return `wa_home_${s.flags['assessment:feeling']}`;
  // the questions are otherwise reached through the child's talk with the teacher: a grown hero, or one whose teacher is gone, is offered them once
  if (!s.flags['assessment:asked']) {
    if (npcId === teacherOf(s) && s.flags['morning:met'] && !isChildTime(s) && !/first|relayed|^m_orchard|^o_leave|^o_report/.test(base ?? '')) return 'wa_ask';
    if (npcId === guardianOf(s) && !inTown(s, teacherOf(s)) && s.flags['assessment:home'] && /^m_guard_(known|again)/.test(base ?? '')) return 'wa_ask';
  }
  if (awakeningState(s)?.peers.includes(npcId) && !s.flags['assessment:mate'] && /^m_mate_/.test(base ?? '')) return 'wa_mate';
  return undefined;
}
export function installNews(teacher: (s: RunState) => string | undefined, guardian: (s: RunState) => string | undefined) {
  teacherOf = teacher; guardianOf = guardian;
  registerEffect('newsDay', s => newsDay(s), { owner: 'morning', schema: z.object({ op: z.literal('newsDay') }).strict() });
  registerPostAction('news', s => {
    const a = actionInFlight()?.id;
    if (WAKING.includes(a ?? '')) newsDay(s);
    // the one-off responses are marked as said when their conversation actually opens
    if (a === 'spatial_talk' && s.pending?.id.startsWith('wa_home_')) s.flags['assessment:home'] = true;
    if (a === 'spatial_talk' && s.pending?.id === 'wa_ask') s.flags['assessment:asked'] = true;
    if (a === 'spatial_talk' && s.pending?.id === 'wa_mate') s.flags['assessment:mate'] = true;
  });
}
