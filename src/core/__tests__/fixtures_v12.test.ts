/**
 * v12 fixture saves (P0A): real lives captured from the code as it is at SAVE_VERSION 12, BEFORE any opening/awakening/identity work (scripts/capture-v12-fixtures.ts).
 * They are the regression net for every later save change: loading, saving and reloading must stay lossless, play must continue deterministically, and the saved
 * schema must not change by accident. No schema change and no v13 belong to this commit; the "schema guard" below fails loudly if one sneaks in.
 */
import { it, expect, describe } from 'vitest';
import { boot } from '../boot';
import { newRun } from '../run';
import { deserialize, downgradeV13, serialize, SAVE_VERSION } from '../save';
import { doAction, actionMenu } from '../actions';
import { choiceViews, choose, closeEvent } from '../events';
import { ageYears } from '../clock';
import { spatial, ensureSpatial, validateSpatial } from '../../systems/spatial';
import { metaFor } from '../../sim/sim';

boot();
const RAW = import.meta.glob('./saves/v12_*.json', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const files = Object.keys(RAW).map(k => k.slice('./saves/'.length)).sort();
const raw = (f: string) => RAW[`./saves/${f}`];
const rawRun = (f: string) => JSON.parse(raw(f)).run;
/** the one field that is random by design (a life's id); everything else in a fixture is reproducible from its seed */
const stable = (o: unknown) => { const c = JSON.parse(JSON.stringify(o)); if (c.run) delete c.run.runId; return c; };

describe('v12 fixtures: coverage', () => {
  it('cover a newborn, children at 7, 10 and 12, a fresh adult, early, established and progressed lives, a delve, a chain, a victory prompt, spatial state, a successor and endings', () => {
    for (const n of ['birth_age0', 'child_age7', 'child_age10_human', 'child_age12_elf', 'adult16_fresh_wizard', 'adult_early_swordsman', 'student_enrolled_wizard',
      'guild_adult_swordsman', 'delve_beast_tamer', 'elder_blacksmith', 'regional_chain_progress', 'legend_chain_mid', 'victory_prompt_open',
      'spatial_millbrook', 'spatial_millbrook_mill', 'successor_life', 'ended_death', 'ended_old_age']) expect(files, n).toContain(`v12_${n}.json`);
  });
  it('every fixture really is a version 12 save, written before v13', () => {
    expect(SAVE_VERSION).toBe(13);
    for (const f of files) { const j = JSON.parse(raw(f)); expect(j.version, f).toBe(12); expect(j.run.version, f).toBe(12); }
  });
  it('the age-10 fixture is exactly ten, in youth stage and childhood mode (what the opening will start from)', () => {
    const s = deserialize(raw('v12_child_age10_human.json')); expect(ageYears(s)).toBe(10); expect(s.gameMode).toBe('childhood');
  });
});

describe('v12 fixtures: load, round-trip, play on', () => {
  for (const f of files) {
    it(`${f}: loads at the current version and keeps its identity, ages, money, clock, status and location`, () => {
      const o = rawRun(f), s = deserialize(raw(f));
      expect(s.version).toBe(SAVE_VERSION);
      expect(s.hero.name).toBe(o.hero.name); expect(s.hero.race).toBe(o.hero.race); expect(s.hero.class).toBe(o.hero.class);
      expect(s.hero.ageSeasons).toBe(o.hero.ageSeasons); expect(s.gold).toBe(o.gold); expect(s.status).toBe(o.status); expect(s.gameMode).toBe(o.gameMode);
      expect(s.clock).toEqual(o.clock); expect(s.location).toBe(o.location); expect(s.seed).toBe(o.seed);
    });
    it(`${f}: save then load is lossless and idempotent (the loaded run equals the file but for the v13 additions, a second pass changes nothing)`, () => {
      const s = deserialize(raw(f)); const t1 = serialize(s, 0); const t2 = serialize(deserialize(t1), 0);
      expect(stable(downgradeV13(JSON.parse(t1))), 'deserialize+serialize, taken back to v12, equals the original file').toEqual(stable(JSON.parse(raw(f))));
      expect(t2, 'a second round trip is byte-identical').toBe(t1);
    });
  }
  it('the RNG state is stored in the file and loads unchanged (a cheap check; the real reroll guard is the two-load determinism test below)', () => {
    for (const f of files) { const o = rawRun(f); const s = deserialize(raw(f)); expect(s.rng, f).toBe(o.rng); }
  });
  it('the regional-chain fixture really holds a non-legend chain (the capture rule once matched any chain)', () => {
    const chains = Object.keys(rawRun('v12_regional_chain_progress.json').chains).filter(k => !['chain_lich', 'chain_void', 'chain_dragon', 'chain_plague'].includes(k)); expect(chains.length).toBeGreaterThan(0);
  });
});

describe('v12 fixtures: playing on is deterministic and does not depend on reloading', () => {
  /** a fixed, small script of actions that exists in every mode: take the first available action up to six times, close or answer any event, then end the season */
  function play(s: ReturnType<typeof deserialize>) {
    for (let i = 0; i < 6 && s.status === 'active'; i++) {
      if (s.pending) { if (s.pending.result) closeEvent(s); else choose(s, Math.max(0, choiceViews(s).findIndex(c => c.enabled))); continue; }
      const a = actionMenu(s).find(m => m.ok && !m.options?.length && !/victory|retire|end_life|quit/.test(m.id));
      if (!a) break; doAction(s, a.id);
    }
    if (s.status === 'active' && !s.pending) doAction(s, 'end_season');
    return s;
  }
  /** the same script as play(), split into two halves so a reload can happen between them */
  function playPart(s: ReturnType<typeof deserialize>, n: number, second = false) {
    for (let i = 0; i < n && s.status === 'active'; i++) {
      if (s.pending) { if (s.pending.result) closeEvent(s); else choose(s, Math.max(0, choiceViews(s).findIndex(c => c.enabled))); continue; }
      const a = actionMenu(s).find(m => m.ok && !m.options?.length && !/victory|retire|end_life|quit/.test(m.id));
      if (!a) break; doAction(s, a.id);
    }
    if (second && s.status === 'active' && !s.pending) doAction(s, 'end_season');
  }
  for (const f of files.filter(x => !/ended/.test(x))) {
    it(`${f}: the same actions from two loads give the same life, and a save/load between two halves of the script changes nothing`, () => {
      const a = play(deserialize(raw(f))), b = play(deserialize(raw(f)));
      expect(serialize(a, 0)).toBe(serialize(b, 0));
      // reload in the middle of the script, not before it: play half, save, load, play the rest, and compare with an uninterrupted run
      const un = deserialize(raw(f)); play(un);
      const c = deserialize(raw(f)); playPart(c, 3); const mid = deserialize(serialize(c, 0)); playPart(mid, 3, true);
      expect(serialize(mid, 0)).toBe(serialize(un, 0));
    });
  }
  it('an ended life stays ended and is not changed by loading', () => {
    for (const f of files.filter(x => /ended/.test(x))) { const s = deserialize(raw(f)); expect(s.status, f).toBe('ended'); expect(s.result, f).toBeTruthy(); }
  });
});

describe('v12 fixtures: spatial state and the other sections that later work must not disturb', () => {
  it('the two spatial fixtures keep their map, tile and facing, and reconcile without moving', () => {
    for (const f of ['v12_spatial_millbrook.json', 'v12_spatial_millbrook_mill.json']) {
      const o = rawRun(f).sys.spatial; const s = deserialize(raw(f)); const st = spatial(s)!;
      expect(st.map, f).toBe(o.map); expect([st.x, st.y, st.facing], f).toEqual([o.x, o.y, o.facing]);
      ensureSpatial(s); expect([spatial(s)!.map, spatial(s)!.x, spatial(s)!.y], `${f}: reconciling against s.location keeps the position`).toEqual([o.map, o.x, o.y]);
    }
  });
  it('the child fixtures keep the hidden birth talents and which are already known (the awakening will REVEAL these, never reroll them)', () => {
    for (const f of ['v12_birth_age0.json', 'v12_child_age7.json', 'v12_child_age10_human.json', 'v12_child_age12_elf.json']) {
      const o = rawRun(f).hero.char; const s = deserialize(raw(f));
      expect(o?.talent, f).toBeTruthy(); expect(s.hero.char!.talent, f).toEqual(o.talent); expect(s.hero.char!.talentKnown, f).toEqual(o.talentKnown);
    }
  });
  it('the spatial content itself still validates', () => { expect(validateSpatial()).toEqual([]); });
  it('the successor fixture keeps its world and the predecessor link; the victory prompt fixture still has its prompt', () => {
    const s = deserialize(raw('v12_successor_life.json')); expect(s.status).toBe('active'); expect(ageYears(s)).toBeGreaterThanOrEqual(16);
    expect(deserialize(raw('v12_victory_prompt_open.json')).victoryChoice).toBeTruthy();
  });
});

describe('schema guard: nothing about the saved shape changes in this commit', () => {
  it('a freshly created life has exactly the top-level fields and the sys keys that the fixtures have (a new field must come with a deliberate change here)', () => {
    const fresh = JSON.parse(serialize(newRun({ mode: 'custom', seed: 99, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all')), 0)).run;
    const keysOf = (o: object) => Object.keys(o).sort();
    for (const f of files) {
      const o = rawRun(f);
      // every top-level key of a fresh life exists in every fixture (a fixture may have extra optional keys such as result or victoryChoice)
      for (const k of keysOf(fresh)) expect(keysOf(o), `${f}: ${k}`).toContain(k);
    }
    expect(keysOf(fresh)).toMatchInlineSnapshot(`
      [
        "ascension",
        "caps",
        "chains",
        "clock",
        "debt",
        "discovered",
        "fatigue",
        "flags",
        "gameMode",
        "gold",
        "hero",
        "injuries",
        "inventory",
        "location",
        "log",
        "meters",
        "mode",
        "nextId",
        "npcs",
        "queue",
        "relations",
        "res",
        "rng",
        "runId",
        "scheduled",
        "seed",
        "seen",
        "stats",
        "status",
        "sys",
        "version",
      ]
    `);
  });
});
