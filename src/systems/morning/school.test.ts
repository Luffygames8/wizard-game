/** P2A-2 "The Schoolroom" (docs/P2A2_SPEC.md): the room, the schedule, the seat rule, classmates, saves and ordinary lives. */
import { describe, it, expect } from 'vitest';
import { boot } from '../../core/boot';
import {
  actionMenu, advanceMinutes, calendar, choiceViews, choose, closeEvent, deserialize, doAction, HOUR, minutesUntilHour, newRun, serialize, get, SCHOOL, markPos, type RunState,
} from '../../core';
import { metaFor } from '../../sim/sim';
import { newOpeningRun, awakeningState } from '../awakening';
import { ensureSpatial, spatial, npcsOnMap, interact, step, planTap, mapById, validateSpatial } from '../spatial';
import { isSolid } from '../spatial/maps';
import { knowledgeOf, sceneFor, teacherId, witnessPeerId, guardianId, voiceOf, VOICES } from './index';

boot();
const META = metaFor('all');
type S = RunState;
const ROOM = mapById(SCHOOL.map)!;
const at = (s: S, x: number, y: number, map = 'millbrook') => { ensureSpatial(s); const t = spatial(s)!; t.map = map; t.x = x; t.y = y; };
const pick = (s: S, part: string) => { const v = choiceViews(s).find(c => c.text.includes(part)); if (!v) throw new Error(`no choice "${part}" in ${s.pending?.id}`); choose(s, v.index); if (s.pending?.result) closeEvent(s); };
const talk = (s: S, id: string) => { const r = doAction(s, 'spatial_talk', { npc: id }); expect(r.ok, r.msg).toBe(true); return s.pending?.id; };
const rel = (s: S, id: string) => s.relations[id]?.value ?? 0;
const load = (s: S) => deserialize(serialize(s, 0));
function morning(attend = true, seed = 4242) {
  const s = newOpeningRun({ seed }, META); at(s, attend ? 19 : 15, attend ? 8 : 16);
  expect(doAction(s, 'opening_wait_awakening').ok).toBe(true); expect(doAction(s, 'opening_go_home').ok).toBe(true); return s;
}
/** set the clock to `hour:minute` today or tomorrow */
const clock = (s: S, hour: number, minute = 0) => { const c = calendar(s); let d = (hour * 60 + minute) - (c.hour * 60 + c.minute); if (d <= 0) d += 24 * 60; advanceMinutes(s, d); expect([calendar(s).hour, calendar(s).minute]).toEqual([hour, minute]); };
const seated = (s: S) => at(s, 4, 6, SCHOOL.map);
const met = (s: S) => { talk(s, teacherId(s)!); pick(s, 'Just say hello'); };
const ids = (s: S, map: string) => npcsOnMap(s, map).map(n => n.id);
const peers = (s: S) => awakeningState(s)!.peers;

describe('the room and its door', () => {
  it('the door on the path north of the square leads in and out, at any hour, without time passing', () => {
    expect(validateSpatial()).toEqual([]);
    for (const hour of [3, 12, 22]) {
      const s = morning(); clock(s, hour); at(s, 13, 6); const t = serialize(s, 0);
      expect(step(s, 'n')).toEqual({ kind: 'warped', map: SCHOOL.map }); expect(spatial(s)).toMatchObject({ x: 4, y: 7 }); expect(calendar(s).hour).toBe(hour);
      expect(step(s, 's')).toEqual({ kind: 'warped', map: 'millbrook' }); expect(spatial(s)).toMatchObject({ x: 13, y: 6 }); expect(t).toBeTruthy();
    }
    expect(markPos(SCHOOL.map, SCHOOL.seat)).toEqual({ x: 4, y: 5 });
  });
  it('the door is reachable from the spawn by a tap, and the sign names the place', () => {
    const s = morning(); at(s, 15, 10); expect(planTap(s, 13, 5)).toBeTruthy(); at(s, 15, 7); spatial(s)!.facing = 'n';
    const i = interact(s); expect(i.kind === 'sign' && i.text).toMatch(/SCHOOLROOM/);
  });
});

