/**
 * High-rank spells for the Tier 4 schools (gravity, space, spirit, curse, runecraft, dragon) and the Tier 5 schools
 * (time, void, fate, creation). v1 stops at Master (rank 5) for these schools (SPEC §21).
 * These are rare and dangerous: their breakthroughs can kill (see school backlash). Several carry world-scale utility.
 * Power: T4 r4 ~27 · r5 ~34 (cost 22/30); T5 r4 ~30 · r5 ~38 (cost 25/34).
 */
import { content } from '../schemas';
import { schoolSpells } from './_lib';

const gravity = schoolSpells('gravity');
const space = schoolSpells('space');
const spirit = schoolSpells('spirit');
const curse = schoolSpells('curse');
const runecraft = schoolSpells('runecraft');
const dragon = schoolSpells('dragon');
const time = schoolSpells('time');
const voidS = schoolSpells('void');
const fate = schoolSpells('fate');
const creation = schoolSpells('creation');

export default content('spell', [
  // ---------------------------------------------------------------- GRAVITY (T4)
  gravity(4, 'unseal_the_deep', 'Unseal the Deep', 'You lift the weight of a thousand years off a sealed door.', 'utility', 20, 0,
    ['Open sealed ruins, sunken vaults and doors no key was ever cut for.', 'gravity_open']),
  gravity(4, 'crushing_weight', 'Crushing Weight', 'Your foe suddenly weighs as much as a millstone, and then a mountain.', 'control', 22, 27),
  gravity(4, 'inverted_fall', 'Inverted Fall', 'Down becomes up for your enemies. They fall into the sky.', 'damage', 22, 27),
  gravity(5, 'weightless', 'Weightless', 'You let go of the world, and it lets go of you.', 'utility', 28, 0,
    ['Fly: drift over walls, chasms and seas wherever you push.', 'fly']),
  gravity(5, 'singularity', 'Singularity', 'A point of infinite pull opens in front of your foe. Little comes back out.', 'damage', 30, 35),
  gravity(5, 'orbit_shield', 'Orbiting Stones', 'Rubble circles you like moons, catching what is thrown.', 'shield', 28, 34),

  // ---------------------------------------------------------------- SPACE (T4)
  space(4, 'greater_blink', 'Greater Blink', 'You are here, and then you are a stone\'s throw away.', 'utility', 20, 22,
    ['Escape a prison cell, a cage or a closing trap in an eyeblink.', 'blink']),
  space(4, 'creased_strike', 'Creased Strike', 'You bend the space between your fist and your foe down to nothing.', 'damage', 22, 27),
  space(4, 'far_window', 'Far Window', 'A circle in the air, and through it, a room a hundred leagues away.', 'utility', 22, 0,
    ['Look through a window into any place you have seen once.', 'scry']),
  space(5, 'waygate', 'Waygate', 'You fold the road in half and walk across the crease.', 'utility', 30, 0,
    ['Step through a gate to a place you know, skipping the journey. The fold sometimes tears.', 'fly']),
  space(5, 'exile', 'Exile', 'You put your foe somewhere else. Somewhere very far away and very cold.', 'control', 30, 35),
  space(5, 'pocket_bastion', 'Pocket Bastion', 'You step into a fold of space where blows arrive late or not at all.', 'shield', 28, 34),

  // ---------------------------------------------------------------- SPIRIT (T4)
  spirit(4, 'call_the_departed', 'Call the Departed', 'You call a soul back from the far bank long enough to talk.', 'utility', 20, 0,
    ['Speak with any dead soul you can name: victims, kings, lost masters.', 'speak_dead']),
  spirit(4, 'soul_lance', 'Soul Lance', 'A blow that passes through flesh and strikes the self within.', 'damage', 22, 27),
  spirit(4, 'spirit_guardian', 'Spirit Guardian', 'An ancestor\'s shade takes shape at your side.', 'summon', 22, 26),
  spirit(5, 'soul_projection', 'Soul Projection', 'You leave your body behind and go where only spirits go.', 'utility', 28, 0,
    ['Send your spirit anywhere to watch unseen. Your body waits, very vulnerable.', 'scry']),
  spirit(5, 'soul_anchor', 'Soul Anchor', 'You nail your soul to your body so death has to pry it loose.', 'shield', 28, 34,
    ['Ward a soul against possession, lich-binding or a death curse.', 'ward']),
  spirit(5, 'severance', 'Severance', 'You cut the cord between a body and the soul that drives it. Undead fall like puppets.', 'damage', 30, 36),

  // ---------------------------------------------------------------- CURSE (T4)
  curse(4, 'withering_hex', 'Withering Hex', 'A word that sticks to your foe and slowly eats them.', 'dot', 22, 27),
  curse(4, 'baleful_gaze', 'Baleful Gaze', 'One look, and their luck runs out.', 'debuff', 20, 26),
  curse(4, 'curse_eater', 'Curse-Eater', 'You draw another\'s curse into yourself and swallow it. It does not always stay down.', 'heal', 20, 22,
    ['Lift a curse, a hex or a blight from a person or a house.', 'purify']),
  curse(5, 'brand_of_ruin', 'Brand of Ruin', 'A sign burns on your foe\'s brow. Every blow finds it.', 'debuff', 30, 34),
  curse(5, 'blight_the_line', 'Blight the Line', 'A curse that follows a family down the years. Curse-hunters keep lists of who casts it.', 'dot', 30, 36),
  curse(5, 'pact_of_thorns', 'Pact of Thorns', 'Whoever harms you shares the wound.', 'shield', 28, 32),

  // ---------------------------------------------------------------- RUNECRAFT (T4)
  runecraft(4, 'glyph_of_warding', 'Glyph of Warding', 'A rune scored in stone that holds for centuries.', 'shield', 22, 30,
    ['Ward a door, a crypt or a city gate for a year.', 'ward']),
  runecraft(4, 'rune_of_opening', 'Rune of Opening', 'The rune every seal was made to answer.', 'utility', 20, 0,
    ['Open sealed ruins and rune-locked vaults.', 'gravity_open']),
  runecraft(4, 'explosive_rune', 'Explosive Rune', 'You draw it, step back, and wait.', 'damage', 22, 28),
  runecraft(5, 'shackle_glyphs', 'Shackle Glyphs', 'Lines of light pin your foe to the ground.', 'control', 30, 35),
  runecraft(5, 'carved_strength', 'Carved Strength', 'You cut a rune into your own skin. It glows when you strike.', 'buff', 28, 34),
  runecraft(5, 'waystone', 'Waystone', 'A pair of linked runes; stand on one and arrive at the other.', 'utility', 30, 0,
    ['Carve a waystone and return to it from anywhere, once a season.', 'blink']),

  // ---------------------------------------------------------------- DRAGON (T4, exclusive)
  dragon(4, 'dragon_breath', 'Dragon\'s Breath', 'The old fire, from your own throat.', 'damage', 22, 29),
  dragon(4, 'wyrm_tongue', 'Wyrm Tongue', 'The language dragons dream in.', 'utility', 20, 0,
    ['Speak with dragons and wyrmkin as equals; stall a dragon war at the parley table.', 'charm']),
  dragon(4, 'scale_ward', 'Scale Ward', 'Scales rise across your skin, red-gold and harder than steel.', 'shield', 22, 30),
  dragon(5, 'dragon_wings', 'Dragon Wings', 'Wings tear from your back. It hurts every time.', 'utility', 28, 0,
    ['Fly on dragon wings: cross the realm, scout a horde, escape a siege.', 'fly']),
  dragon(5, 'dread_presence', 'Dread Presence', 'The ancient fear of dragonkind rolls off you.', 'control', 30, 36),
  dragon(5, 'hoard_fury', 'Hoard Fury', 'Dragon-rage: your blood burns gold and you stop feeling pain.', 'buff', 30, 36),

  // ---------------------------------------------------------------- TIME (T5)
  time(4, 'quickened_hours', 'Quickened Hours', 'The world slows around you. You do not.', 'buff', 25, 30),
  time(4, 'glimpse_after', 'Glimpse the After', 'For one breath you see a moment that has not happened.', 'utility', 22, 0,
    ['See what will come of a choice before you make it.', 'scry']),
  time(4, 'age_strike', 'Age Strike', 'Decades fall on your foe in a single heartbeat.', 'damage', 25, 30),
  time(5, 'rewind', 'Rewind', 'You take hold of the last moment and pull it back. Time remembers, and resents it.', 'utility', 34, 0,
    ['Undo your last action or choice. Once a year.', 'rewind']),
  time(5, 'stopped_clock', 'Stopped Clock', 'Your foe freezes between one heartbeat and the next.', 'control', 34, 38),
  time(5, 'borrowed_moment', 'Borrowed Moment', 'You pull a wound back to before it happened.', 'heal', 32, 40),

  // ---------------------------------------------------------------- VOID (T5)
  voidS(4, 'void_step', 'Void Step', 'You step out of the world and back in somewhere else. Something noticed.', 'utility', 25, 24,
    ['Slip through the nothing between places: escape any prison.', 'blink']),
  voidS(4, 'unmaking_touch', 'Unmaking Touch', 'Where your hand passes, things stop having been.', 'damage', 25, 31),
  voidS(4, 'hollow_shield', 'Hollow Shield', 'A disc of nothing. Blows go in and do not come out.', 'shield', 25, 30),
  voidS(5, 'starless_maw', 'Starless Maw', 'The void opens a mouth, and you feed it your foe. It wants more.', 'drain', 34, 38),
  voidS(5, 'close_the_rift', 'Close the Rift', 'You know the nothing from the inside, and you know how to sew it shut.', 'control', 34, 36,
    ['Seal a void rift or a tear in the world. Void spawn shriek at the sound.', 'ward']),
  voidS(5, 'anti_magic_hollow', 'Hollow of Silence', 'Within this circle, magic simply ends. Yours too.', 'debuff', 32, 38),

  // ---------------------------------------------------------------- FATE (T5)
  fate(4, 'read_the_threads', 'Read the Threads', 'You see the threads that tie people to their ends.', 'utility', 22, 0,
    ['Know who will betray you, which road leads to ruin and where the doom is heading.', 'scry']),
  fate(4, 'lucky_star', 'Lucky Star', 'For a little while, everything breaks your way.', 'buff', 25, 30),
  fate(4, 'ill_fortune', 'Ill Fortune', 'Your foe\'s luck drains into the ground. Blades slip; feet trip.', 'debuff', 25, 30),
  fate(5, 'cut_the_thread', 'Cut the Thread', 'You find your foe\'s thread and put the shears to it.', 'damage', 34, 40),
  fate(5, 'unwritten_doom', 'Unwritten Doom', 'The killing blow meets you at exactly the wrong angle.', 'shield', 32, 38,
    ['Turn aside one doom aimed at you or a friend: an execution, an assassin, a curse.', 'ward']),
  fate(5, 'destined_ally', 'Destined Ally', 'You tug a thread and someone who was always going to help you arrives.', 'summon', 34, 36),

  // ---------------------------------------------------------------- CREATION (T5)
  creation(4, 'shape_from_nothing', 'Shape from Nothing', 'A wall, a blade or a bridge, made out of light and intent.', 'shield', 25, 32),
  creation(4, 'conjured_steed', 'Conjured Steed', 'A white horse that did not exist a moment ago.', 'summon', 24, 26,
    ['Ride a mount made from nothing; it vanishes at season\'s end.', 'summon_mount']),
  creation(4, 'first_light', 'First Light', 'The light from the first morning of the world, which burns the unmade.', 'damage', 25, 30,
    ['Bring the light of the first dawn into any darkness.', 'light']),
  creation(5, 'breath_of_life', 'Breath of Life', 'You make flesh where flesh was lost.', 'heal', 34, 50,
    ['Mend a ruined body or heal a blighted land back to life.', 'purify']),
  creation(5, 'wings_of_making', 'Wings of Making', 'You make yourself wings. They are perfect, and they are yours.', 'utility', 32, 0,
    ['Fly on wings of your own making for a season.', 'fly']),
  creation(5, 'genesis_guardian', 'Genesis Guardian', 'A guardian of living marble and light, made new and devoted to you.', 'summon', 34, 40),
]);
