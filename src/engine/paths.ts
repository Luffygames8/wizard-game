import type { GameState } from './types';
import { log } from './core';

export const DIVINE_PATHS = ['sun_guard', 'world_tree', 'star_seer'] as const;
export const PROFANE_PATHS = ['blood_savant', 'grave_lord', 'void_bound'] as const;

export function awakenPath(state: GameState, path: string, mentorId?: string) {
  const valid = [...DIVINE_PATHS, ...PROFANE_PATHS].includes(path as never);
  if (!valid || state.awakenedPaths.includes(path)) return false;
  state.awakenedPaths.push(path);
  if (mentorId) state.journalEntries.push(`Awakened ${path} under mentor ${mentorId}.`);
  log(state, `Your ${PROFANE_PATHS.includes(path as never) ? 'profane' : 'divine'} path awakens: ${path}.`, 'good');
  return true;
}

export function unlockHybrid(state: GameState, id: string, requirementsMet: boolean) {
  if (!requirementsMet || state.hybridClasses.includes(id)) return false;
  state.hybridClasses.push(id);
  log(state, `Hybrid class unlocked in this life: ${id}.`, 'good');
  return true;
}

export function classifyTrait(state: GameState, traitId: string, tier: 'basic' | 'advanced' | 'rare' | 'divine' | 'profane') {
  const existing = state.innateTraits.find(t => t.id === traitId);
  if (existing) {
    existing.classified = true;
    existing.tier = tier;
  } else {
    state.innateTraits.push({ id: traitId, tier, classified: true, awakening: tier === 'basic' ? 10 : tier === 'advanced' ? 30 : 60 });
  }
  return true;
}
