/** S15: work that comes to a person for what they have shown. */
import { describe, expect, it } from 'vitest';
import { boot } from '../../core/boot';
import { newRun } from '../../core/run';
import { doAction, actionView } from '../../core/actions';
import { choose, choiceViews, closeEvent, startEvent } from '../../core/events';
import { endSeason } from '../../core/clock';
import { serialize, deserialize } from '../../core/save';
import { applyEffects, newCtx } from '../../core/effects';
import { all, allItems, deed, find, openTrack, optionsOf, tracks } from '../../core';
import { bestAssignments, resolveContract } from '../institutions/contracts';
import type { RunState } from '../../core/state';
import { addGear, makeGear } from '../smithing/state';
import { alive } from './career.testkit';
import { bestStanding, eligible, peek, refusal, standing } from './index';
import { oppDef, st, mark } from './state';

boot();

/** take the named job from somebody standing here */
function take(s: RunState, opp: string) {
  const npc = alive(s, 'asker');
  applyEffects(s, [{ op: 'careerTake', id: opp }], newCtx({ npc }));
  return npc;
}
const act = (s: RunState, id: string, p?: unknown) => doAction(s, id, p as never);
const options = (s: RunState, id: string) => optionsOf(id)!(s).map(o => o.params as Record<string, string>);
function forge(s: RunState, tpl: string, o: Parameters<typeof makeGear>[2] = {}) { return addGear(s, makeGear(s, tpl, { forgedBy: 'hero', ...o })!); }
const life = (seed = 1, opening = true) => {
  const s = newRun({ mode: 'custom', seed, startAge: 30, class: 'wizard', race: 'human' });
  if (opening) { s.flags['opening:life'] = true; s.flags['grown:marked'] = true; }
  return s;
};
const nextSeason = (s: RunState) => { s.clock.turn++; };

describe('standing', () => {
  it('comes from what was shown in that craft, saturates on repeats and caps easy work', () => {
    const s = life();
    for (let i = 0; i < 20; i++) deed(s, { craft: 'smithing', kind: 'forge', diff: 1 });
    expect(standing(s, 'smithing')).toBe(0);
    for (const k of ['contract', 'exam', 'treatise']) deed(s, { craft: 'smithing', kind: k, diff: 1 });
    expect(standing(s, 'smithing')).toBe(1);
    expect(standing(s, 'research')).toBe(0);
    for (let i = 0; i < 20; i++) mark(s, 'smithing', 'contract', 1);
    expect(standing(s, 'smithing')).toBe(1);
    expect(peek(s)!.marks.smithing['forge:1']).toBe(3);
  });
  it('needs hard work and a finished job for the highest', () => {
    const s = life();
    for (let d = 2; d <= 6; d++) for (const k of ['forge', 'unique', 'masterpiece']) for (let i = 0; i < 3; i++) mark(s, 'smithing', k, d);
    expect(standing(s, 'smithing')).toBe(3);
    st(s).done.smithing = 1;
    expect(standing(s, 'smithing')).toBe(4);
    expect(s.hero.char?.achievements).toContain('career:known_master');
  });
  it('is untouched in ordinary lives', () => {
    const s = life(2, false), before = serialize(s, 1);
    deed(s, { craft: 'smithing', kind: 'forge', diff: 6 });
    expect(serialize(s, 1)).toBe(before);
    for (let i = 0; i < 40; i++) { s.pending = undefined; endSeason(s); }
    expect(s.sys.career).toBeUndefined();
  });
});

