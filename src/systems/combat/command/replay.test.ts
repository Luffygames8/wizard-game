/** S19 replay proof: identical state from identical commands, across reloads, exactly once. */
import { makeBeast } from '../../beasts/model';
import { describe, expect, it } from 'vitest';
import { applyEffects, deserialize, doAction, choose, newCtx, serialize, SEASON_MINUTES, type RunState } from '../../../core';
import { resume, runTrigger, submit, tapeOf, type Command, type TriggerResult } from '../../../core/commands';
import { life } from './testkit';
import type { FightView, PrepareView } from './fight';

const json = (s: RunState) => serialize(s, 1);
const load = (s: RunState) => deserialize(json(s));
const bare = (s: RunState) => { const c = load(s); delete c.sys.fight; return json(c); };
type View = PrepareView | FightView;
/** A player with habits: guard now and then, strike otherwise, use whatever opens up. */
const pickFor = (v: View, i: number): Command => {
  if (v.kind === 'prepare') return { t: 'prepare', ids: v.known.filter(k => !k.why).slice(0, 6).map(k => k.id) };
  const open = v.offers.filter(o => !o.why && !['auto', 'flee'].includes(o.cmd.t));
  return open[(i * 7 + 1) % open.length].cmd;
};
function play(s: RunState, enemies: string[], opts: { reload?: boolean; deadly?: boolean; pick?: (v: View, i: number) => Command } = {}) {
  let r: TriggerResult = runTrigger(s, { kind: 'test:fight', args: [enemies, !!opts.deadly] });
  let i = 0; const views: View[] = [];
  while (r.state === 'paused') {
    const v = r.view as View; views.push(v);
    if (opts.reload) {
      s = load(s);
      const again = resume(s); expect(again.state).toBe('paused');
      expect((again as { view: View }).view).toEqual(v);
    }
    const index = tapeOf(s)!.cmds.length;
    expect(submit(s, index, (opts.pick ?? pickFor)(v, i++))).toBe(true);
    expect(submit(s, index, { t: 'guard' })).toBe(false);   // a second tap is refused
    if (opts.reload) s = load(s);                           // closed right after committing
    r = resume(s);
  }
  expect(r.state).toBe('done');
  return { s, views, result: r as Extract<TriggerResult, { state: 'done' }>, commands: i };
}

describe('command replay', () => {
  it('nothing about the life changes while a fight is open', () => {
    const s = life(); const before = json(s);
    const r = runTrigger(s, { kind: 'test:fight', args: [['wolf'], false] });
    expect(r.state).toBe('paused'); expect(bare(s)).toBe(before);
    submit(s, 0, pickFor((r as { view: View }).view, 0)); resume(s);
    expect(bare(s)).toBe(before);
  });
  it('reloading before and after every command ends in the same life', () => {
    for (const enemy of ['wolf', 'bandit', 'skeleton', 'duelist', 'barrow_king']) {
      const straight = play(life(), [enemy]), reloaded = play(life(), [enemy], { reload: true });
      expect(straight.commands).toBeGreaterThan(1);
      expect(json(reloaded.s)).toBe(json(straight.s));
    }
  });
  it('settles once', () => {
    const { s } = play(life(), ['wolf']);
    expect(s.sys.fight).toBeUndefined();
    expect(s.stats.fights).toBe(1);
    const after = json(s);
    expect(resume(s).state).toBe('failed'); expect(submit(s, 99, { t: 'strike' })).toBe(false);
    expect(json(s)).toBe(after); expect(json(load(s))).toBe(after);
  });
  it('carries two fights in one decision, reload and all, and reports each', () => {
    const a = play(life(), ['giant_rat', 'wolf']), b = play(life(), ['giant_rat', 'wolf'], { reload: true });
    expect(json(b.s)).toBe(json(a.s));
    expect(a.result.settled).toHaveLength(2); expect(a.s.stats.fights).toBe(2);
  });
  it('automatic resolution is the same rules as choosing it in the fight', () => {
    const chosen = play(life(), ['bandit'], { pick: () => ({ t: 'auto' }) });
    const unattended = life(); applyEffects(unattended, [{ op: 'combat', enemy: 'bandit' } as never], newCtx({ source: 'test' }));
    expect(json(chosen.s)).toBe(json(unattended));
  });
  it('locks the rest of the life while open', () => {
    const s = life(); runTrigger(s, { kind: 'test:fight', args: [['wolf'], false] });
    expect(doAction(s, 'rest').ok).toBe(false);
    expect(runTrigger(s, { kind: 'action', args: ['rest'] }).state).toBe('failed');
    expect(() => choose(s, 0)).toThrow();
  });
  it('refuses an impossible command and keeps the fight', () => {
    const s = life(); runTrigger(s, { kind: 'test:fight', args: [['wolf'], false] });
    expect(submit(s, 0, { t: 'prepare', ids: ['copper_arc'] })).toBe(true);
    expect(resume(s).state).toBe('failed');
    expect(tapeOf(s)!.cmds).toHaveLength(0);
    expect(resume(s).state).toBe('paused');
    expect(submit(s, 0, { t: 'auto' })).toBe(true); expect(resume(s).state).toBe('done');
  });
  it('lets go of a record that no longer matches, leaving the life as it was', () => {
    const s = life(); const before = json(s);
    const r = runTrigger(s, { kind: 'test:fight', args: [['wolf'], false] }) as { view: View };
    submit(s, 0, pickFor(r.view, 0)); tapeOf(s)!.cmds[0].digest++;
    expect(resume(s).state).toBe('failed');
    expect(s.sys.fight).toBeUndefined();
    expect(json(s)).toBe(before);
  });
  it('lets go of a record for something that cannot be resumed', () => {
    const s = life(); s.sys.fight = { v: 1, trigger: { kind: 'gone', args: [] }, cmds: [], digest: 1 };
    expect(resume(s).state).toBe('failed'); expect(s.sys.fight).toBeUndefined();
  });
  it('resumes in well under a tenth of a second for a long life', () => {
    const s = life(); s.log = Array.from({ length: 2000 }, (_, i) => ({ turn: i, text: 'A long life, fully recorded, season on season.', tone: 'info' as const }));
    for (let i = 0; i < 3000; i++) s.seen[`event_${i}`] = i;
    let r = runTrigger(s, { kind: 'test:fight', args: [['barrow_king'], false] });
    let slowest = 0; let i = 0;
    while (r.state === 'paused') {
      const v = r.view as View;
      submit(s, tapeOf(s)!.cmds.length, i++ ? (v as FightView).offers.find(o => o.cmd.t === 'guard')?.cmd ?? (v as FightView).offers[0].cmd : { t: 'prepare', ids: [] });
      const t = performance.now(); r = resume(s); slowest = Math.max(slowest, performance.now() - t);
    }
    expect(r.state).toBe('done'); expect(slowest).toBeLessThan(100);
  });
  it('leaves lives from before command combat to the old resolver', () => {
    const s = life(); delete s.flags['combat:command'];
    expect(runTrigger(s, { kind: 'test:fight', args: [['wolf'], false] }).state).toBe('done');
    expect(s.sys['fight:book']).toBeUndefined();
  });
  it('cannot kill a child or pay one for practice', () => {
    const s = life(3, 40); s.res.health.cur = 5;
    const out = play(s, ['barrow_king'], { deadly: true, pick: (v) => (v.kind === 'prepare' ? { t: 'prepare', ids: [] } : { t: 'strike' }) });
    expect(out.s.status).toBe('active'); expect(out.s.res.health.cur).toBeGreaterThan(0);
    expect(out.s.stats.kills ?? 0).toBe(0);
  });
});

