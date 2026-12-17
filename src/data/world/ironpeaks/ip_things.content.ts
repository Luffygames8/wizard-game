import { content } from '../../schemas';

/** Regional finds of the Ironpeaks: catalysts, trade goods, eggs and volcanic ingredients. */
export default [
  content('item', [
    { id: 'ip_fire_opal', name: 'Fire Opal', desc: 'A milky stone with a coal glowing at its heart. Smiths fold it into blades that remember heat.', kind: 'catalyst', value: 45, rarity: 'uncommon', tags: ['fire', 'gem'] },
    { id: 'ip_ancestor_rune', name: 'Ancestor Rune', desc: 'A basalt slate cut with the name of a dwarf who died at the anvil. It is warm to the touch and very old.', kind: 'catalyst', value: 90, rarity: 'rare', tags: ['holy', 'rune'] },
    { id: 'ip_wyvern_scale', name: 'Wyvern Scale', desc: 'A palm-wide scale, light as horn and hard as steel. Catalyst smiths fight over them.', kind: 'catalyst', value: 70, rarity: 'rare', tags: ['beast_part', 'air'] },
    { id: 'ip_deepcap_ale', name: 'Deepcap Ale', desc: 'Black mushroom ale from the lower holds. Restores the body; ruins the morning.', kind: 'food', value: 4, rarity: 'common', effects: [{ op: 'res', id: 'stamina', amount: 12 }, { op: 'res', id: 'sanity', amount: -2 }], tags: ['food'] },
    { id: 'ip_blasting_powder', name: 'Blasting Powder', desc: 'Miner\'s black powder in a waxed keg. Clears rubble, or fingers.', kind: 'tool', value: 15, rarity: 'common', tags: ['explosive'] },
    { id: 'ip_hold_seal', name: 'Seal of the Thane', desc: 'A bronze seal granting its bearer passage through the deep gates of Hammerdeep.', kind: 'key', value: 0, rarity: 'uncommon', stack: false, tags: ['hold_seal'] },
  ]),
  content('egg', [
    {
      id: 'ip_cinder_egg', name: 'Cinder Egg', desc: 'A black egg with orange seams, found in warm ash. It ticks as it cools.', rarity: 'uncommon', value: 40,
      hatches: [{ beast: 'ember_salamander', weight: 3 }, { beast: 'ash_hound', weight: 2 }],
      incubation: { seasons: 2, needs: ['heat'] },
    },
    {
      id: 'ip_basalt_egg', name: 'Basalt Egg', desc: 'Heavy as a cannonball and ribbed like a ram\'s horn. Something inside it butts the shell.', rarity: 'rare', value: 85,
      hatches: [{ beast: 'thunder_ram', weight: 3 }, { beast: 'ember_salamander', weight: 1 }],
      incubation: { seasons: 3, needs: ['heat', 'darkness'] },
    },
  ]),
  content('ingredient', [
    { id: 'ip_sulfur_bloom', name: 'Sulfur Bloom', desc: 'Yellow crystal flowers that grow over fumaroles. Volatile, and they stink.', props: { heat: 2, volatile: 2, toxic: 1 }, rarity: 'uncommon', value: 9, toxicity: 3, regions: ['ironpeaks'] },
    { id: 'ip_ash_lichen', name: 'Ash Lichen', desc: 'Grey crust scraped from old lava. Grinds into a paste that steadies the blood.', props: { earthen: 2, calm: 1, vital: 1 }, rarity: 'common', value: 4, regions: ['ironpeaks'] },
  ]),
];
