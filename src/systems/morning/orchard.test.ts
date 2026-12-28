/** P2B-1 "The Orchard Investigation" (docs/P2B1_SPEC.md): the gate, the three sights, the report, saves, and nothing for ordinary lives. */
import { describe, it, expect } from 'vitest';
import { boot } from '../../core/boot';
import { actionMenu, advanceMinutes, all, calendar, choiceViews, choose, closeEvent, deserialize, doAction, get, newRun, serialize, HOUR, type RunState } from '../../core';
import { metaFor } from '../../sim/sim';
import { newOpeningRun, awakeningState } from '../awakening';
import { ensureSpatial, spatial, npcsOnMap, interact, step, planTap, mapById, validateSpatial, reconcile } from '../spatial';
import { isSolid } from '../spatial/maps';
import { knowledgeOf, teacherId } from './index';

boot();
const META = metaFor('all');
type S = RunState;
const ORCHARD = 'millbrook_orchard';
const at = (s: S, x: number, y: number, map = 'millbrook') => { ensureSpatial(s); const t = spatial(s)!; t.map = map; t.x = x; t.y = y; };
const load = (s: S) => deserialize(serialize(s, 0));
const pick = (s: S, part: string) => { const v = choiceViews(s).find(c => c.text.includes(part)); if (!v) throw new Error(`no choice "${part}" in ${s.pending?.id}: ${choiceViews(s).map(c => c.text).join(' | ')}`); choose(s, v.index); if (s.pending?.result) closeEvent(s); };
const talk = (s: S) => { const r = doAction(s, 'spatial_talk', { npc: teacherId(s)! }); expect(r.ok, r.msg).toBe(true); return s.pending?.id; };
const rel = (s: S) => s.relations[teacherId(s)!]?.value ?? 0;
/** the morning, the teacher met, the first lesson taken and the orchard question answered */
function asked(answer = 'Yes, I would like to', seed = 4242) {
  const s = newOpeningRun({ seed }, META); at(s, 7, 18); doAction(s, 'opening_wait_awakening'); doAction(s, 'opening_go_home'); advanceMinutes(s, 3 * HOUR);
  at(s, 4, 6, 'millbrook_school'); talk(s); pick(s, 'Just say hello'); expect(doAction(s, 'child_lessons').ok).toBe(true); pick(s, answer); return s;
}
const equipped = () => { const s = asked(); talk(s); pick(s, 'I am ready'); return s; };
/** stand beside each sight and face it */
const BESIDE = { road_end: [4, 6], old_steps: [9, 8], forked_rock: [6, 11] } as const;
const FACE = { road_end: 'w', old_steps: 'n', forked_rock: 'n' } as const;
type Spot = keyof typeof BESIDE;
const lookAt = (s: S, spot: Spot, finish = true) => {
  const [bx, by] = BESIDE[spot]; at(s, bx, by, ORCHARD); spatial(s)!.facing = FACE[spot]; expect(interact(s)).toEqual({ kind: 'look', spot });
  const r = doAction(s, 'spatial_look', { spot }); expect(r.ok, r.msg).toBe(true); const id = s.pending!.id; if (finish) pick(s, choiceViews(s)[0].text); return id;
};
const choices = (s: S) => choiceViews(s).map(c => c.text);
const CONCLUDE = { landing: 'Boats may have landed', elsewhere: 'led somewhere that is gone', unsure: 'cannot tell yet', more: 'look further' };