describe('who is where', () => {
  it('teacher 06-20, classmates 08-14, the witness outdoors only outside class, the guardian always outdoors, nobody twice', () => {
    const s = morning(); const t = teacherId(s)!, w = witnessPeerId(s)!, g = guardianId(s)!;
    for (const [h, m, teacher, klass] of [[5, 59, 0, 0], [6, 0, 1, 0], [7, 59, 1, 0], [8, 0, 1, 1], [13, 59, 1, 1], [14, 0, 1, 0], [19, 59, 1, 0], [20, 0, 0, 0], [0, 0, 0, 0]] as const) {
      clock(s, h, m); const out = ids(s, 'millbrook'), room = ids(s, SCHOOL.map); const label = `${h}:${m}`;
      expect(room.includes(t), label).toBe(!!teacher); for (const p of peers(s)) expect(room.includes(p), label).toBe(!!klass);
      expect(out.includes(g), label).toBe(!!teacher); expect(out.includes(w), label).toBe(!!teacher && !klass);
      const all = [...out, ...room]; expect(new Set(all).size, label).toBe(all.length);
    }
  });
  it('nobody can be stranded or overlapped: from every free tile, wherever the hero stands when people appear, the door and the seat stay reachable', () => {
    const s = morning(); clock(s, 9);
    for (let y = 0; y < ROOM.height; y++) for (let x = 0; x < ROOM.width; x++) {
      const mark = ROOM.byPos.get(y * ROOM.width + x); if (isSolid(ROOM, x, y) || mark?.def.type === 'door') continue;
      at(s, x, y, SCHOOL.map); const people = npcsOnMap(s, SCHOOL.map); expect(people.length).toBe(1 + peers(s).length);
      expect(people.some(n => n.x === x && n.y === y), `overlap at ${x},${y}`).toBe(false); expect(new Set(people.map(n => `${n.x},${n.y}`)).size).toBe(people.length);
      expect(planTap(s, 4, 8), `door from ${x},${y}`).toBeTruthy(); expect(planTap(s, 4, 5), `seat from ${x},${y}`).toBeTruthy();
      for (const n of people) expect(planTap(s, n.x, n.y), `${n.id} from ${x},${y}`).toBeTruthy();
    }
  });
});

describe('the lesson is taken at the seat, and nowhere or no time else', () => {
  const ready = () => { const s = morning(); met(s); seated(s); clock(s, 9); return s; };
  it('refused away from the seat (outdoors, across the room, with no spatial state), and by the direct action', () => {
    const s = ready();
    for (const [x, y, map] of [[13, 6, 'millbrook'], [4, 4, 'millbrook'], [8, 1, SCHOOL.map], [4, 7, SCHOOL.map]] as const) { at(s, x, y, map); const r = doAction(s, 'child_lessons'); expect(r.ok, `${map} ${x},${y}`).toBe(false); expect(r.msg).toMatch(/your seat/); }
    delete s.sys.spatial; expect(doAction(s, 'child_lessons').ok).toBe(false);
  });
  it('opens at 06:00 and closes at 20:00, to the minute', () => {
    for (const [h, m, ok] of [[5, 59, false], [6, 0, true], [19, 59, true], [20, 0, false]] as const) { const s = ready(); clock(s, h, m); expect(doAction(s, 'child_lessons').ok, `${h}:${m}`).toBe(ok); }
  });
  it('needs a living teacher in town who has been met', () => {
    const s = ready(); const t = teacherId(s)!;
    delete s.flags['morning:met']; expect(doAction(s, 'child_lessons').msg).toMatch(/Speak with the teacher/); s.flags['morning:met'] = true;
    s.npcs[t].alive = false; expect(doAction(s, 'child_lessons').ok).toBe(false); s.npcs[t].alive = true; s.npcs[t].location = 'aldermere'; expect(doAction(s, 'child_lessons').ok).toBe(false);
    s.npcs[t].location = 'millbrook'; expect(doAction(s, 'child_lessons').ok).toBe(true);
  });
  it('before the awakening there is no teacher and so no lesson', () => { const s = newOpeningRun({ seed: 4242 }, META); seated(s); expect(doAction(s, 'child_lessons').ok).toBe(false); });
  it('a lesson crossing 14:00 or 20:00 completes, with its question, and costs three hours and no money', () => {
    for (const [h, m] of [[13, 0], [19, 59]] as const) {
      const s = ready(); s.gold = 0; clock(s, h, m); const r = doAction(s, 'child_lessons'); expect(r.ok, r.msg).toBe(true);
      expect(calendar(s).hour).toBe((h + 3) % 24); expect(s.pending?.id).toBe('m_orchard'); expect(s.gold).toBe(0); pick(s, 'Yes'); expect(s.flags['morning:orchard']).toBe('accepted');
    }
  });
  it('once a day: leaving, returning and reloading never give a second one; the next day does', () => {
    let s = ready(); at(s, 4, 7, SCHOOL.map); step(s, 's'); expect(s.flags['morning:lesson']).toBeUndefined(); seated(s);   // left and came back without one: nothing lost
    expect(doAction(s, 'child_lessons').ok).toBe(true); pick(s, 'Let me think'); s = load(s); expect(doAction(s, 'child_lessons').msg).toMatch(/had your lesson/);
    at(s, 4, 7, SCHOOL.map); step(s, 's'); seated(s); expect(doAction(s, 'child_lessons').ok).toBe(false); clock(s, 9); expect(doAction(s, 'child_lessons').ok).toBe(true); expect(s.pending).toBeFalsy();
  });
  it('the seat panel offers it, and says why not', () => {
    const s = morning(); seated(s); clock(s, 9); seated(s); spatial(s)!.facing = 'n';
    let i = interact(s); expect(i.kind).toBe('facility'); if (i.kind === 'facility') { expect(i.entries.map(e => [e.id, e.ok])).toEqual([['child_lessons', false]]); expect(i.entries[0].why).toMatch(/teacher first/); }
    met(s); i = interact(s); if (i.kind === 'facility') expect(i.entries[0].ok).toBe(true);
  });
});

