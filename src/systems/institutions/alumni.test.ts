/** S14: what comes of how somebody learned their craft. */
import { describe, expect, it } from 'vitest';
import { boot } from '../../core/boot';
import { newRun } from '../../core/run';
import { doAction } from '../../core/actions';
import { endSeason } from '../../core/clock';
import { choose, choiceViews, closeEvent } from '../../core/events';
import { serialize, deserialize } from '../../core/save';
import { evalCond } from '../../core/conditions';
import { requirementOptions } from '../../core/capabilities';
import { applyEffects, newCtx } from '../../core/effects';
import { all, find, get, openTrack } from '../../core';
import { st } from './state';
import { afterOf, eligible, free, leftSchool, seasonOfAfter, settleYear } from './alumni';
import { campusOf, campusDef, person } from './campus';
import { board } from './contracts';
import { career, student, well, ID } from './campus.testkit';
import type { RunState } from '../../core/state';

boot();
const entries = () => all('aftermath');
const ids = (s: RunState) => eligible(s).map(e => e.x.id);
/** a graduate of the Ossuary, a few years on */
const graduate = (seed: number, years = 0, path = 'scholarship') => {
  const s = career(student(seed), { path });
  s.pending = undefined; s.queue = [];
  for (let i = 0; i < years * 4; i++) { s.clock.turn++; s.hero.ageSeasons++; }
  return s;
};
/** live on for some years, answering whatever comes up; returns what came */
function live(s: RunState, years: number, pick: (n: number) => number = () => 0) {
  const got: { id: string; turn: number }[] = [];
  for (let i = 0; i < years * 4 && s.status === 'active'; i++) {
    well(s);
    endSeason(s);
    let guard = 0;
    while (s.pending && guard++ < 12) {
      const id = s.pending.id;
      if (s.pending.result) { closeEvent(s); continue; }
      if (entries().some(x => x.event === id)) got.push({ id, turn: s.clock.turn });
      const open = choiceViews(s).filter(v => v.enabled);
      choose(s, open[pick(open.length) % open.length].index);
    }
  }
  return got;
}
const plain = (seed: number) => newRun({ mode: 'custom', seed, startAge: 24, class: 'wizard', race: 'human' });

describe('the content', () => {
  it('has a way out of every experience that needs nothing, and every technique has a use after school', () => {
    const crafts = new Set<string>();
    const walk = (c: unknown) => { if (!c || typeof c !== 'object') return; for (const [k, v] of Object.entries(c)) { if (k === 'craft') crafts.add(v as string); else walk(v); } };
    for (const x of entries()) {
      const ev = get('event', x.event);
      expect(ev.choices.some(c => !c.show && !c.enable && !c.check && !c.cost), x.event).toBe(true);
      for (const c of ev.choices) walk(c.show);
    }
    for (const c of campusDef(ID)!.crafts) expect(crafts.has(c.id), c.id).toBe(true);
    expect(entries().length).toBeGreaterThanOrEqual(40);
  });
  it('never leaves a craft or a degree as the only way to do a piece of work', () => {
    for (const c of all('contract')) for (const r of c.requirements) {
      if (!r.anyOf.some(a => 'craft' in a || 'degree' in a)) continue;
      expect(r.anyOf.some(a => !('craft' in a) && !('degree' in a)) || r.optional, `${c.id}:${r.id}`).toBe(true);
    }
  });
});

