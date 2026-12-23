/** P2B-2 (docs/P2B2_SPEC.md): leave to mention the orchard finding in class, who hears it, and earlier saves. */
import { describe, it, expect } from 'vitest';
import { boot } from '../../core/boot';
import { advanceMinutes, calendar, choiceViews, choose, closeEvent, deserialize, doAction, get, serialize, startEvent, HOUR, type RunState } from '../../core';
import { metaFor } from '../../sim/sim';
import { newOpeningRun, awakeningState } from '../awakening';
import { ensureSpatial, spatial } from '../spatial';
import { guardianId, sceneFor, teacherId, witnessPeerId } from './index';

boot();
type S = RunState;
const at = (s: S, x: number, y: number, map = 'millbrook') => { ensureSpatial(s); const t = spatial(s)!; t.map = map; t.x = x; t.y = y; };
const load = (s: S) => deserialize(serialize(s, 0));
const pick = (s: S, part: string) => { const v = choiceViews(s).find(c => c.text.includes(part)); if (!v) throw new Error(`no choice "${part}" in ${s.pending?.id}`); choose(s, v.index); if (s.pending?.result) closeEvent(s); };
const talk = (s: S, id = teacherId(s)!) => { const r = doAction(s, 'spatial_talk', { npc: id }); expect(r.ok, r.msg).toBe(true); return s.pending?.id; };
const RAW = import.meta.glob('../../core/__tests__/saves/opening/p2b1_*.json', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const save = (name: string) => deserialize(Object.entries(RAW).find(([f]) => f.endsWith(`p2b1_${name}.json`))![1]);
/** the next day, the lesson taken from the seat at the given hour; returns the scene that follows it */
function lesson(s: S, hour = 8) {
  advanceMinutes(s, 24 * HOUR); advanceMinutes(s, ((hour - calendar(s).hour + 24) % 24) * HOUR);
  at(s, 4, 6, 'millbrook_school'); const r = doAction(s, 'child_lessons'); expect(r.ok, r.msg).toBe(true); return s.pending?.id;
}
const asked = () => { const s = save('acked'); expect(lesson(s)).toBe('o_ask_class_elsewhere'); return s; };
const peers = (s: S) => awakeningState(s)!.peers;

describe('asking', () => {
  it('comes after the private word, on a later lesson, and “another time” asks again', () => {
    const s = save('ack_pending'); pick(s, 'Thank you'); expect(lesson(s)).toBe('o_ask_class_elsewhere'); pick(s, 'another time'); expect(s.flags['orchard:class']).toBeUndefined(); expect(lesson(s)).toBe('o_ask_class_elsewhere');
  });
  it('no is final: nothing is asked or said again and nobody hears', () => {
    const s = asked(); pick(s, 'between us'); for (let i = 0; i < 3; i++) expect(lesson(s)).toBeUndefined(); expect(s.flags['orchard:heard']).toBeUndefined();
  });
  it('is not asked while the report is “look further”', () => {
    const s = save('acked_more'); expect(lesson(s)).toBeUndefined(); expect(s.flags['orchard:class']).toBeUndefined();
  });
});

describe('the mention', () => {
  it('says the approved conclusion, named or not, once, to the classmates in the room, at no cost', () => {
    for (const [choice, how] of [['say it was me', 'named'], ['leave my name out', 'unnamed']]) {
      let s = asked(); pick(s, choice); const before = { gold: s.gold, rel: JSON.stringify(s.relations) };
      expect(lesson(s)).toBe(`o_class_${how}_elsewhere`); expect(get('event', s.pending!.id).text).toMatch(/before today.s lesson began.*somewhere that is gone/i); s = load(s); pick(s, 'Listen');
      expect(String(s.flags['orchard:heard']).split(',')).toEqual(peers(s).slice(0, 4)); expect({ gold: s.gold, rel: JSON.stringify(s.relations) }).toEqual(before);
      expect(lesson(s)).toBeUndefined(); expect(s.flags['morning:told:teacher']).toBeUndefined(); expect(sceneFor(s, guardianId(s)!)).not.toMatch(/^o_/);
    }
  });
  it('needs classmates in the room when the lesson begins: 08:00 to 13:59, however late it ends', () => {
    for (const [h, m, told] of [[7, 59, false], [8, 0, true], [13, 59, true], [14, 0, false], [16, 0, false]] as const) {
      const s = asked(); pick(s, 'say it was me'); advanceMinutes(s, 24 * HOUR); advanceMinutes(s, (h * HOUR + m - (calendar(s).hour * HOUR + (s.clock.minute % HOUR)) + 24 * HOUR) % (24 * HOUR));
      expect([calendar(s).hour, s.clock.minute % HOUR]).toEqual([h, m]); at(s, 4, 6, 'millbrook_school'); expect(doAction(s, 'child_lessons').ok).toBe(true);
      expect(s.pending?.id, `${h}:${m}`).toBe(told ? 'o_class_named_elsewhere' : undefined); expect(!!s.flags['orchard:heard'], `${h}:${m}`).toBe(told); expect(doAction(s, 'child_lessons').ok).toBe(false);
    }
  });
  it('a classmate brings it up once, after the question about the awakening, and only if they heard', () => {
    let s = asked(); pick(s, 'leave my name out'); lesson(s); pick(s, 'Listen');
    const w = witnessPeerId(s)!; const other = peers(s).find(id => id !== w)!;
    expect(sceneFor(s, w)).toMatch(/^m_peer_ask/); talk(s, w); pick(s, choiceViews(s)[0].text); expect(sceneFor(s, w)).toBe('o_mate_unnamed');
    expect(talk(s, other)).toBe('o_mate_unnamed'); s = load(s); pick(s, 'Say nothing'); expect(sceneFor(s, other)).toMatch(/^m_mate_/);
    s.flags['orchard:heard'] = w; delete s.flags[`orchard:chat:${other}`]; expect(sceneFor(s, other)).toMatch(/^m_mate_/);
  });
  it('a successor who inherits the flags is asked nothing and hears nothing', () => {
    const s = asked(); pick(s, 'say it was me'); lesson(s); pick(s, 'Listen'); const who = peers(s)[0]; delete s.sys.awakening; expect(sceneFor(s, who)).toBeUndefined();
    const t = save('acked'); delete t.sys.awakening; expect(lesson(t)).toBeUndefined(); expect(t.flags['orchard:class']).toBeUndefined();
  });
  it('answering the question, hearing the mention and a classmate’s word draw nothing and cost no time, XP or log line', () => {
    const s = asked(); const state = () => JSON.stringify([s.rng, s.clock, s.gold, s.relations, s.sys.activity, serialize(s, 0).match(/"xp":\d+/g)]);
    const still = (part: string) => { const was = state(); pick(s, part); expect(state()).toBe(was); };
    still('say it was me'); lesson(s); still('Listen'); const id = peers(s).find(p => p !== witnessPeerId(s))!; talk(s, id); still('Nod');
  });
});

describe('leave is for one conclusion', () => {
  const allowed = () => { const s = asked(); pick(s, 'say it was me'); return s; };
  it('talking while it waits offers to confirm, withdraw or rethink, surviving a reload', () => {
    let s = allowed(); expect(talk(s)).toBe('o_leave_elsewhere'); s = load(s); expect(choiceViews(s).length).toBeLessThanOrEqual(4); pick(s, 'go ahead'); expect(s.flags['orchard:class']).toBe('named'); expect(lesson(s)).toBe('o_class_named_elsewhere');
    const w = allowed(); talk(w); pick(w, 'do not mention'); for (let i = 0; i < 3; i++) expect(lesson(w)).toBeUndefined(); expect(w.flags['orchard:heard']).toBeUndefined();
    const r = allowed(); talk(r); pick(r, 'think about my answer'); expect(r.flags['orchard:class']).toBeFalsy(); expect(talk(r)).toBe('o_again_elsewhere'); pick(r, 'Leave it'); expect(lesson(r)).toBe('o_ask_class_elsewhere');
  });
  it('a change of conclusion cancels it at once, and changing back does not restore it', () => {
    let s = allowed(); talk(s); pick(s, 'think about'); talk(s); pick(s, 'cannot tell yet'); talk(s); pick(s, 'led somewhere'); expect(s.flags['orchard:class']).toBeFalsy();
    const t = allowed(); t.flags['orchard:class:for'] = 'unsure'; s = load(t); expect(lesson(s)).toBe('o_ask_class_elsewhere'); expect(s.flags['orchard:heard']).toBeUndefined();
  });
  it('a new conclusion chosen while leave is live cancels it; “look further” leaves nothing to say until a new one', () => {
    for (const [choice, next] of [['cannot tell yet', 'o_ask_class_unsure'], ['look further', undefined]] as const) {
      const s = allowed(); startEvent(s, 'o_again_elsewhere', teacherId(s)!); expect(s.flags['orchard:class']).toBe('named'); pick(s, choice);
      expect([s.flags['orchard:class'], s.flags['orchard:class:for']]).toEqual([undefined, undefined]); expect(lesson(s)).toBe(next);
      if (!next) { expect(s.flags['orchard:heard']).toBeUndefined(); talk(s); pick(s, 'led somewhere'); expect(lesson(s)).toBe('o_ask_class_elsewhere'); }
    }
  });
  it('what was said stays said', () => {
    const s = allowed(); lesson(s); pick(s, 'Listen'); const heard = s.flags['orchard:heard'];
    expect(talk(s)).toBe('o_again_elsewhere'); pick(s, 'cannot tell yet'); expect([s.flags['orchard:class'], s.flags['orchard:class:for'], s.flags['orchard:heard']]).toEqual(['named', 'elsewhere', heard]);
    expect(lesson(s)).toBeUndefined(); expect(sceneFor(s, peers(s).find(p => p !== witnessPeerId(s))!)).toBe('o_mate_named');
  });
});

describe('P2B-2 saves', () => {
  const OLD = import.meta.glob('../../core/__tests__/saves/opening/p2b2_*.json', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
  const old = (name: string) => deserialize(Object.entries(OLD).find(([f]) => f.endsWith(`p2b2_${name}.json`))![1]);
  it('all six load unchanged', () => {
    expect(Object.keys(OLD).length).toBe(6);
    for (const [f, text] of Object.entries(OLD)) { const s = deserialize(text); const was = JSON.parse(text).run; expect(JSON.parse(serialize(s, 0)).run.flags, f).toEqual(was.flags); expect(s.pending?.id, f).toBe(was.pending?.id); }
  });
  it('a question left open is answered for the conclusion held then', () => {
    const s = old('ask_pending'); expect(s.pending!.id).toBe('o_ask_class'); pick(s, 'say it was me'); expect(s.flags['orchard:class:for']).toBe('elsewhere'); expect(lesson(s)).toBe('o_class_named_elsewhere');
  });
  it('leave given without a named conclusion is asked for again', () => {
    for (const n of ['allowed_named', 'allowed_unnamed']) { const s = old(n); expect(lesson(s), n).toBe('o_ask_class_elsewhere'); expect(s.flags['orchard:heard']).toBeUndefined(); }
    const t = old('allowed_named'); expect(talk(t)).toBe('o_again_elsewhere');
  });
  it('a refusal, an open mention and a finished one are kept', () => {
    const n = old('refused'); expect(lesson(n)).toBeUndefined(); expect(n.flags['orchard:class']).toBe('no');
    const m = old('mention_pending'); const heard = m.flags['orchard:heard']; pick(m, 'Listen'); expect([m.flags['orchard:class'], m.flags['orchard:heard']]).toEqual(['named', heard]);
    const h = old('heard'); expect(lesson(h)).toBeUndefined(); expect(h.flags['orchard:class']).toBe('named');
  });
});

describe('ordinary saves', () => {
  it('all six P2B-1 saves load with flags and random stream unchanged', () => {
    expect(Object.keys(RAW).length).toBe(6);
    for (const [f, text] of Object.entries(RAW)) { const s = deserialize(text); const was = JSON.parse(text).run; expect(JSON.parse(serialize(s, 0)).run.flags, f).toEqual(was.flags); expect(s.rng, f).toBe(was.rng); expect(s.pending?.id, f).toBe(was.pending?.id); }
  });
  it('their open scenes still finish', () => {
    const a = save('again_scene_pending'); pick(a, 'Leave it'); const l = save('look_pending'); pick(l, 'Compare'); const r = save('reported_unsure'); expect(lesson(r)).toBe('o_lesson_ack');
  });
});
