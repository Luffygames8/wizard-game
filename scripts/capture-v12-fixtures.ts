/**
 * Captures real v12 fixture saves from the CURRENT code (SAVE_VERSION 12) as the regression net for every later save change (P0A: before any v13 or new
 * state). Run:  npx vite-node scripts/capture-v12-fixtures.ts     (ONLY=a,b limits it). Output: src/core/__tests__/saves/v12_*.json.
 * Every fixture is a real life (played by the bots or by scripted childhood and spatial play); NOTHING is hand-edited. Fixtures are committed and never regenerated
 * casually: a later regeneration would change them. This tool was derived from capture-v11-fixtures.ts, which captured the v11 set.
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
import { LEGEND_CHAINS } from '../src/core/save';
import type { RunState } from '../src/core/state';
import { advanceMinutes } from '../src/core/clock';
import { enterMap, step as walk, ensureSpatial } from '../src/systems/spatial';
import { successors, succeed } from '../src/systems/succession';

boot();
const OUT = 'src/core/__tests__/saves';
mkdirSync(OUT, { recursive: true });
if (SAVE_VERSION !== 12) throw new Error(`this script must run against SAVE_VERSION 12, found ${SAVE_VERSION}`);

const ONLY = process.env.ONLY?.split(',');
const want = (n: string) => !ONLY || ONLY.includes(n);
const written: string[] = [];
function save(name: string, s: RunState, why: string) {
  writeFileSync(`${OUT}/v12_${name}.json`, serialize(s, 0));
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

// ---------------------------------------------------------------- EARLY lives
if (want('birth_age0')) save('birth_age0', newRun({ mode: 'custom', seed: 5, race: 'human' }, metaFor('all')), 'a newborn, nothing played (childhood mode, age 0)');
if (want('child_age7')) save('child_age7', (() => { const s = newRun({ mode: 'custom', seed: 3, race: 'human' }, metaFor('all')); playChild(s, 7); return s; })(), 'born, played to 7 (childhood mode)');
if (want('child_age10_human')) save('child_age10_human', (() => { const s = newRun({ mode: 'custom', seed: 21, race: 'human' }, metaFor('all')); playChild(s, 10); return s; })(), 'born, played to exactly 10 (the age the new opening starts at; youth stage, childhood mode, academy open)');
if (want('child_age12_elf')) save('child_age12_elf', (() => { const s = newRun({ mode: 'custom', seed: 11, race: 'elf' }, metaFor('all')); playChild(s, 12); return s; })(), 'born, played to 12 (elf)');
if (want('adult16_fresh_wizard')) save('adult16_fresh_wizard', adult('wizard', 7), 'a fresh adult of 16 (the current start of Explore Millbrook), nothing played');
find('adult_early_swordsman', 'a swordsman in his first adult seasons (age 17-18)', seed => adult('swordsman', seed), s => ageYears(s) >= 17, 6, 800);

// ---------------------------------------------------------------- ESTABLISHED lives
find('student_enrolled_wizard', 'adult wizard inside an academy term', seed => adult('wizard', seed), inAcademy, 40, 9000);
find('guild_adult_swordsman', 'swordsman mid-life with guild standing (30+)', seed => adult('swordsman', seed), s => ageYears(s) >= 30 && !!s.sys.institutions, 12, 8000);
find('graduate_any', 'a life with a graduation record', seed => adult(['wizard', 'swordsman', 'alchemist', 'beast_tamer', 'blacksmith'][seed % 5], seed), hasGrad, 10, 6000);
find('delve_beast_tamer', 'beast tamer inside a dungeon delve', seed => adult('beast_tamer', seed), s => inDelve(s) && !s.pending, 24, 8000);

// ---------------------------------------------------------------- PROGRESSED lives
find('elder_blacksmith', 'old blacksmith (60+)', seed => adult('blacksmith', seed), s => ageYears(s) >= 60, 12, 12000);
find('regional_chain_progress', 'a regional chain in progress', seed => adult('swordsman', seed), s => activeChains(s).some(c => !LEGEND_CHAINS.includes(c.id)), 30, 9000);
if (want('legend_chain_mid')) {
  let got = false;
  for (const cls of ['wizard', 'swordsman', 'alchemist', 'beast_tamer', 'blacksmith']) {
    for (let seed = 1; seed <= 30 && !got; seed++) {
      const s = adult(cls, seed);
      if (drive(s, x => Object.entries(x.chains).some(([k, v]) => k.startsWith('chain_') && v && v !== 'done'), 9000)) { save('legend_chain_mid', s, `a legendary counter-chain in progress (${Object.entries(s.chains).filter(([k, v]) => k.startsWith('chain_') && v && v !== 'done').map(([k, v]) => `${k}:${v}`).join(', ')})`); got = true; }
    }
    if (got) break;
  }
  if (!got) console.warn('!! could not capture a legend chain mid-way');
}
// victories still exist in v12 (retired by the later accomplishment redesign)
if (want('victory_prompt_open')) {
  let done = false;
  for (const cls of ['beast_tamer', 'blacksmith', 'swordsman']) {
    for (let seed = 1; seed <= 40 && !done; seed++) {
      const s = adult(cls, seed); const bot = getBot(`sensible_${cls}`); const ctx = { rng: { rng: s.seed ^ 0x5eed }, mem: {} }; const st = { fails: 0 };
      for (let i = 0; i < 14000 && s.status === 'active'; i++) {
        if (s.victoryChoice) { save('victory_prompt_open', s, 'victory secured, end-or-continue prompt open'); done = true; break; }
        step(s, bot, ctx, st);
      }
    }
    if (done) break;
  }
  if (!done) console.warn('!! could not capture victory_prompt_open');
}

// ---------------------------------------------------------------- SPATIAL state (the Explore Millbrook start, then a few steps)
if (want('spatial_millbrook')) {
  const s = adult('wizard', 31); s.location = 'millbrook'; advanceMinutes(s, 10 * 60); if (!s.discovered.includes('millbrook')) s.discovered.push('millbrook');
  ensureSpatial(s); for (const d of ['e', 'e', 's', 's', 'e'] as const) walk(s, d);
  save('spatial_millbrook', s, 'adult wizard walking in Millbrook (sys.spatial present, 10:00 start)');
}
if (want('spatial_millbrook_mill')) {
  const s = adult('wizard', 32); s.location = 'millbrook'; advanceMinutes(s, 10 * 60); if (!s.discovered.includes('millbrook')) s.discovered.push('millbrook');
  if (enterMap(s, 'millbrook_mill')) { for (const d of ['e', 'e', 'e', 's'] as const) walk(s, d); save('spatial_millbrook_mill', s, 'the artwork test map (standalone Millbrook mill quarter) with the hero a few steps in'); }
  else console.warn('!! could not enter millbrook_mill');
}

// ---------------------------------------------------------------- SUCCESSION (a successor life) and ENDINGS
if (want('successor_life')) {
  let done = false;
  for (let seed = 1; seed <= 40 && !done; seed++) {
    const s = adult('blacksmith', seed);
    drive(s, x => x.status === 'ended', 20000); if (s.status !== 'ended' || successors(s).length === 0) continue;
    const heir = successors(s)[0]; const next = succeed(s, heir.id); save('successor_life', next, `a successor life (heir ${heir.id}, age ${ageYears(next)}) continuing the world of a predecessor`); done = true;
  }
  if (!done) console.warn('!! could not capture a successor life');
}
find('ended_death', 'a life that ended in a loss', seed => adult('wizard', seed), s => s.status === 'ended' && s.result?.kind === 'loss', 40, 14000, 'combat_heavy');
find('ended_old_age', 'a life that ended of old age or by the engine (any ending), long-lived', seed => adult('blacksmith', seed), s => s.status === 'ended', 12, 20000);

console.log(written.join('\n'));
console.log(`\n${written.length} fixtures written to ${OUT}`);