describe('after a degree', () => {
  it('brings people and teachers back, seasons apart, each once, and remembers it on the person only', () => {
    const s = graduate(101);
    expect(st(s).graduated).toContain(ID);
    s.pending = undefined;
    const before = Object.keys(afterOf(s)?.met ?? {}).length;
    const got = live(s, 30);
    expect(got.length).toBeGreaterThanOrEqual(8);
    expect(new Set(got.map(g => g.id)).size).toBe(got.length);
    for (let i = 1; i < got.length; i++) expect(got[i].turn - got[i - 1].turn).toBeGreaterThanOrEqual(2);
    expect(got.length).toBeLessThanOrEqual(60);
    expect(Object.keys(afterOf(s)!.met).length).toBe(got.length + before);
    expect(Object.keys(s.flags).filter(k => /^alm|^oss_after|^after/.test(k))).toEqual([]);
    expect(campusOf(s)!.left).toBeDefined();
    expect(afterOf(s)!.fate).toBeDefined();
  });
  it('offers specialist work to those it concerns and never posts it on a board', () => {
    const s = graduate(102, 1);
    const posted = all('contract').filter(c => c.byOffer).map(c => c.id);
    for (let i = 0; i < 40; i++) { s.clock.turn++; expect(board(s).filter(id => posted.includes(id))).toEqual([]); }
  });
  it('lets what was learned stand for a requirement, and only for those who learned it', () => {
    const s = graduate(103);
    const C = campusOf(s)!;
    const craft = Object.keys(C.crafts)[0];
    expect(requirementOptions(s, [{ craft }]).map(o => o.id)).toEqual([`craft:${craft}`]);
    expect(requirementOptions(s, [{ degree: ID }]).map(o => o.id)).toEqual([`degree:${ID}`]);
    const o = plain(103);
    expect(requirementOptions(o, [{ craft }, { degree: '*' }])).toEqual([]);
  });
  it('reads the record and not a flag: an inherited flag opens nothing', () => {
    const s = plain(104); s.flags.graduated = true; s.flags[`graduated:${ID}`] = true;
    expect(evalCond(s, { alumnus: { academy: ID, how: 'degree' } })).toBe(false);
    expect(ids(s)).not.toContain('orvane_letter');
  });
  it('gives the same experience, person and fate across a reload', () => {
    let a = graduate(105);
    let b = deserialize(serialize(a, 1));
    const x = live(a, 8), y = live(b, 8);
    expect(y).toEqual(x);
    expect(afterOf(b)).toEqual(afterOf(a));
    expect(b.rng).toEqual(a.rng);
  });
});

describe('the other ways of having learned', () => {
  it('keeps those who were dismissed and those who left to their own experiences', () => {
    for (const [how, list, key] of [['expelled', ['expelled_name', 'expelled_tutor'], 'expelled'], ['withdrew', ['withdrew_notebook'], 'dropouts']] as const) {
      const s = plain(106);
      st(s)[key].push(ID);
      s.clock.turn += 24;
      st(s).qualifications = [];
      const got = ids(s);
      for (const id of list) expect(got, how).toContain(id);
      expect(got).not.toContain('orvane_letter');
      expect(evalCond(s, { neverSchooled: true })).toBe(false);
    }
  });
  it('gives the self-taught their own, but only for real mastery', () => {
    const s = plain(107); s.clock.turn += 60; s.hero.ageSeasons += 60;
    expect(ids(s).filter(i => i.startsWith('self_'))).toEqual([]);
    const m = career_free_martial(s);
    expect(evalCond(m, { neverSchooled: true })).toBe(true);
    expect(ids(m).filter(i => i.startsWith('self_')).length).toBeGreaterThanOrEqual(3);
    expect(ids(m)).not.toContain('mentor_line');
  });
  it('knows somebody who was taught person to person', () => {
    const s = career_free_martial(plain(108)); s.clock.turn += 40; s.hero.ageSeasons += 40;
    const st0 = st(s) as { after?: unknown };
    st0.after = { v: 1, met: {}, marks: {}, mentored: true };
    expect(ids(s)).toContain('mentor_line');
  });
  it('lets a successor meet the family’s history and nothing personal', () => {
    const s = plain(109); s.flags.successor_of = 'Old Master'; s.flags['family:graduated:ossuary_athenaeum'] = true;
    const got = ids(s);
    expect(got).toContain('family_name');
    expect(got.filter(i => i.startsWith('orvane') || i.startsWith('self_'))).toEqual(got.filter(i => i.startsWith('self_')));
  });
  it('asks nothing of a life it does not concern', () => {
    const s = plain(110);
    const rng = JSON.stringify(s.rng);
    for (let i = 0; i < 40; i++) { s.clock.turn++; seasonOfAfter(s); }
    expect(JSON.stringify(s.rng)).toBe(rng);
    expect(afterOf(s)).toBeUndefined();
    expect(s.pending).toBeUndefined();
  });
  it('waits while something else is going on, while studying, and while still a child', () => {
    const s = student(111);
    expect(free(s)).toBe(false);
    const g = graduate(111);
    g.pending = { id: 'alm_maud_bread' };
    expect(free(g)).toBe(false);
    g.pending = undefined; g.hero.ageSeasons = 14 * 4;
    expect(free(g)).toBe(false);
  });
});

