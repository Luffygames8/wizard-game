/** S2 "People of Millbrook" (docs/S2_SPEC.md): the guardian, the teacher, the four adults, the routine ceiling, village schooling and older saves. */
import { readFileSync, readdirSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { boot } from '../../core/boot';
import { addRel, advanceMinutes, calendar, character, choiceViews, choose, closeEvent, DAY, deserialize, doAction, find, HOUR, newRun, serialize, actionMenu, type RunState } from '../../core';
import { metaFor } from '../../sim/sim';
import { newOpeningRun, awakeningState } from '../awakening';
import { ensureSpatial, spatial } from '../spatial';
import { ledgerOf, routineGain, sharedTime, REL_ROUTINE_MAX } from '../childhood/ledger';
import { sceneFor, teacherId, guardianId, voiceOf } from './index';
import { ADULTS } from './people';

boot();
const META = metaFor('all');
type S = RunState;
const at = (s: S, x: number, y: number, map = 'millbrook') => { ensureSpatial(s); const t = spatial(s)!; t.map = map; t.x = x; t.y = y; };
const finish = (s: S) => { if (s.pending?.result) closeEvent(s); };
const offered = (s: S) => choiceViews(s).map(c => c.text);
const pick = (s: S, part: string) => { const v = choiceViews(s).find(c => c.text.includes(part)); if (!v) throw new Error(`no choice "${part}" in ${s.pending?.id}: ${offered(s).join(' | ')}`); choose(s, v.index); finish(s); };
const talk = (s: S, id: string) => { expect(s.pending?.id).toBeUndefined(); const r = doAction(s, 'spatial_talk', { npc: id }); expect(r.ok, r.msg).toBe(true); return (s as S).pending?.id; };
const load = (s: S) => deserialize(serialize(s, 0));
const until = (s: S, hour: number) => advanceMinutes(s, ((hour - calendar(s).hour + 24) % 24) * HOUR);
const nextDay = (s: S, hour = 10) => { advanceMinutes(s, DAY); until(s, hour); };
function morning(o: { seed?: number; family?: string } = {}) {
  const s = newOpeningRun({ seed: o.seed ?? 4242, family: o.family }, META); at(s, 19, 8);
  expect(doAction(s, 'opening_wait_awakening').ok).toBe(true); expect(doAction(s, 'opening_go_home').ok).toBe(true); until(s, 10); return s;
}
const guardian = (s: S) => guardianId(s)!;
const teacher = (s: S) => teacherId(s)!;
const ADULT_IDS = Object.keys(ADULTS);
const rel = (s: S, id: string) => s.relations[id]?.value ?? 0;
const setRel = (s: S, id: string, v: number) => addRel(s, id, v - rel(s, id));
const L = (s: S) => ledgerOf(s, s.sys.childhood as object);
const childSys = (s: S) => s.sys.childhood as { practice: Record<string, number>; schooling?: string; attrGains: Record<string, number> };
const charXp = (s: S) => Object.entries(s.stats).filter(([k]) => k.startsWith('charxp:')).reduce((a, [, v]) => a + v, 0);
const meetGuardian = (s: S) => { talk(s, guardian(s)); pick(s, s.pending!.id === 'm_guard_saw' ? 'Strange' : 'Quiet'); };
const meetTeacher = (s: S) => { talk(s, teacher(s)); pick(s, 'Just say hello'); };
const lesson = (s: S) => { at(s, 4, 6, 'millbrook_school'); const r = doAction(s, 'child_lessons'); expect(r.ok, r.msg).toBe(true); if (s.pending) pick(s, choiceViews(s).slice(-1)[0].text); return r.msg; };
const home = (s: S, what: 'Help with' | 'Learn the work', n = 0) => { talk(s, guardian(s)); if (s.pending!.id.startsWith('g_ack_')) pick(s, 'Go on'); pick(s, 'Can I help'); pick(s, what); const v = choiceViews(s)[n]; choose(s, v.index); finish(s); return v.text; };
/** talk to an adult and share their one interaction, taking the nth choice at each step */
function shareWith(s: S, npc: string, n = 0) {
  talk(s, npc); const offer = offered(s)[2]; pick(s, offer);
  while (s.pending) { choose(s, choiceViews(s)[n].index); finish(s); }
}
const HOUSEHOLDS = ['destitute', 'peasant', 'commoner', 'burgher'];

describe('the guardian', () => {
  it('keeps the first conversation, then offers help, home news and hearing about the hero beside every earlier answer', () => {
    const s = morning(); meetGuardian(s);
    expect(talk(s, guardian(s))).toMatch(/^m_guard_(known|again)$/);
    expect(offered(s)).toEqual(expect.arrayContaining(['Can I help at home?', 'How are things at home?', 'Let me tell you about my days']));
    const t = newOpeningRun({ seed: 4242 }, META); at(t, 15, 16); doAction(t, 'opening_wait_awakening'); doAction(t, 'opening_go_home'); until(t, 10); meetGuardian(t);
    expect(talk(t, guardian(t))).toBe('m_guard_again'); expect(offered(t)).toEqual(expect.arrayContaining(['Actually, I have awakened', 'Not today'])); pick(t, 'Actually'); expect(t.flags['morning:told:guardian']).toBe('told');
    expect(talk(t, guardian(t))).toBe('m_guard_known');
  });
  it('the home news fits the household', () => {
    const lines = HOUSEHOLDS.map(family => { const s = morning({ family }); meetGuardian(s); talk(s, guardian(s)); pick(s, 'How are things'); expect(offered(s)).toEqual(['Tell me honestly']); choose(s, choiceViews(s)[0].index); return s.pending!.result!.text; });
    expect(new Set(lines).size).toBe(4);
  });
  it('tells each thing once, and only what the hero has actually done', () => {
    const s = morning(); meetGuardian(s); talk(s, guardian(s)); pick(s, 'Let me tell'); expect(offered(s)).toEqual(['Nothing much']); pick(s, 'Nothing much');
    meetTeacher(s); lesson(s); talk(s, guardian(s)); pick(s, 'Let me tell'); pick(s, 'schoolroom'); expect(s.flags[`know:${guardian(s)}:told:school`]).toBeDefined();
    talk(s, guardian(s)); pick(s, 'Let me tell'); expect(offered(s)).toEqual(['Nothing much']);
  });
  it('two different ways to help, each a decision that takes two hours, once a day, recalled later with what was chosen; for every household and trade', () => {
    const trades = new Set<string>(); const tasks = new Set<string>();
    for (const family of HOUSEHOLDS) for (let seed = 1; seed < 12; seed++) {
      const s = morning({ family, seed }); meetGuardian(s); const gold = s.gold; const role = s.npcs[guardian(s)].role;
      for (const what of ['Help with', 'Learn the work'] as const) {
        const before = { rel: rel(s, guardian(s)), xp: charXp(s), t: s.clock.turn * 1e6 + calendar(s).dayOfSeason * 1440 + calendar(s).hour * 60 };
        const chosen = home(s, what, 1);
        expect(calendar(s).hour * 60 + calendar(s).dayOfSeason * 1440 + s.clock.turn * 1e6 - before.t).toBe(120);
        expect(rel(s, guardian(s))).toBe(before.rel + 5); expect(charXp(s)).toBe(before.xp + 3);
        const mem = s.flags[`know:${guardian(s)}:mem:home_${what === 'Help with' ? 'task' : 'trade'}`] as string; expect(mem).toBeTruthy(); expect(chosen).toBeTruthy();
        (what === 'Help with' ? tasks : trades).add(what === 'Help with' ? mem.split('_')[1] : role);
        expect(find('event', `g_ack_home_${what === 'Help with' ? 'task' : 'trade'}_${mem}_known`)).toBeTruthy();
        expect(find('event', `g_ack_home_${what === 'Help with' ? 'task' : 'trade'}_${mem}_again`)).toBeTruthy();
      }
      talk(s, guardian(s)); pick(s, 'Can I help'); expect(offered(s)).toEqual(['Not today']); pick(s, 'Not today');
      expect(s.gold).toBe(gold);
      const r = load(s); nextDay(r); expect(talk(r, guardian(r))).toMatch(/^g_ack_home_task_/); pick(r, 'Go on'); expect(r.pending!.id).toMatch(/^m_guard_/); pick(r, choiceViews(r)[0].text);
      expect(talk(r, guardian(r))).toMatch(/^g_ack_home_trade_/); pick(r, 'See you'); expect(talk(r, guardian(r))).toMatch(/^m_guard_/);
    }
    expect([...tasks].sort()).toEqual(['lean', 'stores']); expect([...trades].sort()).toEqual(['farmer', 'healer', 'merchant', 'smith']);
  });
  it('saying no costs nothing: no time, no reward, no memory, and it is offered again', () => {
    const s = morning(); meetGuardian(s);
    const state = () => JSON.stringify([s.rng, s.clock, s.gold, rel(s, guardian(s)), charXp(s), Object.keys(s.flags).filter(k => k.startsWith('know:'))]);
    const was = state();
    talk(s, guardian(s)); pick(s, 'Can I help'); pick(s, 'Not today'); talk(s, guardian(s)); pick(s, 'Can I help'); pick(s, 'Help with'); pick(s, 'I have to go');
    expect(state()).toBe(was); talk(s, guardian(s)); pick(s, 'Can I help'); expect(offered(s)).toHaveLength(3);
  });
});

describe('the teacher', () => {
  it('a child who refused the orchard question still has a teacher to talk to, and the refusal can still be changed', () => {
    const s = morning(); meetTeacher(s); lesson(s); s.flags['morning:orchard'] = 'declined';
    expect(talk(s, teacher(s))).toBe('m_teach_reconsider'); expect(offered(s)).toEqual(['I want to find out', 'Not for me', 'Still thinking', 'Tell them that you awakened', 'Talk about something else'].filter(t => offered(s).includes(t)));
    pick(s, 'something else'); expect(s.pending!.id).toBe('t_talk'); pick(s, 'getting on'); expect(s.pending!.id).toBe('t_prog_some'); pick(s, 'Thank you');
    expect(talk(s, teacher(s))).toBe('m_teach_reconsider'); pick(s, 'I want to find out'); expect(s.flags['morning:orchard']).toBe('accepted');
  });
  it('knows only the lessons they taught: none, a few, many', () => {
    const s = morning(); meetTeacher(s);
    const progress = () => { talk(s, teacher(s)); pick(s, 'something else'); pick(s, 'getting on'); const id = s.pending!.id; pick(s, 'Thank you'); return id; };
    expect(progress()).toBe('t_prog_none');
    lesson(s); expect(progress()).toBe('t_prog_some');
    for (let i = 0; i < 4; i++) { nextDay(s, 8); lesson(s); }
    nextDay(s); expect(progress()).toBe('t_prog_many');
  });
  it('takes a question, answers it on a later day, then another may be asked; nothing is paid', () => {
    let s = morning(); meetTeacher(s); const id = teacher(s); const paid = () => JSON.stringify([s.rng, rel(s, id), charXp(s), s.gold]);
    const chat = () => { talk(s, id); pick(s, 'something else'); };
    const was = paid();
    chat(); pick(s, 'question of my own'); pick(s, 'bread'); chat(); expect(offered(s)).not.toContain('Did you find out?'); expect(offered(s)).not.toContain('I have a question of my own'); pick(s, 'Goodbye');
    s = load(s); nextDay(s); chat(); pick(s, 'Did you find out'); expect(s.pending!.id).toBe('t_answer_bread'); pick(s, 'Thank you');
    chat(); expect(offered(s)).toContain('I have a question of my own'); pick(s, 'Goodbye');
    expect(paid()).toBe(was);
  });
  it('recognises the orchard work only once it has been reported, and interests only once the hero has had them', () => {
    const s = morning(); meetTeacher(s); talk(s, teacher(s)); pick(s, 'something else'); expect(offered(s)).toEqual(['How am I getting on?', 'I have a question of my own', 'Goodbye']); pick(s, 'Goodbye');
    s.flags['orchard:report'] = 'unsure'; s.flags['know:hl_herbalist_wren:mem:wren_leaves'] = 'grey';
    s.flags['morning:orchard'] = 'accepted'; s.flags['orchard:materials'] = true;
    expect(talk(s, teacher(s))).toBe('o_again_unsure'); pick(s, 'something else'); expect(offered(s)).toContain('What did you make of my orchard work?');
    pick(s, 'caught my interest'); expect(offered(s)).toEqual(['Plants, and telling them apart', 'Never mind']); pick(s, 'Plants');
    expect(s.flags[`know:${teacher(s)}:interest:plants`]).toBeDefined(); talk(s, teacher(s)); pick(s, 'something else'); expect(offered(s)).not.toContain('Something has caught my interest');
  });
  it('the ordinary talk is offered beside each orchard scene without removing an earlier answer', () => {
    for (const id of ['m_teach_wait', 'm_teach_reconsider', 'm_teach_accepted', 'o_nothing', 'o_report', 'o_again_landing', 'o_again_elsewhere', 'o_again_unsure', 'o_again_more', 'o_leave_landing', 'o_leave_elsewhere', 'o_leave_unsure'])
      expect(find('event', id)!.choices.map(c => c.text), id).toContain('Talk about something else');
  });
  it('no line in the new scenes, and no condition, reads a talent', () => {
    const src = readFileSync('src/data/story/people.content.ts', 'utf8') + readFileSync('src/systems/morning/people.ts', 'utf8');
    expect(src.replace(/about talent\n?/, '')).not.toMatch(/\.talent\b|talentKnown|affinit/);
  });
});

describe('the four adults', () => {
  it('each has their own scene, the old question with its old answer, and one thing to share that is recalled later', () => {
    const titles = new Set<string>(); const offers = new Set<string>();
    for (const npc of ADULT_IDS) for (let n = 0; n < 3; n++) {
      let s = morning(); const who = ADULTS[npc];
      expect(talk(s, npc)).toBe(`pa_${who.key}`); expect(offered(s)).toContain('Nod and move on'); expect(offered(s)).toHaveLength(4); const offer = offered(s)[2]; titles.add(find('event', s.pending!.id)!.title); offers.add(offer); pick(s, 'Nod and');
      const before = { xp: charXp(s), h: calendar(s).hour };
      shareWith(s, npc, n);
      expect(rel(s, npc)).toBe(5); expect(charXp(s)).toBe(before.xp + 3); expect(calendar(s).hour).toBe(before.h + 1);
      const mem = s.flags[`know:${npc}:mem:${who.activity}`] as string; expect(mem).toBeTruthy();
      talk(s, npc); expect(offered(s)).toHaveLength(4); expect(offered(s)).not.toContain(offer); pick(s, 'Nod and');
      s = load(s); nextDay(s); expect(talk(s, npc)).toBe(`pa_ack_${who.activity}_${mem}`); pick(s, 'Go on'); expect(s.pending!.id).toBe(`pa_${who.key}`); pick(s, 'Nod and');
      expect(talk(s, npc)).toBe(`pa_${who.key}`);
    }
    expect(titles.size).toBe(4); expect(offers.size).toBe(4);
  });
  it('the old question pays its +1 once in six seasons, and repeating any talk pays nothing', () => {
    const s = morning(); const npc = 'hl_miller_odo';
    talk(s, npc); pick(s, 'how business is'); expect(rel(s, npc)).toBe(1);
    for (let i = 0; i < 8; i++) { nextDay(s); talk(s, npc); pick(s, 'how business is'); talk(s, npc); pick(s, 'about the mill'); }
    expect(rel(s, npc)).toBe(1); expect(charXp(s)).toBe(0);
    s.seen.sp_talk_miller_odo -= 6; talk(s, npc); pick(s, 'how business is'); expect(rel(s, npc)).toBe(2);
  });
  it('leaving in the middle keeps nothing and the offer stays', () => {
    const s = morning();
    for (const npc of ADULT_IDS) {
      const was = JSON.stringify([s.rng, s.clock, s.gold, rel(s, npc), charXp(s)]);
      talk(s, npc); pick(s, offered(s)[2]); pick(s, 'I have to go');
      expect(JSON.stringify([s.rng, s.clock, s.gold, rel(s, npc), charXp(s)])).toBe(was); expect(Object.keys(s.flags).filter(k => k.startsWith(`know:${npc}`))).toEqual([]);
      talk(s, npc); expect(offered(s)).toHaveLength(4); pick(s, 'Nod and');
    }
  });
  it('a dead or departed adult opens nothing, and a replacement would not inherit the memory', () => {
    const s = morning(); shareWith(s, 'hl_herbalist_wren'); nextDay(s);
    s.npcs.hl_herbalist_wren.alive = false; expect(doAction(s, 'spatial_talk', { npc: 'hl_herbalist_wren' }).ok).toBe(false); expect(sceneFor(s, 'hl_herbalist_wren')).toBeUndefined();
    s.npcs.hl_miller_odo.location = 'aldermere'; expect(doAction(s, 'spatial_talk', { npc: 'hl_miller_odo' }).ok).toBe(false);
    s.npcs.someone_else = { ...s.npcs.hl_herbalist_wren, id: 'someone_else', alive: true }; expect(sceneFor(s, 'someone_else')).toBeUndefined();
  });
  it('are unchanged for ordinary lives, for opening heroes of sixteen or more, and before the awakening', () => {
    const o = newRun({ seed: 11, mode: 'custom', race: 'human', family: 'commoner', startAge: 10 }, META); o.location = 'millbrook';
    for (const npc of ADULT_IDS) expect(sceneFor(o, npc)).toBeUndefined();
    const e = newOpeningRun({ seed: 4242 }, META); expect(sceneFor(e, 'hl_miller_odo')).toBeUndefined();
    const g = morning(); g.hero.ageSeasons = 64;
    for (const npc of ADULT_IDS) expect(sceneFor(g, npc)).toBeUndefined();
    expect(talk(g, 'hl_miller_odo')).toBe('sp_talk_miller_odo'); pick(g, 'how business is'); expect(rel(g, 'hl_miller_odo')).toBe(1);
  });
});

describe('the routine ceiling of 60', () => {
  it('raises to 60 and never past it, from below, at and above, without ever lowering', () => {
    for (const [start, gain] of [[-40, 5], [0, 5], [54, 5], [57, 3], [59, 1], [60, 0], [61, 0], [100, 0]]) {
      const s = morning(); setRel(s, 'hl_miller_odo', start);
      expect(routineGain(s, L(s), 'hl_miller_odo', 5), `from ${start}`).toBe(gain); expect(rel(s, 'hl_miller_odo')).toBe(start + gain);
    }
    expect(REL_ROUTINE_MAX).toBe(60);
  });
  it('the season limit of 25 per person still holds below the ceiling', () => {
    const s = morning(); let total = 0;
    for (let i = 0; i < 20; i++) total += sharedTime(s, L(s), 'hl_miller_odo', `a${i}`);
    expect(total).toBe(25); expect(rel(s, 'hl_miller_odo')).toBe(25);
  });
  it('a loss is felt and can be earned back; authored rewards still pass 60', () => {
    const s = morning(); setRel(s, teacher(s), 62); addRel(s, teacher(s), -30); expect(rel(s, teacher(s))).toBe(32); expect(routineGain(s, L(s), teacher(s), 5)).toBe(5);
    setRel(s, teacher(s), 60); talk(s, teacher(s)); pick(s, 'Just say hello'); expect(rel(s, teacher(s))).toBe(61);
  });
  it('at 60 every activity, memory, dialogue and later offer is still there; only the number stops', () => {
    const s = morning(); meetGuardian(s); setRel(s, guardian(s), 60); for (const npc of ADULT_IDS) setRel(s, npc, 60);
    home(s, 'Help with'); expect(rel(s, guardian(s))).toBe(60); expect(s.flags[`know:${guardian(s)}:mem:home_task`]).toBeTruthy();
    nextDay(s); talk(s, guardian(s)); pick(s, 'Go on'); pick(s, 'Can I help'); expect(offered(s)).toContain('Help with what needs doing'); pick(s, 'Not today');
    shareWith(s, 'hl_miller_odo'); expect(rel(s, 'hl_miller_odo')).toBe(60); expect(s.flags['know:hl_miller_odo:mem:odo_weigh']).toBe('tell');
    talk(s, 'hl_tamer_bramble'); pick(s, 'about the creature'); expect(rel(s, 'hl_tamer_bramble')).toBe(60);
  });
});

describe('one village schooling', () => {
  it('every household gets the same lesson, and talent still differs', () => {
    for (const family of HOUSEHOLDS) for (const seed of [1, 2, 3]) {
      const s = morning({ family, seed }); meetTeacher(s); const c = character(s); c.talent.research = 0;
      expect(lesson(s)).toBe('A lesson at the village school.');
      expect(childSys(s).schooling).toBe('village_school'); expect(childSys(s).practice).toEqual({ research: 0.4 });
      expect(c.education.map(e => e.kind)).toEqual(['home', 'school']);
      const t = morning({ family, seed }); meetTeacher(t); character(t).talent.research = 4; lesson(t); expect(childSys(t).practice.research).toBeCloseTo(0.7);
    }
    const s = morning(); expect(actionMenu(s).find(a => a.id === 'child_lessons')!.desc).toContain('village school');
  });
  it('ordinary lives are taught as before', () => {
    const s = newRun({ seed: 11, mode: 'custom', race: 'human', family: 'burgher', startAge: 10 }, META);
    expect(actionMenu(s).find(a => a.id === 'child_lessons')!.desc).toContain('depends on your family');
    expect(doAction(s, 'child_lessons').msg).toMatch(/Lessons with/);
  });
});

describe('saves made before S2', () => {
  const dir = 'src/core/__tests__/saves/pre_s2';
  const old = (n: string) => deserialize(readFileSync(`${dir}/${n}.json`, 'utf8'));
  it('all load, keep their values and can talk to the new people', () => {
    for (const f of readdirSync(dir)) {
      const raw = JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')); const s = deserialize(readFileSync(`${dir}/${f}`, 'utf8'));
      const data = raw.run ?? raw;
      expect(s.gold, f).toBe(data.gold); expect(s.relations, f).toEqual(data.relations); expect(s.stats, f).toEqual(data.stats);
      expect(childSys(s).practice, f).toEqual(data.sys.childhood.practice); expect(character(s).education, f).toEqual(data.hero.char.education);
      while (s.pending) { if (s.pending.result) closeEvent(s); else { choose(s, choiceViews(s)[0].index); } }
      nextDay(s); expect(talk(s, 'hl_reeve_hollis'), f).toBe('pa_hollis'); pick(s, 'Nod and');
    }
  });
  it('a child recorded as temple, home or tutor taught keeps it and gains one village-school record at the next lesson', () => {
    for (const [name, kind] of [['destitute_temple_school', 'school'], ['destitute_home', 'home'], ['peasant_temple_school', 'school'], ['peasant_home', 'home'], ['burgher_village_school', 'school']] as const) {
      const s = old(name); const before = structuredClone(character(s).education); const practice = { ...childSys(s).practice };
      expect(before.slice(-1)[0].kind, name).toBe(kind);
      nextDay(s, 8); lesson(s); nextDay(s, 8); lesson(s);
      const added = name.endsWith('village_school') ? 0 : 1;   // already recorded as village taught: nothing new
      expect(character(s).education.slice(0, before.length)).toEqual(before); expect(character(s).education).toHaveLength(before.length + added); expect(character(s).education.slice(-1)[0].kind).toBe(added ? 'school' : kind);
      for (const [d, v] of Object.entries(practice)) expect(childSys(s).practice[d]).toBeGreaterThanOrEqual(v);
      expect(childSys(s).schooling).toBe('village_school');
    }
  });
  it('a tutored record (a gentry household, outside the opening draw) is kept too', () => {
    const s = old('burgher_village_school'); childSys(s).schooling = 'tutor'; character(s).education.slice(-1)[0].kind = 'tutor';
    nextDay(s, 8); lesson(s); expect(character(s).education.map(e => e.kind)).toEqual(['home', 'tutor', 'school']);
  });
  it('a relationship already above 60 stays where it is', () => {
    const s = old('relation_above_60'); const c = awakeningState(s)!.peers.find(id => voiceOf(s, id) === 'curious')!;
    expect(rel(s, c)).toBe(75); while (s.pending) { if (s.pending.result) closeEvent(s); else choose(s, choiceViews(s)[0].index); } expect(rel(s, c)).toBe(75);
  });
  it('an open guardian scene from before is answered as it was, with the new choices beside it', () => {
    const s = old('guardian_again_open'); expect(s.pending!.id).toBe('m_guard_again'); expect(offered(s)).toEqual(expect.arrayContaining(['Actually, I have awakened', 'Not today', 'Can I help at home?'])); pick(s, 'Not today'); expect(s.pending).toBeUndefined();
  });
});

describe('an empty purse and no randomness', () => {
  it('a destitute child with nothing does everything, earns no gold and moves no random stream', () => {
    const s = morning({ family: 'destitute' }); expect(s.gold).toBe(0); meetGuardian(s); meetTeacher(s);
    const rng = s.rng; const combat = JSON.stringify(s.sys.combat);
    home(s, 'Help with'); home(s, 'Learn the work');
    for (const npc of ADULT_IDS) { nextDay(s); shareWith(s, npc, 0); talk(s, npc); pick(s, choiceViews(s)[1].text); }
    nextDay(s); talk(s, guardian(s)); pick(s, 'Go on'); pick(s, 'How are things'); pick(s, 'honestly');
    talk(s, teacher(s)); pick(s, 'something else'); pick(s, 'question'); pick(s, 'rain');
    expect(s.gold).toBe(0); expect(s.rng).toBe(rng); expect(JSON.stringify(s.sys.combat)).toBe(combat); expect(s.status).toBe('active');
  });
});