describe('saves inside the room and around the schedule', () => {
  it('reloads to the same state inside the room, on either side of each change', () => {
    for (const [h, m] of [[5, 59], [8, 0], [13, 59], [20, 0]] as const) {
      const s = morning(); seated(s); clock(s, h, m); const t = load(s); expect(serialize(t, 0)).toBe(serialize(s, 0));
      expect(ids(t, SCHOOL.map)).toEqual(ids(s, SCHOOL.map)); advanceMinutes(s, 1); advanceMinutes(t, 1); expect(serialize(t, 0)).toBe(serialize(s, 0));
    }
  });
  const RAW = import.meta.glob('../../core/__tests__/saves/opening/p2a1_*.json', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
  const save = (name: string) => deserialize(Object.entries(RAW).find(([f]) => f.endsWith(`p2a1_${name}.json`))![1]);
  it('all five P2A-1 saves load with their flags, identities and knowledge intact', () => {
    expect(Object.keys(RAW).length).toBe(5);
    for (const [f, text] of Object.entries(RAW)) { const s = deserialize(text); const was = JSON.parse(text).run; expect(JSON.parse(serialize(s, 0)).run.flags, f).toEqual(was.flags); expect(Object.keys(s.npcs).sort(), f).toEqual(Object.keys(was.npcs).sort()); expect(ids(s, SCHOOL.map), f).toContain(teacherId(s)); }
  });
  it('before the first lesson: the teacher is indoors and the lesson runs from the seat', () => {
    const s = save('met_no_lesson'); expect(knowledgeOf(s, teacherId(s)!)).toBe('relayed'); seated(s); const r = doAction(s, 'child_lessons'); expect(r.ok, r.msg).toBe(true); expect(s.pending?.id).toBe('m_orchard');
  });
  it('after the first lesson: today’s stays taken; an open question stays open; a deferred one can still be answered', () => {
    const p = save('orchard_pending'); expect(p.pending?.id).toBe('m_orchard'); pick(p, 'Yes'); seated(p); expect(doAction(p, 'child_lessons').ok).toBe(false);
    const s = save('lesson_taken'); seated(s); expect(doAction(s, 'child_lessons').msg).toMatch(/had your lesson/); expect(talk(s, teacherId(s)!)).toBe('m_teach_reconsider'); pick(s, 'I want to find out');
  });
  it('mid-conversation and outdoors on the new sign tile: the question survives, and the hero is moved off the sign', () => {
    const a = save('asked_pending'); expect(a.pending?.id).toBe('m_peer_ask'); pick(a, 'No. Keep it'); expect(a.flags['morning:permission']).toBe('confidential');
    const m = save('morning'); ensureSpatial(m); expect(isSolid(mapById('millbrook')!, spatial(m)!.x, spatial(m)!.y)).toBe(false);
  });
});

describe('classmates talk, privately and for nothing', () => {
  it('four distinct voices from who they already are, before and after the lesson; no money, XP, relationship, knowledge or random draw', () => {
    const s = morning(false); clock(s, 9);   // nobody saw the hero's awakening
    const voices = peers(s).map(p => voiceOf(s, p)); expect(new Set(voices).size).toBe(peers(s).length); for (const v of voices) expect(VOICES.map(x => x[0])).toContain(v);
    const xp = () => serialize(s, 0).match(/"xp":\d+/g);
    const seen = new Set<string>(); const before = { gold: s.gold, rng: s.rng, xp: xp(), flags: { ...s.flags } };
    for (const p of peers(s)) { const r = rel(s, p); const scene = talk(s, p)!; expect(scene).toMatch(/^m_mate_.*_new$/); seen.add(JSON.stringify(get('event', scene).text)); expect(JSON.stringify(get('event', scene))).not.toMatch(/awaken|\btier\b|talent/i); pick(s, 'Nod'); talk(s, p); pick(s, 'Nod'); expect(rel(s, p)).toBe(r); expect(knowledgeOf(s, p)).toBe('unknown'); }
    expect(seen.size).toBe(peers(s).length);
    expect(s.rng).toBe(before.rng);
    expect(s.gold).toBe(before.gold);
    expect(xp()).toEqual(before.xp);
    // the only new flags are the event system's own bookkeeping
    expect(Object.keys(s.flags).filter(k => !(k in before.flags) && !/^(_|seen:)/.test(k))).toEqual([]);
    met(s); seated(s); expect(doAction(s, 'child_lessons').ok).toBe(true); pick(s, 'Let me think'); expect(sceneFor(s, peers(s)[0])).toMatch(/_after$/);
  });
  it('telling the teacher in a full room teaches no classmate anything', () => {
    const s = morning(false); clock(s, 9); talk(s, teacherId(s)!); pick(s, 'Tell them that you awakened'); for (const p of peers(s)) expect(knowledgeOf(s, p)).toBe('unknown');
  });
});

describe('audit fixes', () => {
  it('no authored story scene moves the random stream, teacher and guardian included', () => {
    const s = morning(); clock(s, 9); const rng = s.rng; talk(s, guardianId(s)!); pick(s, 'Strange'); talk(s, witnessPeerId(s)!); pick(s, 'Yes, tell them'); talk(s, teacherId(s)!); pick(s, 'It is true'); expect(s.rng).toBe(rng);
  });
  it('a P1 or P1B morning save finds the teacher on walking into the school, without any action first', () => {
    const OLD = import.meta.glob('../../core/__tests__/saves/opening/{p1,p1b}_attended_morning.json', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
    expect(Object.keys(OLD).length).toBe(2);
    for (const text of Object.values(OLD)) { const s = deserialize(text); expect(teacherId(s)).toBeUndefined(); at(s, 13, 6); expect(step(s, 'n').kind).toBe('warped'); expect(ids(s, SCHOOL.map)).toContain(teacherId(s)); }
  });
  it('the refusal says which thing is wrong', () => {
    const early = newOpeningRun({ seed: 4242 }, META); seated(early); expect(doAction(early, 'child_lessons').msg).toMatch(/begin after the new year/);
    const s = morning(); met(s); seated(s); clock(s, 12); s.npcs[teacherId(s)!].alive = false; expect(doAction(s, 'child_lessons').msg).toMatch(/no teacher here/);
  });
});

describe('ordinary lives', () => {
  it('can walk in, find it empty, get no prompt at the seat, and keep their own lessons exactly as before', () => {
    for (const startAge of [10, 16]) {
      const s = newRun({ mode: 'custom', seed: 9, race: 'human', startAge, ...(startAge === 16 ? { class: 'wizard' } : {}) }, META); s.location = 'millbrook';
      at(s, 13, 6); expect(step(s, 'n').kind).toBe('warped'); expect(ids(s, SCHOOL.map)).toEqual([]);
      seated(s); spatial(s)!.facing = 'n'; expect(interact(s)).toEqual({ kind: 'none' });
      const lesson = actionMenu(s).find(a => a.id === 'child_lessons'); if (startAge === 10) expect(lesson?.ok).toBe(true); else expect(lesson).toBeUndefined();
      expect(Object.keys(s.flags).filter(k => k.startsWith('morning:'))).toEqual([]);
    }
  });
});
