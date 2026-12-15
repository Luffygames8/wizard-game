import { content } from '../schemas';

/**
 * Hidden dungeons (roadmap §6.14): not on any map. A folktale leads to each; exploring the right place can also find
 * one, rarely, without a clue. Ancient and mythical ones are emptied for good once cleared.
 */
export default content('dungeon', [
  { id: 'greywood_warren', name: 'Saint Maren’s Warren', tier: 1, theme: 'bandit_den', floors: 3, modifiers: ['darkness', 'beast_nest'],
    location: 'greywood', discovery: 'hidden', category: 'lair', reset: 'repeatable', roomTags: ['ruin'], boss: 'warren_matriarch', loot: 'loot_beast',
    hidden: { chance: 0.008, clue: 'Sword cuts in a badger sett, too old and too neat for bandits.' },
    desc: 'A burrow under the Greywood where a saint once practised against the walls. Something large lives in it now.',
    firstClear: [{ op: 'gold', amount: 80 }] },
  { id: 'wyrmbone_vault', name: 'The Wyrmbone Vault', tier: 2, theme: 'crypt', floors: 4, modifiers: ['cold'],
    location: 'wolfpine', discovery: 'hidden', category: 'hidden', reset: 'seasonal', roomTags: ['undead', 'frozen'], boss: 'bone_wyrm', loot: 'loot_undead',
    hidden: { chance: 0.005, needs: { season: 'winter' }, clue: 'A patch of ground where the snow will not settle, even in winter.' },
    desc: 'A cave of ribs under the Wolfpine, where a wyrm lay down to die and a shaman sang beside it.',
    firstClear: [{ op: 'gold', amount: 160 }] },
  { id: 'drowned_lyceum', name: 'The Drowned Lyceum', tier: 3, theme: 'sunken_temple', floors: 5, modifiers: ['flooded'],
    location: 'mangrove_mire', discovery: 'hidden', category: 'ancient', reset: 'once', roomTags: ['water', 'ruin'], boss: 'lyceum_archivist', loot: 'loot_arcane',
    hidden: { chance: 0.003, clue: 'A bell, under the water, at low tide.' },
    desc: 'The sunken halls of the Tidal Lyceum. The glyphs on its walls are still casting.',
    firstClear: [{ op: 'gold', amount: 260 }, { op: 'item', id: 'drowned_libram', qty: 1 }] },
  { id: 'starfall_hollow', name: 'Starfall Hollow', tier: 4, theme: 'elven_ruin', floors: 6, modifiers: ['beast_nest'],
    location: 'deepwood', discovery: 'hidden', category: 'mythical', reset: 'once', roomTags: ['ruin'], boss: 'star_warden', loot: 'loot_t4',
    hidden: { chance: 0.002, needs: { season: 'winter' }, clue: 'A hollow in the Deepwood that glows on winter nights.' },
    desc: 'Oreth Starwright’s garden, grown around the star that fell in it. Nothing here has died in three thousand years.',
    firstClear: [{ op: 'gold', amount: 400 }] },
  { id: 'first_forge_deep', name: 'The First Forge', tier: 4, theme: 'flooded_mine', floors: 6, modifiers: ['heat', 'darkness'],
    location: 'ashen_slopes', discovery: 'hidden', category: 'ancient', reset: 'once', roomTags: ['fire', 'deep'], boss: 'forge_revenant', loot: 'loot_t4',
    hidden: { chance: 0.002, clue: 'An anvil ringing inside the mountain after a tremor.' },
    desc: 'Durgrim’s forge under the Ashen Slopes, sealed by lava and still burning.',
    firstClear: [{ op: 'gold', amount: 400 }, { op: 'item', id: 'masterwork_folio', qty: 1 }] },
]);
