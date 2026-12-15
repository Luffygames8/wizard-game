/** Low-rank spells (Novice–Adept) for the Tier 2 schools:
 *  Lightning, Ice, Nature, Light, Shadow, Healing, Illusion, Enchantment. */
import { content } from '../schemas';
import { spells } from './lib';

const lightning = spells('lightning', 2), ice = spells('ice', 2), nature = spells('nature', 2), light = spells('light', 2);
const shadow = spells('shadow', 2), healing = spells('healing', 2), illusion = spells('illusion', 2), enchantment = spells('enchantment', 2);

export default content('spell', [
  // ---------------------------------------------------------------- Lightning
  lightning('spark', 1, 'damage', 'Spark', 'A crackling snap from your fingertip that leaves the air smelling of rain.'),
  lightning('static_jolt', 1, 'control', 'Static Jolt', 'A jolt that locks the foe’s muscles for a heartbeat.'),
  lightning('quickening', 2, 'buff', 'Quickening', 'Lightning in your nerves: you move before you have decided to.'),
  lightning('arc_lash', 2, 'damage', 'Arc Lash', 'A whip of blue fire that jumps from steel to steel.', { p: 1.05 }),
  lightning('chain_lightning', 3, 'damage', 'Chain Lightning', 'The bolt forks and forks again, finding every weak point.', { p: 1.15, c: 1.15 }),
  lightning('storm_call', 3, 'utility', 'Storm Call', 'You draw the sky’s anger down to a single, chosen spot.',
    { tag: 'light', use: 'Light a dark place with a slow, crawling storm-glow; split a stuck door with one strike.' }),

  // ---------------------------------------------------------------- Ice
  ice('frost_shard', 1, 'damage', 'Frost Shard', 'A needle of ice that bites deep and numbs what it hits.'),
  ice('chill_aura', 1, 'utility', 'Chill Aura', 'A pocket of winter clings around you.',
    { tag: 'cold', use: 'Keep cool in scorching places: lava tunnels, forges, burning buildings. Keeps food from spoiling.' }),
  ice('frozen_grip', 2, 'control', 'Frozen Grip', 'Ice climbs the foe’s legs and holds it fast.'),
  ice('rime_armor', 2, 'shield', 'Rime Armor', 'A shell of frost forms over your clothes and drinks the force of blows.'),
  ice('ice_lance', 3, 'damage', 'Ice Lance', 'A spear of blue ice, thrown with the weight of a glacier.', { p: 1.1 }),
  ice('deep_freeze', 3, 'debuff', 'Deep Freeze', 'Cold sinks into the enemy’s joints; every movement grinds.'),
  ice('frost_bridge', 3, 'utility', 'Frost Bridge', 'You breathe across water and it freezes into a path.',
    { tag: 'featherfall', use: 'Freeze a river or chasm edge into a bridge; cross where there is no crossing.' }),

  // ---------------------------------------------------------------- Nature
  nature('thornlash', 1, 'damage', 'Thornlash', 'A bramble whip studded with hooked thorns.', { p: 0.95 }),
  nature('entangle', 1, 'control', 'Entangle', 'Roots burst from the ground and coil around the foe.'),
  nature('barkskin', 2, 'shield', 'Barkskin', 'Your skin roughens into living bark.'),
  nature('sap_mend', 2, 'heal', 'Sap Mend', 'Green sap seals a wound and something like spring rushes through you.', { p: 0.9 }),
  nature('beast_speech', 2, 'utility', 'Beast Speech', 'Animals hear you, and you hear them.',
    { tag: 'charm', use: 'Talk down a wild animal, ask birds what they saw, calm a guard dog.' }),
  nature('wild_call', 3, 'summon', 'Wild Call', 'A wolf, a boar or a hawk answers and fights at your side.'),
  nature('swiftstag', 3, 'utility', 'Swiftstag', 'A great white stag steps out of the trees and lowers its head for you.',
    { tag: 'summon_mount', use: 'Summon a forest stag to ride: faster travel through wild country.' }),
  nature('rot_bloom', 3, 'dot', 'Rot Bloom', 'Spores settle on the enemy and blossom into slow decay.'),

  // ---------------------------------------------------------------- Light
  light('glimmer', 1, 'utility', 'Glimmer', 'A small sun floats over your shoulder.',
    { tag: 'light', use: 'Light caves, crypts and dungeon halls without a torch.' }),
  light('dazzle', 1, 'control', 'Dazzle', 'A burst of white light right in the foe’s eyes.'),
  light('radiant_bolt', 2, 'damage', 'Radiant Bolt', 'A spear of sunlight. The dead and the cursed hate it most.'),
  light('sun_ward', 2, 'shield', 'Sun Ward', 'A disc of golden light turns aside blows and unclean things.',
    { tag: 'ward', use: 'Hold a circle of light against spirits, the restless dead and creeping dark.' }),
  light('revealing_light', 2, 'utility', 'Revealing Light', 'Light that shows things as they are: ink under paint, doors under plaster.',
    { tag: 'scry', use: 'Expose hidden doors, invisible ink, forgeries and illusions.' }),
  light('sanctify', 3, 'heal', 'Sanctify', 'Sunlight floods the wound and burns out the rot within.',
    { tag: 'purify', use: 'Cleanse poison, rot and taint from people, food, wells and holy ground.' }),
  light('solar_flare', 3, 'damage', 'Solar Flare', 'For a heartbeat it is noon in a closed room.', { p: 1.1, c: 1.1 }),

  // ---------------------------------------------------------------- Shadow
  shadow('shadow_bolt', 1, 'damage', 'Shadow Bolt', 'A shard of cold darkness that chills to the bone.'),
  shadow('dim', 1, 'debuff', 'Dim', 'The light around your foe gutters and it fights half-blind.'),
  shadow('shadow_step', 2, 'buff', 'Shadow Step', 'You move from shadow to shadow and strike from where you were not.'),
  shadow('night_eyes', 2, 'utility', 'Night Eyes', 'Your pupils swallow your irises; darkness becomes gray dusk.',
    { tag: 'light', use: 'See in total darkness without giving yourself away with a torch.' }),
  shadow('umbral_grasp', 3, 'control', 'Umbral Grasp', 'Your enemy’s own shadow grabs its ankles.'),
  shadow('drain_shade', 3, 'drain', 'Drain Shade', 'Darkness latches onto the foe and feeds its warmth to you.'),
  shadow('shroud', 3, 'shield', 'Shroud', 'You fold the dark around yourself like a cloak; blows go astray inside it.'),

  // ---------------------------------------------------------------- Healing
  healing('mend', 1, 'heal', 'Mend', 'Warm hands knit torn flesh and stop the bleeding.', { p: 1.1 }),
  healing('cleanse', 1, 'utility', 'Cleanse', 'You draw sickness out of the body like a splinter.',
    { tag: 'purify', use: 'Cure poison and fever; make spoiled food and foul water safe.' }),
  healing('vigor', 2, 'buff', 'Vigor', 'Strength floods your limbs, borrowed from tomorrow.'),
  healing('renewal', 2, 'heal', 'Renewal', 'A steady green glow that closes cuts and sets cracked bone.', { p: 1.1 }),
  healing('living_ward', 3, 'shield', 'Living Ward', 'Your body heals as fast as it is hurt, for a while.'),
  healing('deep_mending', 3, 'heal', 'Deep Mending', 'A full, deep healing that leaves you shaking but whole.', { p: 1.15, c: 1.1 }),

  // ---------------------------------------------------------------- Illusion
  illusion('phantasm', 1, 'debuff', 'Phantasm', 'A second, false you stands where you were.'),
  illusion('minor_glamour', 1, 'utility', 'Minor Glamour', 'Your face, clothes and voice shift a little: older, plainer, someone else.',
    { tag: 'charm', use: 'Pass as a servant, a guard or a noble for a short while.' }),
  illusion('veil_of_the_living', 2, 'utility', 'Veil of the Living', 'Gray skin warms, dead eyes brighten. To anyone looking, you breathe.',
    { tag: 'veil', use: 'Walk the surface as one of the living (undead travel); pass for someone you are not.' }),
  illusion('mirror_image', 2, 'shield', 'Mirror Image', 'Three of you. The enemy has to guess.'),
  illusion('terror', 3, 'control', 'Terror', 'The foe sees its worst fear wearing your face.'),
  illusion('false_wound', 3, 'damage', 'False Wound', 'The mind believes the blade went in, and the body follows.', { p: 1.05 }),

  // ---------------------------------------------------------------- Enchantment
  enchantment('keen_edge', 1, 'buff', 'Keen Edge', 'A runeless sharpening that makes steel hungry.'),
  enchantment('charm_person', 1, 'utility', 'Charm Person', 'A word and a look, and a stranger feels like an old friend.',
    { tag: 'charm', use: 'Win over a guard, a clerk or a merchant for a little while.' }),
  enchantment('arcane_bolt', 2, 'damage', 'Arcane Bolt', 'Pure bound force, shaped into a dart.'),
  enchantment('binding', 2, 'control', 'Binding', 'Glowing bands of force snap shut around the foe.'),
  enchantment('warded_mail', 3, 'shield', 'Warded Mail', 'Your clothes harden with layered enchantments.'),
  enchantment('hex_of_clumsiness', 3, 'debuff', 'Hex of Clumsiness', 'You bind bad luck to the enemy’s hands.'),
  enchantment('animate_object', 3, 'summon', 'Animate Object', 'A chair, a broom or a suit of armor gets up to fight for you.'),
]);
