import type { GameState } from './types';
import { talent } from './core';

export const DISCIPLINES = [
  'magic', 'martial', 'alchemy', 'smithing', 'bonding',
  'faith', 'history', 'languages', 'beast_knowledge', 'exploration', 'research',
] as const;

export type DisciplineId = typeof DISCIPLINES[number];

export const DISCIPLINE_RANKS = [
  'Untrained', 'Novice', 'Apprentice', 'Journeyman', 'Adept', 'Expert', 'Master', 'Grandmaster',
] as const;

export function disciplineRank(state: GameState, id: DisciplineId): number {
  return state.player.disciplines[id]?.rank ?? 0;
}

export function studyDiscipline(
  state: GameState,
  id: DisciplineId,
  xp: number,
  options: { mentor?: boolean; accomplishment?: boolean } = {},
) {
  const player = state.player;
  const current = player.disciplines[id] ?? { rank: 0, xp: 0, accomplishments: 0 };
  const talentMultiplier = talent(state).learn;
  const mentorMultiplier = options.mentor ? 1.6 : 1;
  current.xp += Math.max(0, xp) * talentMultiplier * mentorMultiplier;

  if (options.accomplishment) current.accomplishments++;

  let rank = current.rank;
  while (rank < DISCIPLINE_RANKS.length - 1) {
    const nextRankXp = 100 + rank * rank * 180;
    const accomplishmentRequired = rank >= 3 ? current.accomplishments >= rank - 2 : true;
    if (current.xp < nextRankXp || !accomplishmentRequired) break;
    current.xp -= nextRankXp;
    rank++;
  }
  current.rank = rank;
  player.disciplines[id] = current;
  return { rank: DISCIPLINE_RANKS[rank], xp: current.xp };
}