describe('the orchard and its gate', () => {
  it('is reached by a gate west of the inn path and left the same way, for no time, at any hour, with nobody there', () => {
    expect(validateSpatial()).toEqual([]);
    for (const hour of [1, 12, 23]) {
      const s = newRun({ mode: 'custom', seed: 9, race: 'human', startAge: 10 }, META); s.location = 'millbrook'; advanceMinutes(s, ((hour - calendar(s).hour + 24) % 24) * HOUR); at(s, 2, 40);
      const clock = JSON.stringify(s.clock); expect(step(s, 'w')).toEqual({ kind: 'warped', map: ORCHARD }); expect(spatial(s)).toMatchObject({ x: 16, y: 6 }); expect(npcsOnMap(s, ORCHARD)).toEqual([]);
      expect(step(s, 'e')).toEqual({ kind: 'warped', map: 'millbrook' }); expect(spatial(s)).toMatchObject({ x: 2, y: 40 }); expect(JSON.stringify(s.clock)).toBe(clock);
    }
    const s = newOpeningRun({ seed: 4242 }, META); at(s, 20, 22); expect(planTap(s, 1, 40)).toBeTruthy();
  });
  it('from every free tile the gate and all three sights can be tapped', () => {
    const s = equipped(); const m = mapById(ORCHARD)!;
    for (let y = 0; y < m.height; y++) for (let x = 0; x < m.width; x++) {
      if (isSolid(m, x, y) || m.byPos.get(y * m.width + x)?.def.type === 'door') continue;
      at(s, x, y, ORCHARD); for (const [tx, ty] of [[17, 6], [3, 6], [9, 7], [6, 10]]) expect(planTap(s, tx, ty), `${tx},${ty} from ${x},${y}`).toBeTruthy();
    }
  });
  it('standing in the orchard at midnight is not being at the ceremony', () => {
    const s = newOpeningRun({ seed: 4242 }, META);
    for (const [x, y] of [[4, 6], [16, 6], [1, 6]]) { const t = load(s); at(t, x, y, ORCHARD); expect(doAction(t, 'opening_wait_awakening').ok).toBe(true); expect(awakeningState(t)!.people.hero!.witnesses).toEqual([]); }
  });
});

describe('the materials', () => {
  it('come from the teacher after yes, as a flag and a description, and only when wanted', () => {
    const s = asked(); const inv = JSON.stringify([s.gold, s.sys.items ?? null]); expect(talk(s)).toBe('m_teach_accepted'); pick(s, 'Not just yet'); expect(s.flags['orchard:materials']).toBeUndefined();
    expect(talk(s)).toBe('m_teach_accepted'); choose(s, choiceViews(s)[0].index); expect(s.pending!.result!.text).toMatch(/cave painting.*forked|two prongs/); closeEvent(s);
    expect(s.flags['orchard:materials']).toBe(true); expect(JSON.stringify([s.gold, s.sys.items ?? null])).toBe(inv); expect(talk(s)).toBe('o_nothing');
  });
  it('declining or thinking about it can be revisited, and then the same materials follow', () => {
    for (const answer of ['No, not me', 'Let me think']) {
      const s = asked(answer); expect(talk(s)).toBe('m_teach_reconsider'); pick(s, 'I want to find out'); expect(talk(s)).toBe('m_teach_accepted'); pick(s, 'I am ready'); expect(s.flags['orchard:materials']).toBe(true);
    }
  });
  it('a hero who never accepted is never sent to report, whatever they have seen', () => {
    const s = asked('No, not me'); for (const k of Object.keys(BESIDE) as Spot[]) lookAt(s, k); expect(talk(s)).toBe('m_teach_reconsider');
    expect(s.flags['orchard:materials']).toBeUndefined();
  });
});

