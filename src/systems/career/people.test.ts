/** S16: clients who remember, connections from shared history, patrons and rivals. */
import { describe, expect, it } from 'vitest';
import { boot } from '../../core/boot';
import { newRun } from '../../core/run';
import { actionView, doAction } from '../../core/actions';
import { choose, startEvent } from '../../core/events';
import { endSeason } from '../../core/clock';
import { serialize, deserialize } from '../../core/save';
import { all, find, openTrack, registerAcquaintance } from '../../core';
import { succeed } from '../succession';
import type { RunState } from '../../core/state';
import type { OpportunityDef } from '../../data/schemas';
import { alive } from './career.testkit';
import { contacts, eligible, peek, peopleView, rivalOf, rivalSkill, seasonOfWork } from './index';
import { peopleSeason, payPatron, settlePeople } from './people';
import { mark, standing, st } from './state';

boot();
const life = (seed = 1, opening = true) => {
  const s = newRun({ mode: 'custom', seed, startAge: 30, class: 'wizard', race: 'human' });
  if (opening) { s.flags['opening:life'] = true; s.flags['grown:marked'] = true; }
  return s;
};
/** trusted in a craft, by marks of work shown */
const trusted = (s: RunState, craft: 'smithing' | 'beasts' | 'research' = 'smithing') => { for (const k of ['a', 'b', 'c']) for (let i = 0; i < 3; i++) mark(s, craft, k, 3); };
const served = (s: RunState, id = 'client', good = 2) => { alive(s, id); st(s).people[id] = { jobs: good, good, last: s.clock.turn, craft: 'smithing' }; s.relations[id] = { value: 16, loyalty: 0, lastTurn: 0, tags: [] }; return id; };
const quiet = (s: RunState, seasons: number) => { for (let i = 0; i < seasons; i++) { s.pending = undefined; endSeason(s); } };

describe('connections', () => {
  it('come from work or study, never from talk', () => {
    const s = life(); const stranger = alive(s, 'chatty');
    s.relations[stranger] = { value: 90, loyalty: 0, lastTurn: 0, tags: [] };
    expect(contacts(s)).toEqual([]);
    const id = served(s);
    expect(contacts(s)).toEqual([id]);
    st(s).people[id].soured = true;
    expect(contacts(s)).toEqual([]);
  });
  it('include what another system vouches for', () => {
    const s = life(); alive(s, 'classmate');
    registerAcquaintance('test', () => [{ npc: 'classmate', how: 'classmate' }]);
    expect(contacts(s)).toContain('classmate');
    registerAcquaintance('test', () => []);
  });
});

describe('rivals', () => {
  it('appear only once the hero is trusted, with a skill of their own that the hero cannot move', () => {
    const a = life(4), b = life(4);
    peopleSeason(a, () => false);
    expect(a.sys.career).toBeUndefined();
    trusted(a); trusted(b); openTrack(b, 'smithing', 'smithing').rank = 7; st(b).done.smithing = 40;
    peopleSeason(a, () => false); peopleSeason(b, () => false);
    const ra = rivalOf(a, 'smithing')!, rb = rivalOf(b, 'smithing')!;
    expect([ra.base, ra.cap]).toEqual([rb.base, rb.cap]);
    a.clock.turn += 400; b.clock.turn += 400;
    expect(rivalSkill(a, ra)).toBe(rivalSkill(b, rb));
    expect(rivalSkill(a, ra)).toBeLessThanOrEqual(4);
  });
  it('can fall out and make it up without ever becoming a feud, and can be walked away from for good', () => {
    const s = life(5); s.location = 'duskhallow'; trusted(s); peopleSeason(s, () => false);
    const npc = rivalOf(s, 'smithing')!.npc;
    const act = (i: number) => { startEvent(s, 'cw_p_temper', npc); choose(s, i); s.pending = undefined; };
    for (let i = 0; i < 6; i++) act(1);
    expect(rivalOf(s, 'smithing')!.regard).toBe(-3);
    expect(s.relations[npc].value).toBeGreaterThan(-10);
    for (let i = 0; i < 6; i++) act(0);
    expect(rivalOf(s, 'smithing')!.regard).toBe(3);
    startEvent(s, 'cw_p_show', npc); choose(s, 3); s.pending = undefined;
    expect(rivalOf(s, 'smithing')).toBeUndefined();
    peopleSeason(s, () => false);
    expect(rivalOf(s, 'smithing')).toBeUndefined();
  });
  it('part without blame when they die', () => {
    const s = life(6); trusted(s); peopleSeason(s, () => false);
    s.npcs[rivalOf(s, 'smithing')!.npc].alive = false;
    settlePeople(s);
    expect(peek(s)!.rivals!.smithing!.closed).toBe(true);
    expect(peopleView(s).rivals).toEqual([]);
  });
});

