/**
 * Smithing catalysts and forgeable tools (§8.2).
 * Catalysts (kind 'catalyst') are consumed by Unique forging; their id + tags bias ability rolls (abilities.content.ts).
 * Tools (kind 'tool') are forged with `smith_forge {kind:'tool'}` (1 material) and satisfy `itemTag` checks/capabilities.
 * The world's own climbing_gear / lockpicks items are owned by the items agent; these are smith-made alternatives.
 */
import { content } from '../schemas';

export default content('item', [
  // ---------------------------------------------------------------- catalysts
  { id: 'storm_glass', name: 'Storm Glass', kind: 'catalyst', value: 40, rarity: 'uncommon', tags: ['lightning', 'storm', 'gem'],
    desc: 'Glass fused where lightning struck the Frostford cliffs. It crackles in your palm.' },
  { id: 'frost_heart', name: 'Frost Heart', kind: 'catalyst', value: 55, rarity: 'uncommon', tags: ['ice', 'frost', 'water'],
    desc: 'A blue-white crystal from a frost wolf\'s den in Wolfpine. It never melts.' },
  { id: 'ember_core', name: 'Ember Core', kind: 'catalyst', value: 45, rarity: 'uncommon', tags: ['fire', 'heat'],
    desc: 'A coal from the Ashen Slopes lava tubes that has burned for a hundred years.' },
  { id: 'bloodstone', name: 'Bloodstone', kind: 'catalyst', value: 60, rarity: 'uncommon', tags: ['blood', 'vital', 'gem'],
    desc: 'A dark green stone with red flecks. It warms when someone nearby is wounded.' },
  { id: 'sunstone', name: 'Sunstone', kind: 'catalyst', value: 80, rarity: 'rare', tags: ['light', 'holy', 'solar', 'gem'],
    desc: 'Golden quartz blessed at Solenne\'s altar. It glows faintly at dawn.' },
  { id: 'blessed_oil', name: 'Blessed Oil', kind: 'catalyst', value: 25, rarity: 'common', tags: ['holy', 'light'],
    desc: 'Temple oil for anointing blades. Smells of myrrh and candle smoke.' },
  { id: 'shadow_silk', name: 'Shadow Silk', kind: 'catalyst', value: 70, rarity: 'rare', tags: ['shadow', 'veil'],
    desc: 'Thread spun by spiders in the Duskhallow catacombs. It is hard to look at directly.' },
  { id: 'soul_shard', name: 'Soul Shard', kind: 'catalyst', value: 90, rarity: 'rare', tags: ['death', 'spirit', 'shadow'],
    desc: 'A sliver of crystallized ghost from Bonegate. It sobs very quietly.', illegal: true },
  { id: 'beast_fang', name: 'Beast Fang', kind: 'catalyst', value: 20, rarity: 'common', tags: ['beast_part', 'beast'],
    desc: 'The fang of a great predator. Hunters sell them to smiths by the pouch.' },
  { id: 'venom_sac', name: 'Venom Sac', kind: 'catalyst', value: 30, rarity: 'common', tags: ['poison', 'toxic', 'venom', 'beast_part'],
    desc: 'Cut from a Mangrove Mire serpent. Handle with gloves, and then burn the gloves.' },
  { id: 'dragon_scale', name: 'Dragon Scale', kind: 'catalyst', value: 220, rarity: 'epic', tags: ['dragon', 'fire', 'beast_part'],
    desc: 'A scale the size of a shield, shed by a true dragon. Fire slides off it like water.' },
  { id: 'phoenix_feather', name: 'Phoenix Feather', kind: 'catalyst', value: 400, rarity: 'legendary', tags: ['phoenix', 'fire', 'healing', 'holy'],
    desc: 'A burning feather that does not burn your hand. Said to fall only where someone was reborn.' },
  { id: 'void_shard', name: 'Void Shard', kind: 'catalyst', value: 250, rarity: 'epic', tags: ['void', 'space', 'arcane'],
    desc: 'A splinter of nothing from the River of Ash. Your eyes slide off it.', illegal: true },
  { id: 'star_shard', name: 'Star Shard', kind: 'catalyst', value: 300, rarity: 'legendary', tags: ['star', 'fate', 'time', 'arcane'],
    desc: 'A fragment of a fallen star from Wolfpine. Whoever holds it has strange luck.' },
  { id: 'rune_chalk', name: 'Rune Chalk', kind: 'catalyst', value: 35, rarity: 'common', tags: ['arcane', 'runecraft', 'mana'],
    desc: 'Chalk ground with lodestone and mage-ink. Runes drawn with it stay drawn.' },
  { id: 'echo_crystal', name: 'Echo Crystal', kind: 'catalyst', value: 50, rarity: 'uncommon', tags: ['sound', 'echo', 'gem'],
    desc: 'A crystal from the Skaldhold caves that repeats every sound twice.' },
  { id: 'quake_stone', name: 'Quake Stone', kind: 'catalyst', value: 45, rarity: 'uncommon', tags: ['earth', 'gravity', 'quake'],
    desc: 'A fist-sized stone far heavier than it looks. It shivers before earthquakes.' },
  { id: 'gale_feather', name: 'Gale Feather', kind: 'catalyst', value: 30, rarity: 'common', tags: ['air', 'feather'],
    desc: 'A storm-hawk\'s flight feather. It tugs toward the wind.' },
  { id: 'royal_seal', name: 'Broken Royal Seal', kind: 'catalyst', value: 150, rarity: 'rare', tags: ['crown', 'gold'],
    desc: 'The gold seal of a dead Aldermere king, snapped in two at his funeral. Owning it is a political statement.' },
  { id: 'mind_pearl', name: 'Mind Pearl', kind: 'catalyst', value: 70, rarity: 'rare', tags: ['mind', 'spirit', 'gem'],
    desc: 'A grey pearl from the Coralreach deeps. Holding it, you hear your own thoughts more clearly.' },
  // ---------------------------------------------------------------- tools
  { id: 'iron_pitons', name: 'Iron Pitons', kind: 'tool', value: 25, tags: ['climbing_gear'],
    desc: 'A ring of forged spikes and a small hammer. Cliffs and dungeon shafts become a matter of patience.' },
  { id: 'skeleton_keys', name: 'Skeleton Keys', kind: 'tool', value: 35, tags: ['lockpicks'], illegal: true,
    desc: 'A ring of filed blanks that fit most common locks. Guards hang people for carrying these.' },
  { id: 'miners_pick', name: 'Miner\'s Pick', kind: 'tool', value: 30, tags: ['dig'],
    desc: 'A dwarf-pattern pick. Opens collapsed tunnels, rubble walls and ore veins.' },
  { id: 'hooded_lantern', name: 'Hooded Lantern', kind: 'tool', value: 30, tags: ['light'],
    desc: 'A steel lantern with a shutter, for light when you want it and dark when you need it.' },
  { id: 'diving_helm', name: 'Diving Helm', kind: 'tool', value: 60, rarity: 'uncommon', tags: ['water_breathing'],
    desc: 'A brass helm with a leather air-bladder. A few minutes underwater, if you do not panic.' },
]);