describe('looking', () => {
  const ORDERS: Spot[][] = [['road_end', 'old_steps', 'forked_rock'], ['road_end', 'forked_rock', 'old_steps'], ['old_steps', 'road_end', 'forked_rock'], ['old_steps', 'forked_rock', 'road_end'], ['forked_rock', 'road_end', 'old_steps'], ['forked_rock', 'old_steps', 'road_end']];
  it('works in every order, again and again, on other days, and costs and changes nothing but what was seen', () => {
    for (const order of ORDERS) {
      let s = equipped(); const log = JSON.stringify(s.sys.activity); const before = { rng: s.rng, gold: s.gold, clock: JSON.stringify(s.clock), rel: rel(s), xp: serialize(s, 0).match(/"xp":\d+/g) };
      for (const k of [...order, ...order]) { lookAt(s, k); s = load(s); }
      expect(JSON.stringify(s.sys.activity), 'looking must not write to the Activity Log').toBe(log);
      expect({ rng: s.rng, gold: s.gold, clock: JSON.stringify(s.clock), rel: rel(s), xp: serialize(s, 0).match(/"xp":\d+/g) }).toEqual(before);
      expect(Object.keys(s.flags).filter(k => k.startsWith('orchard:')).sort()).toEqual(['orchard:match', 'orchard:materials', 'orchard:seen:road', 'orchard:seen:rock', 'orchard:seen:steps']);
      advanceMinutes(s, 48 * HOUR); expect(lookAt(s, order[0])).toMatch(/^o_look_/);
    }
  });
  it('the rock is matched with the painting only with the copy in hand, before or after accepting', () => {
    const early = asked('Let me think'); expect(lookAt(early, 'forked_rock')).toBe('o_look_rock'); expect(early.flags['orchard:match']).toBeUndefined();
    talk(early); pick(early, 'I want to find out'); talk(early); pick(early, 'I am ready'); expect(talk(early)).toBe('o_report'); expect(choices(early).join()).not.toContain(CONCLUDE.landing); pick(early, 'Not ready');
    expect(lookAt(early, 'forked_rock')).toBe('o_look_rock_copy'); expect(early.flags['orchard:match']).toBe(true);
  });
  it('a half-finished look survives a reload', () => {
    let s = equipped(); lookAt(s, 'old_steps', false); s = load(s); expect(s.pending!.id).toBe('o_look_steps'); pick(s, 'Crouch'); expect(s.flags['orchard:seen:steps']).toBe(true);
  });
  it('the action refuses from afar, from another map and for a thing that is not there; no menu ever lists it', () => {
    const s = equipped(); at(s, 9, 9, ORCHARD); expect(doAction(s, 'spatial_look', { spot: 'old_steps' }).ok).toBe(false); at(s, 9, 8); expect(doAction(s, 'spatial_look', { spot: 'old_steps' }).ok).toBe(false);
    at(s, 9, 8, ORCHARD); expect(doAction(s, 'spatial_look', { spot: 'nothing' }).ok).toBe(false); expect(actionMenu(s).some(a => a.id === 'spatial_look')).toBe(false);
  });
  it('no scene names what the place was', () => {
    for (const e of all('event').filter(e => e.id.startsWith('o_look'))) expect(JSON.stringify(e), e.id).not.toMatch(/landing|boat|lake|river|harbou?r|dock|jetty/i);
  });
});

