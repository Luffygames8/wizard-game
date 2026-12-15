/**
 * High-rank spells (Expert 4 → Archmage 7) for the Tier 2 schools:
 * lightning, ice, nature, light, shadow, healing, illusion, enchantment.
 * Power curve ≈ Tier 1 ×1.08: r4 ~22 · r5 ~28 · r6 ~37 · r7 ~48 (cost 17/24/32/43).
 */
import { content } from '../schemas';
import { schoolSpells } from './_lib';

const lightning = schoolSpells('lightning');
const ice = schoolSpells('ice');
const nature = schoolSpells('nature');
const light = schoolSpells('light');
const shadow = schoolSpells('shadow');
const healing = schoolSpells('healing');
const illusion = schoolSpells('illusion');
const enchantment = schoolSpells('enchantment');

export default content('spell', [
  // ---------------------------------------------------------------- LIGHTNING
  lightning(4, 'chain_storm', 'Chain Storm', 'A bolt that leaps from foe to foe, hungrier with every jump.', 'damage', 17, 22),
  lightning(4, 'static_shroud', 'Static Shroud', 'Your skin crackles. Whoever strikes you is struck back.', 'shield', 17, 22),
  lightning(5, 'stormstep', 'Stormstep', 'You become the lightning for one heartbeat and arrive somewhere else, smoking.', 'utility', 24, 18,
    ['Vanish in a thunderclap: escape a cell, a noose or a closing ambush.', 'blink']),
  lightning(5, 'thunderhead', 'Thunderhead', 'A black cloud gathers over one enemy and will not leave until it has spent itself.', 'dot', 24, 28),
  lightning(6, 'skyfire_spear', 'Skyfire Spear', 'You throw a bolt the length of a church spire.', 'damage', 32, 37),
  lightning(6, 'quickened_nerves', 'Quickened Nerves', 'Lightning in your spine. You move before you decide to. Your heart may not keep up.', 'buff', 30, 34),
  lightning(7, 'wrath_of_the_tempest', 'Wrath of the Tempest', 'You open the sky. A hundred bolts fall wherever you look.', 'damage', 43, 48),
  lightning(7, 'ride_the_storm', 'Ride the Storm', 'You become a streak of storm-light between clouds.', 'utility', 40, 30,
    ['Fly from city to city in an afternoon, borne on a living storm.', 'fly']),

  // ---------------------------------------------------------------- ICE
  ice(4, 'rime_bridge', 'Rime Bridge', 'A span of blue ice grows across any gap.', 'utility', 15, 0,
    ['Freeze a bridge over a chasm, a river or a broken stair.', 'featherfall']),
  ice(4, 'glacial_prison', 'Glacial Prison', 'Ice climbs your foe from the feet up and locks them in place.', 'control', 17, 22),
  ice(5, 'frostbite_curse', 'Bitter Frost', 'Cold that sinks into the bone and stays there, gnawing.', 'dot', 24, 28),
  ice(5, 'winters_hold', 'Winter\'s Hold', 'You slow a body until death itself has to wait.', 'heal', 22, 26,
    ['Freeze a dying friend in time-still ice until a healer comes, or keep a corpse fresh enough to question.', 'ward']),
  ice(6, 'hailstorm', 'Hailstorm of Knives', 'Hail the size of fists, sharpened on the way down.', 'damage', 32, 37),
  ice(6, 'glacier_wall', 'Glacier Wall', 'A wall of ancient ice, older than the kingdom, rises at your word.', 'shield', 30, 37),
  ice(7, 'absolute_zero', 'Absolute Stillness', 'Heat, motion, breath: all stop. Your foe becomes a statue that once lived.', 'control', 43, 48),
  ice(7, 'long_winter', 'The Long Winter', 'You call a winter that does not end in spring. Use it carefully; farms starve too.', 'damage', 44, 50),

  // ---------------------------------------------------------------- NATURE
  nature(4, 'thornwall', 'Wall of Thorns', 'Brambles as thick as a man\'s arm erupt from the soil.', 'shield', 17, 22),
  nature(4, 'beast_tongue', 'Beast Tongue', 'You speak with the wild in its own voice.', 'utility', 14, 0,
    ['Talk down a wild beast, a pack or a herd. Tamers swear by it.', 'charm']),
  nature(5, 'wild_steed', 'Call the Wild Steed', 'A great elk or stag steps from the trees and kneels for you.', 'summon', 24, 26,
    ['Ride a wild mount through any forest, marsh or mountain trail.', 'summon_mount']),
  nature(5, 'strangling_vines', 'Strangling Vines', 'The roots under your foe wake up angry.', 'control', 24, 28),
  nature(6, 'blight_bloom', 'Blight Bloom', 'Rot flowers in a living body. The green has a dark half, too.', 'dot', 32, 37),
  nature(6, 'green_renewal', 'Green Renewal', 'Sap runs in your veins; wounds close like bark over a cut.', 'heal', 30, 38,
    ['Cleanse blighted fields and poisoned groves for a season.', 'purify']),
  nature(7, 'wrath_of_the_wildwood', 'Wrath of the Wildwood', 'The forest itself stands up and walks to war.', 'summon', 43, 48),
  nature(7, 'verdant_crown', 'Verdant Crown', 'Verdana\'s blessing settles on your brow. Beasts follow; trees bend.', 'buff', 40, 44),

  // ---------------------------------------------------------------- LIGHT
  light(4, 'dawnlance', 'Dawnlance', 'A shaft of pure morning that sears the undead and dazzles the living.', 'damage', 17, 22),
  light(4, 'everlight', 'Everlight', 'A small sun hangs over your shoulder and will not set.', 'utility', 12, 0,
    ['Light the deepest dungeon and keep it lit for a season; shadows flinch.', 'light']),
  light(5, 'revelation', 'Revelation', 'Light that shows things as they truly are, illusions and lies included.', 'debuff', 24, 26,
    ['See through disguises, glamours and veils; find what was hidden.', 'scry']),
  light(5, 'solar_aegis', 'Solar Aegis', 'A shield of hammered sunlight.', 'shield', 22, 28),
  light(6, 'cleansing_radiance', 'Cleansing Radiance', 'Light that burns out rot, curses and corruption, and hurts on the way.', 'heal', 32, 34,
    ['Purge a curse, a plague house or a desecrated shrine. Undead allies should stand well back.', 'purify']),
  light(6, 'halo_of_judgement', 'Halo of Judgement', 'A ring of fire-bright glyphs that blinds the wicked.', 'control', 30, 37),
  light(7, 'second_sun', 'The Second Sun', 'For a moment there are two suns in the sky. The dead do not survive the noon.', 'damage', 44, 50),
  light(7, 'solennes_regard', 'Solenne\'s Regard', 'The sun goddess looks at you, briefly, and you are full of her.', 'buff', 40, 44,
    ['Walk into a lich\'s hall, a plague city or a demon\'s pit lit from within. Lesser dark cannot touch you.', 'ward']),

  // ---------------------------------------------------------------- SHADOW
  shadow(4, 'cloak_of_night', 'Cloak of Night', 'Darkness folds over you like a well-cut coat.', 'utility', 15, 0,
    ['Go unseen for a night. Undead can travel the surface wrapped in it.', 'veil']),
  shadow(4, 'night_terror', 'Night Terror', 'You show your foe what waits for them in the dark.', 'debuff', 17, 22),
  shadow(5, 'shadowstep', 'Shadowstep', 'You sink into one shadow and rise from another.', 'utility', 22, 18,
    ['Step through the shadows of a cell, a vault or a locked tower.', 'blink']),
  shadow(5, 'umbral_blades', 'Umbral Blades', 'Knives of solid dark that never catch the light.', 'damage', 24, 28),
  shadow(6, 'eclipse', 'Eclipse', 'You eat the light in a wide circle. Inside it, only you can see.', 'control', 32, 37),
  shadow(6, 'devouring_dark', 'Devouring Dark', 'Shadow that feeds on what it covers and gives you the meal.', 'drain', 32, 36),
  shadow(7, 'shadow_self', 'The Other You', 'Your shadow stands up and fights beside you. It does not always lie back down.', 'summon', 42, 48),
  shadow(7, 'endless_night', 'Endless Night', 'Night falls at noon over a whole valley. Things wake in it.', 'debuff', 43, 46),

  // ---------------------------------------------------------------- HEALING
  healing(4, 'restoration', 'Restoration', 'Bone knits, flesh closes, colour returns.', 'heal', 17, 32),
  healing(4, 'cleanse_affliction', 'Cleanse Affliction', 'You draw sickness out like a splinter.', 'heal', 15, 18,
    ['Cure poison, fever or a festering wound; break a plague\'s hold on one household.', 'purify']),
  healing(5, 'lifeward', 'Lifeward', 'A green glow that turns aside the killing blow.', 'shield', 24, 28),
  healing(5, 'second_wind', 'Second Wind', 'Strength floods back into tired limbs. It is borrowed; you will pay it later.', 'buff', 22, 26),
  healing(6, 'mass_mending', 'Mass Mending', 'Every hurt in the room heals at once. Field hospitals have been emptied by it.', 'heal', 32, 46,
    ['Heal a whole ward, a battlefield or a plague street. Healers\' guilds pay very well.', 'purify']),
  healing(6, 'death_denied', 'Death Denied', 'You stand between a body and the grave and say no.', 'shield', 30, 37,
    ['Keep a friend from dying for one night, whatever is done to them.', 'ward']),
  healing(7, 'miracle', 'Miracle', 'You restore what was lost: a hand, an eye, a heart that had stopped.', 'heal', 44, 60),
  healing(7, 'font_of_life', 'Font of Life', 'Life pours from you in waves. It is not yours to give forever.', 'heal', 40, 50,
    ['End a plague in a city; the Silence breaks where the font flows.', 'purify']),

  // ---------------------------------------------------------------- ILLUSION
  illusion(4, 'grand_veil', 'Grand Veil', 'A whole false face: skin, voice, warmth and heartbeat.', 'utility', 16, 0,
    ['Pass as living, as noble, as anyone. Undead walk the surface under it for a season.', 'veil']),
  illusion(4, 'mirror_host', 'Mirror Host', 'A dozen of you, all moving, all equally likely.', 'shield', 17, 22),
  illusion(5, 'phantasmal_horror', 'Phantasmal Horror', 'A thing that is not there, and that hurts anyway.', 'damage', 24, 28),
  illusion(5, 'beguiling_glamour', 'Beguiling Glamour', 'You become exactly whom they hoped to meet.', 'utility', 22, 0,
    ['Charm a guard, a judge or a noble into trusting you, for a while.', 'charm']),
  illusion(6, 'false_world', 'False World', 'You fold a foe into a world that does not exist and leave them there.', 'control', 32, 37),
  illusion(6, 'unseen_army', 'Unseen Army', 'Banners on the hill, drums in the trees: a host that is not there.', 'debuff', 30, 34),
  illusion(7, 'dream_made_flesh', 'Dream Made Flesh', 'The illusion forgets that it is false. So does everyone else.', 'summon', 43, 48),
  illusion(7, 'unmaking_the_seen', 'Unmake the Seen', 'You convince a city that something never happened. It stays convinced.', 'utility', 40, 0,
    ['Make a crowd, a court or a city forget one thing you did.', 'charm']),

  // ---------------------------------------------------------------- ENCHANTMENT
  enchantment(4, 'binding_word', 'Binding Word', 'A word that locks a will in place.', 'control', 17, 22,
    ['Compel a single person to keep one promise.', 'charm']),
  enchantment(4, 'runed_weapon', 'Kindle the Edge', 'Your weapon drinks power and hums.', 'buff', 16, 22),
  enchantment(5, 'ward_of_keeping', 'Ward of Keeping', 'A seal on door, chest or person that holds against force and magic alike.', 'shield', 24, 28,
    ['Seal a door, a vault or a sickroom against anything that walks or crawls.', 'ward']),
  enchantment(5, 'puppet_strings', 'Puppet Strings', 'Your foe\'s limbs answer you instead of them.', 'control', 24, 28),
  enchantment(6, 'animate_arms', 'Animate Arms', 'Swords and spears leap from racks and walls to fight for you.', 'summon', 32, 36),
  enchantment(6, 'flying_carpet', 'Woven Wind', 'An enchanted cloak lifts you, lightly at first, then higher.', 'utility', 30, 0,
    ['Fly short distances on an enchanted cloak: towers, cliffs, over a wall.', 'fly']),
  enchantment(7, 'geas', 'Geas', 'An oath that the world itself enforces. Breaking it kills.', 'control', 44, 48,
    ['Bind a king, a warlord or a lich\'s servant to one terrible command.', 'charm']),
  enchantment(7, 'living_artifact', 'Awaken the Artifact', 'You pour a sliver of your own soul into your gear. It fights as if alive.', 'buff', 40, 46),
]);
