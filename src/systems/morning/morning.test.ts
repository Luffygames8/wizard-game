/** P2A-1 "The morning after" (docs/P2A1_SPEC.md): public and private paths with the same character, knowledge, permissions, no duplicates, saves and compatibility. */
import { describe, it, expect } from 'vitest';
import { boot } from '../../core/boot';
import { REG } from '../../core/registry';
import { actionMenu, advanceMinutes, calendar, choiceViews, choose, closeEvent, deserialize, doAction, find, HOUR, newRun, serialize, get, type RunState } from '../../core';
import { metaFor } from '../../sim/sim';
import { newOpeningRun, awakeningState } from '../awakening';
import { ensureSpatial, spatial, npcsOnMap } from '../spatial';
import { knowledgeOf, sceneFor, teacherId, guardianId, witnessPeerId } from './index';

boot();
const META = metaFor('all');
type S = RunState;
const at = (s: S, x: number, y: number) => { ensureSpatial(s); const t = spatial(s)!; t.map = 'millbrook'; t.x = x; t.y = y; };
const finish = (s: S) => { if (s.pending?.result) closeEvent(s); };
/** pick the scene's choice whose text contains `part` */
const pick = (s: S, part: string) => { const v = choiceViews(s).find(c => c.text.includes(part)); if (!v) throw new Error(`no choice "${part}" in ${s.pending?.id}: ${choiceViews(s).map(c => c.text).join(' | ')}`); choose(s, v.index); finish(s); };
const talk = (s: S, id: string) => { const r = doAction(s, 'spatial_talk', { npc: id }); expect(r.ok, r.msg).toBe(true); return s.pending?.id; };
/** the opening, attended (on the square) or missed (far south), then home and asleep until six */
function morning(attend: boolean, seed = 4242) {
  const s = newOpeningRun({ seed }, META); at(s, attend ? 19 : 15, attend ? 8 : 16);
  expect(doAction(s, 'opening_wait_awakening').ok).toBe(true); const r = doAction(s, 'opening_go_home'); expect(r.ok, r.msg).toBe(true);
  expect(calendar(s).hour).toBe(6); return s;
}
const flags = (s: S) => Object.fromEntries(Object.entries(s.flags).filter(([k]) => k.startsWith('morning:')));
const relOf = (s: S, id: string) => s.relations[id]?.value ?? 0;
const lessons = (s: S) => (s.sys.childhood as { lessons: number }).lessons;
const lesson = (s: S) => { const r = doAction(s, 'child_lessons'); expect(r.ok, r.msg).toBe(true); };
const load = (s: S) => deserialize(serialize(s, 0));

describe('morning: getting there and who is present', () => {
  it('after midnight, going home is free, moves nobody, and leaves you at six with the three people outdoors', () => {
    const s = newOpeningRun({ seed: 4242 }, META); at(s, 19, 8); doAction(s, 'opening_wait_awakening'); const gold = s.gold; expect(npcsOnMap(s, 'millbrook').some(n => n.id === teacherId(s))).toBe(false);
    const pos = JSON.stringify(spatial(s)); doAction(s, 'opening_go_home'); expect(JSON.stringify(spatial(s))).toBe(pos); expect(s.gold).toBe(gold); expect(s.pending).toBeFalsy();
    const ids = npcsOnMap(s, 'millbrook').map(n => n.id); for (const id of [guardianId(s)!, witnessPeerId(s)!, teacherId(s)!]) expect(ids).toContain(id);
    expect(s.npcs[teacherId(s)!].bornTurn!).toBeLessThan(0);
  });
  it('ordinary lives: the new actions are hidden, no flags, no teacher; the teacher draws nothing from the main stream', () => {
    const p = newRun({ mode: 'custom', seed: 9, race: 'human', startAge: 10 }, META); expect(actionMenu(p).filter(a => a.id === 'opening_go_home' || a.id === 'opening_wait_awakening')).toEqual([]);
    advanceMinutes(p, 8 * 90 * 24 * HOUR); expect(Object.keys(p.flags).filter(k => k.startsWith('morning:'))).toEqual([]);
    const a = newOpeningRun({ seed: 4242 }, META), b = newOpeningRun({ seed: 4242 }, META); at(a, 19, 8); at(b, 19, 8); doAction(a, 'opening_wait_awakening');
    const hook = REG.seasonHooks.findIndex(h => h.id === 'morning'); const [h] = REG.seasonHooks.splice(hook, 1); const post = REG.postAction.findIndex(x => x.id === 'morning'); const [pa] = REG.postAction.splice(post, 1);
    try { doAction(b, 'opening_wait_awakening'); } finally { REG.seasonHooks.push(h); REG.seasonHooks.sort((x, y) => x.order - y.order); REG.postAction.push(pa); }
    expect(a.rng).toBe(b.rng); expect(teacherId(b)).toBeUndefined(); expect(teacherId(a)).toBeTruthy();
  });
});

