/**
 * S11 recruitment (docs/S11_SPEC.md): published Assessment results can bring offers of a place, with no examination and no charge. An offer stands for two years
 * and nothing closes without one. The Assessment's records are read as plain data. Also the escorted journeys an opening child makes between home and an academy.
 */
import { all, ageYears, DAY, find, isOpeningLife, log, registerAction, registerActionOptions, registerPostAction, startEvent, type RunState } from '../../core';
import { st } from './state';
import { doEnroll } from './academy';
import { inTerm, onLeave, onBreak } from './academylife';

export const OFFER_SEASONS = 8;
export const MAX_OFFERS = 3;
export const JOURNEY_DAYS = 14;
const LETTERS = ['F', 'E', 'D', 'C', 'B', 'A', 'S'];
/** Which shown skills each kind of academy reads. No academy teaches faith or exploration. */
export const READS: Record<string, string[]> = { magic: ['magic', 'research'], martial: ['martial'], beast: ['bond'], smithing: ['smithing'], alchemy: ['alchemy'] };
/** tier -> the share of the cohort it looks at, and the least letter it asks for */
export const BARS: Record<number, [number, string]> = { 2: [0.3, 'E'], 3: [0.15, 'D'], 5: [0.02, 'B'] };
export interface Result { turn: number; letters: Record<string, string>; place: number; of: number; published: boolean }
type Assessed = { results?: Result[] };

const rank = (l?: string) => (l ? LETTERS.indexOf(l) : -1);
export function offersFor(s: RunState, r: Result): string[] {
  const S = st(s);
  return all('academy').map(a => {
    const bar = BARS[a.tier]; const best = Math.max(-1, ...(READS[a.type] ?? []).map(d => rank(r.letters[d])));
    const ok = bar && r.place / r.of <= bar[0] && best >= rank(bar[1]) && !S.graduated.includes(a.id) && !S.expelled.includes(a.id) && S.academy?.id !== a.id;
    return ok ? { id: a.id, tier: a.tier, best } : undefined;
  }).filter(x => !!x).sort((a, b) => b.tier - a.tier || b.best - a.best || (a.id < b.id ? -1 : 1)).slice(0, MAX_OFFERS).map(x => x.id);
}
/** Offers that still stand. */
export const openLetters = (s: RunState) => ((s.sys.institutions as { letters?: { academy: string; turn: number; until: number }[] } | undefined)?.letters ?? []).filter(l => s.clock.turn < l.until && !!find('academy', l.academy));

/** Once for each published sitting: the letters that follow it. */
export function judge(s: RunState) {
  const results = (s.sys.assessment as Assessed | undefined)?.results ?? [];
  const r = [...results].reverse().find(x => x.published);
  if (!r || s.status !== 'active') return;
  const S = st(s);
  if (r.turn <= (S.judged ?? -1)) return;
  S.judged = r.turn;
  const got = offersFor(s, r);
  // a letter already held is never taken away: one that writes again is renewed, and new ones only fill what is free
  const held = openLetters(s), letter = (academy: string) => ({ academy, turn: s.clock.turn, until: s.clock.turn + OFFER_SEASONS });
  const fresh = got.filter(id => !held.some(l => l.academy === id)).slice(0, Math.max(0, MAX_OFFERS - held.length));
  S.letters = [...held.map(l => (got.includes(l.academy) ? letter(l.academy) : l)), ...fresh.map(letter)];
  const came = got.filter(id => S.letters!.some(l => l.academy === id && l.turn === s.clock.turn));
  if (came.length) log(s, `Letters offering a place have come from ${came.map(id => find('academy', id)!.name).join(', ')}.`, 'gold');
  const scene = came.length ? 'rc_letters' : 'rc_none';
  if (!find('event', scene)) return;
  if (s.pending) s.queue.push(scene); else startEvent(s, scene);
}

const away = (s: RunState) => { const S = st(s); return !!S.home && s.location !== S.home; };
export function installRecruit() {
  registerPostAction('recruit', judge);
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