describe('the people of the year', () => {
  it('does not bring back anybody who has died', () => {
    const s = graduate(112, 3);
    seasonOfAfter(s); s.pending = undefined;
    const C = campusOf(s)!;
    for (const p of campusDef(ID)!.students) person(s, C, p.slot)!.alive = false;
    const orvane = s.npcs.uw_magister_orvane; if (orvane) orvane.alive = false;
    expect(eligible(s).filter(e => e.x.person)).toEqual([]);
    expect(live(s, 20).filter(g => /after_|alm_(wen|ilse|tobar|maud|corin|dell|sefa)/.test(g.id))).toEqual([]);
  });
  it('can be written to once a year, for a little regard and no more', () => {
    const s = graduate(113, 3);
    seasonOfAfter(s); s.pending = undefined;
    const n = person(s, campusOf(s)!, 'wen')!;
    const before = s.relations[n.id]?.value ?? 0, gold = s.res.gold?.cur;
    expect(doAction(s, 'alumni_write', { slot: 'wen' }).ok).toBe(true);
    expect(s.relations[n.id].value - before).toBeLessThanOrEqual(3);
    expect(s.res.gold?.cur).toBe(gold);
    s.pending = undefined;
    expect(doAction(s, 'alumni_write', { slot: 'wen' }).ok).toBe(false);
  });
  it('dates a life from leaving school', () => {
    const s = graduate(114, 0);
    expect(s.clock.turn - leftSchool(s)).toBeLessThan(8);
    expect(find('aftermath', 'wen_early')).toBeDefined();
  });
});

describe('what the audit found', () => {
  it('keeps the friendships of somebody who left early, as they stood on the day they left', () => {
    let s = career(student(121), { pursuit: 'friends' }, x => (st(x).academy?.year ?? 1) >= 2);
    s.pending = undefined; s.queue = [];
    const C = campusOf(s)!;
    const wen = C.cohort.wen;
    s.relations[wen] = { ...(s.relations[wen] ?? { value: 0, lastTurn: s.clock.turn }), value: 45 };
    expect(doAction(s, 'academy_drop_out').ok).toBe(true);
    expect(afterOf(s)!.parted!.wen.regard).toBe(45);
    for (let i = 0; i < 16; i++) { s.pending = undefined; s.queue = []; endSeason(s); }
    expect(campusOf(s)!.left).toBe(true);
    expect(afterOf(s)!.parted!.wen.regard).toBe(45);
    expect(afterOf(s)!.fate).toBeDefined();
  });
  it('gives a successor no family file from an academy their predecessor never attended', () => {
    const s = plain(122); s.flags.successor_of = 'Old Master'; s.flags['family:graduated:royal_arcanum'] = true; s.flags['family:graduated'] = true;
    expect(ids(s).filter(i => i.startsWith('family_'))).toEqual([]);
  });
  it('does not let anything be paid for without the money', () => {
    for (const x of entries()) for (const c of get('event', x.event).choices) for (const o of Object.values(c.outcomes ?? {}).flat()) {
      expect((o as { effects?: { op: string; amount?: number }[] }).effects?.some(e => e.op === 'gold' && e.amount! < 0) ?? false, `${x.event}: ${c.text}`).toBe(false);
    }
  });
  it('never tells a graduate they were not admitted', () => {
    const s = graduate(123);
    (st(s) as { after?: { marks: Record<string, number> } }).after!.marks.method_seen = s.clock.turn - 12;
    expect(ids(s)).not.toContain('self_method');
  });
  it('says nothing from the dead', () => {
    const s = graduate(124, 3);
    settleYear(s);
    const A = afterOf(s)!; A.marks.lectured = s.clock.turn - 8; A.marks.backed_orvane = s.clock.turn - 20;
    expect(ids(s)).toEqual(expect.arrayContaining(['orvane_student', 'orvane_after']));
    s.npcs.uw_magister_orvane.alive = false;
    expect(ids(s).filter(i => i.startsWith('orvane'))).toEqual([]);
  });
  it('takes a save of a graduate from before any of this', () => {
    const s = graduate(125, 1);
    delete (st(s) as { after?: unknown }).after;
    const b = deserialize(serialize(s, 1));
    seasonOfAfter(b);
    expect(afterOf(b)!.parted).toBeDefined();
    expect(afterOf(b)!.fate).toBeDefined();
  });
});

