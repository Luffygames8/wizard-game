/**
 * NPC ages (roadmap §6.5: family members, classmates and mentors age with the world). Every NPC has a birth turn on
 * the world calendar; age, age stage and old-age death follow from it and the NPC's race lifespan. Children created
 * during the hero's childhood grow up alongside them, gaining their adult skills at 16.
 */
import { find } from './db';
import { chance } from './rng';
import { log, type RunState, type NpcRuntime } from './state';
import { ageStageOf } from './character';

/** Default adult age for an NPC with no recorded birth (content NPCs, older saves): 22..61, stable per NPC. */
const defaultAge = (n: NpcRuntime) => 22 + (Math.abs(n.seed | 0) % 40);
export function ensureBorn(s: RunState, n: NpcRuntime) {
  if (n.bornTurn === undefined) n.bornTurn = s.clock.turn - defaultAge(n) * 4;
  return n.bornTurn;
}
/** Set an NPC's age in years now. */
export function setNpcAge(s: RunState, n: NpcRuntime, years: number) { n.bornTurn = s.clock.turn - Math.round(years * 4); }
export function npcAge(s: RunState, n: NpcRuntime) { return Math.max(0, Math.floor((s.clock.turn - ensureBorn(s, n)) / 4)); }
export const npcAgeStage = (s: RunState, n: NpcRuntime) => ageStageOf(npcAge(s, n));
export const npcLifespan = (n: NpcRuntime) => find('race', n.race)?.lifespan ?? 80;
const ADULT = 16;

/** Season hook: NPCs grow up and grow old; the old die (the same curve as the hero's natural death). */
export function ageNpcs(s: RunState) {
  for (const n of Object.values(s.npcs)) {
    if (!n.alive) continue;
    const age = npcAge(s, n);
    if (n.young && age >= ADULT) {
      n.young = false;
      for (const k of Object.keys(n.skills)) n.skills[k] = Math.min(10, n.skills[k] + 3);
      if (Math.abs(s.relations[n.id]?.value ?? 0) >= 15) log(s, `${n.name} has grown up.`, 'info');
    }
    const life = npcLifespan(n);
    if (age >= life * 0.85) {
      const p = Math.min(1, ((age - life * 0.85) / (life * 0.3)) * 0.25 + 0.02);
      if (chance(s, p)) {
        n.alive = false; n.diedTurn = s.clock.turn;
        const rel = s.relations[n.id]?.value ?? 0;
        if (Math.abs(rel) >= 15) log(s, `${n.name} dies of old age at ${age}.`, rel > 0 ? 'bad' : 'info');
      }
    }
  }
}
