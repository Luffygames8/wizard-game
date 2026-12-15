/**
 * High-rank spells (Expert 4 → Archmage 7) for the Tier 3 schools:
 * metal, sound, blood, necromancy, summoning, mind, divination, warding.
 * Power curve ≈ Tier 1 ×1.16: r4 ~23 · r5 ~30 · r6 ~39 · r7 ~51 (cost 18/26/35/46).
 */
import { content } from '../schemas';
import { schoolSpells } from './_lib';

const metal = schoolSpells('metal');
const sound = schoolSpells('sound');
const blood = schoolSpells('blood');
const necromancy = schoolSpells('necromancy');
const summoning = schoolSpells('summoning');
const mind = schoolSpells('mind');
const divination = schoolSpells('divination');
const warding = schoolSpells('warding');

export default content('spell', [
  // ---------------------------------------------------------------- METAL
  metal(4, 'iron_tide', 'Iron Tide', 'Every nail, buckle and blade in the room flies at your foe.', 'damage', 18, 23),
  metal(4, 'rust_bloom', 'Rust Bloom', 'Their armor flakes to red dust as you watch.', 'debuff', 18, 23),
  metal(5, 'quicksilver_skin', 'Quicksilver Skin', 'A coat of living mercury that flows to meet every blow.', 'shield', 26, 30),
  metal(5, 'locksmiths_word', 'The Locksmith\'s Word', 'Bolts draw back, chains fall, iron doors swing wide.', 'utility', 22, 0,
    ['Open any iron lock, chain or cage: escape a cell or free a prisoner.', 'blink']),
  metal(6, 'iron_steed', 'Iron Steed', 'A horse of riveted plates and gear-teeth that never tires.', 'summon', 35, 36,
    ['Ride an iron mount that crosses mountains and deserts without rest.', 'summon_mount']),
  metal(6, 'thousand_blades', 'A Thousand Blades', 'A storm of floating swords circles you, waiting for a gesture.', 'damage', 35, 39),
  metal(7, 'heart_of_the_forge', 'Heart of the Forge', 'You speak to every metal on a battlefield. Swords turn in their owners\' hands.', 'control', 46, 50),
  metal(7, 'adamant_form', 'Adamant Form', 'Your body becomes living metal, cold and unkillable, for a while.', 'shield', 44, 52),

  // ---------------------------------------------------------------- SOUND
  sound(4, 'echo_sounding', 'Echo Sounding', 'You sing into the dark and listen to what answers.', 'utility', 15, 0,
    ['Map caverns, find hidden doors and hear who waits behind them.', 'scry']),
  sound(4, 'shatter_note', 'Shatter Note', 'One clear tone. Glass, bone and steel all crack.', 'damage', 18, 23),
  sound(5, 'siren_song', 'Siren Song', 'A melody that pulls hearts toward you like tides.', 'control', 26, 30,
    ['Sway a crowd, a court or a mob with a song.', 'charm']),
  sound(5, 'wall_of_silence', 'Wall of Silence', 'A dome of perfect silence; no spell can be spoken inside it but yours.', 'shield', 24, 30),
  sound(6, 'thunder_voice', 'Thunder Voice', 'You shout and the cliffs answer. Ears bleed for a mile.', 'damage', 35, 39),
  sound(6, 'requiem', 'Requiem', 'A dirge that drains the will to live from all who hear it.', 'drain', 35, 38),
  sound(7, 'the_breaking_chord', 'The Breaking Chord', 'The note that unmade the walls of old cities.', 'damage', 46, 51,
    ['Bring down a fortress gate, a sealed tomb or a tower with a single chord.', 'gravity_open']),
  sound(7, 'song_of_the_world', 'Song of the World', 'You sing the world\'s own key. Silence itself cannot hold against it.', 'buff', 44, 46,
    ['Break a plague of silence: restore voice and memory to the stricken.', 'purify']),

  // ---------------------------------------------------------------- BLOOD
  blood(4, 'hemorrhage', 'Hemorrhage', 'Every old wound your foe ever had reopens at once.', 'dot', 18, 24),
  blood(4, 'blood_trail', 'Blood Trail', 'One drop of someone\'s blood, and you always know where they are.', 'utility', 16, 0,
    ['Track any person whose blood you hold: a fugitive, a rival, a thief.', 'scry']),
  blood(5, 'crimson_feast', 'Crimson Feast', 'You drink life through the air. Every swallow is a little harder to stop.', 'drain', 26, 30),
  blood(5, 'puppet_blood', 'Blood Puppetry', 'Their blood obeys you. So, very soon, does the rest of them.', 'control', 26, 30),
  blood(6, 'blood_pact', 'Blood Pact', 'You spend your own life for raw power. A wise mage keeps count.', 'buff', 30, 42),
  blood(6, 'scarlet_rain', 'Scarlet Rain', 'Red rain that burns like acid and stains for years.', 'damage', 35, 39),
  blood(7, 'boil_the_veins', 'Boil the Veins', 'The cruellest spell in the old grimoires. It is quick, at least.', 'damage', 46, 52),
  blood(7, 'blood_of_ages', 'Blood of Ages', 'You remember, through your blood, every ancestor\'s strength and every ancestor\'s debt.', 'heal', 44, 48,
    ['Speak with your bloodline\'s dead, or with anyone whose blood you hold.', 'speak_dead']),

  // ---------------------------------------------------------------- NECROMANCY
  necromancy(4, 'grave_whisper', 'Grave Whisper', 'You lay a hand on the dead and they answer, slowly, in dust.', 'utility', 16, 0,
    ['Question a corpse, a skull or a battlefield about how they died.', 'speak_dead']),
  necromancy(4, 'raise_the_fallen', 'Raise the Fallen', 'The newly dead stand back up, on your side now.', 'summon', 18, 23),
  necromancy(5, 'withering_touch', 'Withering Touch', 'Years pass in an instant wherever your fingers rest.', 'drain', 26, 30),
  necromancy(5, 'bone_ward', 'Bone Ward', 'A cage of whirling bones that catches the blows meant for you.', 'shield', 24, 30),
  necromancy(6, 'bone_steed', 'Bone Steed', 'A skeletal horse with coals in its eyes, tireless and unafraid.', 'summon', 35, 36,
    ['Ride a dead mount that never sleeps, eats or fears, even across the River of Ash.', 'summon_mount']),
  necromancy(6, 'death_rot', 'Death Rot', 'Grey decay spreading under the skin.', 'dot', 35, 39),
  necromancy(7, 'army_of_the_grave', 'Army of the Grave', 'Every cemetery for a mile empties at your call. The Pale Court will want a word.', 'summon', 46, 52),
  necromancy(7, 'unbind_the_dead', 'Unbind the Dead', 'You cut the strings that hold the risen. Even a lich\'s legions fall loose.', 'control', 44, 50,
    ['Release bound undead; break a phylactery\'s hold over its servants.', 'ward']),

  // ---------------------------------------------------------------- SUMMONING
  summoning(4, 'bound_steed', 'Bound Steed', 'A loyal steed from somewhere else, bound for one season.', 'summon', 18, 20,
    ['Ride a summoned mount: travel faster and outrun pursuit.', 'summon_mount']),
  summoning(4, 'imp_swarm', 'Imp Swarm', 'Small biting things from a small hot place.', 'summon', 18, 23),
  summoning(5, 'storm_roc', 'Storm Roc', 'A great bird of the high places answers, for a price in meat and gold.', 'summon', 26, 28,
    ['Fly on a summoned roc over mountains, seas and city walls.', 'fly']),
  summoning(5, 'circle_of_binding', 'Circle of Binding', 'A chalk circle no summoned thing can cross, including yours.', 'shield', 24, 30,
    ['Bind a demon, spirit or rogue summon into a circle until dawn.', 'ward']),
  summoning(6, 'gatekeeper', 'Call the Gatekeeper', 'A towering armored guardian from the outer halls stands at your back.', 'summon', 35, 39),
  summoning(6, 'banishment', 'Banishment', 'You send a thing back to where it came from. It does not go quietly.', 'damage', 35, 39),
  summoning(7, 'the_greater_pact', 'The Greater Pact', 'Something vast agrees to come. What it wants afterwards is a problem for later.', 'summon', 46, 52),
  summoning(7, 'sky_leviathan', 'Sky Leviathan', 'A whale of cloud and lightning that carries a household on its back.', 'summon', 44, 46,
    ['Fly a whole company anywhere in the world in days.', 'fly']),

  // ---------------------------------------------------------------- MIND
  mind(4, 'dominate', 'Dominate', 'For a few heartbeats their hands are yours.', 'control', 18, 23,
    ['Make one guard, clerk or witness do as you say.', 'charm']),
  mind(4, 'psychic_lance', 'Psychic Lance', 'A spike of thought, driven between the eyes.', 'damage', 18, 23),
  mind(5, 'mindscape', 'Walk the Mindscape', 'You enter another\'s memories and look around.', 'utility', 24, 0,
    ['Read a prisoner\'s memories, a spy\'s secrets or a dying man\'s last thought.', 'scry']),
  mind(5, 'iron_will', 'Iron Will', 'You lock your own mind shut. Fear and madness knock in vain.', 'shield', 24, 30),
  mind(6, 'shatter_mind', 'Shatter Mind', 'You break a foe\'s thoughts into pieces. Some never fit back together.', 'control', 35, 39),
  mind(6, 'hive_link', 'Hive Link', 'You and your allies share one mind: one plan, one rhythm, no hesitation.', 'buff', 32, 36),
  mind(7, 'rewrite', 'Rewrite', 'You change who someone is. Only the strongest wills notice.', 'utility', 46, 0,
    ['Turn an enemy into a friend, a rival into a servant, a judge into an ally.', 'charm']),
  mind(7, 'psychic_storm', 'Psychic Storm', 'Every mind for a hundred paces screams at once.', 'damage', 46, 51),

  // ---------------------------------------------------------------- DIVINATION
  divination(4, 'far_sight', 'Far Sight', 'Your eyes open in a place you have never been.', 'utility', 16, 0,
    ['Scry a distant city, a dungeon\'s depths or a rival\'s study.', 'scry']),
  divination(4, 'foreseen_blow', 'Foreseen Blow', 'You saw this swing coming yesterday.', 'shield', 18, 24),
  divination(5, 'weak_point', 'The Weak Point', 'You see exactly where your foe will break.', 'debuff', 26, 30),
  divination(5, 'omen_reading', 'Read the Omens', 'Birds, smoke and spilled salt tell you what the season holds.', 'utility', 22, 0,
    ['Learn what a calamity plans next, where a lost thing lies or who betrayed you.', 'scry']),
  divination(6, 'thousand_futures', 'A Thousand Futures', 'You watch every fight branch and choose the branch where you win.', 'buff', 35, 39),
  divination(6, 'oracles_eye', 'Oracle\'s Eye', 'A third eye opens. It never closes again, not fully.', 'utility', 32, 0,
    ['Look through any reflection in the world for an hour.', 'scry']),
  divination(7, 'certain_strike', 'Certain Strike', 'There is a future where this blow lands. You make it the only one.', 'damage', 46, 51),
  divination(7, 'loom_glimpse', 'Glimpse the Loom', 'You see the pattern of the age and where to pull it.', 'utility', 44, 0,
    ['Find the one weakness of a lich, a rift, a dragon or a plague.', 'scry']),

  // ---------------------------------------------------------------- WARDING
  warding(4, 'sanctum', 'Sanctum', 'A circle that no evil may cross while you hold it.', 'shield', 18, 26,
    ['Protect a camp, house or shrine from the undead and the cursed for a night.', 'ward']),
  warding(4, 'counterspell', 'Counterspell', 'You catch a spell mid-air and snap it in half.', 'control', 18, 23),
  warding(5, 'seal_of_banishing', 'Seal of Banishing', 'A sign that sends the uninvited back where they came from.', 'damage', 26, 30),
  warding(5, 'ward_breaker', 'Ward-Breaker', 'You know how seals are made, and so how they are unmade.', 'utility', 24, 0,
    ['Unseal ancient doors, cursed vaults and warded crypts.', 'gravity_open']),
  warding(6, 'aegis_of_ages', 'Aegis of Ages', 'Layers of ward-light, each one older and harder than the last.', 'shield', 35, 42),
  warding(6, 'consecrated_ground', 'Consecrated Ground', 'Earth that burns the wicked and steadies the faithful.', 'debuff', 32, 36,
    ['Cleanse a haunted house, a cursed field or a desecrated chapel.', 'purify']),
  warding(7, 'world_seal', 'Seal the World', 'A ward large enough to stitch shut a crack in reality. Most who cast it are drained for a year.', 'shield', 46, 54,
    ['Seal a rift, a gate to the Underworld or a lich\'s crypt for a generation.', 'ward']),
  warding(7, 'perfect_reflection', 'Perfect Reflection', 'Whatever is thrown at you returns to its sender, sharpened.', 'damage', 44, 50),
]);
