/** S3 "Your Interests" (docs/S3_SPEC.md): eight offers gated by what has happened, one a day, the season's caps, recognition, focus and the Character view. */
import { describe, it, expect } from 'vitest';
import { boot } from '../../core/boot';
import { advanceMinutes, calendar, choiceViews, choose, closeEvent, DAY, deserialize, doAction, find, HOUR, serialize, type RunState } from '../../core';
import { metaFor } from '../../sim/sim';
import { newOpeningRun } from '../awakening';
import { ensureSpatial, spatial } from '../spatial';
import { guardianId, teacherId } from '../morning';
import { DISCIPLINES, interestsView, type Discipline } from './index';
import { ledgerOf, PRACTICE_SEASON_CAP, XP_SEASON_CAP } from './ledger';

boot();
const META = metaFor('all');
type S = RunState;
const finish = (s: S) => { if (s.pending?.result) closeEvent(s); };
const offered = (s: S) => choiceViews(s).map(c => c.text);
const pick = (s: S, part: string) => { const v = choiceViews(s).find(c => c.text.includes(part)); if (!v) throw new Error(`no choice "${part}" in ${s.pending?.id}: ${offered(s).join(' | ')}`); choose(s, v.index); finish(s); };
const at = (s: S, x: number, y: number, map = 'millbrook') => { ensureSpatial(s); const t = spatial(s)!; t.map = map; t.x = x; t.y = y; };
const until = (s: S, hour: number) => advanceMinutes(s, ((hour - calendar(s).hour + 24) % 24) * HOUR);
const nextDay = (s: S, hour = 10) => { advanceMinutes(s, DAY); until(s, hour); };
function morning(family?: string) {
  const s = newOpeningRun({ seed: 4242, family }, META); at(s, 19, 8);
  expect(doAction(s, 'opening_wait_awakening').ok).toBe(true); expect(doAction(s, 'opening_go_home').ok).toBe(true); until(s, 10); return s;
}
const talk = (s: S, id: string) => { const r = doAction(s, 'spatial_talk', { npc: id }); expect(r.ok, r.msg).toBe(true); return s.pending!.id; };
const sys = (s: S) => s.sys.childhood as { practice?: Record<string, number> };
const L = (s: S) => ledgerOf(s, s.sys.childhood as object);
const charXp = (s: S) => Object.entries(s.stats).filter(([k]) => k.startsWith('charxp:')).reduce((a, [, v]) => a + v, 0);
/** one practice session with the guardian (faith needs only a first talk) */
const meet = (s: S) => { talk(s, guardianId(s)!); pick(s, s.pending!.id === 'm_guard_saw' ? 'Strange' : 'Quiet'); };
function observe(s: S) {
  talk(s, guardianId(s)!); if (s.pending!.id.startsWith('g_ack_')) pick(s, 'Go on');
  pick(s, 'evening observance'); pick(s, 'Sit down'); choose(s, choiceViews(s)[0].index); finish(s);
}

describe('practice', () => {
  it('every interest has a first scene, a further scene and what is said at three and ten; no scene grants anything but practice and focus', () => {
    for (const d of DISCIPLINES) for (const id of [`pr_${d}`, `pr_${d}_more`, `pr_rec_${d}_3`, `pr_rec_${d}_10`]) {
      const e = find('event', id)!; expect(e, id).toBeTruthy();
      for (const c of e.choices) for (const o of c.outcomes as { effects?: { op: string }[] }[]) for (const fx of o.effects ?? []) expect(['childPractice', 'flag'], id).toContain(fx.op);
    }
  });
  it('is not offered before its condition, one session a day, and Not now costs nothing', () => {
    const s = morning();
    talk(s, teacherId(s)!); pick(s, 'Just say hello'); talk(s, teacherId(s)!);
    if (offered(s).includes('Talk about something else')) pick(s, 'something else');
    expect(offered(s)).not.toContain('Can we practise something?'); pick(s, offered(s).slice(-1)[0]);
    meet(s);
    const state = () => JSON.stringify([s.rng, s.clock, s.gold, charXp(s), sys(s)?.practice ?? {}]);
    const was = state();
    talk(s, guardianId(s)!); pick(s, 'evening observance'); pick(s, 'Sit down'); pick(s, 'Not now'); expect(state()).toBe(was);
    const t0 = calendar(s).hour; observe(s);
    expect(calendar(s).hour).toBe(t0 + 2); expect(sys(s).practice!.faith).toBeGreaterThan(0); expect(charXp(s)).toBe(3); expect(s.gold).toBe(JSON.parse(was)[2]);
    talk(s, guardianId(s)!); expect(offered(s)).not.toContain('May I keep the evening observance with you?');
  });
  it('recognises the third and tenth session once, and the focus can be chosen and survives a reload', () => {
    let s = morning(); meet(s); const seen: string[] = [];
    for (let i = 1; i <= 11; i++) {
      nextDay(s); talk(s, guardianId(s)!); if (s.pending!.id.startsWith('g_ack_')) pick(s, 'Go on'); pick(s, 'evening observance'); pick(s, 'Sit down');
      expect(s.pending!.id).toBe(i > 3 ? 'pr_faith_more' : 'pr_faith'); choose(s, choiceViews(s)[0].index); finish(s);
      while (s.pending) { seen.push(s.pending.id); pick(s, seen.length === 1 ? 'my thing' : 'Thank you'); }
    }
    expect(seen).toEqual(['pr_rec_faith_3', 'pr_rec_faith_10']); expect(s.flags['practise:focus']).toBe('faith');
    s = deserialize(serialize(s, 0)); expect(interestsView(s).find(i => i.id === 'faith')).toMatchObject({ focus: true, name: 'The evening observance' });
  });
  it('the season caps hold through real actions, and every household is alike', () => {
    const results = ['destitute', 'burgher'].map(family => {
      const s = morning(family); meet(s); const start = L(s).season;
      for (let i = 0; i < 40; i++) { nextDay(s); if (L(s).season !== start) break; observe(s); while (s.pending) pick(s, choiceViews(s).slice(-1)[0].text); }
      expect(charXp(s)).toBeLessThanOrEqual(XP_SEASON_CAP); expect(L(s).base.faith).toBeLessThanOrEqual(PRACTICE_SEASON_CAP); return sys(s).practice!.faith;
    });
    // the raw credit is capped at ten before the one talent multiplier; whichever household, the same child gets the same
    expect(results[0]).toBeGreaterThan(0); expect(results[0]).toBeCloseTo(results[1]);
  });
  it('the focus opens the further work at once', () => {
    const s = morning(); meet(s); s.flags['practise:focus'] = 'faith'; talk(s, guardianId(s)!); pick(s, 'evening observance'); pick(s, 'Sit down'); expect(s.pending!.id).toBe('pr_faith_more');
  });
  it('a life saved before S3 loads, shows nothing, and can start', () => {
    const s = morning(); meet(s); const r = deserialize(serialize(s, 0));
    expect(interestsView(r)).toEqual([]); observe(r); expect(interestsView(r).map(i => [i.id, i.stage])).toEqual([['faith' as Discipline, 'Begun']]);
  });
});
