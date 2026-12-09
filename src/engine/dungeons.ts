import type { DungeonState, GameState } from './types';

export const DUNGEON_CATEGORIES: DungeonState['category'][] = ['ruin', 'cavern', 'vault', 'crypt'];

export function enterDungeon(
  state: GameState,
  options: Partial<DungeonState> & Pick<DungeonState, 'id' | 'name' | 'category'>,
) {
  if (state.phase === 'ended') return false;
  state.dungeon = {
    id: options.id,
    name: options.name,
    category: options.category,
    depth: options.depth ?? 1,
    floors: options.floors ?? 5,
    clearedFloors: options.clearedFloors ?? 0,
    resetModel: options.resetModel ?? 'story',
    repeatModifier: options.repeatModifier ?? 1,
    lootSeed: options.lootSeed ?? ((state.seed ^ state.nextId * 1103515245) >>> 0),
    discovered: options.discovered ?? true,
  };
  state.mode = 'dungeon';
  return true;
}

export function leaveDungeon(state: GameState) {
  if (!state.dungeon) return false;
  state.dungeon = undefined;
  state.mode = state.phase === 'academy' ? 'academy' :
    state.phase === 'childhood' ? 'childhood' :
      state.phase === 'ended' ? 'ended' : 'world';
  return true;
}

export function addDiscovery(state: GameState, discovery: string) {
  if (state.discoveries.includes(discovery)) return false;
  state.discoveries.push(discovery);
  state.journalEntries.push(`Discovery: ${discovery}`);
  return true;
}
