import type { GameState, Recipe } from './types';
import { addItem, itemCount, removeItem, log } from './core';
import { disciplineRank } from './disciplines';

export const RECIPES: Record<string, Recipe> = {
  healing_draught: {
    id: 'healing_draught',
    name: 'Healing Draught',
    result: 'heal',
    ingredients: { herbs: 2, mana_crystal: 1 },
    disciplineRank: 2,
    goldCost: 20,
  },
  enchanted_staff: {
    id: 'enchanted_staff',
    name: 'Runed Oak Staff',
    result: 'oak_staff',
    ingredients: { timber: 3, mana_crystal: 2 },
    disciplineRank: 4,
    goldCost: 100,
  },
};

export function knownRecipes(state: GameState) {
  return state.knownRecipes.map(id => RECIPES[id]).filter(Boolean);
}

export function learnRecipe(state: GameState, id: string) {
  if (!RECIPES[id] || state.knownRecipes.includes(id)) return false;
  state.knownRecipes.push(id);
  state.journalEntries.push(`Learned recipe: ${RECIPES[id].name}`);
  log(state, `Recipe discovered: ${RECIPES[id].name}.`, 'good');
  return true;
}

export function craftItem(state: GameState, id: string) {
  const recipe = RECIPES[id];
  if (!recipe) return { ok: false, msg: 'Unknown recipe.' };
  if (!state.knownRecipes.includes(id)) return { ok: false, msg: 'This recipe is not known.' };
  if (disciplineRank(state, 'alchemy') < recipe.disciplineRank &&
      disciplineRank(state, 'smithing') < recipe.disciplineRank) {
    return { ok: false, msg: `Requires discipline rank ${recipe.disciplineRank}.` };
  }
  if (state.player.gold < recipe.goldCost) return { ok: false, msg: 'Not enough gold.' };
  for (const [item, qty] of Object.entries(recipe.ingredients)) {
    if (itemCount(state, item) < qty) return { ok: false, msg: `Missing ${item}.` };
  }
  state.player.gold -= recipe.goldCost;
  for (const [item, qty] of Object.entries(recipe.ingredients)) removeItem(state, item, qty);
  addItem(state, recipe.result);
  log(state, `Crafted ${recipe.name}.`, 'good');
  return { ok: true, msg: `Crafted ${recipe.name}.` };
}
