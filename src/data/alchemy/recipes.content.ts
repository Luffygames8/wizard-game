/**
 * Recipes (§7). Owner: alchemy content agent.
 * Almost every recipe uses PROPERTY inputs so experimentation can find it (2–4 ingredients summed; the most specific
 * matching undiscovered recipe with minRank ≤ rank + 1 wins). DC ≈ 10 + 2 × minRank. The two Great Work recipes are
 * teach-only (discoverable: false) and need named legendary ingredients.
 * Ranks: 0 Untrained · 1 Novice · 2 Journeyman · 3 Adept · 4 Expert · 5 Master · 6 Grandmaster · 7 Grand Alchemist.
 */
import { content } from '../schemas';

export default content('recipe', [
  // ------------------------------------------------ rank 0
  { id: 'healing_draught', name: 'Healing Draught', product: 'healing_draught', qty: 2, minRank: 0, dc: 10, inputs: [{ prop: 'vital', min: 3 }] },
  { id: 'stamina_tonic', name: 'Stamina Tonic', product: 'stamina_tonic', qty: 2, minRank: 0, dc: 10, inputs: [{ prop: 'heat', min: 2 }, { prop: 'vital', min: 2 }] },
  { id: 'antidote', name: 'Antidote', product: 'antidote', qty: 1, minRank: 0, dc: 10, inputs: [{ prop: 'calm', min: 3 }, { prop: 'earthen', min: 1 }] },
  { id: 'mana_tonic', name: 'Mana Tonic', product: 'mana_tonic', qty: 1, minRank: 0, dc: 11, inputs: [{ prop: 'lunar', min: 2 }, { prop: 'calm', min: 2 }] },
  { id: 'glow_draught', name: 'Glow Draught', product: 'glow_draught', qty: 2, minRank: 0, dc: 9, inputs: [{ prop: 'solar', min: 3 }] },
  { id: 'beast_feed', name: 'Beast Feed', product: 'beast_feed', qty: 3, minRank: 0, dc: 9, inputs: [{ prop: 'beast', min: 2 }, { prop: 'vital', min: 2 }] },
  { id: 'clearhead_tonic', name: 'Clearhead Tonic', product: 'clearhead_tonic', qty: 1, minRank: 0, dc: 11, inputs: [{ prop: 'calm', min: 2 }, { prop: 'spirit', min: 2 }] },

  // ------------------------------------------------ rank 1
  { id: 'fire_bomb', name: 'Fire Bomb', product: 'fire_bomb', qty: 2, minRank: 1, dc: 12, inputs: [{ prop: 'heat', min: 3 }, { prop: 'volatile', min: 3 }] },
  { id: 'sleeping_draught', name: 'Sleeping Draught', product: 'sleeping_draught', qty: 1, minRank: 1, dc: 12, inputs: [{ prop: 'calm', min: 4 }, { prop: 'lunar', min: 2 }] },
  { id: 'vigor_draught', name: 'Vigor Draught', product: 'vigor_draught', qty: 1, minRank: 1, dc: 12, inputs: [{ prop: 'heat', min: 2 }, { prop: 'beast', min: 2 }, { prop: 'vital', min: 1 }] },
  { id: 'burn_salve', name: 'Burn Salve', product: 'burn_salve', qty: 2, minRank: 1, dc: 12, inputs: [{ prop: 'cold', min: 2 }, { prop: 'vital', min: 2 }, { prop: 'calm', min: 1 }] },
  { id: 'blade_venom', name: 'Blade Venom', product: 'blade_venom', qty: 2, minRank: 1, dc: 12, inputs: [{ prop: 'toxic', min: 4 }, { prop: 'beast', min: 1 }] },
  { id: 'smoke_pellet', name: 'Smoke Pellet', product: 'smoke_pellet', qty: 2, minRank: 1, dc: 11, inputs: [{ prop: 'earthen', min: 2 }, { prop: 'volatile', min: 2 }] },
  { id: 'night_eye_drops', name: 'Night-Eye Drops', product: 'night_eye_drops', qty: 1, minRank: 1, dc: 12, inputs: [{ prop: 'lunar', min: 3 }, { prop: 'beast', min: 1 }] },
  { id: 'scholars_draught', name: 'Scholar’s Draught', product: 'scholars_draught', qty: 1, minRank: 1, dc: 12, inputs: [{ prop: 'arcane', min: 2 }, { prop: 'calm', min: 2 }] },

  // ------------------------------------------------ rank 2
  { id: 'greater_healing', name: 'Greater Healing Draught', product: 'greater_healing', qty: 1, minRank: 2, dc: 14, inputs: [{ prop: 'vital', min: 6 }, { prop: 'spirit', min: 1 }] },
  { id: 'veil_elixir', name: 'Veil Elixir', product: 'veil_elixir', qty: 1, minRank: 2, dc: 14, inputs: [{ prop: 'lunar', min: 3 }, { prop: 'spirit', min: 2 }, { prop: 'calm', min: 1 }] },
  { id: 'frost_bomb', name: 'Frost Bomb', product: 'frost_bomb', qty: 2, minRank: 2, dc: 14, inputs: [{ prop: 'cold', min: 3 }, { prop: 'volatile', min: 3 }] },
  { id: 'ironhide_tonic', name: 'Ironhide Tonic', product: 'ironhide_tonic', qty: 1, minRank: 2, dc: 14, inputs: [{ prop: 'earthen', min: 4 }, { prop: 'vital', min: 2 }] },
  { id: 'berserker_brew', name: 'Berserker Brew', product: 'berserker_brew', qty: 1, minRank: 2, dc: 14, inputs: [{ prop: 'heat', min: 3 }, { prop: 'beast', min: 3 }, { prop: 'toxic', min: 1 }] },
  { id: 'gillwater', name: 'Gillwater', product: 'gillwater', qty: 1, minRank: 2, dc: 13, inputs: [{ prop: 'cold', min: 2 }, { prop: 'beast', min: 2 }, { prop: 'calm', min: 1 }] },
  { id: 'purging_tonic', name: 'Purging Tonic', product: 'purging_tonic', qty: 1, minRank: 2, dc: 14, inputs: [{ prop: 'calm', min: 3 }, { prop: 'solar', min: 2 }, { prop: 'earthen', min: 1 }] },
  { id: 'dreamsmoke', name: 'Dreamsmoke', product: 'dreamsmoke', qty: 2, minRank: 2, dc: 14, inputs: [{ prop: 'spirit', min: 3 }, { prop: 'toxic', min: 2 }, { prop: 'lunar', min: 1 }] },
  { id: 'aurum_tincture', name: 'Aurum Tincture', product: 'aurum_tincture', qty: 1, minRank: 2, dc: 15, inputs: [{ prop: 'solar', min: 2 }, { prop: 'earthen', min: 2 }, { prop: 'arcane', min: 1 }] },
  { id: 'alkahest', name: 'Alkahest', product: 'alkahest', qty: 1, minRank: 2, dc: 16, slots: 2, inputs: [{ prop: 'volatile', min: 2 }, { prop: 'arcane', min: 2 }, { prop: 'toxic', min: 2 }] },

  // ------------------------------------------------ rank 3
  { id: 'thunder_flask', name: 'Thunder Flask', product: 'thunder_flask', qty: 1, minRank: 3, dc: 16, inputs: [{ prop: 'volatile', min: 4 }, { prop: 'arcane', min: 3 }] },
  { id: 'ghostwalk_tonic', name: 'Ghostwalk Tonic', product: 'ghostwalk_tonic', qty: 1, minRank: 3, dc: 16, inputs: [{ prop: 'spirit', min: 4 }, { prop: 'cold', min: 2 }] },
  { id: 'arcane_cordial', name: 'Arcane Cordial', product: 'arcane_cordial', qty: 1, minRank: 3, dc: 16, inputs: [{ prop: 'arcane', min: 3 }, { prop: 'calm', min: 3 }, { prop: 'lunar', min: 1 }] },
  { id: 'bull_mutagen', name: 'Bull Mutagen', product: 'bull_mutagen', qty: 1, minRank: 3, dc: 17, slots: 2, inputs: [{ prop: 'beast', min: 4 }, { prop: 'earthen', min: 2 }, { prop: 'toxic', min: 2 }] },
  { id: 'widows_kiss', name: 'Widow’s Kiss', product: 'widows_kiss', qty: 1, minRank: 3, dc: 17, inputs: [{ prop: 'toxic', min: 6 }, { prop: 'lunar', min: 2 }] },
  { id: 'dawnfire_flask', name: 'Dawnfire Flask', product: 'dawnfire_flask', qty: 1, minRank: 3, dc: 16, inputs: [{ prop: 'solar', min: 4 }, { prop: 'volatile', min: 3 }] },
  { id: 'catalyst_draught', name: 'Evolution Catalyst', product: 'catalyst_draught', qty: 1, minRank: 3, dc: 16, slots: 2, inputs: [{ prop: 'beast', min: 4 }, { prop: 'arcane', min: 2 }] },

  // ------------------------------------------------ rank 4
  { id: 'panacea', name: 'Panacea', product: 'panacea', qty: 1, minRank: 4, dc: 18, slots: 2, inputs: [{ prop: 'vital', min: 5 }, { prop: 'calm', min: 4 }, { prop: 'spirit', min: 3 }, { prop: 'solar', min: 2 }] },
  { id: 'dragonfire_flask', name: 'Dragonfire Flask', product: 'dragonfire_flask', qty: 1, minRank: 4, dc: 18, inputs: [{ prop: 'heat', min: 6 }, { prop: 'volatile', min: 4 }] },
  { id: 'shadowcat_mutagen', name: 'Shadowcat Mutagen', product: 'shadowcat_mutagen', qty: 1, minRank: 4, dc: 18, slots: 2, inputs: [{ prop: 'beast', min: 3 }, { prop: 'lunar', min: 3 }, { prop: 'toxic', min: 2 }, { prop: 'arcane', min: 1 }] },
  { id: 'mind_shackle', name: 'Mind Shackle', product: 'mind_shackle', qty: 1, minRank: 4, dc: 19, inputs: [{ prop: 'spirit', min: 5 }, { prop: 'arcane', min: 4 }, { prop: 'calm', min: 2 }] },
  { id: 'regeneration_elixir', name: 'Regeneration Elixir', product: 'regeneration_elixir', qty: 1, minRank: 4, dc: 18, inputs: [{ prop: 'vital', min: 7 }, { prop: 'beast', min: 3 }, { prop: 'earthen', min: 1 }] },

  // ------------------------------------------------ rank 5
  { id: 'quickening_draught', name: 'Quickening Draught', product: 'quickening_draught', qty: 1, minRank: 5, dc: 20, slots: 2, inputs: [{ prop: 'arcane', min: 5 }, { prop: 'volatile', min: 3 }, { prop: 'solar', min: 2 }, { prop: 'heat', min: 1 }] },
  { id: 'aurum_potabile', name: 'Aurum Potabile', product: 'aurum_potabile', qty: 1, minRank: 5, dc: 21, slots: 3, inputs: [{ prop: 'solar', min: 6 }, { prop: 'arcane', min: 5 }, { prop: 'vital', min: 3 }] },
  { id: 'soul_lantern_oil', name: 'Soul-Lantern Oil', product: 'soul_lantern_oil', qty: 2, minRank: 5, dc: 20, inputs: [{ prop: 'spirit', min: 6 }, { prop: 'solar', min: 4 }] },

  // ------------------------------------------------ rank 6
  { id: 'lethe_draught', name: 'Lethe Draught', product: 'lethe_draught', qty: 1, minRank: 6, dc: 22, slots: 3, inputs: [{ prop: 'spirit', min: 8 }, { prop: 'calm', min: 6 }] },
  { id: 'dragonblood_mutagen', name: 'Dragonblood Mutagen', product: 'dragonblood_mutagen', qty: 1, minRank: 6, dc: 22, slots: 3, inputs: [{ prop: 'heat', min: 5 }, { prop: 'beast', min: 5 }, { prop: 'arcane', min: 2 }, { prop: 'vital', min: 2 }] },

  // ------------------------------------------------ rank 7: the Great Work (teach-only; brewing either wins the run)
  { id: 'philosophers_stone', name: 'The Philosopher’s Stone', product: 'philosophers_stone', qty: 1, minRank: 7, dc: 26, slots: 4, discoverable: false,
    inputs: [{ ingredient: 'red_lion_salt', qty: 1 }, { ingredient: 'quicksilver', qty: 2 }, { prop: 'arcane', min: 10 }, { prop: 'solar', min: 6 }] },
  { id: 'elixir_of_life', name: 'The Elixir of Life', product: 'elixir_of_life', qty: 1, minRank: 7, dc: 26, slots: 4, discoverable: false,
    inputs: [{ ingredient: 'verdant_tear', qty: 1 }, { ingredient: 'phoenix_feather', qty: 1 }, { prop: 'vital', min: 14 }, { prop: 'spirit', min: 8 }] },
]);