describe('scenes and standing', () => {
  it('make no name for somebody without the skill to have done their part', () => {
    const s = life(13); alive(s, 'friend');
    const before = () => peek(s)?.marks.smithing;
    startEvent(s, 'cw_p_workshop', 'friend'); choose(s, 0);
    expect(before()).toBeUndefined();
    s.pending = undefined; openTrack(s, 'smithing', 'smithing').rank = 2;
    startEvent(s, 'cw_p_workshop', 'friend'); choose(s, 0);
    expect(before()).toEqual({ 'peer_joint:2': 1 });
  });
});

it('scene marks alone never carry a name past being noticed', () => {
  const s = life(14);
  for (const k of ['contest', 'joint', 'repair', 'rearing', 'referral', 'publication']) for (let i = 0; i < 3; i++) mark(s, 'smithing', `peer_${k}`, 5);
  expect(standing(s, 'smithing')).toBe(1);
});

describe('patronage', () => {
  const backed = () => { const s = life(7); s.location = 'duskhallow'; trusted(s); const id = served(s); startEvent(s, 'cw_patron', id); choose(s, 0); s.pending = undefined; return { s, id }; };
  it('pays while nothing of theirs has waited long, and stops without penalty while something has', () => {
    const { s, id } = backed(), sum = peek(s)!.patron!.sum;
    s.gold = 0; payPatron(s); expect(s.gold).toBe(sum);
    st(s).jobs.push({ opp: 'c_hunting_blade', npc: id, turn: s.clock.turn, pay: 45 });
    s.clock.turn += 6; payPatron(s);
    expect(s.gold).toBe(sum);
    expect(peek(s)!.patron).toBeDefined();
  });
  it('ends after two asks turned down, and is not offered again by the same person', () => {
    const { s } = backed();
    for (let i = 0; i < 2; i++) { peek(s)!.patron!.asking = 'c_hunting_blade'; payPatron(s); }
    expect(peek(s)!.patron).toBeUndefined();
    s.clock.turn += 40; peopleSeason(s, () => false);
    expect(s.pending).toBeUndefined();
  });
  it('is not paid for letting the patron down, and ends the second time', () => {
    const { s, id } = backed(); st(s).jobs = [];
    const letDown = () => { st(s).jobs = [{ opp: 'c_hunting_blade', npc: id, turn: s.clock.turn, pay: 45 }]; expect(doAction(s, 'career_drop', { kind: 'commission' }).ok).toBe(true); };
    letDown();
    s.gold = 0; payPatron(s);
    expect(s.gold).toBe(0);
    letDown(); payPatron(s);
    expect(peek(s)!.patron).toBeUndefined();
  });
  it('stops paying when a long while has passed with nothing asked', () => {
    const { s } = backed(); s.clock.turn += 17; s.gold = 0;
    payPatron(s);
    expect(s.gold).toBe(0);
    expect(peek(s)!.patron).toBeDefined();
    expect(peopleView(s).patron!.paused).toMatch(/long while/);
  });
  it('can be ended by the hero, and survives a reload until then', () => {
    const { s } = backed();
    const r = deserialize(serialize(s, 1));
    expect(peopleView(r).patron).toBeDefined();
    expect(doAction(r, 'career_end_patron').ok).toBe(true);
    expect(peek(r)!.patron).toBeUndefined();
    expect(actionView(r, 'career_end_patron').ok).toBe(false);
  });
});

