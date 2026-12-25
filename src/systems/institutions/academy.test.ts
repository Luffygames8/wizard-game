import { it, expect, beforeEach } from 'vitest';
import { doAction, evalCond, getMeter, spendTime, applyEffects, newCtx, activeDecks } from '../../core';
import { world, hero, calls } from './testkit';
import { st } from './state';
import { academyView, admissionAge } from './academy';
import { get } from '../../core';

beforeEach(world);
const smart = (o = {}) => { const s = hero(o); s.hero.attrs.intellect = 30; return s; };
/** Put the enrolled student in the final term of year 4. */
const finalTerm = (s: ReturnType<typeof hero>) => { const e = st(s).academy!; e.year = 4; e.yearStart = s.clock.turn - 2; };

it('entrance exam admits a strong candidate who has no money at all, and enrolled condition holds', () => {
  const s = smart(); s.gold = 0;
  expect(evalCond(s, { enrolled: false })).toBe(true);
  const r = doAction(s, 'academy_apply', { academy: 'arcanum' });
  expect(r.ok).toBe(true);
  expect(evalCond(s, { enrolled: true })).toBe(true);
  expect(evalCond(s, { enrolled: 'arcanum' })).toBe(true);
  expect(evalCond(s, { enrolled: 'other' })).toBe(false);
  expect(s.gold).toBe(0);
});

it('a weak candidate is rejected and must wait before re-applying', () => {
  const s = hero(); s.hero.attrs.intellect = 1;
  get('academy', 'arcanum').examDc = 40;
  doAction(s, 'academy_apply', { academy: 'arcanum' });
  expect(st(s).academy).toBeUndefined();
  expect(doAction(s, 'academy_apply', { academy: 'arcanum' }).msg).toMatch(/Rejected recently/);
  spendTime(s, 16);
  expect(doAction(s, 'academy_apply', { academy: 'arcanum' }).ok).toBe(true);
  get('academy', 'arcanum').examDc = 12;
});

it('a recommendation helps the exam once; older students still study with focus', () => {
  // the recommendation really moves the odds for some candidate
  expect([...Array(30).keys()].some(i => {
    const x = hero(), y = hero(); x.hero.attrs.intellect = y.hero.attrs.intellect = i + 1; y.flags.sponsor = true;
    return academyView(x, 'arcanum').examOdds !== academyView(y, 'arcanum').examOdds;
  })).toBe(true);
  const s = hero(); s.flags.sponsor = true; s.hero.attrs.intellect = 30;
  expect(academyView(s, 'arcanum').recommended).toBe(true);
  doAction(s, 'academy_apply', { academy: 'arcanum' });
  expect(s.flags.sponsor).toBeUndefined(); expect(academyView(s, 'arcanum').recommended).toBe(false);
  const young = smart(), old = smart();
  old.hero.ageSeasons = 40 * 4;
  for (const x of [young, old]) { applyEffects(x, [{ op: 'enroll', academy: 'arcanum' }]); doAction(x, 'academy_course', { course: 'theory' }); }
  expect(getMeter(old, 'fame')).toBeGreaterThan(getMeter(young, 'fame'));
});

it('courses award credits once; graduation needs credits + capstone and grants Prestige, feat and flag', () => {
  const s = smart();
  applyEffects(s, [{ op: 'enroll', academy: 'arcanum' }]);
  doAction(s, 'academy_course', { course: 'theory' });
  expect(st(s).academy!.credits).toBe(3);
  doAction(s, 'academy_course', { course: 'theory' }); // retake: no new credits
  expect(st(s).academy!.credits).toBe(3);
  doAction(s, 'academy_course', { course: 'practicum' });
  expect(st(s).academy!.credits).toBe(6);
  expect(st(s).academy).toBeDefined(); // capstone still missing
  finalTerm(s);
  const p0 = getMeter(s, 'prestige');
  expect(doAction(s, 'academy_capstone').ok).toBe(true);
  expect(st(s).academy).toBeUndefined();
  expect(s.flags['graduated:arcanum']).toBe(true);
  expect(getMeter(s, 'prestige')).toBeGreaterThan(p0);
  expect(calls.some(c => c.op === 'feat' && c.e.id === 'graduate_arcanum')).toBe(true);
  expect(doAction(s, 'academy_apply', { academy: 'arcanum' }).ok).toBe(false);
});

it('credits op and capstone flag from an event also graduate', () => {
  const s = smart();
  applyEffects(s, [{ op: 'enroll', academy: 'arcanum' }]); finalTerm(s);
  applyEffects(s, [{ op: 'flag', id: 'capstone:arcanum' }, { op: 'credits', amount: 6 }]);
  expect(s.flags['graduated:arcanum']).toBe(true);
});

