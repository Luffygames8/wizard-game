/** Low-rank spells (Novice–Adept) for the Tier 1 schools: Fire, Water, Earth, Air.
 *  Already shipped in src/data/magic: ember_bolt, kindle, water_lash, purify, stone_skin, shape_stone, gust, featherfall. */
import { content } from '../schemas';
import { spells } from './lib';

const fire = spells('fire', 1), water = spells('water', 1), earth = spells('earth', 1), air = spells('air', 1);

export default content('spell', [
  // ---------------------------------------------------------------- Fire
  fire('cinder_ward', 1, 'shield', 'Cinder Ward', 'A ring of sparks that bites anything reaching through it.', { p: 0.9 }),
  fire('searing_brand', 2, 'dot', 'Searing Brand', 'You press a mark of heat into the foe; it keeps burning long after.'),
  fire('heat_haze', 2, 'debuff', 'Heat Haze', 'The air shimmers and the enemy swings at shadows.'),
  fire('fireball', 3, 'damage', 'Fireball', 'The spell every apprentice dreams of: a roaring sphere that bursts on impact.', { p: 1.15, c: 1.15 }),
  fire('flame_tongue', 3, 'buff', 'Flame Tongue', 'Fire runs along your staff or blade and leaps eagerly at the foe.'),
  fire('pyre_sense', 3, 'utility', 'Pyre Sense', 'You feel every flame nearby as a warm point in your mind, and can snuff or swell it.',
    { tag: 'light', use: 'Light every lamp and brazier in a hall at once, or plunge a room into sudden dark.' }),

  // ---------------------------------------------------------------- Water
  water('mist_veil', 1, 'debuff', 'Mist Veil', 'A cold fog rolls from your sleeves and blinds the foe.'),
  water('riptide', 2, 'control', 'Riptide', 'The ground turns to sucking current around the enemy’s legs.'),
  water('soothing_tide', 2, 'heal', 'Soothing Tide', 'Cool water washes over a wound and carries the pain away.', { p: 0.9 }),
  water('crushing_wave', 3, 'damage', 'Crushing Wave', 'A wall of water slams down with the weight of the sea.'),
  water('gills', 3, 'utility', 'Gills of the Deep', 'Slits open along your neck; water tastes like air.',
    { tag: 'water_breathing', use: 'Breathe underwater for hours: dive wrecks, flooded vaults and drowned shrines.' }),
  water('scrying_pool', 3, 'utility', 'Scrying Pool', 'Still water in a bowl shows a place you have seen, as it is now.',
    { tag: 'scry', use: 'Watch a distant place in still water; spot an ambush, a hidden door or a lie.' }),

  // ---------------------------------------------------------------- Earth
  earth('stone_shard', 1, 'damage', 'Stone Shard', 'A sliver of rock tears up from the ground and flies.', { p: 0.95 }),
  earth('mire', 1, 'control', 'Mire', 'Soil turns to mud around the foe’s ankles.'),
  earth('tremor', 2, 'control', 'Tremor', 'You stamp, and the ground shrugs the enemy off its feet.'),
  earth('earthen_mend', 2, 'heal', 'Earthen Mend', 'Packed clay and old patience close a wound like a sealed jar.', { p: 0.85, c: 0.9 }),
  earth('boulder_toss', 3, 'damage', 'Boulder Toss', 'A slab the size of a cart tears loose and hurtles forward.', { p: 1.1, c: 1.1 }),
  earth('bulwark', 3, 'shield', 'Bulwark', 'A wall of stone rises between you and harm.', { p: 1.1 }),
  earth('tunnel', 3, 'utility', 'Tunnel', 'Rock parts before you and closes behind, as if it never moved.',
    { tag: 'dig', use: 'Bore through stone walls, under gates and out of collapsed mines.' }),

  // ---------------------------------------------------------------- Air
  air('wind_blade', 1, 'damage', 'Wind Blade', 'A whistling edge of air that cuts like a razor.', { p: 0.95 }),
  air('whisper_wind', 2, 'utility', 'Whisper Wind', 'The breeze carries voices to you from far down the street.',
    { tag: 'scry', use: 'Eavesdrop on a guarded room or a distant camp.' }),
  air('tailwind', 2, 'buff', 'Tailwind', 'The wind takes your side; your strikes come fast and light.'),
  air('dust_devil', 3, 'control', 'Dust Devil', 'A spinning column of wind lifts the foe and drops it hard.'),
  air('thunderclap', 3, 'damage', 'Thunderclap', 'You crush the air between your palms; the shockwave bursts outward.'),
  air('windwalk', 3, 'utility', 'Windwalk', 'You step onto the wind and it holds you.',
    { tag: 'fly', use: 'Fly short distances: cliffs, rooftops, rivers and towers.' }),
]);
