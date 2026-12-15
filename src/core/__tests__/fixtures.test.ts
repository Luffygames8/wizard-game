/**
 * Full regression on every fixture save (roadmap Phase 13; Phase 1 done-when "every v2 fixture loads with its
 * inventory, gear, potions and progress intact"). The fixtures are real v2 saves written by the original v2.0.0-alpha
 * game (sensible bots, one life per class: early, inside a delve, and ended). Each must migrate to the current
 * version with its contents intact, and a live one must play on without errors.
 */
import { it, expect, describe } from 'vitest';
import { boot } from '../boot';
import { deserialize, serialize, SAVE_VERSION } from '../save';
import { allItems } from '../items';
import { tracks } from '../progress';
import { doAction } from '../actions';
import { choiceViews, choose, closeEvent } from '../events';
import { getBot } from '../../sim/bots';
import { bestEventChoice } from '../../sim/policy';
import { delveAction, inDelve, roomChoice } from '../../sim/bots/common';
import { roomView, chooseRoom, closeRoom, dismissReport } from '../../systems/dungeons';

boot();
const RAW = import.meta.glob('./saves/v2_*.json', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const files = Object.keys(RAW).map(k => k.slice('./saves/'.length)).sort();

describe('fixture saves', () => {
  it('there is a fixture for every launch class, live, mid-delve and ended', () => {
    expect(files.length).toBeGreaterThanOrEqual(12);
    for (const k of ['early', 'delve', 'ended']) expect(files.some(f => f.includes(`_${k}`))).toBe(true);
  });
  for (const f of files) {
    it(`${f} loads with inventory, gear, potions and progress intact, and plays on`, () => {
      const raw = RAW[`./saves/${f}`];
      const old = JSON.parse(raw).run;
      const s = deserialize(raw);
      expect(s.version).toBe(SAVE_VERSION);
      expect(s.hero.name).toBe(old.hero.name); expect(s.gold).toBe(old.gold); expect(s.status).toBe(old.status);
      // every old inventory (pack, alchemy, smithing) still holds the same things
      const have = new Map<string, number>();
      for (const v of allItems(s)) have.set(v.id, (have.get(v.id) ?? 0) + v.qty);
      const want: [string, number][] = [
        ...old.inventory.map((x: { id: string; qty: number }) => [x.id, x.qty] as [string, number]),
        ...Object.entries((old.sys.alchemy?.potions ?? {}) as Record<string, number>),
        ...Object.entries((old.sys.alchemy?.ingredients ?? {}) as Record<string, number>),
        ...Object.entries((old.sys.smithing?.materials ?? {}) as Record<string, number>),
      ].filter(([, n]) => n > 0);
      for (const [id, n] of want) expect(have.get(id) ?? 0, `${f}: ${id}`).toBeGreaterThanOrEqual(n);
      const gear = (old.sys.smithing?.gear ?? []) as { uid: string; tpl: string }[];
      for (const g of gear) expect(allItems(s).some(v => v.ref.endsWith(g.uid) || v.id === g.tpl), `${f}: gear ${g.uid}`).toBe(true);
      // progress: every rank kept
      for (const [k, t] of Object.entries((old.sys.progress ?? {}) as Record<string, { rank: number }>)) expect(tracks(s)[k]?.rank ?? -1, `${f}: ${k}`).toBe(t.rank);
      if (old.sys.dungeons?.delve) expect(s.gameMode).toBe('dungeon');
      if (s.status === 'ended') { expect(s.result?.kind).toBe(old.result.kind); return; }
      // a live save keeps playing on the current rules
      const bot = getBot(`sensible_${s.hero.class}`); const ctx = { rng: { rng: 99 }, mem: {} };
      const turn = s.clock.turn; let fails = 0;
      for (let step = 0; step < 400 && s.status === 'active'; step++) {
        if (s.victoryChoice) { doAction(s, 'victory_end'); continue; }
        if (s.pending) { if (s.pending.result) { closeEvent(s); continue; } const v = choiceViews(s); if (!v.some(x => x.enabled)) { closeEvent(s); continue; } choose(s, bestEventChoice(s, v, bot.weights)); continue; }
        if (inDelve(s)) { const rv = roomView(s); if (rv) { if (rv.result) closeRoom(s); else chooseRoom(s, roomChoice(s, rv, bot.weights)); continue; } }
        if ((s.sys.dungeons as { report?: unknown } | undefined)?.report) dismissReport(s);
        const d = inDelve(s) ? delveAction(s) : bot.act(s, ctx);
        if (doAction(s, d.id, d.params).ok) fails = 0; else if (++fails >= 3) { doAction(s, 'end_season'); fails = 0; }
      }
      expect(s.clock.turn).toBeGreaterThan(turn);
      expect(() => deserialize(serialize(s))).not.toThrow();
    });
  }
});
