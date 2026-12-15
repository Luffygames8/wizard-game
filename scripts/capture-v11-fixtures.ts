/**
 * HISTORICAL TOOL: this only runs against the code as it was at commit 17aa66b (SAVE_VERSION 11, before the v12 removal pass), because it
 * reads `s.calamity`. Check that commit out to regenerate the fixtures. Captures real v11 fixture saves from the CURRENT code (before the v12 removal pass), for migration regression tests.
 * Usage: npx vite-node scripts/capture-v11-fixtures.ts
 * Output: src/core/__tests__/saves/v11_*.json (SaveFile text, written with serialize()).
 * Every fixture is a real life played by the bots or by scripted childhood play; nothing is hand-edited
 * EXCEPT the one that is labelled "forced" below (a doom clock pushed to its maximum to get a genuine calamity ending).
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { boot } from '../src/core/boot';
import { newRun } from '../src/core/run';
import { serialize, deserialize, SAVE_VERSION } from '../src/core/save';
import { doAction, actionMenu } from '../src/core/actions';
import { choiceViews, choose, closeEvent } from '../src/core/events';
import { ageYears } from '../src/core/clock';
import { getBot } from '../src/sim/bots';
import { bestEventChoice } from '../src/sim/policy';
import { delveAction, inDelve, roomChoice } from '../src/sim/bots/common';
import { roomView, chooseRoom, closeRoom, dismissReport } from '../src/systems/dungeons';
import { metaFor } from '../src/sim/sim';
import { activeChains } from '../src/sim/world';
import type { RunState } from '../src/core/state';

boot();
const OUT = 'src/core/__tests__/saves';
mkdirSync(OUT, { recursive: true });
if (SAVE_VERSION !== 11) throw new Error(`this script must run against SAVE_VERSION 11, found ${SAVE_VERSION}`);

const ONLY = process.env.ONLY?.split(',');
const want = (n: string) => !ONLY || ONLY.includes(n);
const written: string[] = [];
function save(name: string, s: RunState, why: string) {
  writeFileSync(`${OUT}/v11_${name}.json`, serialize(s, 0));
  written.push(`${name}: ${why} (age ${ageYears(s)}, turn ${s.clock.turn}, mode ${s.gameMode}, status ${s.status})`);
}

/** One bot step. Returns false when nothing more can be done. */
function step(s: RunState, bot: ReturnType<typeof getBot>, ctx: { rng: { rng: number }; mem: Record<string, unknown> }, st: { fails: number }) {
  if (s.pending) {
    if (s.pending.result) { closeEvent(s); return; }
    const v = choiceViews(s);
    if (!v.some(x => x.enabled)) { closeEvent(s); return; }
    choose(s, bestEventChoice(s, v, bot.weights)); return;
  }
  if (s.victoryChoice) { doAction(s, 'victory_continue'); return; }
  if (inDelve(s)) { const rv = roomView(s); if (rv) { if (rv.result) closeRoom(s); else chooseRoom(s, roomChoice(s, rv, bot.weights)); return; } }
  if ((s.sys.dungeons as { report?: unknown } | undefined)?.report) dismissReport(s);
  const d = inDelve(s) ? delveAction(s) : bot.act(s, ctx as never);
  if (doAction(s, d.id, d.params).ok) st.fails = 0; else if (++st.fails >= 3) { doAction(s, 'end_season'); st.fails = 0; }
}
/** Drive an adult life with the class bot until `done(s)` or the step cap. */
function drive(s: RunState, done: (s: RunState) => boolean, max = 6000, botId = `sensible_${s.hero.class}`) {
  const bot = getBot(botId); const ctx = { rng: { rng: s.seed ^ 0x5eed }, mem: {} }; const st = { fails: 0 };
  for (let i = 0; i < max && s.status === 'active' && !done(s); i++) step(s, bot, ctx, st);
  return done(s);
}
const adult = (cls: string, seed: number, o: Record<string, unknown> = {}) =>
  newRun({ mode: 'custom', seed, class: cls, race: 'human', startAge: 16, ...o }, metaFor('all'));