describe('the report', () => {
  const withSights = (...spots: Spot[]) => { const s = equipped(); for (const k of spots) lookAt(s, k); expect(talk(s)).toBe(spots.length ? 'o_report' : 'o_nothing'); return s; };
  it('offers only what the sights support', () => {
    const offered = (s: S) => Object.entries(CONCLUDE).filter(([, t]) => choices(s).filter(c => c.includes(t)).length === 1).map(([k]) => k);
    expect(offered(withSights())).toEqual([]);
    expect(offered(withSights('road_end'))).toEqual(['elsewhere', 'unsure', 'more']);
    expect(offered(withSights('old_steps'))).toEqual(['unsure', 'more']);
    expect(offered(withSights('forked_rock'))).toEqual(['unsure', 'more']);
    expect(offered(withSights('road_end', 'old_steps'))).toEqual(['elsewhere', 'unsure', 'more']);
    expect(offered(withSights('old_steps', 'forked_rock'))).toEqual(['landing', 'unsure', 'more']);
    expect(offered(withSights('road_end', 'old_steps', 'forked_rock'))).toEqual(['landing', 'elsewhere', 'unsure', 'more']);
  });
  it('is answered, remembered and changeable, rewarded once, and tells nobody else anything', () => {
    for (const [id, text] of Object.entries(CONCLUDE)) {
      let s = withSights('road_end', 'old_steps', 'forked_rock'); const before = rel(s), gold = s.gold, rng = s.rng;
      choose(s, choiceViews(s).find(c => c.text.includes(text))!.index); s = load(s); expect(s.pending!.result!.text.length).toBeGreaterThan(20); closeEvent(s);
      expect(s.flags['orchard:report']).toBe(id); expect(rel(s)).toBe(before + 1);
      for (const other of Object.values(CONCLUDE)) { expect(talk(s)).toMatch(/^o_again_/); pick(s, other); expect(rel(s)).toBe(before + 1); s = load(s); }
      expect(s.flags['orchard:report']).toBe('more'); expect(talk(s)).toBe('o_again_more'); pick(s, 'Leave it as it is');
      expect([s.gold, s.rng, rel(s)]).toEqual([gold, rng, before + 1]);
      expect(s.flags['morning:told:teacher']).toBeUndefined();
      for (const other of awakeningState(s)!.peers) expect(knowledgeOf(s, other)).toBe(knowledgeOf(asked(), other));
    }
  });
  it('an incomplete report can be completed later, with no penalty', () => {
    const s = withSights('road_end'); pick(s, CONCLUDE.unsure); const before = rel(s); lookAt(s, 'old_steps'); lookAt(s, 'forked_rock');
    expect(talk(s)).toBe('o_again_unsure'); pick(s, CONCLUDE.landing); expect(s.flags['orchard:report']).toBe('landing'); expect(rel(s)).toBe(before);
  });
  it('the awakening can still be told, or not, from every orchard conversation', () => {
    const s = withSights('road_end'); expect(choices(s)).toContain('Tell them that you awakened'); pick(s, 'Tell them'); expect(s.flags['morning:told:teacher']).toBe('told');
    expect(talk(s)).toBe('o_report'); expect(choices(s)).not.toContain('Tell them that you awakened');
  });
});

describe('the lesson afterwards', () => {
  const reported = () => { const s = equipped(); lookAt(s, 'road_end'); talk(s); pick(s, CONCLUDE.unsure); advanceMinutes(s, 24 * HOUR); at(s, 4, 6, 'millbrook_school'); return s; };
  it('ends with one quiet word, once, surviving a reload', () => {
    let s = reported(); expect(doAction(s, 'child_lessons').ok).toBe(true); expect(s.pending?.id).toBe('o_lesson_ack'); s = load(s); pick(s, 'Thank you');
    advanceMinutes(s, 24 * HOUR); at(s, 4, 6, 'millbrook_school'); expect(doAction(s, 'child_lessons').ok).toBe(true); expect(s.pending?.id).toBe('o_ask_class_unsure');   // P2B-2 asks about the class instead (mention.test.ts)
  });
  it('says nothing without a report, and today’s lesson rule is unchanged', () => {
    const s = equipped(); lookAt(s, 'road_end'); advanceMinutes(s, 24 * HOUR); at(s, 4, 6, 'millbrook_school'); expect(doAction(s, 'child_lessons').ok).toBe(true); expect(s.pending).toBeFalsy();
    expect(doAction(s, 'child_lessons').ok).toBe(false);
  });
});