describe('knowledge is only what was seen, told or relayed', () => {
  it('attended: guardian and peer witnessed; the teacher knows nothing', () => {
    const s = morning(true); expect(knowledgeOf(s, guardianId(s)!)).toBe('witnessed'); expect(knowledgeOf(s, witnessPeerId(s)!)).toBe('witnessed'); expect(knowledgeOf(s, teacherId(s)!)).toBe('unknown');
  });
  it('missed: nobody knows, there is no witness peer, and the teacher and guardian scenes assume nothing', () => {
    const s = morning(false); expect(witnessPeerId(s)).toBeUndefined(); expect(knowledgeOf(s, guardianId(s)!)).toBe('unknown'); expect(knowledgeOf(s, teacherId(s)!)).toBe('unknown');
    expect(sceneFor(s, teacherId(s)!)).toBe('m_teach_first'); expect(sceneFor(s, guardianId(s)!)).toBe('m_guard_unknown');
    const ids = npcsOnMap(s, 'millbrook').map(n => n.id); expect(awakeningState(s)!.peers.some(p => ids.includes(p))).toBe(false);
  });
  it('no scene states a talent tier', () => {
    const tiers = /ordinary|promising|gifted|exceptional|prodigy|genius|once in an age|legendary|mythical|\btier\b/i;
    for (const id of ['m_peer_ask', 'm_peer_allowed', 'm_peer_confidential', 'm_peer_ask_told', 'm_peer_self', 'm_guard_saw', 'm_guard_unknown', 'm_guard_again', 'm_guard_known', 'm_teach_first', 'm_teach_first_relayed', 'm_teach_relayed_later', 'm_teach_wait', 'm_orchard', 'm_teach_reconsider', 'm_teach_accepted']) expect(JSON.stringify(get('event', id)), id).not.toMatch(tiers);
    expect(find('event', 'm_orchard')!.decks).toEqual(['opening:story']);
  });
});

describe('public path (same character)', () => {
  it('permission given: relayed to the teacher, who says so; lesson, orchard question, a remembered answer, reload at every decision', () => {
    let s = morning(true); const peer = witnessPeerId(s)!, teacher = teacherId(s)!; const gold = s.gold;
    expect(talk(s, peer)).toBe('m_peer_ask'); pick(s, 'Yes, tell them'); s = load(s);
    expect(knowledgeOf(s, teacher)).toBe('relayed'); expect(talk(s, peer)).toBe('m_peer_allowed'); pick(s, 'Thank you');
    const rel = relOf(s, peer); talk(s, peer); pick(s, 'Thank you'); expect(relOf(s, peer)).toBe(rel);   // no second reward
    expect(talk(s, teacher)).toBe('m_teach_first_relayed'); pick(s, 'It is true'); s = load(s);
    const t1 = relOf(s, teacher); expect(t1).toBeGreaterThan(0); expect(talk(s, teacher)).toBe('m_teach_wait'); pick(s, 'I will be there'); expect(relOf(s, teacher)).toBe(t1);
    const n = lessons(s); lesson(s); expect(s.pending?.id).toBe('m_orchard'); expect(lessons(s)).toBe(n + 1); s = load(s); expect(s.pending?.id).toBe('m_orchard'); pick(s, 'Yes, I would like to'); s = load(s);
    expect(flags(s)['morning:orchard']).toBe('accepted'); expect(talk(s, teacher)).toBe('m_teach_accepted'); pick(s, 'I am ready');
    expect(doAction(s, 'child_lessons').ok).toBe(false); expect(s.gold).toBe(gold); expect(s.pending).toBeFalsy();
    advanceMinutes(s, 24 * HOUR); lesson(s); expect(s.pending).toBeFalsy();   // the next day's lesson asks nothing again
  });
});