it('misconduct: dueling → probation, a second offence → expulsion; forbidden magic expels at once', () => {
  const s = smart();
  applyEffects(s, [{ op: 'enroll', academy: 'arcanum' }]);
  s.flags['misconduct:dueling'] = true;
  doAction(s, 'rest');
  expect(st(s).academy!.status).toBe('probation');
  s.flags['misconduct:cheating'] = true;
  doAction(s, 'rest');
  expect(st(s).academy).toBeUndefined();
  expect(s.flags['expelled:arcanum']).toBe(true);
  const t = smart();
  applyEffects(t, [{ op: 'enroll', academy: 'arcanum' }]);
  t.flags['misconduct:forbidden_magic'] = true;
  spendTime(t, 4);
  expect(st(t).expelled).toContain('arcanum');
});

it('nothing is charged for seasons of study, so an empty purse never costs a place', () => {
  const s = smart();
  applyEffects(s, [{ op: 'enroll', academy: 'arcanum' }]);
  s.gold = 0;
  spendTime(s, 8);
  expect(st(s).academy!.status).toBe('good'); expect(s.gold).toBe(0);
});

it('clubs add deck keys; older students have time for one club and no social deck', () => {
  const s = smart();
  applyEffects(s, [{ op: 'enroll', academy: 'arcanum' }]);
  doAction(s, 'academy_join_club', { club: 'dueling' });
  expect(doAction(s, 'academy_join_club', { club: 'secret_society' }).ok).toBe(true);
  const d = activeDecks(s);
  expect(d.has('club:dueling') && d.has('academy:arcanum') && d.has('academy:arcanum:social')).toBe(true);
  const o = smart(); o.hero.ageSeasons = 160;
  applyEffects(o, [{ op: 'enroll', academy: 'arcanum' }]);
  doAction(o, 'academy_join_club', { club: 'dueling' });
  expect(doAction(o, 'academy_join_club', { club: 'secret_society' }).ok).toBe(false);
  expect(activeDecks(o).has('academy:arcanum:social')).toBe(false);
});

it('dropping out costs Prestige and sets the dropout flag', () => {
  const s = smart();
  s.meters.prestige = 50;
  applyEffects(s, [{ op: 'enroll', academy: 'arcanum' }]);
  doAction(s, 'academy_drop_out');
  expect(s.flags.dropout).toBe(true);
  expect(getMeter(s, 'prestige')).toBe(40);
  expect(evalCond(s, { enrolled: true })).toBe(false);
});

it('course gains diminish with repetition (anti-grind)', () => {
  const s = smart();
  applyEffects(s, [{ op: 'enroll', academy: 'arcanum' }]);
  const gains: number[] = [];
  for (let i = 0; i < 5; i++) { const f = getMeter(s, 'fame'); s.clock.slot = 0; doAction(s, 'academy_course', { course: 'theory' }); gains.push(getMeter(s, 'fame') - f); }
  expect(gains[4]).toBeLessThan(gains[0] / 4);
  void newCtx;
});

it('revisiting a passed course stays under the season limit and proves nothing', () => {
  const s = smart();
  applyEffects(s, [{ op: 'enroll', academy: 'arcanum' }]);
  doAction(s, 'academy_course', { course: 'theory' });
  const tracks = () => Object.values((s.hero as unknown as { char: { progress: Record<string, { proofs?: number }> } }).char.progress ?? {});
  for (const t of tracks()) t.proofs = 0;
  for (let i = 0; i < 6; i++) doAction(s, 'academy_course', { course: 'theory' });
  expect(tracks().every(t => !t.proofs)).toBe(true);
});

it('leaving costs a wait, keeps what was passed, and admission has no upper age', () => {
  const s = smart();
  applyEffects(s, [{ op: 'enroll', academy: 'arcanum' }]);
  doAction(s, 'academy_course', { course: 'theory' });
  doAction(s, 'academy_drop_out');
  expect(doAction(s, 'academy_apply', { academy: 'arcanum' }).msg).toMatch(/left recently/);
  spendTime(s, 16);
  expect(doAction(s, 'academy_apply', { academy: 'arcanum' }).ok).toBe(true);
  expect([st(s).academy!.credits, st(s).academy!.passed]).toEqual([3, ['theory']]);
  const old = smart(); old.hero.ageSeasons = 60 * 4;
  expect(admissionAge(old, get('academy', 'arcanum'))).toBe(true);
});