/** Scripted childhood play (as in childhood.test.ts). */
function playChild(s: RunState, age: number) {
  const prefer = ['child_lessons', 'child_play', 'child_chores', 'child_wander'];
  for (let i = 0; i < 600 && ageYears(s) < age && s.status === 'active'; i++) {
    if (s.pending) { if (s.pending.result) closeEvent(s); else choose(s, Math.max(0, choiceViews(s).findIndex(c => c.enabled))); continue; }
    const menu = actionMenu(s).filter(a => a.ok && a.category === 'childhood' && a.id !== 'come_of_age');
    const pick = prefer.map(p => menu.find(m => m.id === p)).find(Boolean) ?? menu.find(m => m.id === 'child_grow') ?? menu[0];
    if (!pick) break;
    if (pick.options?.length) doAction(s, pick.id, pick.options.find(o => o.ok)!.params); else doAction(s, pick.id);
  }
}

// ---------------------------------------------------------------- childhood
if (want('child_age7')) { const s = newRun({ mode: 'custom', seed: 3, race: 'human', family: undefined }, metaFor('all')); playChild(s, 7); save('child_age7', s, 'born, played to 7 (childhood mode)'); }
if (want('child_age12_elf')) { const s = newRun({ mode: 'custom', seed: 11, race: 'elf' }, metaFor('all')); playChild(s, 12); save('child_age12_elf', s, 'born, played to 12 (elf)'); }

// ---------------------------------------------------------------- academic progression (adult starts, enrolled by bot-like script)
/** Try several seeds until `want` holds; save the first match. */
function find(name: string, why: string, mk: (seed: number) => RunState, wantFn: (s: RunState) => boolean, seeds = 24, max = 6000, botId?: string) {
  if (!want(name)) return null;
  for (let seed = 1; seed <= seeds; seed++) {
    const s = mk(seed);
    if (drive(s, wantFn, max, botId ?? `sensible_${s.hero.class}`)) { save(name, s, why); return s; }
  }
  console.warn(`!! could not capture ${name} (${why}) in ${seeds} seeds`);
  return null;
}

const inAcademy = (s: RunState) => s.gameMode === 'academy';
const hasGrad = (s: RunState) => ((s.sys.institutions as { graduated?: string[] } | undefined)?.graduated?.length ?? 0) > 0;

// Enrolled student mid-term: start a life that is a student (the bots enrol themselves in academies in their early seasons)
find('student_enrolled_wizard', 'adult wizard inside an academy term', seed => adult('wizard', seed), inAcademy, 24, 3000);
find('student_enrolled_swordsman', 'adult swordsman inside an academy term', seed => adult('swordsman', seed), inAcademy, 24, 3000);

// ---------------------------------------------------------------- guild / contracts / life stages
find('guild_adult_swordsman', 'swordsman mid-life with guild standing', seed => adult('swordsman', seed), s => ageYears(s) >= 30 && !!s.sys.institutions, 12, 8000);
find('elder_blacksmith', 'old blacksmith (60+)', seed => adult('blacksmith', seed), s => ageYears(s) >= 60, 12, 12000);
find('delve_beast_tamer', 'beast tamer inside a dungeon delve', seed => adult('beast_tamer', seed), s => inDelve(s) && !s.pending, 24, 8000);

// ---------------------------------------------------------------- calamity states
const CHAIN_OF: Record<string, string> = { lich_ascendant: 'chain_lich', void_rift: 'chain_void', dragon_war: 'chain_dragon', plague_of_silence: 'chain_plague' };
for (const [cal, chain] of Object.entries(CHAIN_OF)) {
  if (!want(`chain_${chain.slice(6)}_mid`)) continue;
  let got = false;
  for (const cls of ['wizard', 'swordsman', 'alchemist', 'beast_tamer', 'blacksmith']) {
    for (let seed = 1; seed <= 60 && !got; seed++) {
      const s = adult(cls, seed);
      if (s.calamity.id !== cal) continue;
      const mid = (x: RunState) => { const c = x.chains[chain]; return !!c && c !== 'done' && x.calamity.started; };
      if (drive(s, mid, 8000)) { save(`chain_${chain.slice(6)}_mid`, s, `${cal}: counter-chain in progress at step "${s.chains[chain]}", doom ${s.calamity.doom.toFixed(0)}`); got = true; }
    }
    if (got) break;
  }
  if (!got) console.warn(`!! could not capture a mid-chain life for ${cal}`);
}
find('calamity_stage2_no_chain', 'calamity running at stage >= 2 with no counter chain started', seed => adult('swordsman', seed), s => s.calamity.started && s.calamity.stage >= 2 && Object.keys(s.chains).every(k => !k.startsWith('chain_') || s.chains[k] === undefined), 30, 9000, 'pure_study');
find('calamity_not_started', 'young adult before the calamity trigger', seed => adult('wizard', seed), s => ageYears(s) >= 17 && !s.calamity.started, 4, 400);


