import type { GameState } from './types';
import { log } from './core';

export function secureVictory(state: GameState) {
  state.victory.secured = true;
  state.victory.continuing = true;
  log(state, 'Victory secured. You may continue this life or prepare succession.', 'good');
  return true;
}

export function selectSuccessor(state: GameState, apprenticeId: string) {
  const apprentice = state.npcs[apprenticeId];
  if (!apprentice || apprentice.dynamic !== 'apprentice') return false;
  state.victory.successorId = apprenticeId;
  apprentice.dynamic = 'graduate';
  for (const property of state.properties) {
    if (property.business === 'academy') state.victory.institutionalContinuity.push(property.id);
  }
  log(state, `${apprentice.name} is designated successor and can continue the founder's work.`, 'good');
  return true;
}

export function awardLegacy(state: GameState) {
  if (state.victory.legacyAwarded) return 0;
  if (!state.victory.secured) return 0;
  state.victory.legacyAwarded = true;
  const legacy = Math.round(state.player.prestige + state.player.level * 10 + state.stats.deeds * 5);
  state.flags.legacy_awarded = true;
  log(state, `Legacy awarded once: ${legacy}.`, 'gold');
  return legacy;
}
