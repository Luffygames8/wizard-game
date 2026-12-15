/**
 * v11 fixture saves (captured from the code as it was before the v12 removal pass; see scripts/capture-v11-fixtures.ts).
 * These are the regression net for every later migration. Each fixture is compared with its OWN raw v11 JSON, so the
 * "kept" checks keep working after the save version moves on. The calamity-specific block describes v11 and is replaced
 * in the removal pass (listed in the phase report).
 */
import { it, expect, describe } from 'vitest';
import { boot } from '../boot';
import { deserialize, serialize, SAVE_VERSION } from '../save';
import { allItems } from '../items';
import { tracks } from '../progress';
import { doAction } from '../actions';
import { choiceViews, choose, closeEvent } from '../events';
import { ageYears } from '../clock';
import { getBot } from '../../sim/bots';
import { bestEventChoice } from '../../sim/policy';
import { delveAction, inDelve, roomChoice } from '../../sim/bots/common';
import { roomView, chooseRoom, closeRoom, dismissReport } from '../../systems/dungeons';

boot();
const RAW = import.meta.glob('./saves/v11_*.json', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const files = Object.keys(RAW).map(k => k.slice('./saves/'.length)).sort();
const raw = (f: string) => RAW[`./saves/${f}`];
const old = (f: string) => JSON.parse(raw(f)).run;
const has = (name: string) => files.find(f => f === `v11_${name}.json`)!;

describe('v11 fixtures: coverage', () => {
  it('cover childhood, enrolment, academic progress, graduation, guild, a delve, all four calamity chains, victories and endings', () => {
    for (const n of ['child_age7', 'child_age12_elf', 'student_enrolled_wizard', 'student_year3', 'graduate_blacksmith', 'guild_adult_swordsman',
      'elder_blacksmith', 'delve_beast_tamer', 'regional_chain_progress', 'chain_lich_mid', 'chain_void_mid', 'chain_dragon_mid', 'chain_plague_mid',
      'calamity_stage2_no_chain', 'calamity_not_started', 'victory_prompt_open', 'victory_then_ended', 'ended_death', 'ended_calamity_forced']) {
      expect(files, n).toContain(`v11_${n}.json`);
    }
  });
  it('every fixture really is a version 11 save', () => {
    for (const f of files) expect(JSON.parse(raw(f)).version, f).toBe(11);
  });
});

describe('v11 fixtures: load, keep their contents, and play on', () => {
  for (const f of files) {
    it(`${f} loads with its identity, inventory, ranks and records intact`, () => {
      const o = old(f);
      const s = deserialize(raw(f));
      expect(s.version).toBe(SAVE_VERSION);
      expect(s.hero.name).toBe(o.hero.name); expect(s.hero.class).toBe(o.hero.class); expect(s.hero.race).toBe(o.hero.race);
      expect(s.gold).toBe(o.gold); expect(s.status).toBe(o.status); expect(s.clock.turn).toBe(o.clock.turn);
      expect(s.hero.ageSeasons).toBe(o.hero.ageSeasons);
      // inventory (pack, potions, ingredients, materials) and gear
      const have = new Map<string, number>();
      for (const v of allItems(s)) have.set(v.id, (have.get(v.id) ?? 0) + v.qty);
      const want: [string, number][] = [
        ...(o.inventory ?? []).map((x: { id: string; qty: number }) => [x.id, x.qty] as [string, number]),
        ...Object.entries((o.sys.alchemy?.potions ?? {}) as Record<string, number>),
        ...Object.entries((o.sys.alchemy?.ingredients ?? {}) as Record<string, number>),
        ...Object.entries((o.sys.smithing?.materials ?? {}) as Record<string, number>),
      ].filter(([, n]) => n > 0);
      for (const [id, n] of want) expect(have.get(id) ?? 0, `${f}: ${id}`).toBeGreaterThanOrEqual(n);
      for (const [k, t] of Object.entries((o.sys.progress ?? {}) as Record<string, { rank: number }>)) expect(tracks(s)[k]?.rank ?? -1, `${f}: ${k}`).toBe(t.rank);
      // story records: every chain with its step, every secured victory, every ending
      for (const [c, step] of Object.entries(o.chains as Record<string, string>)) expect(s.chains[c], `${f}: chain ${c}`).toBe(step);
      if (o.victory) expect(s.victory?.path).toBe(o.victory.path);
      if (o.result) { expect(s.result?.kind).toBe(o.result.kind); expect(s.result?.path).toBe(o.result.path); expect(s.result?.cause).toBe(o.result.cause); }
      // academic records
      const oi = o.sys.institutions as { academy?: { id: string; year?: number; credits: number }; graduated?: string[] } | undefined;
      const si = s.sys.institutions as typeof oi;
      if (oi?.academy) { expect(si?.academy?.id).toBe(oi.academy.id); expect(si?.academy?.credits).toBe(oi.academy.credits); }
      if (oi?.graduated?.length) expect(si?.graduated).toEqual(oi.graduated);
      // a round trip never loses the save
      expect(() => deserialize(serialize(s))).not.toThrow();
    });
  }

  for (const f of files.filter(x => !x.includes('ended'))) {
    it(`${f} plays on without errors`, () => {
      const s = deserialize(raw(f));
      const bot = getBot(`sensible_${s.hero.class || 'wizard'}`); const ctx = { rng: { rng: 77 }, mem: {} };
      const turn = s.clock.turn; let fails = 0;
      for (let step = 0; step < 250 && s.status === 'active'; step++) {
        if (s.pending) {
          if (s.pending.result) { closeEvent(s); continue; }
          const v = choiceViews(s); if (!v.some(x => x.enabled)) { closeEvent(s); continue; }
          choose(s, bestEventChoice(s, v, bot.weights)); continue;
        }
        if (s.victoryChoice) { doAction(s, 'victory_continue'); continue; }
        if (inDelve(s)) { const rv = roomView(s); if (rv) { if (rv.result) closeRoom(s); else chooseRoom(s, roomChoice(s, rv, bot.weights)); continue; } }
        if ((s.sys.dungeons as { report?: unknown } | undefined)?.report) dismissReport(s);
        const d = inDelve(s) ? delveAction(s) : bot.act(s, ctx as never);
        if (doAction(s, d.id, d.params).ok) fails = 0; else if (++fails >= 3) { doAction(s, 'end_season'); fails = 0; }
      }
      expect(s.clock.turn).toBeGreaterThanOrEqual(turn);
      expect(() => deserialize(serialize(s))).not.toThrow();
    });
  }
});

describe('v11 fixtures: states a later migration must understand', () => {
  it('the child saves are still in childhood mode at the ages they were played to', () => {
    expect(ageYears(deserialize(raw(has('child_age7'))))).toBe(7);
    expect(ageYears(deserialize(raw(has('child_age12_elf'))))).toBe(12);
  });
  it('the student fixtures are enrolled, the year-3 student is in year 3 or later, and the graduate has a record', () => {
    for (const n of ['student_enrolled_wizard', 'student_enrolled_swordsman']) expect((old(has(n)).sys.institutions as { academy?: unknown }).academy, n).toBeTruthy();
    expect((old(has('student_year3')).sys.institutions as { academy: { year: number } }).academy.year).toBeGreaterThanOrEqual(3);
    expect((old(has('graduate_blacksmith')).sys.institutions as { graduated: string[] }).graduated.length).toBeGreaterThan(0);
  });
  it('victory states: the prompt is open in one save, and the other is a win that ended after living on', () => {
    expect(old(has('victory_prompt_open')).victoryChoice).toBe(true);
    expect(old(has('victory_prompt_open')).victory.path).toBeTruthy();
    expect(old(has('victory_then_ended')).result.kind).toBe('win');
  });
  it('the live delve and the regional quest are not calamity states', () => {
    expect(deserialize(raw(has('delve_beast_tamer'))).gameMode).toBe('dungeon');
    expect(Object.keys(old(has('regional_chain_progress')).chains).length).toBeGreaterThan(0);
  });
});

/**
 * v11 ONLY. These describe the Calamity machinery that the v12 removal pass deletes. In that pass each is REPLACED by a check that the old
 * state is gone and that the chain and its step survive (listed in the phase report).
 */
describe('v11 fixtures: calamity state as it was (replaced in the v12 removal pass)', () => {
  const CHAIN: Record<string, string> = { lich_ascendant: 'chain_lich', void_rift: 'chain_void', dragon_war: 'chain_dragon', plague_of_silence: 'chain_plague' };
  for (const n of ['lich', 'void', 'dragon', 'plague']) {
    it(`chain_${n}_mid: a started calamity with its counter chain in progress`, () => {
      const o = old(has(`chain_${n}_mid`));
      expect(CHAIN[o.calamity.id]).toBe(`chain_${n}`);
      expect(o.calamity.started).toBe(true);
      expect(o.chains[`chain_${n}`]).toBeTruthy(); expect(o.chains[`chain_${n}`]).not.toBe('done');
    });
  }
  it('calamity_stage2_no_chain runs at stage 2 or more; calamity_not_started has not begun; the forced ending is a calamity loss', () => {
    expect(old(has('calamity_stage2_no_chain')).calamity.stage).toBeGreaterThanOrEqual(2);
    expect(old(has('calamity_not_started')).calamity.started).toBe(false);
    expect(old(has('ended_calamity_forced')).result.cause).toBe('calamity');
  });
});
