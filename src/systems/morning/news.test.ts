/** S6 "News of the Assessment" (docs/S6_SPEC.md): once, on time or late, every question answered, one response each, nothing for ordinary lives. */
import { readFileSync, readdirSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { boot } from '../../core/boot';
import { advanceMinutes, calendar, choiceViews, choose, closeEvent, deserialize, doAction, find, HOUR, newRun, serialize, DAY, type RunState } from '../../core';
import { metaFor } from '../../sim/sim';
import { newOpeningRun, awakeningState } from '../awakening';
import { ensureSpatial, spatial } from '../spatial';
import { guardianId, teacherId } from './index';
import { newsDay, newsDue, NEWS_DAY } from './news';
import { MOMENTS } from './small';

boot();
const META = metaFor('all');
type S = RunState;
const finish = (s: S) => { if (s.pending?.result) closeEvent(s); };
const offered = (s: S) => choiceViews(s).map(c => c.text);
const pick = (s: S, part: string) => { const v = choiceViews(s).find(c => c.text.includes(part)); if (!v) throw new Error(`no choice "${part}" in ${s.pending?.id}: ${offered(s).join(' | ')}`); choose(s, v.index); finish(s); };
const at = (s: S, x: number, y: number) => { ensureSpatial(s); const t = spatial(s)!; t.map = 'millbrook'; t.x = x; t.y = y; };
const until = (s: S, hour: number) => advanceMinutes(s, ((hour - calendar(s).hour + 24) % 24) * HOUR);
const talk = (s: S, id: string) => { const r = doAction(s, 'spatial_talk', { npc: id }); expect(r.ok, r.msg).toBe(true); return s.pending!.id; };
function morning(seed = 4242) {
  const s = newOpeningRun({ seed }, META); at(s, 19, 8);
  expect(doAction(s, 'opening_wait_awakening').ok).toBe(true); expect(doAction(s, 'opening_go_home').ok).toBe(true); until(s, 10);
  for (const m of MOMENTS) s.flags[`small:seen:${m.id}`] = true;
  talk(s, teacherId(s)!); pick(s, 'Just say hello'); talk(s, guardianId(s)!); pick(s, s.pending!.id === 'm_guard_saw' ? 'Strange' : 'Quiet'); return s;
}
const toDay = (s: S, d: number) => { until(s, 8); advanceMinutes(s, (d - calendar(s).dayOfSeason) * DAY); };

describe('the notice', () => {
  it('is not due before the sixtieth day, then arrives once, with the teacher', () => {
    const s = morning(); toDay(s, NEWS_DAY - 1); expect(newsDue(s)).toBe(false); newsDay(s); expect(s.pending).toBeFalsy();
    toDay(s, NEWS_DAY); const rng = s.rng; newsDay(s); expect(s.pending).toMatchObject({ id: 'wa_news', npc: teacherId(s) }); expect(s.rng).toBe(rng);
    pick(s, 'I want to sit it'); expect(s.flags['assessment:feeling']).toBe('eager'); newsDay(s); expect(s.pending).toBeFalsy();
  });
  it('is never lost by being late, and the guardian brings it if the teacher is gone', () => {
    const late = morning(); advanceMinutes(late, 200 * DAY); until(late, 8); newsDay(late); expect(late.pending!.id).toBe('wa_news');
    const s = morning(); s.npcs[teacherId(s)!].alive = false; toDay(s, NEWS_DAY); newsDay(s); expect(s.pending).toMatchObject({ id: 'wa_news_home', npc: guardianId(s) });
    for (const id of ['wa_news', 'wa_news_home']) expect(find('event', id)!.choices).toHaveLength(3);
  });
  it('comes from the household when the teacher is a stranger, and not in the afternoon', () => {
    const s = morning(); delete s.flags['morning:met']; toDay(s, NEWS_DAY); until(s, 13); newsDay(s); expect(s.pending).toBeFalsy(); until(s, 8); newsDay(s); expect(s.pending).toMatchObject({ id: 'wa_news_home', npc: guardianId(s) });
  });
  it('a grown hero, or one without a teacher, can still ask once', () => {
    const g = morning(); toDay(g, NEWS_DAY); newsDay(g); pick(g, 'not sure'); g.hero.ageSeasons = 64; until(g, 10);
    expect(talk(g, teacherId(g)!)).toBe('wa_ask'); pick(g, 'That is all'); expect(talk(g, teacherId(g)!)).not.toBe('wa_ask');
    const s = morning(); s.npcs[teacherId(s)!].alive = false; toDay(s, NEWS_DAY); newsDay(s); pick(s, 'not sure'); until(s, 15);
    // the guardian brought the notice and heard the answer then, so the next talk offers the questions
    expect(talk(s, guardianId(s)!)).toBe('wa_ask');
  });
  it('is not skipped when it falls on the morning after a planned week ends', () => {
    const s = morning(); s.flags['morning:lesson'] = true; toDay(s, NEWS_DAY - 8); until(s, 6); expect(calendar(s).dayOfSeason, "starts seven days before").toBe(NEWS_DAY - 7);
    const r = doAction(s, 'child_week', { lesson: true }); expect(r.ok, r.msg).toBe(true);
    expect(calendar(s).dayOfSeason).toBe(NEWS_DAY); expect(s.pending?.id).toBe('wa_news'); expect(r.msg).toContain('Something is waiting');
    expect(Object.keys(s.flags).filter(k => k === 'assessment:news')).toHaveLength(1);
  });
  it('arrives on waking and stops a planned week', () => {
    const a = morning(); toDay(a, NEWS_DAY); until(a, 22); expect(doAction(a, 'opening_go_home').ok).toBe(true); expect(a.pending?.id).toBe('wa_news');
    const w = morning(); w.flags['morning:lesson'] = true; toDay(w, NEWS_DAY - 2); until(w, 6);
    const r = doAction(w, 'child_week', { lesson: true }); expect(r.ok, r.msg).toBe(true); expect(w.pending?.id).toBe('wa_news'); expect(calendar(w).dayOfSeason).toBe(NEWS_DAY);
  });
  it('the teacher answers every question, each leading back', () => {
    const s = morning(); toDay(s, NEWS_DAY); newsDay(s); pick(s, 'not sure');
    until(s, 10); talk(s, teacherId(s)!); if (offered(s).includes('Talk about something else')) pick(s, 'something else'); pick(s, 'About the Assessment');
    const qs = offered(s).slice(0, -1); expect(qs).toHaveLength(6);
    for (const q of qs) { pick(s, q); expect(s.pending!.id).toMatch(/^wa_q_/); pick(s, 'Another question'); }
    pick(s, 'That is all'); expect(s.pending).toBeFalsy();
  });
  it('the guardian and a classmate each respond once, after a reload too', () => {
    let s = morning(); toDay(s, NEWS_DAY); newsDay(s); pick(s, 'very long word'); s = deserialize(serialize(s, 0)); until(s, 15);
    expect(talk(s, guardianId(s)!)).toBe('wa_home_young'); pick(s, 'Thank you'); expect(talk(s, guardianId(s)!)).not.toMatch(/^wa_/); pick(s, choiceViews(s)[0].text); while (s.pending) pick(s, offered(s).slice(-1)[0]);
    const peer = awakeningState(s)!.peers.find(id => doAction(deserialize(serialize(s, 0)), 'spatial_talk', { npc: id }).ok)!;
    const first = talk(s, peer); if (first === 'wa_mate') { pick(s, 'Get an S'); expect(talk(s, peer)).not.toBe('wa_mate'); }
  });
  it('ordinary lives never hear it, and older saves do on their next morning', () => {
    const o = newRun({ seed: 11, mode: 'custom', race: 'human', family: 'commoner', startAge: 10 }, META); o.location = 'millbrook'; advanceMinutes(o, 400 * DAY); expect(newsDue(o)).toBe(false);
    const dir = 'src/core/__tests__/saves/pre_s2/';
    let checked = 0;
    for (const f of readdirSync(dir)) {
      const s = deserialize(readFileSync(dir + f, 'utf8')) as S; if (!awakeningState(s)?.people.hero) continue;
      s.pending = undefined; s.queue = []; for (const m of MOMENTS) s.flags[`small:seen:${m.id}`] = true;
      advanceMinutes(s, 200 * DAY); at(s, 19, 8); until(s, 22);
      // through the real waking path wherever the old save allows it, else on a morning
      if (!doAction(s, 'opening_go_home').ok) { until(s, 8); newsDay(s); }
      expect((s as S).pending?.id, f).toMatch(/^wa_news/); checked++;
    }
    expect(checked).toBeGreaterThan(3);
  });
});
