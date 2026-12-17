/**
 * Season hooks (§9 upkeep): cap enforcement, illegal beasts, recovery. No food, hunger or starvation (roadmap Phase 6).
 */
import { find, chance, log, applyEffects, newCtx, type RunState } from '../../core';
import {
  st, beastDef, rarityIdx, removeBeast, enforceCap, illegalHere, meterIf, curRegion, tryEvolve, refresh,
} from './model';

export const ILLEGAL_CHANCE = 0.25;

/** order 510: over-cap grace ends — excess beasts flee. Unaccepted waiting beasts leave. */
export function capHook(s: RunState) {
  const b = st(s);
  if (b.overCap >= 0 && b.overCap < s.clock.turn) enforceCap(s);
  for (const w of b.waiting) log(s, `${w.name} wanders back into the wild.`, 'info');
  b.waiting = [];
  for (const k of Object.keys(s.flags)) if (k.startsWith('encounter:')) delete s.flags[k];
}

/** order 520: recovery and time together. No beast ever needs food (roadmap Phase 6, owner decision). */
export function upkeepHook(s: RunState) {
  for (const inst of st(s).party) { if (inst.injured > 0) inst.injured--; refresh(inst); }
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
