import type { Bot } from './types';
import { randomBot } from './random';
import { greedyGoldBot, pureStudyBot, combatHeavyBot, socialBot, gamblerBot } from './single';
import { sensibleBot } from './sensible';

export const CLASS_IDS = ['wizard', 'alchemist', 'beast_tamer', 'swordsman', 'blacksmith'];
export function getBot(id: string): Bot {
  switch (id) {
    case 'random': return randomBot;
    case 'greedy_gold': return greedyGoldBot;
    case 'pure_study': return pureStudyBot;
    case 'combat_heavy': return combatHeavyBot;
    case 'social': return socialBot;
    case 'gambler': return gamblerBot(false);
    case 'gambler_informed': return gamblerBot(true);
  }
  if (id.startsWith('sensible_')) return sensibleBot(id.slice('sensible_'.length));
  throw new Error(`unknown bot ${id}`);
}
export const SINGLE_MINDED = ['greedy_gold', 'pure_study', 'combat_heavy', 'social', 'gambler'];
export const ALL_BOTS = ['random', ...SINGLE_MINDED, ...CLASS_IDS.map(c => `sensible_${c}`)];
export type { Bot };
