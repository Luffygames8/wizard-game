/**
 * Taking up a letter of place (offers come from intake.ts, S12), and the escorted journeys an opening child makes between home and an academy (S11).
 */
import { ageYears, DAY, find, isOpeningLife, log, registerAction, registerActionOptions, startEvent, type RunState } from '../../core';
import { st } from './state';
import { doEnroll } from './academy';
import { inTerm, onLeave, onBreak } from './academylife';
import { openLetters } from './intake';

export const JOURNEY_DAYS = 14;

const away = (s: RunState) => { const S = st(s); return !!S.home && s.location !== S.home; };
export function installRecruit() {
  registerAction<{ academy: string }>({
    id: 'academy_set_out', name: 'Accept an offer and set out', category: 'academy', slots: 0, minutes: () => JOURNEY_DAYS * DAY,
    desc: 'Take up a place offered to you. No examination and no charge; the road is two weeks.',
    available: (s, p) => {
      const open = openLetters(s); if (!open.length || st(s).academy) return 'hidden';
      if (!p?.academy || !open.some(l => l.academy === p.academy)) return 'Choose an offer';
      return ageYears(s) < 10 ? 'Too young' : true;
    },
    run: (s, p, ctx) => {
      const S = st(s); const a = find('academy', p.academy)!;
      if (s.location !== a.location) S.home ??= s.location;   // a second place never replaces where they came from
      if (!doEnroll(s, a.id, 0, ctx)) return { ok: false, msg: 'They cannot take you now.' };
      S.letters = (S.letters ?? []).filter(l => l.academy !== a.id);
      if (isOpeningLife(s) && ageYears(s) < 16 && find('event', 'rc_arrival')) startEvent(s, 'rc_arrival');
      return { ok: true, msg: `You set out for ${a.name}.` };
    },
  });
  registerActionOptions<{ academy: string }>('academy_set_out', s => openLetters(s).map(l => ({ label: find('academy', l.academy)!.name, params: { academy: l.academy }, hint: `Offer stands ${l.until - s.clock.turn} more seasons · no charge` })));
  // children do not travel alone, and have no road actions: these are the escorted journeys home and back
  registerAction({
    id: 'academy_go_home', name: 'Travel home', category: 'academy', slots: 0, minutes: () => JOURNEY_DAYS * DAY,
    desc: 'Go home, escorted. Two weeks on the road.',
    available: s => {
      if (!isOpeningLife(s) || !away(s)) return 'hidden';
      const e = st(s).academy;
      return e && inTerm(s) ? 'Classes are in session: wait for the break or ask for leave.' : true;
    },
    run: s => {
      const S = st(s); s.location = S.home!; if (!S.academy) delete S.home;   // no place left to travel between: this was the last escorted journey
      log(s, 'You come home.', 'good'); return { ok: true, msg: 'You come home.' };
    },
  });
  registerAction({
    id: 'academy_travel_back', name: 'Travel back to the academy', category: 'academy', slots: 0, minutes: () => JOURNEY_DAYS * DAY,
    desc: 'Go back to your studies, escorted. Two weeks on the road.',
    available: s => {
      const e = st(s).academy; if (!isOpeningLife(s) || !e || !st(s).home) return 'hidden';
      return s.location === find('academy', e.id)?.location ? 'hidden' : true;
    },
    run: s => {
      const e = st(s).academy!; s.location = find('academy', e.id)!.location;
      return { ok: true, msg: onLeave(s, e) || onBreak(s, e) ? 'You are back at the academy.' : 'You are back in time for classes.' };
    },
  });
}
