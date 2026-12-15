/**
 * Eggs (§9). Every base beast form appears in at least one egg (breeding needs that). Needs: heat, cold, mana,
 * moonlight, darkness, water, song. Value ≈ price; extra eggs over the 3-egg limit sell for half.
 * Region pools (for world/region eggPool): see the summary at the end of this file.
 */
import { content, type Cond } from '../schemas';

const good: Cond = { meter: { id: 'morality', min: 20 } };
const evil: Cond = { meter: { id: 'morality', max: -20 } };

export default content('egg', [
  // heartlands
  {
    id: 'hearth_egg', name: 'Hearth Egg', rarity: 'common', value: 20,
    desc: 'A warm, ash-speckled egg found in barns and abandoned hearths. It cools fast if you neglect it.',
    hatches: [{ beast: 'ash_hound', weight: 3 }, { beast: 'mossback_boar', weight: 3 }, { beast: 'hill_mule', weight: 2 }, { beast: 'tunnel_mole', weight: 1 }],
    incubation: { seasons: 2, needs: ['heat'] }, art: { key: 'egg_hearth', color: '#a89880', color2: '#5a4a3a', shape: 'egg' },
  },
  {
    id: 'meadow_egg', name: 'Meadow Egg', rarity: 'common', value: 20,
    desc: 'A speckled blue egg from the long grass. It hums faintly when sung to.',
    hatches: [{ beast: 'meadow_hawk', weight: 4 }, { beast: 'river_otter', weight: 2 }, { beast: 'glimmer_fox', weight: 1 }, { beast: 'gilded_parrot', weight: 1 }],
    incubation: { seasons: 2, needs: ['song', 'water'] }, art: { key: 'egg_meadow', color: '#a0c0e0', color2: '#6a5a3a', shape: 'egg' },
  },
  {
    id: 'alley_egg', name: 'Alley Egg', rarity: 'uncommon', value: 40,
    desc: 'A sooty black egg sold under the counter in city back streets. The seller would not say where it came from.',
    hatches: [{ beast: 'shadow_cat', weight: 4 }, { beast: 'gallows_kite', weight: 1, cond: evil }, { beast: 'glimmer_fox', weight: 1 }],
    incubation: { seasons: 2, needs: ['darkness', 'song'] }, art: { key: 'egg_alley', color: '#2a2a30', color2: '#7a6aa0', shape: 'egg' },
  },
  // northmarch
  {
    id: 'frostshell_egg', name: 'Frostshell Egg', rarity: 'uncommon', value: 40,
    desc: 'Rimed with permanent frost. Warm it and it dies; keep it cold and something inside starts to scratch.',
    hatches: [{ beast: 'snow_lynx', weight: 3 }, { beast: 'fjord_seal', weight: 3 }, { beast: 'pine_stag', weight: 2 }],
    incubation: { seasons: 3, needs: ['cold'] }, art: { key: 'egg_frostshell', color: '#e0f0ff', color2: '#8ab0d0', shape: 'egg' },
  },
  {
    id: 'stormcloud_egg', name: 'Stormcloud Egg', rarity: 'rare', value: 90,
    desc: 'A grey egg that crackles with static. It was found on a peak after a lightning storm, still smoking.',
    hatches: [{ beast: 'thunder_ram', weight: 4 }, { beast: 'storm_roc', weight: 1 }, { beast: 'meadow_hawk', weight: 2 }],
    incubation: { seasons: 3, needs: ['mana', 'song'] }, art: { key: 'egg_stormcloud', color: '#6a7080', color2: '#80c0ff', shape: 'egg' },
  },
  // sylvara
  {
    id: 'sylvan_egg', name: 'Sylvan Egg', rarity: 'uncommon', value: 40,
    desc: 'Leaf-green and soft as a seed pod, it was found in the roots of an ancient tree. It drinks dew and moonlight.',
    hatches: [{ beast: 'sylph_dragonfly', weight: 3 }, { beast: 'glimmer_fox', weight: 3 }, { beast: 'moon_moth', weight: 2 }, { beast: 'pine_stag', weight: 1 }],
    incubation: { seasons: 2, needs: ['moonlight', 'water'] }, art: { key: 'egg_sylvan', color: '#80c060', color2: '#e0f0c0', shape: 'egg' },
  },
  {
    id: 'starlit_egg', name: 'Starlit Egg', rarity: 'epic', value: 200,
    desc: 'Pale as pearl, with points of light that move like stars across its shell. The Sylvan Court counts every one; owning one is a question someone will ask.',
    hatches: [{ beast: 'silverhorn', weight: 2, cond: good }, { beast: 'moon_moth', weight: 3 }, { beast: 'glimmer_fox', weight: 2 }, { beast: 'moonveil_panther', weight: 1, cond: good }],
    incubation: { seasons: 4, needs: ['moonlight', 'mana', 'song'] }, art: { key: 'egg_starlit', color: '#f0f0ff', color2: '#a0b0f0', shape: 'egg' },
  },
  // ironpeaks
  {
    id: 'cinder_egg', name: 'Cinder Egg', rarity: 'uncommon', value: 40,
    desc: 'A black, glassy egg that is painful to hold. Dwarven smiths keep them in the forge bed.',
    hatches: [{ beast: 'ember_salamander', weight: 4 }, { beast: 'ash_hound', weight: 2 }, { beast: 'brass_beetle', weight: 2 }],
    incubation: { seasons: 2, needs: ['heat'] }, art: { key: 'egg_cinder', color: '#2a1a14', color2: '#f06020', shape: 'egg' },
  },
  {
    id: 'geode_egg', name: 'Geode Egg', rarity: 'rare', value: 90,
    desc: 'It looks like a rough stone until you hear it tap from inside. Miners find them in sealed caverns.',
    hatches: [{ beast: 'tunnel_mole', weight: 3 }, { beast: 'brass_beetle', weight: 3 }, { beast: 'ironpeak_griffin', weight: 1 }, { beast: 'thunder_ram', weight: 1 }],
    incubation: { seasons: 3, needs: ['heat', 'darkness'] }, art: { key: 'egg_geode', color: '#7a6a5a', color2: '#a060e0', shape: 'egg' },
  },
  {
    id: 'phoenix_ember', name: 'Phoenix Ember', rarity: 'legendary', value: 650,
    desc: 'Not an egg at all but a coal that will not go out, left in the ashes of a phoenix\'s last death. It must be kept burning, sung to and fed magic for years.',
    hatches: [{ beast: 'dawnfire_phoenix', weight: 1 }],
    incubation: { seasons: 6, needs: ['heat', 'mana', 'song'] }, art: { key: 'egg_phoenix_ember', color: '#ff8020', color2: '#fff0a0', shape: 'ember' },
  },
  // tidelands
  {
    id: 'brine_egg', name: 'Brine Egg', rarity: 'common', value: 20,
    desc: 'A leathery egg washed up in the tideline, smelling of salt and rot. It must be kept wet.',
    hatches: [{ beast: 'river_otter', weight: 3 }, { beast: 'mire_toad', weight: 3 }, { beast: 'gilded_parrot', weight: 2 }, { beast: 'fjord_seal', weight: 1 }],
    incubation: { seasons: 2, needs: ['water'] }, art: { key: 'egg_brine', color: '#6a8a7a', color2: '#d8d0b0', shape: 'egg' },
  },
  {
    id: 'coral_egg', name: 'Coral Egg', rarity: 'rare', value: 90,
    desc: 'Rainbow-shelled and ridged like coral. Consortium captains smuggle them in barrels of seawater.',
    hatches: [{ beast: 'coral_drake', weight: 4 }, { beast: 'sylph_dragonfly', weight: 1 }, { beast: 'widow_weaver', weight: 1, cond: evil }],
    incubation: { seasons: 3, needs: ['water', 'song'] }, art: { key: 'egg_coral', color: '#f07a6a', color2: '#40c0c0', shape: 'egg' },
  },
  // underworld
  {
    id: 'grave_egg', name: 'Grave Egg', rarity: 'uncommon', value: 40,
    desc: 'Cold as a corpse and found in ossuary niches. Something in it beats, slowly, once a night.',
    hatches: [{ beast: 'bone_raven', weight: 4 }, { beast: 'shadow_cat', weight: 2 }, { beast: 'ghostlamp_eel', weight: 2 }, { beast: 'cinder_mare', weight: 1 }],
    incubation: { seasons: 3, needs: ['darkness', 'moonlight'] }, art: { key: 'egg_grave', color: '#d8d0c0', color2: '#2a2a30', shape: 'egg' },
  },
  {
    id: 'abyssal_egg', name: 'Abyssal Egg', rarity: 'mythic', value: 380,
    desc: 'Its shell is not quite any colour, and staring at it gives you a nosebleed. What hatches depends on what you are.',
    hatches: [{ beast: 'rift_lurker', weight: 1 }, { beast: 'widow_weaver', weight: 3 }, { beast: 'cinder_mare', weight: 2 }, { beast: 'umbral_stalker', weight: 1, cond: evil }],
    incubation: { seasons: 4, needs: ['darkness', 'mana', 'heat'] }, art: { key: 'egg_abyssal', color: '#0a0014', color2: '#a040ff', shape: 'egg' },
  },
]);
