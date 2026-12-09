import { content } from '../../schemas';

/** Sylvara's regional eggs and ingredients (fill the region's eggPool / ingredientPool). */
export default [
  content('egg', [
    {
      id: 'sy_hawk_egg', name: 'Speckled Hawk Egg', desc: 'A warm, brown-flecked egg taken from a cliff eyrie on the forest edge.',
      rarity: 'common', value: 20,
      hatches: [{ beast: 'meadow_hawk', weight: 1 }],
      incubation: { seasons: 2, needs: ['heat'] },
      art: { color: '#a0784a', color2: '#e8d8b8', shape: 'egg' },
    },
    {
      id: 'sy_starlit_cocoon', name: 'Starlit Cocoon', desc: 'A silk cocoon that glows faintly when the moon is up. Elven lamplighters prize them.',
      rarity: 'uncommon', value: 45,
      hatches: [{ beast: 'moon_moth', weight: 1 }],
      incubation: { seasons: 2, needs: ['moonlight', 'mana'] },
      art: { color: '#c8d0ff', color2: '#6a70c0', shape: 'egg' },
    },
    {
      id: 'sy_glimmer_egg', name: 'Glimmer Egg', desc: 'Fae foxes are born from eggs of hardened light, hidden in hollow trees. This one hums when sung to.',
      rarity: 'rare', value: 90,
      hatches: [{ beast: 'glimmer_fox', weight: 4 }, { beast: 'shadow_cat', weight: 1, cond: { meter: { id: 'morality', max: -20 } } }],
      incubation: { seasons: 3, needs: ['moonlight', 'song'] },
      art: { color: '#ffe08a', color2: '#ff9a3c', shape: 'egg' },
    },
  ]),
  content('ingredient', [
    {
      id: 'sy_starbloom', name: 'Starbloom', desc: 'A pale flower that only opens on the high boughs of Lumenhal, drinking captured starlight.',
      props: { lunar: 3, arcane: 2, calm: 1 }, rarity: 'rare', value: 18, regions: ['sylvara'], seasons: ['spring', 'summer'],
      art: { color: '#e0e8ff' },
    },
    {
      id: 'sy_heartwood_sap', name: 'Heartwood Sap', desc: 'Amber sap bled from the oldest Deepwood trees. It closes wounds and remembers the shape of things.',
      props: { vital: 3, earthen: 2, spirit: 1 }, rarity: 'uncommon', value: 10, regions: ['sylvara'],
      art: { color: '#c07a20' },
    },
    {
      id: 'sy_glamour_dust', name: 'Glamour Dust', desc: 'Glittering dust shed by fae wings. Potent, unstable and frowned upon by the wardens.',
      props: { arcane: 2, spirit: 2, volatile: 2 }, rarity: 'uncommon', value: 14, toxicity: 2, regions: ['sylvara'],
      art: { color: '#f0a0ff' },
    },
  ]),
];