describe('a fight that comes with the passing of time', () => {
  it('stops for the player when a repayment carries the season over', () => {
    let paused = 0;
    for (let seed = 0; seed < 40 && !paused; seed++) {
      const s = life(seed); s.gold = 50; s.debt.amount = 120; s.flags.assassin_contract = 'bandit'; s.clock.slot = 3; s.clock.minute = SEASON_MINUTES - 5;
      const r = runTrigger(s, { kind: 'action', args: ['repay_debt'] });
      if (r.state !== 'paused') continue;
      paused++;
      expect(s.gold).toBe(50); expect(s.debt.amount).toBe(120); expect(s.status).toBe('active');
    }
    expect(paused).toBe(1);
  });
});

describe('a companion who dies', () => {
  it('is never reported as recovering', () => {
    let died = 0;
    for (let seed = 0; seed < 120 && died < 2; seed++) {
      const s = life(seed);
      const n = Object.values(s.npcs).find(x => x.alive)!;
      (s.sys.social ??= { appr: {}, companions: [] } as never);
      (s.sys.social as { companions: string[] }).companions = [n.id];
      runTrigger(s, { kind: 'test:fight', args: [['young_dragon'], true] });
      for (let i = 0; i < 80 && tapeOf(s); i++) { submit(s, tapeOf(s)!.cmds.length, { t: 'auto' }); resume(s); }
      const last = (s.sys.combat as { last: { companions?: string[] } }).last;
      if (s.npcs[n.id].alive) continue;
      died++;
      expect(last.companions!.join(' ')).toContain('has died');
      expect(last.companions!.join(' ')).not.toContain('recover');
    }
    expect(died).toBeGreaterThan(0);
  });
});

describe('an animal that dies', () => {
  it('is never reported as recovering', () => {
    let died = 0;
    for (let seed = 0; seed < 400 && died < 2; seed++) {
      const s = life(seed);
      (s.sys.beasts as { party: unknown[] } | undefined) ??= { party: [], lost: {} } as never;
      (s.sys.beasts as { party: unknown[] }).party.push(makeBeast(s, 'ash_hound'));
      const party = () => (s.sys.beasts as { party: unknown[] }).party.length;
      const had = party();
      runTrigger(s, { kind: 'test:fight', args: [['young_dragon'], true] });
      // the player sends it forward, which automatic play will not do when it is to the death
      for (const cmd of [{ t: 'prepare', ids: [] }, { t: 'switch' }, { t: 'auto' }]) if (tapeOf(s)) { submit(s, tapeOf(s)!.cmds.length, cmd); resume(s); }
      if (party() === had) continue;
      died++;
      const last = (s.sys.combat as { last: { companions?: string[] } }).last;
      expect(last.companions!.join(' ')).toContain('dies');
      expect(last.companions!.join(' ')).not.toContain('recover');
    }
    expect(died).toBeGreaterThan(0);
  });
});
