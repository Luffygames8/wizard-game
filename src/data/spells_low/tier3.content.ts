/** Low-rank spells (Novice–Adept) for the Tier 3 schools:
 *  Metal, Sound, Blood, Necromancy, Summoning, Mind, Divination, Warding. */
import { content } from '../schemas';
import { spells } from './lib';

const metal = spells('metal', 3), sound = spells('sound', 3), blood = spells('blood', 3), necromancy = spells('necromancy', 3);
const summoning = spells('summoning', 3), mind = spells('mind', 3), divination = spells('divination', 3), warding = spells('warding', 3);

export default content('spell', [
  // ---------------------------------------------------------------- Metal
  metal('iron_needles', 1, 'damage', 'Iron Needles', 'A fan of nails pulled from nowhere, flung like hail.'),
  metal('rust', 1, 'debuff', 'Rust', 'Orange bloom spreads over the foe’s armor and blade.'),
  metal('lockturn', 2, 'utility', 'Lockturn', 'You listen to a lock’s tumblers and ask them nicely to move.',
    { tag: 'lockpicks', use: 'Open locked doors, chests and iron grilles without picks.' }),
  metal('iron_hide', 2, 'shield', 'Iron Hide', 'A skin of dark iron flows over you and sets.', { p: 1.05 }),
  metal('blade_storm', 3, 'damage', 'Blade Storm', 'A whirl of floating knives that cuts everything nearby.', { p: 1.1, c: 1.1 }),
  metal('magnetize', 3, 'control', 'Magnetize', 'The foe’s armor drags it to the nearest wall and holds it there.'),
  metal('ore_bore', 3, 'utility', 'Ore Bore', 'Iron in the rock moves aside and the rock follows.',
    { tag: 'dig', use: 'Bore through veins of ore and stone; find the richest seam in a mine.' }),

  // ---------------------------------------------------------------- Sound
  sound('shriek', 1, 'damage', 'Shriek', 'A piercing note that makes the ears bleed.'),
  sound('lull', 1, 'control', 'Lull', 'A hummed lullaby that makes eyelids heavy.'),
  sound('siren_note', 2, 'utility', 'Siren Note', 'A voice so sweet that people forget what they meant to say.',
    { tag: 'charm', use: 'Hold a crowd, sway a judge, win a bargain or a song contest.' }),
  sound('war_drum', 2, 'buff', 'War Drum', 'A pounding rhythm in your chest that drives every strike.'),
  sound('shatter', 3, 'damage', 'Shatter', 'You find the note that breaks things, and sing it.', { p: 1.1 }),
  sound('silence', 3, 'debuff', 'Silence', 'All sound dies around the foe; casters choke on their spells.'),
  sound('echolocation', 3, 'utility', 'Echolocation', 'You click your tongue and hear the room’s shape come back.',
    { tag: 'scry', use: 'Map dark tunnels, find hollow walls and hidden rooms.' }),

  // ---------------------------------------------------------------- Blood
  blood('blood_dart', 1, 'damage', 'Blood Dart', 'A bead of your own blood, hardened and fired.', { c: 0.8 }),
  blood('leech', 1, 'drain', 'Leech', 'The foe’s wounds bleed toward you, and you drink.'),
  blood('open_veins', 2, 'dot', 'Open Veins', 'Small cuts refuse to close, and keep refusing.', { p: 1.05 }),
  blood('blood_frenzy', 2, 'buff', 'Blood Frenzy', 'Your heart pounds so hard you stop feeling pain.', { p: 1.1 }),
  blood('blood_sense', 2, 'utility', 'Blood Sense', 'You smell every living heart in a building.',
    { tag: 'scry', use: 'Count the living behind a wall; track a wounded quarry.' }),
  blood('crimson_puppet', 3, 'control', 'Crimson Puppet', 'You seize the blood in the foe’s veins and make it stand still.'),
  blood('sanguine_feast', 3, 'drain', 'Sanguine Feast', 'A red mist rises from the enemy into your mouth.', { p: 1.1 }),

  // ---------------------------------------------------------------- Necromancy
  necromancy('grave_chill', 1, 'damage', 'Grave Chill', 'The cold of a closed tomb, pressed into living flesh.'),
  necromancy('corpse_whisper', 1, 'utility', 'Corpse Whisper', 'You put your ear to a corpse and it answers, in a voice like dry leaves.',
    { tag: 'speak_dead', use: 'Ask the dead how they died, where they hid things and who they fear.' }),
  necromancy('raise_bones', 2, 'summon', 'Raise Bones', 'A skeleton claws out of the earth to fight for you.'),
  necromancy('wither', 2, 'dot', 'Wither', 'Flesh grays and shrinks where your fingers point.'),
  necromancy('bone_armor', 3, 'shield', 'Bone Armor', 'Ribs and shoulder blades of the long dead lock around you.'),
  necromancy('life_tap', 3, 'drain', 'Life Tap', 'You pull the foe a little closer to the grave, and keep what you took.', { p: 1.05 }),
  necromancy('deathsight', 3, 'utility', 'Deathsight', 'You see the faint shapes of the dead still lingering where they fell.',
    { tag: 'speak_dead', use: 'Find restless spirits, read an old battlefield, learn how a corpse died.' }),

  // ---------------------------------------------------------------- Summoning
  summoning('familiar', 1, 'summon', 'Call Familiar', 'A small spirit-beast answers: a cat, an owl, a toad with clever eyes.', { p: 0.9, c: 0.85 }),
  summoning('spectral_hand', 1, 'utility', 'Spectral Hand', 'A floating hand that fetches, carries and pulls levers.',
    { tag: 'lockpicks', use: 'Lift the bar from inside a door, pull a lever across a pit, fetch a key from a sleeping jailer.' }),
  summoning('spirit_steed', 2, 'utility', 'Spirit Steed', 'A pale horse of smoke and hoofbeats, tireless as long as your mana holds.',
    { tag: 'summon_mount', use: 'Summon a mount for travel: cross a region faster and outrun pursuers.' }),
  summoning('imp', 2, 'summon', 'Bind Imp', 'A cackling imp with burning claws, bound to fight for a while.'),
  summoning('guardian_spirit', 3, 'summon', 'Guardian Spirit', 'A tall armored spirit steps from a ring of chalk and raises its shield.', { p: 1.1, c: 1.1 }),
  summoning('banish', 3, 'damage', 'Banish', 'You tear at the thread binding a thing to this world.', { p: 1.05 }),

  // ---------------------------------------------------------------- Mind
  mind('suggestion', 1, 'utility', 'Suggestion', 'A thought slipped into a mind, wearing that mind’s own voice.',
    { tag: 'charm', use: 'Nudge someone to agree, forget, wave you through or tell the truth.' }),
  mind('mind_spike', 1, 'damage', 'Mind Spike', 'A spike of pure thought behind the enemy’s eyes.'),
  mind('confusion', 2, 'control', 'Confusion', 'The foe forgets which way is forward.'),
  mind('mind_shield', 2, 'shield', 'Mind Shield', 'You stop flinching; fear and pain slide off.'),
  mind('read_thoughts', 2, 'utility', 'Read Thoughts', 'Surface thoughts, loud and plain as speech.',
    { tag: 'scry', use: 'Learn what someone is hiding, spot a liar, guess a password.' }),
  mind('puppet_strings', 3, 'control', 'Puppet Strings', 'For a few heartbeats the enemy’s body is yours.', { p: 1.1, c: 1.1 }),
  mind('dread', 3, 'debuff', 'Dread', 'You plant certainty of defeat in the foe’s heart.'),

  // ---------------------------------------------------------------- Divination
  divination('glimpse', 1, 'utility', 'Glimpse', 'A heartbeat of a nearby future, sharp as a memory.',
    { tag: 'scry', use: 'See what waits behind a door, at a crossroads, or at the next meeting.' }),
  divination('foresight', 1, 'buff', 'Foresight', 'You see the blow coming before it is thrown.'),
  divination('flaw_sight', 2, 'debuff', 'Flaw Sight', 'The foe’s flaws shine to you like stitched seams.'),
  divination('dowsing', 2, 'utility', 'Dowsing', 'A pendulum on a string swings toward what you seek.',
    { tag: 'scry', use: 'Find water, buried treasure, a lost item or a hidden path.' }),
  divination('foretold_blow', 3, 'damage', 'Foretold Blow', 'You aim at the place the enemy will be, not where it is.', { p: 1.1 }),
  divination('omen_ward', 3, 'shield', 'Omen Ward', 'Every danger arrives a moment early, and you are already elsewhere.'),

  // ---------------------------------------------------------------- Warding
  warding('circle', 1, 'shield', 'Warding Circle', 'A chalk ring that glows when anything tries to cross it.',
    { tag: 'ward', use: 'Hold a protective circle: keep out spirits, beasts and curses while you rest.' }),
  warding('repel', 1, 'control', 'Repel', 'A pulse of force that shoves the enemy back.'),
  warding('sigil_of_warning', 2, 'utility', 'Sigil of Warning', 'A glyph on a doorframe that shrieks when crossed.',
    { tag: 'ward', use: 'Protect a camp, home or shop; no thief or assassin catches you sleeping.' }),
  warding('aegis', 2, 'shield', 'Aegis', 'A shimmering dome that drinks blows.', { p: 1.1 }),
  warding('dispel', 3, 'debuff', 'Dispel', 'You unpick the enemy’s protections thread by thread.', { p: 1.05 }),
  warding('seal', 3, 'utility', 'Seal', 'A ward drawn across a door, a box or a mouth. It does not open until you say so.',
    { tag: 'ward', use: 'Seal a door, a tomb or a cursed object; break a weak seal someone else made.' }),
  warding('rebuke', 3, 'damage', 'Rebuke', 'Your ward flares and hurls the force of a blow back at its sender.'),
]);
