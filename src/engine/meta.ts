import type { GameState } from './types';
import { age, log } from './core';

export function addAchievement(state: GameState, id: string, hidden = false) {
  const target = hidden ? state.meta.hiddenAchievements : state.meta.achievements;
  if (target.includes(id)) return false;
  target.push(id);
  log(state, `${hidden ? 'Hidden achievement' : 'Achievement'} unlocked: ${id}.`, 'good');
  return true;
}

export function recordDiscovery(state: GameState, id: string) {
  if (state.meta.discoveries.includes(id)) return false;
  state.meta.discoveries.push(id);
  state.meta.chronicle.push({
    id: `chronicle-${state.seed}-${state.nextId++}`,
    title: `Discovery: ${id}`,
    text: `Discovered during a life begun in year ${state.calendar.year}.`,
    lifeSeed: state.seed,
    age: age(state),
    day: state.day,
  });
  log(state, `Discovery recorded in the Chronicle: ${id}.`, 'gold');
  return true;
}

export function legacySupplement(state: GameState, amount: number) {
  if (amount <= 0) return state.meta.legacy;
  state.meta.legacy += amount;
  log(state, `Legacy supplement: +${amount}.`, 'gold');
  return state.meta.legacy;
}
