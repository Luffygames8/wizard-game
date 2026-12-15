import { content } from '../schemas';

/**
 * Dungeons (§18): at least one per region, tiers I–VI. Themes are matched by room `themes`
 * (see rooms.content.ts); roomTags add shared keys (`undead`, `ruin`, `water`, `fire`, `bandits`, `deep`).
 * Event rooms draw from decks `dungeon:<id>`, `dungeon:theme:<theme>`, `dungeon:tag:<tag>`.
 */
export default content('dungeon', [
  {
    id: 'greywood_hollow', name: 'The Greywood Hollow',
    desc: 'A sinkhole under a lightning-split beech opens into an old smugglers’ delve that the bandits of the Greywood have made their den. Every outlaw in the Heartlands knows the password; nobody who says it twice is still honest.',
    tier: 1, theme: 'bandit_den', floors: 3, modifiers: ['darkness'], location: 'greywood', discovery: 'always',
    roomTags: ['bandits', 'ruin'], boss: 'old_harrow', loot: 'loot_t1', firstClearFeat: 'dungeon_delver', category: 'lair', reset: 'repeatable',
  },
  {
    id: 'coralreach_grotto', name: 'Saltjaw’s Grotto',
    desc: 'Sea caves under the Coralreach cliffs where the tide hides smugglers’ stairways twice a day. Captain Saltjaw runs contraband through it and drowns anyone who asks why.',
    tier: 1, theme: 'sea_cave', floors: 3, modifiers: ['flooded'], location: 'coralreach', discovery: 'always',
    roomTags: ['bandits', 'water'], boss: 'captain_saltjaw', loot: 'loot_t1', firstClearFeat: 'dungeon_delver', category: 'lair', reset: 'repeatable',
  },
  {
    id: 'wolfpine_barrow', name: 'The Wolfpine Barrow',
    desc: 'A frozen burial mound older than the clans, ringed by standing stones. The skalds say the king inside still counts his gold every winter.',
    tier: 2, theme: 'crypt', floors: 5, modifiers: ['cold', 'darkness'], location: 'wolfpine', discovery: 'always',
    roomTags: ['undead', 'frozen'], boss: 'barrow_king', loot: 'loot_t2', firstClearFeat: 'dungeon_delver', category: 'story', reset: 'repeatable',
  },
  {
    id: 'deepwood_ruins', name: 'The Ruins of Ilvessa',
    desc: 'A sunken elven garden-city swallowed by the Deepwood. Its gardens never stopped growing, and something in the heart of them never stopped tending them.',
    tier: 2, theme: 'elven_ruin', floors: 5, modifiers: ['beast_nest'], location: 'deepwood', discovery: 'always',
    roomTags: ['ruin', 'wild'], boss: 'thornmother', loot: 'loot_t2', firstClearFeat: 'dungeon_delver', category: 'ancient', reset: 'seasonal',
  },
  {
    id: 'mire_sunken_temple', name: 'The Sunken Temple of the Mire',
    desc: 'A temple of a forgotten sea god, half swallowed by the Mangrove Mire. Its bells still ring at low tide, though no one alive pulls the ropes.',
    tier: 3, theme: 'sunken_temple', floors: 7, modifiers: ['flooded', 'poison_air'], location: 'mangrove_mire', discovery: 'always',
    roomTags: ['water', 'undead'], boss: 'drowned_hierophant', loot: 'loot_t3', firstClearFeat: 'dungeon_delver', category: 'story', reset: 'repeatable',
  },
  {
    id: 'hammerdeep_sealed_halls', name: 'The Sealed Halls of Hammerdeep',
    desc: 'Below the lowest working shaft, the dwarves bricked up a city of their ancestors and set a warden at the door. The runes on the bricks do not let magic through.',
    tier: 4, theme: 'flooded_mine', floors: 8, modifiers: ['darkness', 'anti_magic'], location: 'hammerdeep', discovery: 'always',
    roomTags: ['deep', 'ruin'], boss: 'deep_warden', loot: 'loot_hoard_hammerdeep', firstClearFeat: 'deep_delver', category: 'ancient', reset: 'seasonal',
  },
  {
    id: 'ashen_wyrm_lair', name: 'Cinderwing’s Roost',
    desc: 'A chain of volcanic caverns on the Ashen Slopes where the elder dragon Cinderwing sleeps on a hoard of melted crowns. Its spawn nest in every vent.',
    tier: 5, theme: 'dragon_lair', floors: 10, modifiers: ['heat', 'beast_nest'], location: 'ashen_slopes', discovery: 'always',
    roomTags: ['fire', 'deep'], boss: 'cinderwing', loot: 'loot_hoard_cinderwing', firstClearFeat: 'deep_delver', category: 'boss', reset: 'seasonal',
  },
  {
    id: 'ashen_necropolis', name: 'The Hollow Necropolis',
    desc: 'On the far bank of the River of Ash lies the buried city of the first king of the dead. Morrowen sealed it; the seals are tired. Twelve levels down, a throne is waiting for its owner to stand up.',
    tier: 6, theme: 'necropolis', floors: 12, modifiers: ['cursed', 'darkness'], location: 'river_of_ash', discovery: 'always',
    roomTags: ['undead', 'deep'], boss: 'hollow_king', loot: 'loot_hoard_necropolis', firstClearFeat: 'deep_delver', category: 'boss', reset: 'seasonal',
  },
  {
    id: 'cinderpass_void_scar', name: 'The Void Scar',
    desc: 'A tear in the mountain pass where the world has come unstitched. Stairs lead down into places that were never built. It opens for anyone who has taken up the cause of closing the Void Rift, and stays open after.',
    tier: 6, theme: 'void_tear', floors: 12, modifiers: ['anti_magic', 'cursed'], location: 'cinderpass', discovery: 'always',
    cond: { any: [{ chain: { id: 'chain_void' } }, { chain: { id: 'chain_void', step: 'done' } }] }, roomTags: ['deep'], boss: 'void_herald', loot: 'loot_hoard_void', firstClearFeat: 'deep_delver', category: 'mythical', reset: 'seasonal',
  },
]);