describe('a zero wallet, and saves', () => {
  it('nothing needs money', () => {
    const s = equipped(); s.gold = 0; for (const k of Object.keys(BESIDE) as Spot[]) lookAt(s, k); talk(s); pick(s, CONCLUDE.landing); expect(s.gold).toBe(0);
  });
  it('a save inside the orchard reloads to the same place and state', () => {
    const s = equipped(); lookAt(s, 'road_end'); at(s, 8, 9, ORCHARD); const t = load(s); expect(serialize(t, 0)).toBe(serialize(s, 0)); reconcile(t); expect(spatial(t)).toEqual(spatial(s));
  });
  const RAW = import.meta.glob('../../core/__tests__/saves/opening/p2a2_*.json', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
  const save = (name: string) => deserialize(Object.entries(RAW).find(([f]) => f.endsWith(`p2a2_${name}.json`))![1]);
  it('all seven P2A-2 saves load unchanged', () => {
    expect(Object.keys(RAW).length).toBe(7);
    for (const [f, text] of Object.entries(RAW)) { const s = deserialize(text); const was = JSON.parse(text).run; expect(JSON.parse(serialize(s, 0)).run.flags, f).toEqual(was.flags); expect(s.rng, f).toBe(was.rng); }
  });
  it('each P2A-2 save carries on into the investigation', () => {
    const finish = (s: S) => { talk(s); pick(s, 'I am ready'); expect(s.flags['orchard:materials']).toBe(true); lookAt(s, 'road_end'); expect(talk(s)).toBe('o_report'); };
    finish(save('accepted'));
    const a = save('accepted_scene_pending'); expect(a.pending!.id).toBe('m_teach_accepted'); pick(a, 'I am ready'); expect(a.flags['orchard:materials']).toBe(true);
    const r = save('accepted_result_open'); expect(r.pending!.result).toBeTruthy(); closeEvent(r); finish(r);
    const d = save('reconsider_scene_pending'); pick(d, 'I want to find out'); finish(d);
    for (const n of ['declined', 'later']) { const s = save(n); expect(talk(s)).toBe('m_teach_reconsider'); pick(s, 'I want to find out'); finish(s); }
    const q = save('orchard_pending'); pick(q, 'Yes'); finish(q);
  });
});

describe('audit fixes', () => {
  it('a successor who inherits the flags holds no copy and sees no scene', () => {
    const s = equipped(); delete s.sys.awakening; at(s, 6, 11, ORCHARD); spatial(s)!.facing = 'n'; expect(interact(s).kind).toBe('sign');
  });
  it('the look action is never listed, even in a state where the menu shows blocked actions', () => {
    const s = equipped(); lookAt(s, 'road_end', false); expect(actionMenu(s).some(a => a.id === 'spatial_look')).toBe(false);
  });
});

describe('authored outcomes', () => {
  const story = () => all('event').filter(e => e.decks.includes('opening:story'));
  it('every authored choice has exactly one outcome and no check', () => {
    expect(story().length).toBeGreaterThan(30);
    for (const e of story()) for (const c of e.choices) { expect(c.check, e.id).toBeUndefined(); expect(Array.isArray(c.outcomes) && c.outcomes.length, `${e.id}: ${c.text}`).toBe(1); }
  });
  it('no eligible outcome is refused too, and leaves the scene open', () => {
    const s = equipped(); lookAt(s, 'road_end', false); const c = get('event', 'o_look_road').choices[0] as { outcomes: unknown[] };
    const kept = c.outcomes.splice(0);
    try { expect(() => choose(s, 0)).toThrow(/exactly one eligible outcome/); expect(s.pending!.result).toBeUndefined(); } finally { c.outcomes.push(...kept); }
  });
  it('a second eligible outcome is refused loudly, not dropped', () => {
    const s = equipped(); lookAt(s, 'road_end', false); const c = get('event', 'o_look_road').choices[0] as { outcomes: unknown[] };
    c.outcomes.push({ text: 'another', effects: [] });
    try { expect(() => choose(s, 0)).toThrow(/exactly one eligible outcome/); } finally { c.outcomes.pop(); }
  });
});

describe('ordinary lives', () => {
  it('can walk about and read the three things like signs; nothing is saved, offered or drawn', () => {
    for (const startAge of [10, 16]) {
      const s = newRun({ mode: 'custom', seed: 9, race: 'human', startAge, ...(startAge === 16 ? { class: 'wizard' } : {}) }, META); s.location = 'millbrook';
      at(s, 8, 9, ORCHARD); const rest = () => JSON.stringify({ ...s, sys: { ...s.sys, spatial: undefined } }); const snapshot = rest();
      for (const spot of Object.keys(BESIDE) as Spot[]) {
        const [bx, by] = BESIDE[spot]; at(s, bx, by, ORCHARD); spatial(s)!.facing = FACE[spot]; expect(interact(s).kind).toBe('sign'); expect(doAction(s, 'spatial_look', { spot }).ok).toBe(false);
      }
      expect(rest()).toBe(snapshot); expect(actionMenu(s).some(a => a.id === 'spatial_look')).toBe(false);
    }
  });
});