describe('private path, confidentiality and later disclosure', () => {
  it('confidentiality after a witness: the teacher does not know, is never told by the peer, and can be told later by the hero; it cannot be unsaid', () => {
    let s = morning(true); const peer = witnessPeerId(s)!, teacher = teacherId(s)!;
    talk(s, peer); pick(s, 'No. Keep it'); s = load(s); expect(knowledgeOf(s, teacher)).toBe('unknown'); expect(talk(s, peer)).toBe('m_peer_confidential'); pick(s, 'Good');
    expect(talk(s, teacher)).toBe('m_teach_first'); pick(s, 'Just say hello'); expect(knowledgeOf(s, teacher)).toBe('unknown');
    expect(talk(s, teacher)).toBe('m_teach_wait'); pick(s, 'Tell them that you awakened'); s = load(s); expect(knowledgeOf(s, teacher)).toBe('told');
    talk(s, teacher); expect(choiceViews(s).some(c => c.text.startsWith('Tell them'))).toBe(false); pick(s, 'I will be there'); expect(knowledgeOf(s, teacher)).toBe('told');
  });
  it('missed: the hero may stay private through the lesson, or disclose later; same character, identical talents as the attended run', () => {
    let s = morning(false); const a = morning(true); expect(s.hero.char!.talent).toEqual(a.hero.char!.talent);
    const teacher = teacherId(s)!, g = guardianId(s)!;
    talk(s, g); pick(s, 'Quiet. Nothing'); s = load(s); expect(knowledgeOf(s, g)).toBe('unknown');
    talk(s, teacher); pick(s, 'Just say hello'); lesson(s); pick(s, 'No, not me'); s = load(s); expect(knowledgeOf(s, teacher)).toBe('unknown');
    expect(talk(s, teacher)).toBe('m_teach_reconsider'); pick(s, 'Tell them that you awakened'); expect(knowledgeOf(s, teacher)).toBe('told');
    expect(talk(s, g)).toBe('m_guard_again'); pick(s, 'Actually'); expect(knowledgeOf(s, g)).toBe('told'); expect(talk(s, g)).toBe('m_guard_known');
  });
  it('declining and later accepting the orchard; thinking about it can also be revisited', () => {
    for (const first of ['No, not me', 'Let me think']) {
      let s = morning(true); const t = teacherId(s)!; talk(s, t); pick(s, 'Just say hello'); lesson(s); pick(s, first); s = load(s);
      expect(talk(s, t)).toBe('m_teach_reconsider'); pick(s, 'I want to find out'); expect(s.flags['morning:orchard']).toBe('accepted'); expect(talk(s, t)).toBe('m_teach_accepted');
    }
  });
  it('permission given after meeting the teacher still produces the acknowledgment once', () => {
    const s = morning(true); const t = teacherId(s)!, p = witnessPeerId(s)!; talk(s, t); pick(s, 'Just say hello'); talk(s, p); pick(s, 'Yes, tell them');
    expect(talk(s, t)).toBe('m_teach_relayed_later'); pick(s, 'It is true'); expect(talk(s, t)).toBe('m_teach_wait'); pick(s, 'I will be there');
  });
});

describe('unavailable witness and empty wallet', () => {
  it('a dead or departed witness is never asked or quoted; the next living witness takes their place, and with none the introduction is neutral', () => {
    const s = morning(true); const first = witnessPeerId(s)!; s.npcs[first].alive = false; const next = witnessPeerId(s)!; expect(next).not.toBe(first); expect(sceneFor(s, first)).toBeUndefined();
    for (const id of awakeningState(s)!.peers) s.npcs[id].location = 'aldermere'; expect(witnessPeerId(s)).toBeUndefined(); expect(sceneFor(s, teacherId(s)!)).toBe('m_teach_first');
    expect(npcsOnMap(s, 'millbrook').some(n => awakeningState(s)!.peers.includes(n.id))).toBe(false);
  });
  it('an empty wallet can do everything', () => {
    const s = morning(true); s.gold = 0; const t = teacherId(s)!; talk(s, witnessPeerId(s)!); pick(s, 'No. Keep it'); talk(s, t); pick(s, 'Just say hello'); lesson(s); pick(s, 'Yes'); expect(s.gold).toBe(0);
  });
  it('the hero standing on someone’s spot: they step aside', () => {
    const s = morning(true); at(s, 19, 8); expect(npcsOnMap(s, 'millbrook').some(n => n.x === 19 && n.y === 8)).toBe(false);
  });
});