describe('commissions', () => {
  const smith = () => { const s = life(3); s.location = 'duskhallow'; take(s, 'c_hunting_blade'); return s; };
  it('takes only the hero’s own sound, unused work, and the client keeps it', () => {
    const s = smith();
    const bought = addGear(s, makeGear(s, 'iron_sword', {})!);
    const flawed = forge(s, 'iron_sword', { quality: 'flawed', grade: 'fine' });
    const good = forge(s, 'iron_sword', { grade: 'fine' });
    const d = oppDef('c_hunting_blade')!;
    const view = (uid: string) => allItems(s).find(v => v.id === uid)!;
    expect(refusal(d, view(bought.uid))).toMatch(/own forging/);
    expect(refusal(d, view(flawed.uid))).toMatch(/sound/);
    expect(refusal(d, view(good.uid))).toBeUndefined();
    expect(options(s, 'career_deliver')).toEqual([{ ref: `smithing:gear:${good.uid}` }]);
    const gold = s.gold;
    expect(act(s, 'career_deliver', { ref: `smithing:gear:${good.uid}` }).ok).toBe(true);
    expect(s.gold - gold).toBe(peek(s)!.advanced ? 70 - 30 : 70);
    expect(allItems(s).some(v => v.id === good.uid)).toBe(false);
    expect(peek(s)!.jobs).toEqual([]);
    expect(peek(s)!.done.smithing).toBe(1);
    expect(actionView(s, 'career_deliver').ok).toBe(false);
  });
  it('advances materials once in a life and never more than the fee', () => {
    const s = smith(), adv = 70 - peek(s)!.jobs[0].pay;
    expect(adv).toBe(30);
    act(s, 'career_drop', { kind: 'commission' });
    const g = s.gold; take(s, 'c_hunting_blade');
    expect(s.gold).toBe(g);
    expect(peek(s)!.jobs).toHaveLength(1);
  });
  it('closes without blame when the asker dies', () => {
    const s = smith(); const npc = peek(s)!.jobs[0].npc;
    s.npcs[npc].alive = false;
    expect(actionView(s, 'career_deliver').ok).toBe(false);
    s.pending = undefined; endSeason(s);
    expect(peek(s)!.jobs.filter(j => j.npc === npc)).toEqual([]);
  });
});

describe('animal cases', () => {
  const play = (seed: number, reload: boolean) => {
    let s = life(seed); s.location = 'duskhallow'; openTrack(s, 'tamer', 'bond').rank = 2; take(s, 'k_mill_horse');
    const said: string[] = [];
    for (let i = 0; i < 20 && peek(s)!.jobs.length; i++) {
      if (reload) s = deserialize(serialize(s, 1));
      const r = act(s, 'career_visit', { approach: 'patience' });
      if (r.ok) said.push(r.msg!);
      s.res.stamina.cur = s.res.stamina.max; s.res.health.cur = s.res.health.max;
      nextSeason(s);
    }
    return { s, said };
  };
  it('runs over several seasons, once a season, and ends one way or the other', () => {
    const { s, said } = play(4, false);
    expect(said.length).toBeGreaterThan(1);
    expect(peek(s)!.jobs).toEqual([]);
    const s2 = life(5); openTrack(s2, 'tamer', 'bond'); take(s2, 'k_mill_horse');
    expect(act(s2, 'career_visit', { approach: 'firmness' }).ok).toBe(true);
    expect(act(s2, 'career_visit', { approach: 'firmness' }).ok).toBe(false);
  });
  it('reads the same after reloading before every visit', () => {
    for (const seed of [6, 7]) expect(play(seed, true).said).toEqual(play(seed, false).said);
  });
});

describe('inquiries', () => {
  const start = (seed: number, rank = 4) => { const s = life(seed); s.location = 'duskhallow'; openTrack(s, 'research', 'research').rank = rank; take(s, 'q_sick_well'); return s; };
  const follow = (s: RunState, n: number) => {
    for (let i = 0; i < 40 && (peek(s)!.jobs[0].found?.length ?? 0) < n; i++) { const [o] = options(s, 'career_lead'); act(s, 'career_lead', o); s.res.stamina.cur = s.res.stamina.max; }
  };
  it('pays in full for a sound, shown answer, half for a sound guess and nothing for a wrong one', () => {
    const shown = start(8); follow(shown, 2); let g = shown.gold;
    act(shown, 'career_conclude', { id: 'tannery' });
    expect(shown.gold - g).toBe(90);
    expect(shown.hero.char?.achievements).toContain('career:first_discovery');
    const guess = start(9); follow(guess, 1); g = guess.gold;
    act(guess, 'career_conclude', { id: 'tannery' });
    expect(guess.gold - g).toBe(45);
    expect(peek(guess)!.done.research).toBeUndefined();
    const wrong = start(10); follow(wrong, 1); g = wrong.gold;
    act(wrong, 'career_conclude', { id: 'curse' });
    expect(wrong.gold).toBe(g);
    expect(peek(wrong)!.jobs).toEqual([]);
  });
  it('gives nothing to answer until something has been found', () => {
    const s = start(11);
    expect(actionView(s, 'career_conclude').ok).toBe(false);
  });
});

