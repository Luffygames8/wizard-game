import { it, expect, beforeEach, describe } from 'vitest';
import { actionView, doAction, endRun, newMeta, recordRun, setMeter, rankOf, character, setNpcAge, serialize, deserialize, type RunState } from '../../core';
import { world, mk, expert, setRel } from '../social/helpers.test-util';
import { soc } from '../social/state';
import { takeApprentice } from '../social/lineage';
import { install } from './index';
import { succeed, successors, GOLD_SHARE } from './index';
import { SAVE_VERSION } from '../../core/save';

beforeEach(() => { world(); install(); });

function founder(): RunState {
  const s = mk(); expert(s, 'martial', 7); s.gold = 100000; setMeter(s, 'influence', 1000);
  expect(doAction(s, 'social_found', { kind: 'dojo' }).ok).toBe(true);
  return s;
}
function grownApprentice(s: RunState) {
  const n = takeApprentice(s)!;
  n.young = false; setNpcAge(s, n, 24); n.skills.martial = 4; n.traits = [];
  return n;
}

describe('secured victory (Phase 11)', () => {
  it('a win opens the end-or-continue choice; nothing else can be done until it is made', () => {
    const s = mk();
    endRun(s, 'win', 'archmage');
    expect(s.status).toBe('active');
    expect(actionView(s, 'rest').ok).toBe(false);
    expect(actionView(s, 'victory_continue').ok).toBe(true);
    expect(doAction(s, 'victory_continue').ok).toBe(true);
    expect(s.victoryChoice).toBeUndefined();
    expect(actionView(s, 'victory_end').why).toBe('hidden');
    expect(actionView(s, 'rest').ok).toBe(true);
  });
  it('continuing past a win and then dying keeps the win and awards Legacy once', () => {
    const meta = newMeta(); const s = mk(); s.clock.turn = 20;
    endRun(s, 'win', 'archmage'); doAction(s, 'victory_continue');
    expect(recordRun(meta, s)).toBe(0);              // nothing is credited while the life goes on
    s.clock.turn = 60;
    endRun(s, 'loss', 'old age');
    expect(s.status).toBe('ended');
    expect(s.result).toMatchObject({ kind: 'win', path: 'archmage', cause: 'old age' });
    const got = recordRun(meta, s);
    expect(got).toBe(s.result!.legacy.total);
    expect(s.result!.legacy.parts.years).toBe(30);   // the years lived after the victory count too
    expect(recordRun(meta, s)).toBe(0);
    expect(meta.stats.wins).toBe(1); expect(meta.legacy).toBe(got);
  });
  it('ending the story at the victory closes the life as a win', () => {
    const s = mk(); endRun(s, 'win', 'archmage');
    expect(doAction(s, 'victory_end').ok).toBe(true);
    expect(s.status).toBe('ended'); expect(s.result).toMatchObject({ kind: 'win', path: 'archmage' });
    expect(s.result!.cause).toBeUndefined();
  });
  it('a secured victory survives save and load', () => {
    const s = mk(); endRun(s, 'win', 'archmage');
    const r = deserialize(serialize(s));
    expect(r.victory?.path).toBe('archmage'); expect(r.victoryChoice).toBe(true); expect(r.version).toBe(SAVE_VERSION);
  });
});

