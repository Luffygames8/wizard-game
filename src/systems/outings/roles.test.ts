import { beforeAll, describe, expect, it } from 'vitest';
import { all, advanceMinutes, newCtx, newRun, type RunState } from '../../core';
import { boot } from '../../core/boot';
import { deserialize, serialize } from '../../core/save';
import { metaFor } from '../../sim/sim';
import { newOpeningRun } from '../awakening/opening';
import { CASES, WORKS } from '../../data/outings/roles.table';
import { opportunities } from './list';
import { apply, asks } from './rules';
import { bringer, caseDue, HOW_COIN, ROLE_AGE, settled, workDue } from './roles';
import { read } from './state';

beforeAll(() => { expect(boot()).toEqual([]); });
const H = 'hl_reeve_hollis';
const adult = (age = 36) => { const s = newOpeningRun({ seed: 5 }, metaFor('all')); s.location = 'millbrook'; s.hero.ageSeasons = age * 4; s.flags['outing:helped:odo'] = true; s.gold = 500; s.sys.outings = { v: 1 } as never; return s; };
const go = (s: RunState, step: string) => apply(s, step, newCtx({ source: 'test' }));
const season = (s: RunState) => { const t = s.clock.turn; while (s.clock.turn === t) advanceMinutes(s, 24 * 60); s.location = 'millbrook'; s.status = 'active'; };
const xp = (s: RunState) => s.stats['charxp:exploration'] ?? 0;

describe('the settled years', () => {
  it('is whole: ids once, every follow-up reads a real ruling, every scene exists', () => {
    expect(new Set(CASES.map(c => c.id)).size).toBe(CASES.length);
    for (const c of CASES) { expect(all('event').some(e => e.id === `ou_case_${c.id}`)).toBe(true); expect(c.choices.length).toBe(3);
      if (c.after) { const before = CASES.findIndex(x => x.id === c.after![0]); expect(before, c.id).toBeLessThan(CASES.indexOf(c)); expect(CASES[before].choices.map(x => x.id)).toContain(c.after[1]); } }
    for (const w of WORKS) for (const st of ['plan', 'build', 'open']) expect(all('event').some(e => e.id === `ou_work_${w.id}_${st}`)).toBe(true);
  });
  it('opens for a settled New Life adult only', () => {
    expect(settled(adult(ROLE_AGE - 1))).toBe(false); expect(settled(adult())).toBe(true);
    const unknown = adult(); delete unknown.flags['outing:helped:odo']; expect(settled(unknown)).toBe(false);
    const old = newRun({ mode: 'custom', seed: 5, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all')); old.hero.ageSeasons = 160; old.flags['outing:helped:odo'] = true;
    expect(settled(old)).toBe(false);
  });
  it('one case every other season, offered by the person, ruled once, then remembered across a reload', () => {
    let s = adult(); const c = caseDue(s, read(s))!; expect(c.id).toBe('boundary');
    expect(asks(s, H).some(a => a.scene === 'ou_case_boundary')).toBe(true); expect(opportunities(s).find(r => r.id === 'case')).toBeTruthy();
    const was = xp(s); go(s, 'case.boundary.halve'); expect(xp(s)).toBeGreaterThan(was); expect(caseDue(s, read(s))).toBeUndefined();
    go(s, 'case.stranger.stay'); expect(read(s).roles!.cases.stranger).toBeUndefined();
    s = deserialize(serialize(s, 0)); season(s); expect(caseDue(s, read(s))).toBeUndefined(); season(s); expect(caseDue(s, read(s))!.id).toBe('stranger');
  });
  it('a follow-up comes only of the ruling that leads to it, and a dead bringer loses nothing', () => {
    for (const [pick, follows] of [['stay', true], ['go', false]] as const) {
      const s = adult(); go(s, 'case.boundary.halve'); season(s); season(s); go(s, `case.stranger.${pick}`); season(s); season(s);
      expect(caseDue(s, read(s))!.id === 'stranger_stay').toBe(follows);
    }
    const s = adult(); s.npcs[H].alive = false; const c = caseDue(s, read(s))!; const by = bringer(s, c.by)!; expect(by).not.toBe(H); expect(asks(s, by).some(a => a.scene === `ou_case_${c.id}`)).toBe(true);
  });
  it.each(['coin', 'hands', 'folk'])('a work goes plan, build by %s, opening, over seasons, and stays on the map', how => {
    let s = adult(); expect(workDue(s, read(s))).toMatchObject({ stage: 'plan', ready: true }); expect(asks(s, H).some(a => a.scene === 'ou_work_bridge_plan')).toBe(true);
    go(s, 'work.bridge.stone'); expect(workDue(s, read(s))!.ready).toBe(false); go(s, `work.bridge.${how}`); expect(read(s).roles!.work!.how).toBeUndefined();
    season(s); const gold = s.gold; go(s, `work.bridge.${how}`); expect(gold - s.gold).toBe(how === 'coin' ? HOW_COIN : 0); expect(read(s).roles!.work!.how).toBe(how);
    season(s); s = deserialize(serialize(s, 0)); go(s, 'work.bridge.words');
    expect(s.flags['scenery:work_bridge_stone']).toBe(true); expect(s.flags['outing:work:bridge']).toBe('stone');
    expect(workDue(s, read(s))).toMatchObject({ work: { id: 'school' }, ready: false }); season(s); season(s); season(s); expect(workDue(s, read(s))!.ready).toBe(true);
  });
  it('a purse too light cannot pay for labour', () => {
    const s = adult(); go(s, 'work.bridge.stone'); season(s); s.gold = 10; go(s, 'work.bridge.coin'); expect(read(s).roles!.work!.how).toBeUndefined(); expect(s.gold).toBe(10);
  });
  it('forty seasons of the settled years hold something to do at least every other season', () => {
    const s = adult(35); let busy = 0;
    for (let i = 0; i < 40; i++) {
      season(s); s.gold = Math.max(s.gold, 100); let did = false;
      const c = caseDue(s, read(s)); if (c) { go(s, `case.${c.id}.${c.choices[i % 3].id}`); did = true; }
      const w = workDue(s, read(s)); if (w?.ready) { go(s, `work.${w.work.id}.${w.stage === 'plan' ? w.work.plan[i % 3][0] : w.stage === 'build' ? 'coin' : 'words'}`); did = true; }
      if (did) busy++;
    }
    expect(busy).toBeGreaterThanOrEqual(20); expect(WORKS.every(w => s.flags[`outing:work:${w.id}`])).toBe(true);
    expect(Object.keys(read(s).roles!.cases).length).toBeGreaterThanOrEqual(CASES.filter(c => !c.after).length);
  });
});
