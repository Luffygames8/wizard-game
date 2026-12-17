/**
 * High-rank spells (Expert 4 → Archmage 7) for the Tier 1 schools: fire, water, earth, air.
 * Ranks 1–3 live in src/data/spells_low/. Power curve: r4 ~20 · r5 ~26 · r6 ~34 · r7 ~44 (cost 16/22/30/40).
 */
import { content } from '../schemas';
import { schoolSpells } from './_lib';

const fire = schoolSpells('fire');
const water = schoolSpells('water');
const earth = schoolSpells('earth');
const air = schoolSpells('air');

export default content('spell', [
  // ---------------------------------------------------------------- FIRE
  fire(4, 'cinder_storm', 'Cinder Storm', 'A whirling cloud of embers that clings, smoulders and will not go out.', 'dot', 16, 20),
  fire(4, 'furnace_heart', 'Furnace Heart', 'You stoke your own blood to forge-heat. Your blows land like hammers; your thirst is terrible.', 'buff', 15, 18),
  fire(5, 'pyre_lance', 'Pyre Lance', 'A spear of white flame that bores through shield, armor and the man behind them.', 'damage', 22, 27),
  fire(5, 'wall_of_embers', 'Wall of Embers', 'A roaring curtain of fire between you and the world.', 'shield', 20, 24,
    ['Hold a gate, a bridge or a burning street against a mob or a siege for one night.', 'ward']),
  fire(6, 'phoenix_mantle', 'Phoenix Mantle', 'Wings of flame unfold from your shoulders. They carry you, and they burn what they touch.', 'buff', 30, 30,
    ['Rise on burning wings over walls, cliffs and rivers. Anything flammable below you suffers.', 'fly']),
  fire(6, 'ashfall', 'Ashfall', 'You call down the sky\'s own cinders. Fields, roofs and armies all burn the same.', 'damage', 32, 35),
  fire(7, 'sunfall', 'Sunfall', 'A second sun, brief and furious, born in your hands. Archmages who cast it twice rarely keep their eyebrows, or their sanity.', 'damage', 42, 46),
  fire(7, 'kindle_the_dragonfire', 'Kindle the Dragonfire', 'You speak the oldest fire-word, the one dragons answer. Flame bends to you, even theirs.', 'control', 38, 40,
    ['Turn aside dragonfire, a burning city or a wyrm\'s breath. Dragon cults whisper your name.', 'ward']),

  // ---------------------------------------------------------------- WATER
  water(4, 'tide_breath', 'Tidebreath', 'Gills of living water open at your throat.', 'utility', 12, 0,
    ['Breathe under water for a day: sunken wrecks, flooded crypts, the drowned halls under Saltmere.', 'water_breathing']),
  water(4, 'undertow', 'Undertow', 'The ground turns to dragging current. Your foe goes under, struggling.', 'control', 16, 20),
  water(5, 'maelstrom', 'Maelstrom', 'A whirlpool, opened in open air, that grinds what it swallows.', 'damage', 22, 27),
  water(5, 'wellspring', 'Wellspring', 'Clean water rises from your hands, and with it the strength of springs.', 'heal', 20, 28,
    ['Purify a poisoned well, a fevered village or a plague-tainted river for a season.', 'purify']),
  water(6, 'riptide_mount', 'Call the Riptide', 'A horse of seafoam and current rises from any water and runs where you will it.', 'summon', 28, 30,
    ['Ride a steed of water across rivers, lakes and coastal shallows.', 'summon_mount']),
  water(6, 'drown_the_lungs', 'Drown the Lungs', 'You remind the water in a foe\'s body where it belongs. A cruel spell; healers will not forgive it.', 'drain', 30, 34),
  water(7, 'the_great_flood', 'The Great Flood', 'The sea answers. A wall of black water sweeps the field clean.', 'damage', 42, 46),
  water(7, 'tides_of_renewal', 'Tides of Renewal', 'Every hurt is a stain, and you are the tide. You wash a body nearly back to whole.', 'heal', 38, 48,
    ['Cleanse rot, blight and plague from a whole district. The Silence cannot hold where this tide has passed.', 'purify']),

  // ---------------------------------------------------------------- EARTH
  earth(4, 'burrowing_maw', 'Burrowing Maw', 'The earth opens a mouth for you and closes it behind.', 'utility', 14, 0,
    ['Dig a tunnel through rock in an hour: under walls, into vaults, out of collapsed mines.', 'dig']),
  earth(4, 'quake_step', 'Quake Step', 'You stamp, and the ground throws your foes from their feet.', 'control', 16, 20),
  earth(5, 'granite_aegis', 'Granite Aegis', 'Plates of stone grind up from the floor and lock around you.', 'shield', 20, 28),
  earth(5, 'stone_fist', 'Fist of the Mountain', 'A hand of boulders the size of a cart rises and closes.', 'damage', 22, 27),
  earth(6, 'living_golem', 'Raise the Earthborn', 'A hulking guardian of soil and stone stands up out of the ground and follows your will.', 'summon', 30, 32,
    ['The golem carries you and your load over any rough road.', 'summon_mount']),
  earth(6, 'sink_the_ground', 'Sink the Ground', 'The ground under your foe simply stops being solid.', 'control', 28, 34),
  earth(7, 'mountains_wrath', 'Wrath of the Mountain', 'You split the earth along an old fault and let the world fall in. Cities have died of lesser quakes.', 'damage', 42, 46),
  earth(7, 'heart_of_stone', 'Heart of Stone', 'You become, for a while, part of the bedrock: unhurried, unbreakable.', 'shield', 38, 44,
    ['Seal a breach, a dungeon or a rift beneath a stone plug that lasts generations.', 'ward']),

  // ---------------------------------------------------------------- AIR
  air(4, 'cyclone', 'Cyclone', 'A tight funnel of screaming wind that lifts, spins and drops.', 'control', 16, 20),
  air(4, 'wind_blades', 'Wind Blades', 'Invisible edges of compressed air, sharp enough to shave stone.', 'damage', 16, 20),
  air(5, 'skywalk', 'Skywalk', 'The air beneath your feet firms like stairs.', 'utility', 22, 0,
    ['Fly: walk on the wind over walls, chasms and the roofs of a sleeping city.', 'fly']),
  air(5, 'stolen_breath', 'Stolen Breath', 'You pull the air out of a foe\'s chest and keep it.', 'drain', 22, 26),
  air(6, 'storm_crown', 'Crown of the Storm', 'Winds circle you so fast that arrows and blades skate off.', 'shield', 28, 34),
  air(6, 'gale_steed', 'Gale Steed', 'A horse of cloud and howling wind, quick as weather.', 'summon', 28, 28,
    ['Ride the wind: halve the time of any overland journey.', 'summon_mount']),
  air(7, 'heavens_hammer', 'Hammer of Heaven', 'You drop the whole weight of the sky on one point.', 'damage', 42, 46),
  air(7, 'eye_of_the_storm', 'Eye of the Storm', 'You become the still centre of a hurricane. Everything else is in it.', 'control', 40, 44),
]);