describe('introductions', () => {
  it('bring work a step early, spoken for by somebody other than the asker', () => {
    let spoken = 0, self = 0; const brought = new Set<string>();
    for (let seed = 1; seed <= 30; seed++) {
      const s = life(seed); s.location = 'duskhallow'; served(s); served(s, 'other'); s.npcs.other.name = 'Other';
      for (const k of ['a', 'b']) mark(s, 'smithing', k, 2);
      expect(standing(s, 'smithing')).toBe(1);
      const own = new Set(eligible(s).map(d => d.event));
      for (let t = 0; t < 40; t++) {
        s.clock.turn += 4; delete st(s).used; st(s).met = {}; delete st(s).last; s.log = [];
        seasonOfWork(s);
        const by = s.log.map(l => l.text).find(x => x.endsWith('has spoken for you.'));
        if (by && s.pending) { spoken++; brought.add(s.pending.id); expect(own.has(s.pending.id)).toBe(false); expect((all('opportunity') as OpportunityDef[]).find(o => o.event === s.pending!.id)!.diff).toBeLessThan(5); if (Object.keys(peek(s)!.used!)[0] === s.pending.npc) self++; }
        s.pending = undefined;
      }
    }
    expect(spoken).toBeGreaterThan(0);
    // a real commission, not only an errand: work that asks for a name one step above the hero's
    expect(brought.has('cw_c_captain_harness')).toBe(true);
    expect(self).toBe(0);
  });
  it('open work one step early and never from nothing', () => {
    const s = life(8); s.location = 'duskhallow'; served(s);
    const open = () => eligible(s).map(d => d.id);
    expect(open()).not.toContain('c_steel_edge');
    let came = false;
    mark(s, 'smithing', 'x', 1); // shown, but not yet noticed
    expect(open()).not.toContain('c_steel_edge');
    for (let t = 0; t < 200 && !came; t++) {
      s.clock.turn += 4; delete st(s).used; st(s).met = {}; delete st(s).last;
      seasonOfWork(s); came ||= s.pending?.id === 'cw_c_steel_edge'; s.pending = undefined;
    }
    expect(came).toBe(false);
  });
});

describe('every scene with a person', () => {
  it('can have each choice taken with a rival present', () => {
    for (const d of all('opportunity') as OpportunityDef[]) {
      if (!d.with) continue;
      for (let i = 0; i < find('event', d.event)!.choices.length; i++) {
        const s = life(9); s.location = 'duskhallow'; s.gold = 100; trusted(s, d.craft as 'smithing'); peopleSeason(s, () => false);
        const npc = d.with === 'rival' ? rivalOf(s, d.craft)!.npc : served(s);
        startEvent(s, d.event, npc);
        expect(() => choose(s, i), `${d.event}:${i}`).not.toThrow();
      }
    }
  });
  it('has at least four for each of the three crafts', () => {
    for (const craft of ['smithing', 'beasts', 'research']) expect((all('opportunity') as OpportunityDef[]).filter(d => d.with && d.craft === craft).length).toBeGreaterThanOrEqual(4);
  });
});

describe('who it touches', () => {
  it('ordinary lives get none of it', () => {
    const s = life(10, false); quiet(s, 60);
    expect(s.sys.career).toBeUndefined();
  });
  it('a successor starts with no clients, patron or rival', () => {
    const s = life(11); trusted(s); served(s); peopleSeason(s, () => false);
    st(s).patron = { npc: 'client', craft: 'smithing', since: 0, sum: 10, declines: 0 };
    const heirId = alive(s, 'pupil');
    Object.assign(s.npcs[heirId], { mentor: 'hero', bornTurn: s.clock.turn - 120 });
    s.status = 'ended';
    const heir = succeed(s, heirId);
    expect(heir.sys.career).toBeUndefined();
    expect(peopleView(heir)).toEqual({ patron: undefined, rivals: [], contacts: [] });
  });
  it('the same seasons give the same people after a reload', () => {
    const a = life(12); trusted(a); served(a);
    const b = deserialize(serialize(a, 1));
    quiet(a, 20); quiet(b, 20);
    expect(a.sys.career).toEqual(b.sys.career);
  });
});