// ---------------------------------------------------------------- academic progression: enrolled to graduation, and a student in a later year
if (want('graduate_wizard') || want('student_year3')) {
  const inYear = (s: RunState, y: number) => ((s.sys.institutions as { academy?: { year?: number } } | undefined)?.academy?.year ?? 0) >= y;
  let g = false, y3 = false;
  for (const cls of ['wizard', 'swordsman', 'alchemist', 'beast_tamer', 'blacksmith']) {
    for (let seed = 1; seed <= 40 && !(g && y3); seed++) {
      const s = adult(cls, seed);
      if (!drive(s, inAcademy, 3000)) continue;
      if (!y3 && drive(s, x => inAcademy(x) && inYear(x, 3), 4000)) { save('student_year3', s, `${cls} in academic year ${(s.sys.institutions as any).academy.year}`); y3 = true; }
      if (!g && drive(s, hasGrad, 6000)) { save('graduate_' + cls, s, `${cls} with a graduation record`); g = true; }
    }
    if (g && y3) break;
  }
  if (!g) console.warn('!! could not capture a graduate');
  if (!y3) console.warn('!! could not capture a year-3 student');
}

// ---------------------------------------------------------------- regional (non-calamity) quest progress
find('regional_chain_progress', 'a regional chain (not a calamity chain) in progress', seed => adult('swordsman', seed),
  s => activeChains(s).some(c => !c.calamity), 30, 9000);

// ---------------------------------------------------------------- victories
// drive() auto-continues the prompt, so capture the pending moment with a custom loop
if (want('victory_prompt_open')) {
  let done = false;
  for (const cls of ['beast_tamer', 'blacksmith', 'swordsman']) {
    for (let seed = 1; seed <= 40 && !done; seed++) {
      const s = adult(cls, seed); const bot = getBot(`sensible_${cls}`); const ctx = { rng: { rng: s.seed ^ 0x5eed }, mem: {} }; const st = { fails: 0 };
      for (let i = 0; i < 14000 && s.status === 'active'; i++) {
        if (s.victoryChoice) {
          save('victory_prompt_open', s, 'victory secured, end-or-continue prompt open'); done = true;
          // the same life, after choosing to live on and playing a while longer
          const c = deserialize(serialize(s, 0)); if (c.pending?.result) closeEvent(c); doAction(c, 'victory_continue');
          const b2 = getBot(`sensible_${cls}`); const x2 = { rng: { rng: c.seed ^ 0xbeef }, mem: {} }; const f2 = { fails: 0 };
          for (let k = 0; k < 40 && c.status === 'active'; k++) step(c, b2, x2, f2);
          if (c.status === 'active') save('victory_continued', c, 'victory secured earlier, the life lives on (still active)');
          for (let k = 0; k < 4000 && c.status === 'active'; k++) step(c, b2, x2, f2);
          save('victory_then_ended', c, 'victory secured earlier, then the life ended (counted as a win)'); break;
        }
        step(s, bot, ctx, st);
      }
    }
    if (done) break;
  }
  if (!done) console.warn('!! could not capture victory_prompt_open');
}

// ---------------------------------------------------------------- endings
find('ended_death', 'a life that ended in a loss', seed => adult('wizard', seed), s => s.status === 'ended' && s.result?.kind === 'loss', 40, 14000, 'combat_heavy');
if (want('ended_calamity_forced')) {
  // FORCED: take a real life with a started calamity, push doom to its maximum, and let the engine's own loss check end it
  for (let seed = 1; seed <= 40; seed++) {
    const s = adult('swordsman', seed);
    if (!drive(s, x => x.calamity.started, 6000)) continue;
    s.calamity.doom = 1e6; doAction(s, 'end_season');
    if (s.status === 'ended') { save('ended_calamity_forced', s, 'FORCED doom clock; ended by the real calamity loss check'); break; }
  }
}

console.log(written.join('\n'));
console.log(`\n${written.length} fixtures written to ${OUT}`);