describe('what the re-audit found', () => {
  it('keeps an early leaver’s parting while they study somewhere else', () => {
    const s = career(student(130), {}, x => (st(x).academy?.year ?? 1) >= 2);
    s.pending = undefined; s.queue = [];
    for (const id of Object.values(campusOf(s)!.cohort)) if (s.relations[id]) s.relations[id].value = 48;
    expect(doAction(s, 'academy_drop_out').ok).toBe(true);
    settleYear(s);
    const parted = structuredClone(afterOf(s)!.parted);
    expect(parted?.wen.regard).toBeGreaterThanOrEqual(40);
    st(s).academy = { id: 'royal_arcanum', enrolledTurn: s.clock.turn, credits: 0, passed: [], strikes: 0, status: 'good' } as never;
    for (const id of Object.values(campusOf(s)!.cohort)) if (s.relations[id]) s.relations[id].value = 10;
    settleYear(s);
    expect(afterOf(s)!.parted).toEqual(parted);
  });
  it('sends no answer from somebody who dies before it can arrive', () => {
    const s = graduate(131, 1);
    const id = campusOf(s)!.cohort.wen;
    s.npcs[id].bornTurn = s.clock.turn - 4000;
    s.clock.slot = 3; s.clock.minute = 129600 - 1;
    const r = doAction(s, 'alumni_write', { slot: 'wen' });
    if (!s.npcs[id].alive) expect(r.msg).not.toMatch(/answers/);
  });
  it('knows being taught at a mentor’s bench, and a successor as somebody who was taught', () => {
    const s = plain(132); s.flags.successor_of = 'Old Master';
    expect(evalCond(s, { mentored: true }), 'ordinary lives are as they were').toBe(false);
    s.flags['opening:life'] = true;
    expect(evalCond(s, { mentored: true })).toBe(true);
    expect(evalCond(s, { mentored: false })).toBe(false);
  });
  it('wears somebody down without ever ending a life', () => {
    const s = graduate(133);
    s.res.sanity.cur = 9; s.res.health.cur = 7;
    applyEffects(s, [{ op: 'campusStrain', amount: 10 }, { op: 'campusStrain', amount: 10, res: 'health' }], newCtx());
    expect(s.res.sanity.cur).toBe(9);
    expect(s.res.health.cur).toBe(7);
    for (const x of entries()) for (const c of get('event', x.event).choices) expect(JSON.stringify(c.outcomes), x.event).not.toMatch(/"op":"res","id":"(sanity|health)","amount":-/);
  });
});

describe('other roads to the same work', () => {
  const independent = (seed: number) => {
    const s = plain(seed); s.location = 'duskhallow'; s.flags['opening:life'] = true; s.flags['grown:marked'] = true;
    openTrack(s, 'research', 'research').rank = 3; openTrack(s, 'faith:morrowen', 'faith').rank = 3;
    for (let i = 0; i < 16; i++) { s.clock.turn++; s.hero.ageSeasons++; }
    return s;
  };
  it('has an unschooled way to every piece of specialist work, which can then be accepted', () => {
    const offered = new Map<string, string[]>();
    for (const x of entries()) {
      if (JSON.stringify(x.when ?? {}).includes('"how":"degree"') && !JSON.stringify(x.when ?? {}).includes('"not"')) continue;
      for (const c of get('event', x.event).choices) for (const o of (Array.isArray(c.outcomes) ? c.outcomes : c.outcomes.success)) for (const e of (o.effects ?? []) as { op: string; contract?: string }[]) if (e.op === 'offerContract') offered.set(e.contract!, [...(offered.get(e.contract!) ?? []), x.id]);
    }
    for (const c of all('contract').filter(c => c.byOffer)) {
      const from = offered.get(c.id) ?? [];
      expect(from.some(i => i.startsWith('ind_')), c.id).toBe(true);
      const s = independent(140);
      for (const r of c.requirements.filter(r => !r.optional)) expect(requirementOptions(s, r.anyOf).length, `${c.id}:${r.id}`).toBeGreaterThan(0);
    }
  });
  it('asks only for demonstrated ability, and never of a graduate in their place', () => {
    const s = independent(141);
    expect(ids(s)).toEqual(expect.arrayContaining(['ind_claim', 'ind_index', 'ind_stacks', 'ind_vigil']));
    expect(ids(plain(141)).filter(i => i.startsWith('ind_'))).toEqual([]);
    const ordinary = independent(141); delete ordinary.flags['opening:life'];
    expect(ids(ordinary).filter(i => /^(ind|left|heir|never)_/.test(i))).toEqual([]);
    expect(ids(graduate(141, 6)).filter(i => i.startsWith('ind_'))).toEqual([]);
    const above = independent(141); above.location = 'aldermere';
    expect(ids(above).filter(i => ['ind_claim', 'ind_index', 'ind_stacks', 'ind_vigil'].includes(i))).toEqual([]);
  });
});

function career_free_martial(s: RunState) {
  openTrack(s, 'martial', 'martial').rank = 10;
  return s;
}
