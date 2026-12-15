/** Test world for the alchemy tests (not used at runtime). */
import { registerContent } from '../../core';
import { setup, run } from '../../core/__tests__/fixture';
import { install } from './index';

export function world() {
  setup();
  install();
  registerContent('powerSystem', [{
    id: 'alchemy', name: 'Alchemy', desc: 'Ingredients and toxicity.', resource: { id: 'focus', name: 'Focus', color: '#6c3', regenPerSeason: 20, regenOnRest: 10 },
    scope: 'single', ranks: ['Untrained', 'Novice', 'Journeyman', 'Adept', 'Expert', 'Master', 'Grandmaster', 'Grand Alchemist'],
    xpBase: 50, rankCurve: [1, 1.5, 2, 3, 4, 6, 8], breakthroughAt: [3, 5, 7],
    sources: [
      { id: 'gather', name: 'Gather', xp: 4, seasonCap: 20 }, { id: 'brew', name: 'Brew', xp: 10, seasonCap: 60 },
      { id: 'experiment', name: 'Experiment', xp: 20, seasonCap: 80 }, { id: 'transmute', name: 'Transmute', xp: 10, seasonCap: 30 },
      { id: 'apothecary', name: 'Apothecary', xp: 5, seasonCap: 10 },
    ],
    crossTrainCap: 2,
  }]);
  registerContent('class', [{
    id: 'alchemist', name: 'Alchemist', desc: 'd', powerSystem: 'alchemy', attrs: { might: 4, agility: 5, intellect: 9, willpower: 6, charisma: 5, luck: 5 },
    resources: { health: 40, stamina: 40, sanity: 40, focus: 40 }, beastSlots: 1, strengths: ['potions'], weaknesses: ['combat'], winPath: 'philosophers_stone',
  }]);
  registerContent('winPath', [{ id: 'philosophers_stone', name: "Philosopher's Stone", desc: 'd', legacy: 100 }, { id: 'elixir_of_life', name: 'Elixir of Life', desc: 'd', legacy: 100 }]);
  registerContent('region', [{ id: 'vale', name: 'Vale', desc: 'd', realm: 'surface', wealth: 3, ingredientPool: ['moonpetal', 'ember_root'] }]);
  registerContent('injury', [{ id: 'alchemy_burns', name: 'Burns', desc: 'd', mods: [] }]);
  registerContent('ingredient', [
    { id: 'moonpetal', name: 'Moonpetal', desc: 'd', props: { lunar: 2, vital: 1 }, rarity: 'common', value: 4 },
    { id: 'ember_root', name: 'Ember Root', desc: 'd', props: { heat: 2, volatile: 1 }, rarity: 'common', value: 4 },
    { id: 'bloodmoss', name: 'Bloodmoss', desc: 'd', props: { vital: 3 }, rarity: 'common', value: 5, regions: ['woods'] },
    { id: 'snow_lily', name: 'Snow Lily', desc: 'd', props: { cold: 3 }, rarity: 'uncommon', value: 8, regions: ['vale'], seasons: ['winter'] },
    { id: 'nightshade', name: 'Nightshade', desc: 'd', props: { toxic: 3 }, rarity: 'common', value: 5 },
    { id: 'thunder_salt', name: 'Thunder Salt', desc: 'd', props: { volatile: 4, heat: 1 }, rarity: 'uncommon', value: 10 },
    { id: 'phoenix_ash', name: 'Phoenix Ash', desc: 'd', props: { heat: 4, vital: 4, spirit: 2 }, rarity: 'rare', value: 60 },
    { id: 'star_iron', name: 'Star Iron', desc: 'd', props: { earthen: 3, arcane: 3 }, rarity: 'epic', value: 120 },
  ]);
  registerContent('potion', [
    { id: 'healing_draught', name: 'Healing Draught', desc: 'd', kind: 'healing', effects: [{ op: 'res', id: 'health', amount: 15 }], toxicity: 10, value: 20, rarity: 'common' },
    { id: 'fire_bomb', name: 'Fire Bomb', desc: 'd', kind: 'bomb', toxicity: 0, value: 25, rarity: 'common', tags: ['element:fire', 'power:12'] },
    { id: 'dreamsmoke', name: 'Dreamsmoke', desc: 'd', kind: 'utility', toxicity: 20, value: 40, rarity: 'uncommon', illegal: true },
    { id: 'aurum_solvent', name: 'Aurum Solvent', desc: 'd', kind: 'transmutation', toxicity: 30, value: 30, rarity: 'uncommon' },
    { id: 'beast_mash', name: 'Beast Mash', desc: 'd', kind: 'beast', toxicity: 0, value: 10, rarity: 'common', tags: ['beast_feed'] },
    { id: 'panacea', name: 'Panacea', desc: 'd', kind: 'healing', toxicity: 5, value: 200, rarity: 'rare', tags: ['great_work'] },
    { id: 'philosophers_stone', name: "Philosopher's Stone", desc: 'd', kind: 'transmutation', toxicity: 0, value: 10000, rarity: 'legendary' },
  ]);
  registerContent('recipe', [
    { id: 'r_healing', name: 'Healing Draught', product: 'healing_draught', minRank: 0, inputs: [{ prop: 'vital', min: 3 }], dc: 8 },
    { id: 'r_fire_bomb', name: 'Fire Bomb', product: 'fire_bomb', minRank: 1, inputs: [{ prop: 'heat', min: 3 }, { prop: 'volatile', min: 3 }], dc: 12 },
    { id: 'r_dreamsmoke', name: 'Dreamsmoke', product: 'dreamsmoke', minRank: 1, inputs: [{ ingredient: 'nightshade', qty: 1 }, { prop: 'lunar', min: 2 }], dc: 12 },
    { id: 'r_stone', name: "Philosopher's Stone", product: 'philosophers_stone', minRank: 7, inputs: [{ ingredient: 'star_iron', qty: 1 }, { ingredient: 'phoenix_ash', qty: 1 }], dc: 30, discoverable: false },
  ]);
}
export const alchemist = (seed = 42) => run({ class: 'alchemist', seed });
export { run };
