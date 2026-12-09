/**
 * Season hooks (§9 upkeep): food, hunger → loyalty → flee/feral, cap enforcement, illegal beasts, recovery.
 */
import { find, modded, chance, log, applyEffects, newCtx, type RunState } from '../../core';
import {
  st, beastDef, rarityIdx, removeBeast, enforceCap, addLoyalty, illegalHere, meterIf, curRegion, tryEvolve, refresh,
} from './model';

export const STARVE_LOYALTY = 15;
export const FED_LOYALTY = 2;
export const ILLEGAL_CHANCE = 0.25;

/** Food cost of one beast for one season (Beast.food, 'upkeep:beasts' / 'upkeep:*' modifiers). */
export const foodCost = (s: RunState, def: string) => Math.max(0, Math.round(modded(s, 'upkeep:beasts', beastDef(def)?.food ?? 0)));
export function totalFood(s: RunState) { return st(s).party.reduce((a, b) => a + foodCost(s, b.def), 0); }

/** order 510: over-cap grace ends — excess beasts flee. Unaccepted waiting beasts leave. */
export function capHook(s: RunState) {
  const b = st(s);
  if (b.overCap >= 0 && b.overCap < s.clock.turn) enforceCap(s);
  for (const w of b.waiting) log(s, `${w.name} wanders back into the wild.`, 'info');
  b.waiting = [];
  for (const k of Object.keys(s.flags)) if (k.startsWith('encounter:')) delete s.flags[k];
}

/** order 520: feed every beast (hand-fed this season = free), else pay gold; unfed beasts starve. */
export function upkeepHook(s: RunState) {
  const b = st(s);
  const handFed = b.fedTurn === s.clock.turn - 1; // fed during the season that just ended
  for (const inst of [...b.party]) {
    const cost = foodCost(s, inst.def);
    if (handFed || cost === 0 || s.gold >= cost) {
      if (!handFed) s.gold -= cost;
      inst.hunger = 0;
      addLoyalty(inst, FED_LOYALTY);
      continue;
    }
    inst.hunger++;
    addLoyalty(inst, -STARVE_LOYALTY * inst.hunger);
    log(s, `${inst.name} goes hungry (${inst.hunger} season${inst.hunger > 1 ? 's' : ''}).`, 'bad');
    if (inst.loyalty <= 0) {
      const feral = inst.hunger >= 3 && chance(s, 0.4 + 0.1 * rarityIdx(beastDef(inst.def)?.rarity));
      removeBeast(s, inst.uid, feral ? 'feral' : 'fled');
    }
  }
  for (const inst of b.party) { if (inst.injured > 0) inst.injured--; refresh(inst); }
}

/** order 540: carrying an illegal beast where it is outlawed draws Infamy and guard attention. */
export function lawHook(s: RunState) {
  const b = st(s);
  const illegal = b.party.filter(x => illegalHere(s, x));
  if (!illegal.length) return;
  meterIf(s, 'infamy', illegal.length);
  if (!chance(s, Math.min(0.75, ILLEGAL_CHANCE * illegal.length))) return;
  const inst = illegal[0];
  s.flags[`illegal_beast:${inst.def}`] = s.clock.turn;
  if (find('event', 'beast_guard_inspection')) { s.queue.push('beast_guard_inspection'); return; }
  const fine = 15 * (rarityIdx(beastDef(inst.def)?.rarity) + 1);
  const region = curRegion(s);
  if (s.gold >= fine) {
    applyEffects(s, [{ op: 'gold', amount: -fine }], newCtx());
    log(s, `Guards fine you ${fine} gold for keeping ${inst.name} here.`, 'bad');
  } else {
    log(s, `Guards seize ${inst.name}: you cannot pay the fine.`, 'bad');
    removeBeast(s, inst.uid, 'confiscated');
  }
  if (region) meterIf(s, 'reputation', -3, region.id);
}

/** order 550: evolution conditions can become true later (e.g. Morality shifts). */
export function evolveHook(s: RunState) { for (const inst of [...st(s).party]) tryEvolve(s, inst); }
