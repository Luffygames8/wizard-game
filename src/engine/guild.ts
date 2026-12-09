import type { GameState } from './types';

export const GUILD_RANKS = ['Unregistered', 'F', 'E', 'D', 'C', 'B', 'A', 'S'] as const;

export function guildRankName(state: GameState) {
  return GUILD_RANKS[Math.min(state.guild.rank, GUILD_RANKS.length - 1)];
}

export function addGuildProgress(
  state: GameState,
  options: { reputation?: number; contract?: boolean; nonCombat?: number } = {},
) {
  state.guild.reputation += options.reputation ?? 0;
  if (options.contract) state.guild.contracts++;
  state.guild.nonCombatContributions += options.nonCombat ?? 0;
  const total = state.guild.reputation + state.guild.contracts * 4 + state.guild.nonCombatContributions * 2;
  state.guild.rank = total >= 240 ? 7 : total >= 150 ? 6 : total >= 90 ? 5 :
    total >= 50 ? 4 : total >= 25 ? 3 : total >= 10 ? 2 : total >= 3 ? 1 : 0;
  return guildRankName(state);
}

export function changeFactionReputation(state: GameState, faction: string, delta: number) {
  const entry = state.factions[faction] ?? { reputation: 0, rank: 0 };
  entry.reputation = Math.max(-100, Math.min(100, entry.reputation + delta));
  entry.rank = entry.reputation >= 80 ? 3 : entry.reputation >= 30 ? 2 : entry.reputation >= -29 ? 1 : 0;
  state.factions[faction] = entry;
  return entry;
}
