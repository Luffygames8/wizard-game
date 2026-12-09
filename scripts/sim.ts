// Headless smoke test: plays many random lives through every phase with the seeded RNG.
// Run: npm run sim
import { newGame, rollTalent, childFocus, CHILD_FOCUS, academyOptions, chooseAcademy, declareAffinities, academyClasses, takeClasses, freeTime, FREE_TIME, graduate } from '../src/engine/phases';
import { chooseOption, choiceAvailable } from '../src/engine/effects';
import { availableSpells, castSpell, strike, endCombat, defend } from '../src/engine/combat';
import * as A from '../src/engine/adventure';
import { RACES } from '../src/data/races';
import { BACKGROUNDS } from '../src/data/backgrounds';
import { LOCATIONS } from '../src/data/locations';
import { EVENT } from '../src/data/events';
import { AFFINITIES } from '../src/data/affinities';
import { BUSINESSES } from '../src/data/economy';
import { talent, age } from '../src/engine/core';
import type { GameState } from '../src/engine/types';

let r = 12345;
const R = () => { r = (r * 1103515245 + 12345) & 0x7fffffff; return r / 0x7fffffff; };
const pick = <T,>(a: T[]) => a[Math.floor(R() * a.length)];

const args = process.argv.slice(2);
function arg(name: string, fallback: number) {
  const i = args.indexOf(name);
  return i >= 0 ? Number(args[i + 1]) || fallback : fallback;
}
const RUNS = arg('--runs', 60);

function resolve(s: GameState) {
  let guard = 0;
  while ((s.combat || s.pending) && guard++ < 200) {
    if (s.combat) {
      if (s.combat.over) { endCombat(s); continue; }
      const sp = availableSpells(s).filter(x => x.usable);
      if (sp.length && R() < 0.8) { const o = pick(sp); castSpell(s, o.aff, o.spell.name); } else if (R() < 0.5) strike(s); else defend(s);
      continue;
    }
    if (s.pending) {
      if (s.pending.result) {
        s.pending = undefined;
        if (s.phase === 'childhood' && s.childStep === 'event') s.childStep = 'focus';
        if (s.phase === 'academy' && s.academy?.step === 'event') s.academy.step = 'free';
        continue;
      }
      const ev = EVENT[s.pending.id];
      const opts = ev.choices.map((c, i) => ({ c, i })).filter(x => choiceAvailable(s, x.c));
      chooseOption(s, pick(opts).i);
    }
  }
}

let lives = 0, maxAge = 0, totalAge = 0, totalGold = 0, totalEarned = 0, totalExplored = 0;
const endings: Record<string, number> = {};
for (let run = 0; run < RUNS; run++) {
  const race = pick(RACES);
  const realm = race.realm === 'underworld' ? 'underworld' : 'surface';
  const bgs = BACKGROUNDS.filter(b => b.realm === realm || b.realm === 'any');
  const births = LOCATIONS.filter(l => l.birthplace && l.realm === realm);
  const seed = Math.floor(R() * 1e9);
  const s = newGame({ name: `Sim${run}`, seed, race: race.id, lineage: race.lineages ? pick(race.lineages).id : undefined,
    background: pick(bgs).id, birthplace: pick(births).id, talent: rollTalent(seed, 0) });
  let steps = 0;
  while (s.phase !== 'ended' && steps++ < 4000) {
    resolve(s);
    if (s.phase === 'childhood') { if (s.childStep === 'focus') childFocus(s, pick([...CHILD_FOCUS]).id); continue; }
    if (s.phase === 'academy') {
      const ac = s.academy!;
      if (ac.step === 'choose') { const ok = academyOptions(s).filter(o => o.ok); if (!ok.length) throw new Error('no academy for ' + s.player.background + ' ' + s.player.birthplace); chooseAcademy(s, pick(ok).a.id); }
      else if (ac.step === 'affinity') { const ids = [...AFFINITIES].sort((a, b) => s.player.affinities[b.id].lvl - s.player.affinities[a.id].lvl).slice(0, talent(s).slots).map(a => a.id); declareAffinities(s, ids); }
      else if (ac.step === 'classes') { const cl = academyClasses(s).map(c => c.id).sort(() => R() - 0.5).slice(0, 3); takeClasses(s, cl); }
      else if (ac.step === 'free') freeTime(s, pick(FREE_TIME).id);
      else if (ac.step === 'graduate') graduate(s);
      continue;
    }
    // adventure: random actions
    const x = R();
    const L = s.location;
    if (s.player.statPoints > 0) A.spendStat(s, pick(['might', 'intellect', 'willpower', 'agility', 'charisma', 'luck'] as const));
    if (x < 0.2) A.explore(s);
    else if (x < 0.32) { const j = A.jobs(s); A.work(s, pick(j).id); }
    else if (x < 0.42) { const k = A.contracts(s); if (k.length) A.acceptContract(s, pick(k).id); }
    else if (x < 0.55) { const dests = Object.keys(LOCATIONS.find(l => l.id === L)!.connections); A.travel(s, pick(dests)); }
    else if (x < 0.62) A.rest(s);
    else if (x < 0.7) A.train(s, pick(AFFINITIES).id);
    else if (x < 0.74) A.buyLand(s);
    else if (x < 0.8) { const land = s.properties.find(p => p.kind === 'land' && p.location === s.location); const b = pick(BUSINESSES).id; A.buyLicense(s, b); if (land) A.build(s, land.id, b); }
    else if (x < 0.83) { const p = pick(s.properties); if (p) A.upgrade(s, p.id); }
    else if (x < 0.86) { for (const t of A.titleOptions(s)) if (t.ok) A.buyTitle(s, t.t.id); for (const c of A.crownOptions(s)) if (!c.reasons.length) A.claimCrown(s, c.id as 'heir'); }
    else if (x < 0.9) { const n = A.npcsHere(s); if (n.length) A.talk(s, pick(n).id); A.recruitApprentice(s); }
    else if (x < 0.93) { for (const id of s.apprentices) A.teach(s, id), A.graduateApprentice(s, id); }
    else if (x < 0.96) { A.buyGood(s, pick(['grain', 'ore', 'silk', 'gems']), 5); A.sellGood(s, pick(['grain', 'ore', 'silk', 'gems']), 5); }
    else { for (const it of s.player.inventory) A.equip(s, it.id); A.proclaimDarkLord(s); }
    // fast-forward time so lives end within the test
    if (steps % 50 === 0) { s.ageDays += 365 * (race.lifespan > 200 ? 40 : 3); }
    if (steps > 3500) A.retire(s);
  }
  resolve(s);
  if (s.phase !== 'ended') A.retire(s);
  lives++; const finalAge = age(s); maxAge = Math.max(maxAge, finalAge); totalAge += finalAge;
  totalGold += s.player.gold;
  totalEarned += s.stats.earned;
  totalExplored += s.stats.explored;
  endings[s.ending!.title] = (endings[s.ending!.title] ?? 0) + 1;
  JSON.parse(JSON.stringify(s));
}
console.log(`OK: ${lives} lives simulated.`, {
  oldest: maxAge,
  averageLifeYears: +(totalAge / lives).toFixed(1),
  averageGold: +(totalGold / lives).toFixed(1),
  averageEarned: +(totalEarned / lives).toFixed(1),
  averageExplored: +(totalExplored / lives).toFixed(1),
  endings,
});