describe('succession (Phase 11)', () => {
  it('only grown, living apprentices of a finished life can succeed', () => {
    const s = founder(); const n = grownApprentice(s);
    const kid = takeApprentice(s)!; kid.young = true; setNpcAge(s, kid, 9);
    expect(() => succeed(s, n.id)).toThrow(/not ended/);
    endRun(s, 'loss', 'death');
    expect(successors(s).map(x => x.id)).toEqual([n.id]);
    expect(() => succeed(s, kid.id)).toThrow(/cannot succeed/);
  });
  it("a successor runs the founder's academy in the same world", () => {
    const s = founder(); const n = grownApprentice(s);
    s.clock.turn = 80; endRun(s, 'loss', 'death');
    const inst = soc(s).institution!;
    s.flags.graduated = true; s.flags['graduated:royal_arcanum'] = true; s.flags['capstone:royal_arcanum'] = true; s.flags.graduation_rank = 'honours';
    const h = succeed(s, n.id);
    expect(h.status).toBe('active'); expect(h.runId).not.toBe(s.runId);
    expect(soc(h).institution).toEqual(inst);
    expect(h.flags.founded).toBe(s.flags.founded);
    expect(actionView(h, 'social_found', { kind: 'dojo' }).why).toMatch(/already run/);
    expect(h.clock.turn).toBe(80);                    // one continuous calendar
    expect(h.sys.uniques).toEqual(s.sys.uniques);    // unique items stay where they are
    expect(h.npcs[n.id]).toBeUndefined();            // they are the hero now
    expect(h.flags.successor_of).toBe('Test');
    // the degree is the dead mentor's own: known in the family, not held by the successor
    for (const k of ['graduated', 'graduated:royal_arcanum', 'capstone:royal_arcanum', 'graduation_rank']) { expect(h.flags[k]).toBeUndefined(); expect(h.flags[`family:${k}`]).toBeDefined(); }
  });
  it('a successor keeps their own identity and only part of the advantages', () => {
    const s = founder(); const n = grownApprentice(s);
    const friend = Object.keys(s.npcs).find(id => id !== n.id)!; setRel(s, friend, 80, 60);
    s.gold = 1000; character(s).level = 20;
    endRun(s, 'loss', 'death');
    const h = succeed(s, n.id);
    expect(h.hero.name).toBe(n.name); expect(h.hero.race).toBe(n.race);
    expect(Math.floor(h.hero.ageSeasons / 4)).toBe(24);
    expect(rankOf(h, 'martial')).toBe(4);            // their own skill, not the mentor's rank 7
    expect(character(h).level).toBe(1);
    expect(h.gold).toBeLessThanOrEqual(1000 * GOLD_SHARE + 200);
    expect(h.gold).toBeGreaterThanOrEqual(1000 * GOLD_SHARE);
    expect(h.relations[friend].value).toBe(40);
    // a successor's Legacy counts only their own years
    h.clock.turn += 8; endRun(h, 'loss', 'death');
    expect(h.result!.legacy.parts.years).toBe(4);
  });
  it('lets the apprentice of a hero with no calling take up the work, with no calling of their own', () => {
    const s = founder(); const n = grownApprentice(s);
    s.hero.class = ''; n.class = undefined;
    endRun(s, 'loss', 'death');
    const h = succeed(s, n.id);
    expect(h.status).toBe('active'); expect(h.hero.class).toBe(''); expect(h.hero.name).toBe(n.name);
  });
  it("keeps what was done with the millers' box, so it cannot be found again, and none of the mentor's errands", () => {
    const s = founder(); const n = grownApprentice(s);
    s.sys.outings = { v: 1, box: 'kept', owned: true, seen: ['heron_reeds'], round: { n: 3 } };
    for (const k of ['outing:story:wren', 'outing:chapter:wren', 'outing:helped:wren', 'outing:heard:bridge', 'temper:kind', 'temper:done:kind', 'scenery:glint_mill_wall', 'town:odo', 'town:hollis', 'town:own', 'town:takes_pupil', 'town:pupil:npc_x']) s.flags[k] = true;
    const kin = Object.values(s.npcs).find(x => x.id !== n.id)!; const plain = kin.name; kin.name = `${plain} (your guardian)`;
    endRun(s, 'loss', 'death');
    const h = succeed(s, n.id);
    expect(h.sys.outings).toEqual({ v: 1, box: 'kept', owned: true });
    expect(Object.keys(h.flags).filter(k => k.startsWith('outing:') || k.startsWith('town:') || k.startsWith('temper:') || k.startsWith('scenery:glint_'))).toEqual(['town:pupil:npc_x']);
    expect(h.npcs[kin.id].name).toBe(plain);
  });
  it('inherits how the mill wheel was settled, so it cannot be solved or rewarded a second time', () => {
    const s = founder(); const n = grownApprentice(s);
    s.sys.outings = { v: 1, wheel: { step: 5, path: 'arms', end: 'bound' } };
    endRun(s, 'loss', 'death');
    const h = succeed(s, n.id);
    expect(h.sys.outings).toEqual({ v: 1, wheel: { step: 6, end: 'bound' } });
    expect(h.flags['outing:wheel']).toBe('bound');
  });
  it('inherits where the otters went, settled, so the mentor\'s return visit cannot be collected again', () => {
    const s = founder(); const n = grownApprentice(s);
    s.sys.outings = { v: 1, otter: { step: 2, pick: 'holt', at: 3 } };
    for (const k of ['scenery:holt', 'scenery:den_flag', 'scenery:waystation_camp', 'scenery:matter_mill_wall', 'scenery:story_pies']) s.flags[k] = true;
    endRun(s, 'loss', 'death');
    const h = succeed(s, n.id);
    expect(h.sys.outings).toEqual({ v: 1, otter: { step: 3, pick: 'holt' }, after: { done: { river_holt: 'inherited' } } });
    expect(h.flags['scenery:holt']).toBe(true);
    for (const k of ['scenery:den_flag', 'scenery:waystation_camp', 'scenery:matter_mill_wall', 'scenery:story_pies']) expect(h.flags[k]).toBeUndefined();
  });
  it('inherits what came of things as settled, including the letter meant for the mentor', () => {
    const s = founder(); const n = grownApprentice(s);
    s.sys.outings = { v: 1, after: { done: { quarrel: '1', apprentice: '0' }, last: 5 } };
    endRun(s, 'loss', 'death');
    const h = succeed(s, n.id);
    expect(h.sys.outings).toEqual({ v: 1, after: { done: { quarrel: '1', apprentice: '0', letter: 'inherited' } } });
  });
});