describe('compatibility: earlier opening saves continue', () => {
  const RAW = import.meta.glob('../../core/__tests__/saves/opening/*.json', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
  const files = Object.keys(RAW).sort();
  it('all eight captured P1 and P1B saves are present', () => { expect(files.length).toBe(8); });
  for (const f of files) {
    it(`${f.split('/').pop()}: loads unchanged, then reaches the morning and talks to the teacher`, () => {
      const s = deserialize(RAW[f]); expect(serialize(s, 0)).toBeTruthy(); expect(JSON.parse(serialize(s, 0)).run.flags).toEqual(JSON.parse(RAW[f]).run.flags);
      if (!awakeningState(s)!.people.hero) { const r = doAction(s, 'opening_wait_awakening'); expect(r.ok, r.msg).toBe(true); }   // P1 saves had no permission flag: the central rule grants it
      if (calendar(s).hour < 6 || calendar(s).hour >= 20) { const r = doAction(s, 'opening_go_home'); expect(r.ok, r.msg).toBe(true); }
      else doAction(s, 'spatial_wait', { hours: 1 });
      expect(teacherId(s)).toBeTruthy(); expect(talk(s, teacherId(s)!)).toBe('m_teach_first');
    });
  }
});

describe('audit fixes: nobody claims what they were not told', () => {
  it('a classmate asked after the hero told the teacher asks, is told by the hero, and never states it on their own', () => {
    const s = morning(true); const p = witnessPeerId(s)!, t = teacherId(s)!; talk(s, t); pick(s, 'Tell them that you awakened');
    expect(talk(s, p)).toBe('m_peer_ask_told'); expect(JSON.stringify(get('event', 'm_peer_ask_told').text)).not.toMatch(/you told/i);
    pick(s, 'I told them myself'); expect(knowledgeOf(s, t)).toBe('told'); expect(talk(s, p)).toBe('m_peer_self');
  });
  it('an answer belongs to the classmate who was asked: a replacement witness asks afresh and claims no promise', () => {
    for (const answer of ['No. Keep it', 'Yes, tell them']) {
      const s = morning(true); const a = witnessPeerId(s)!; talk(s, a); pick(s, answer); s.npcs[a].alive = false; const b = witnessPeerId(s)!; expect(b).not.toBe(a);
      if (answer === 'No. Keep it') { expect(talk(s, b)).toBe('m_peer_ask'); pick(s, 'Let me think'); expect(s.flags['morning:permission']).toBeUndefined(); }
      else expect(sceneFor(s, b)).toBeUndefined();   // the teacher already has it, with leave
    }
  });
  it('the teacher offers a lesson again the next day, and no random childhood event ever interrupts', () => {
    const s = morning(true); const t = teacherId(s)!; talk(s, t); pick(s, 'Just say hello'); lesson(s); pick(s, 'Yes'); 
    for (let d = 0; d < 40; d++) { advanceMinutes(s, 24 * HOUR); lesson(s); expect(s.pending, `day ${d}`).toBeFalsy(); }
  });
  it('the three people are outdoors only from six to twenty', () => {
    const s = morning(true); const t = teacherId(s)!; const present = () => npcsOnMap(s, 'millbrook').some(n => n.id === t);
    expect(present()).toBe(true); advanceMinutes(s, 14 * HOUR - 1); expect(calendar(s).hour).toBe(19); expect(present()).toBe(true); advanceMinutes(s, 1); expect(present()).toBe(false); advanceMinutes(s, 9 * HOUR + 59); expect(calendar(s).hour).toBe(5); expect(present()).toBe(false); advanceMinutes(s, 1); expect(present()).toBe(true);
  });
});