describe('offers', () => {
  it('come for what was shown, one kind of job at a time, and never in ordinary lives', () => {
    const s = life(12); s.location = 'duskhallow';
    expect(eligible(s).map(d => d.id)).not.toContain('c_masters_order');
    openTrack(s, 'smithing', 'smithing').rank = 3;
    expect(eligible(s).map(d => d.id)).toContain('c_hunting_blade');
    take(s, 'c_hunting_blade');
    expect(eligible(s).map(d => d.id)).not.toContain('c_watch_coat');
  });
  it('arrive as a scene with a named asker, can be refused, and are the same after a reload', () => {
    const run = (reload: boolean) => {
      let s = life(13); s.location = 'duskhallow'; openTrack(s, 'smithing', 'smithing').rank = 3;
      const got: string[] = [];
      for (let i = 0; i < 40; i++) {
        if (reload) s = deserialize(serialize(s, 1));
        s.res.health.cur = s.res.health.max; s.res.sanity.cur = s.res.sanity.max;
        endSeason(s);
        let guard = 0;
        while (s.pending && guard++ < 8) {
          if (s.pending.result) { closeEvent(s); continue; }
          if (s.pending.id.startsWith('cw_')) got.push(`${s.pending.id}:${s.pending.npc}`);
          const open = choiceViews(s).filter(v => v.enabled); choose(s, open[open.length - 1].index);
        }
      }
      return got;
    };
    const a = run(false);
    expect(a.length).toBeGreaterThan(0);
    expect(run(true)).toEqual(a);
    for (const g of a) expect(g.split(':')[1]).toBeTruthy();
  });
});

describe('every career scene', () => {
  it('can have each of its choices taken without breaking', () => {
    for (const d of all('opportunity')) {
      const n = find('event', d.event)!.choices.length;
      for (let i = 0; i < n; i++) {
        const s = life(20); s.location = 'duskhallow'; const npc = alive(s, 'asker');
        startEvent(s, d.event, npc);
        expect(() => choose(s, i), `${d.event}:${i}`).not.toThrow();
      }
    }
  });
});

describe('old saves and successors', () => {
  it('load without any of it and start unknown', () => {
    const s = life(14); openTrack(s, 'smithing', 'smithing').rank = 5;
    const b = deserialize(serialize(s, 1));
    expect(b.sys.career).toBeUndefined();
    expect(bestStanding(b)).toEqual([]);
  });
});

describe('proof', () => {
  it('lets no failed or partial contract stand as proof, in opening lives only', () => {
    const seen = (opening: boolean) => {
      let lost = 0, proved = 0;
      for (let seed = 1; seed < 200 && lost < 15; seed++) {
        const s = life(seed, opening); openTrack(s, 'martial', 'martial').rank = 3;
        const c = all('contract').find(x => Object.values(bestAssignments(s, x)).includes('martial'))!;
        const msg = resolveContract(s, c, bestAssignments(s, c), newCtx());
        if (/failure|complications/.test(msg)) { lost++; if (tracks(s).martial.proofs) proved++; }
      }
      return { lost, proved };
    };
    const open = seen(true), ordinary = seen(false);
    expect(open.lost).toBeGreaterThan(0);
    expect(open.proved).toBe(0);
    expect(ordinary.proved).toBe(ordinary.lost);
  });
  it('judges superb fine work for the third smithing rank, so that no smith is stuck (opening lives)', () => {
    const s = life(15); s.location = 'duskhallow';
    const t = openTrack(s, 'smithing', 'smithing'); t.rank = 2; t.ready = true; t.gate = 'trial';
    const g = forge(s, 'iron_sword', { grade: 'fine', quality: 'superb' });
    s.location = 'aldermere';
    const open = actionView(s, 'smith_masterpiece', { uid: g.uid });
    expect(open.ok || !!open.why?.includes('guild')).toBe(true);
    const o = life(16, false); const t2 = openTrack(o, 'smithing', 'smithing'); t2.rank = 2; t2.ready = true; t2.gate = 'trial';
    const g2 = forge(o, 'iron_sword', { grade: 'fine', quality: 'superb' });
    o.location = 'aldermere';
    expect(actionView(o, 'smith_masterpiece', { uid: g2.uid }).ok).toBe(false);
  });
});
