/**
 * The 30 magic schools (§5), their affinity web, and the injuries their backlash can cause.
 * Owner: Agent B (src/systems/magic). Spells are Phase 3 content; only 2 per Tier 1 school ship here.
 *
 * Conventions
 *  - `adjacent` is bidirectional (built from EDGES below). Starting a school needs an adjacent school at Adept (rank 3)+
 *    unless something grants it (see src/systems/magic/NOTES.md).
 *  - `backlash[0]` is the MILD outcome (practice backfire, partial breakthrough). The whole list is rolled (by weight)
 *    when a breakthrough trial fails. Higher tiers are harsher; Tier 4–5 lists include death.
 */
import { content, type Outcome, type Effect } from '../schemas';

type In = { op: string } & Record<string, unknown>;
const E = (...effs: In[]) => effs as unknown as Effect[];
const dmg = (n: number) => ({ op: 'res', id: 'health', amount: -n });
const san = (n: number) => ({ op: 'res', id: 'sanity', amount: -n });
const cor = (n: number) => ({ op: 'res', id: 'corruption', amount: n });
const mana = (n: number) => ({ op: 'res', id: 'mana', amount: -n });
const burn = (n: number) => ({ op: 'resMax', id: 'mana', amount: -n });           // permanent mana burn
const inj = (id: string) => ({ op: 'injury', id });
const die = (text: string) => ({ op: 'lose', cause: 'death', text });
const o = (text: string, effects: In[], weight?: number): Outcome => ({ text, effects: E(...effects), ...(weight ? { weight } : {}) });

/** The affinity web. Spec chains: Earth→Metal→Gravity→Space→Void; Water→Ice→Time; Light→Healing→Spirit→Fate;
 *  Shadow→Blood→Necromancy→Curse; Enchantment→Warding→Runecraft. */
export const EDGES: [string, string][] = [
  // the elemental ring
  ['fire', 'air'], ['air', 'water'], ['water', 'earth'], ['earth', 'fire'],
  // Tier 1 → Tier 2
  ['fire', 'lightning'], ['fire', 'light'], ['air', 'lightning'], ['air', 'illusion'], ['water', 'ice'], ['water', 'healing'],
  ['water', 'nature'], ['earth', 'nature'], ['air', 'ice'],
  // Tier 1 → Tier 3
  ['earth', 'metal'], ['air', 'sound'],
  // within Tier 2
  ['light', 'healing'], ['light', 'illusion'], ['shadow', 'illusion'], ['illusion', 'enchantment'], ['nature', 'healing'],
  // Tier 2 → Tier 3
  ['lightning', 'metal'], ['shadow', 'blood'], ['shadow', 'mind'], ['healing', 'blood'], ['nature', 'summoning'],
  ['light', 'divination'], ['light', 'warding'], ['illusion', 'mind'], ['enchantment', 'warding'], ['enchantment', 'mind'],
  ['enchantment', 'sound'],
  // within Tier 3
  ['blood', 'necromancy'], ['necromancy', 'summoning'], ['mind', 'divination'], ['mind', 'sound'],
  // Tier 2/3 → Tier 4
  ['healing', 'spirit'], ['metal', 'gravity'], ['metal', 'runecraft'], ['warding', 'runecraft'], ['necromancy', 'curse'],
  ['blood', 'curse'], ['necromancy', 'spirit'], ['mind', 'spirit'], ['summoning', 'space'],
  // dragon (exclusive: needs grantedBy, adjacency alone never opens it)
  ['fire', 'dragon'], ['blood', 'dragon'], ['summoning', 'dragon'],
  // within Tier 4
  ['gravity', 'space'],
  // → Tier 5
  ['space', 'void'], ['curse', 'void'], ['ice', 'time'], ['space', 'time'], ['divination', 'time'], ['spirit', 'fate'],
  ['divination', 'fate'], ['time', 'fate'], ['runecraft', 'creation'], ['spirit', 'creation'], ['dragon', 'creation'],
];
const adj = (id: string) => EDGES.flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : [])).sort();

type Def = { id: string; name: string; tier: number; desc: string; element: string; color: string; color2: string; grantedBy?: object; backlash: Outcome[] };
const defs: Def[] = [
  // ------------------------------------------------------------------ Tier 1 (common)
  { id: 'fire', name: 'Fire', tier: 1, element: 'fire', color: '#e8552d', color2: '#ffc24a', desc: 'Flame, heat and the hunger of burning things.',
    backlash: [o('The flame turns on your hands.', [dmg(4), mana(5)]), o('Fire races up your sleeves and leaves its mark.', [dmg(8), inj('scorched_hands')], 1)] },
  { id: 'water', name: 'Water', tier: 1, element: 'water', color: '#2f7fd6', color2: '#8fd3ff', desc: 'Tides, currents and the patience of water.',
    backlash: [o('The water drags at your breath.', [dmg(3), mana(5)]), o('You nearly drown in a cup of your own conjuring.', [dmg(7), san(3)], 1)] },
  { id: 'earth', name: 'Earth', tier: 1, element: 'earth', color: '#8a6a3a', color2: '#c9a86a', desc: 'Stone, soil and the slow strength of the land.',
    backlash: [o('The ground bucks under you.', [dmg(4)]), o('Stone closes on your foot and cracks the bone.', [dmg(6), inj('crushed_foot')], 1)] },
  { id: 'air', name: 'Air', tier: 1, element: 'air', color: '#9fd8e8', color2: '#f2fbff', desc: 'Wind, breath and the open sky.',
    backlash: [o('A gust knocks the wind out of you.', [dmg(3), mana(4)]), o('A howling squall throws you against a wall.', [dmg(8)], 1)] },
  // ------------------------------------------------------------------ Tier 2
  { id: 'lightning', name: 'Lightning', tier: 2, element: 'lightning', color: '#f5e042', color2: '#7a6cff', desc: 'Storm-fire, speed and sudden force.',
    backlash: [o('The spark arcs back through you.', [dmg(6), mana(6)]), o('Lightning burns a branching scar into your arm.', [dmg(12), inj('lightning_scar')], 1), o('Your nerves sing for days.', [san(6), burn(2)], 1)] },
  { id: 'ice', name: 'Ice', tier: 2, element: 'ice', color: '#a8e6ff', color2: '#e8fbff', desc: 'Cold, stillness and preservation.',
    backlash: [o('Frost bites your fingers.', [dmg(5), mana(5)]), o('The cold sinks into your fingers and does not leave.', [dmg(8), inj('frostbitten_fingers')], 1)] },
  { id: 'nature', name: 'Nature', tier: 2, element: 'nature', color: '#3f9b4a', color2: '#b5e07a', desc: 'Growth, rot, beasts and green things.',
    backlash: [o('Roots and thorns tear at you.', [dmg(5)]), o('Wild growth chokes your senses; you wake days later in a thicket.', [san(6), mana(10)], 1)] },
  { id: 'light', name: 'Light', tier: 2, element: 'light', color: '#fff1a8', color2: '#ffd34a', desc: 'Radiance, revelation and the sun\'s regard.',
    backlash: [o('The light sears your eyes.', [dmg(4), mana(6)]), o('White fire blinds you for a season, and one eye never fully heals.', [dmg(6), inj('dimmed_eye')], 1)] },
  { id: 'shadow', name: 'Shadow', tier: 2, element: 'shadow', color: '#3b2f5c', color2: '#8a7ab8', desc: 'Darkness, concealment and the things that hide in it.',
    backlash: [o('Your shadow pulls the wrong way.', [san(4), mana(6)]), o('Something in the dark follows you home.', [san(8), cor(4)], 1)] },
  { id: 'healing', name: 'Healing', tier: 2, element: 'light', color: '#7fe0b0', color2: '#f0fff6', desc: 'Mending flesh, easing pain, holding off death.',
    backlash: [o('The mending draws on your own life.', [dmg(6), mana(6)]), o('You heal the wound into yourself.', [dmg(12)], 1)] },
  { id: 'illusion', name: 'Illusion', tier: 2, element: 'mind', color: '#c78bff', color2: '#ffd0f5', desc: 'False light, false sound, false faces. Its veils let the dead walk among the living.',
    backlash: [o('For a while you cannot tell which world is real.', [san(5), mana(5)]), o('Your own reflection stops copying you.', [san(10)], 1)] },
  { id: 'enchantment', name: 'Enchantment', tier: 2, element: 'arcane', color: '#5bc0be', color2: '#d6f5f4', desc: 'Binding power into objects and wills.',
    backlash: [o('The binding snaps back into you.', [mana(8), dmg(3)]), o('The enchantment eats into your reserves for good.', [burn(3), san(4)], 1)] },
  // ------------------------------------------------------------------ Tier 3
  { id: 'metal', name: 'Metal', tier: 3, element: 'metal', color: '#9aa3ad', color2: '#e0e6ec', desc: 'Ore, edge and the shaping of iron.',
    backlash: [o('Iron filings tear through your palms.', [dmg(7), mana(8)]), o('Shrapnel of your own making lodges in you.', [dmg(14), inj('shrapnel_wound')], 2), o('The metal sings in your blood; you lose your grip on it.', [burn(4), san(5)], 1)] },
  { id: 'sound', name: 'Sound', tier: 3, element: 'sound', color: '#f0a35e', color2: '#ffe2c2', desc: 'Resonance, voice and the breaking note.',
    backlash: [o('Your ears ring for days.', [san(5), mana(8)]), o('The resonance bursts your eardrum.', [dmg(8), inj('ringing_ears')], 2), o('A chord you cannot unhear follows you.', [san(12)], 1)] },
  { id: 'blood', name: 'Blood', tier: 3, element: 'blood', color: '#a3121e', color2: '#ff6b6b', desc: 'Life\'s red current, and the power of spending it.',
    backlash: [o('The blood you spent was your own.', [dmg(10), cor(2)]), o('The rite drinks deeply from you.', [dmg(18), cor(5)], 2), o('Something in your veins answers back.', [cor(10), san(6)], 1)] },
  { id: 'necromancy', name: 'Necromancy', tier: 3, element: 'death', color: '#4f5d4a', color2: '#b8d4a0', desc: 'Death, the dead, and what lies between.',
    backlash: [o('The grave-cold settles in your bones.', [dmg(6), cor(3)]), o('The dead whisper your name at night.', [san(10), cor(5)], 2), o('Your flesh grays where the death-magic touched it.', [dmg(10), cor(8), inj('grave_touch')], 1)] },
  { id: 'summoning', name: 'Summoning', tier: 3, element: 'arcane', color: '#d97a2b', color2: '#ffd9a8', desc: 'Calling, binding and bargaining with things from elsewhere.',
    backlash: [o('The summoned thing lashes out before it is bound.', [dmg(8), mana(8)]), o('It slips its bonds and mauls you.', [dmg(16), inj('summoner_scars')], 2), o('It leaves something of itself in your mind.', [san(12), cor(4)], 1)] },
  { id: 'mind', name: 'Mind', tier: 3, element: 'mind', color: '#e56fb5', color2: '#ffd6ef', desc: 'Thought, memory and will, your own and others\'.',
    backlash: [o('Your thoughts scatter like birds.', [san(7), mana(6)]), o('You lose a year of memories.', [san(14)], 2), o('A crack runs through your mind.', [san(10), inj('fractured_mind')], 1)] },
  { id: 'divination', name: 'Divination', tier: 3, element: 'arcane', color: '#6a8cff', color2: '#e3e9ff', desc: 'Omens, scrying and the shape of what will be. Adepts see the true odds of things.',
    backlash: [o('Too many futures crowd your sight.', [san(6), mana(8)]), o('You see your own death, and cannot forget it.', [san(14)], 2), o('The visions leave you half-blind to the present.', [san(8), inj('clouded_sight')], 1)] },
  { id: 'warding', name: 'Warding', tier: 3, element: 'arcane', color: '#4a90a4', color2: '#cdeef7', desc: 'Circles, seals and protections.',
    backlash: [o('The ward rebounds into you.', [dmg(6), mana(8)]), o('A seal closes on your own power.', [burn(5), dmg(6)], 2), o('The circle cracks and something gets in.', [san(10), cor(3)], 1)] },
  // ------------------------------------------------------------------ Tier 4
  { id: 'gravity', name: 'Gravity', tier: 4, element: 'earth', color: '#3d3a6b', color2: '#9b95e0', desc: 'Weight, pull and the opening of sealed places.',
    backlash: [o('Your own weight doubles for a heartbeat.', [dmg(10), mana(10)]), o('The pull crushes your ribs.', [dmg(22), inj('crushed_ribs')], 3), o('Your body folds inward. There is nothing left to bury.', [die('Crushed by their own gravity well during a breakthrough.')], 1)] },
  { id: 'space', name: 'Space', tier: 4, element: 'void', color: '#1e2a5a', color2: '#7fa7ff', desc: 'Distance, folding and stepping between places.',
    backlash: [o('You arrive a step to the left of yourself.', [dmg(8), san(6)]), o('Part of you lands somewhere else.', [dmg(20), san(10), inj('misplaced_hand')], 3), o('You step out of the world and never step back.', [die('Lost between places during a spatial breakthrough.')], 1)] },
  { id: 'spirit', name: 'Spirit', tier: 4, element: 'spirit', color: '#b9f2ff', color2: '#ffffff', desc: 'Soul-craft: souls, ghosts, and the self beneath the body.',
    backlash: [o('Your soul loosens in your body.', [san(10), mana(10)]), o('A piece of your soul tears away.', [san(18), burn(5)], 3), o('Your soul leaves your body and does not return.', [die('Their soul left their body during a breakthrough and did not return.')], 1)] },
  { id: 'curse', name: 'Curse', tier: 4, element: 'shadow', color: '#5a1846', color2: '#d46aa8', desc: 'Hexes, blights and the words that cling.',
    backlash: [o('The hex rebounds onto you.', [dmg(8), cor(5)]), o('You are cursed by your own working.', [cor(12), inj('self_hexed')], 3), o('The curse completes itself on its maker.', [die('Consumed by their own curse.')], 1)] },
  { id: 'runecraft', name: 'Runecraft', tier: 4, element: 'arcane', color: '#c99a3a', color2: '#ffe9b0', desc: 'Runes, glyphs and permanent magic carved into the world.',
    backlash: [o('A misdrawn rune flares.', [dmg(10), mana(10)]), o('The rune burns itself into your skin.', [dmg(16), burn(5), inj('rune_brand')], 3), o('The great rune detonates.', [die('Killed when a great rune detonated mid-carving.')], 1)] },
  { id: 'dragon', name: 'Dragon', tier: 4, element: 'fire', color: '#b8321f', color2: '#ffb347', desc: 'The old magic of dragons. Only dragonkin and the dragon-bonded can touch it.',
    grantedBy: { any: [{ race: 'dragonkin' }, { flag: 'dragon_bonded' }] },
    backlash: [o('Dragonfire answers too eagerly.', [dmg(12), mana(10)]), o('Scales split your skin; the dragon in you is restless.', [dmg(20), cor(6), inj('dragon_scarred')], 3), o('The dragon wakes and you burn from within.', [die('Burned from within by dragonfire during a breakthrough.')], 1)] },
  // ------------------------------------------------------------------ Tier 5 (mythic)
  { id: 'time', name: 'Time', tier: 5, element: 'time', color: '#d4b26a', color2: '#fff4d6', desc: 'Before, after, and the hinge between. Masters can rewind a choice once a year.',
    backlash: [o('You lose a season you never lived.', [{ op: 'age', seasons: 2 }, san(8)]), o('Years pass through you in a moment.', [{ op: 'age', seasons: 12 }, dmg(15)], 3), o('Time forgets you were ever here.', [die('Unmade by time during a breakthrough.')], 2)] },
  { id: 'void', name: 'Void', tier: 5, element: 'void', color: '#0b0b14', color2: '#6b4fa8', desc: 'Nothing, unmaking, and the hunger between stars.',
    backlash: [o('The void looks back.', [san(14), cor(6)]), o('Something of you is simply gone.', [burn(8), cor(12), san(10)], 3), o('The void takes you entirely.', [die('Taken by the void during a breakthrough.')], 2)] },
  { id: 'fate', name: 'Fate', tier: 5, element: 'arcane', color: '#8f6ad4', color2: '#f2d7ff', desc: 'Threads, luck and destiny.',
    backlash: [o('Your luck sours.', [san(10), { op: 'attr', id: 'luck', amount: -1 }]), o('You see the thread of your life, and it is short.', [san(20), inj('frayed_thread')], 3), o('Fate cuts your thread.', [die('Their thread of fate was cut during a breakthrough.')], 2)] },
  { id: 'creation', name: 'Creation', tier: 5, element: 'light', color: '#ffe48a', color2: '#ffffff', desc: 'Making something from nothing. The rarest school of all.',
    backlash: [o('The half-made thing unmakes part of you.', [dmg(15), mana(15)]), o('What you made despises you.', [dmg(25), san(12), burn(6)], 3), o('Creation demands its maker.', [die('Consumed by the act of creation.')], 2)] },
];

export const SCHOOLS = defs.map(d => ({ ...d, adjacent: adj(d.id) }));

const injuries = [
  ['scorched_hands', 'Scorched hands', 'Your fingers never quite recovered from the fire.', [{ target: 'attr:agility', add: -1 }]],
  ['crushed_foot', 'Crushed foot', 'You walk with a limp.', [{ target: 'attr:agility', add: -1 }]],
  ['lightning_scar', 'Lightning scar', 'A branching scar that aches before storms.', [{ target: 'res:health:max', add: -3 }]],
  ['frostbitten_fingers', 'Frostbitten fingers', 'Two fingers are numb for good.', [{ target: 'attr:agility', add: -1 }]],
  ['dimmed_eye', 'Dimmed eye', 'One eye sees only shapes.', [{ target: 'attr:luck', add: -1 }]],
  ['shrapnel_wound', 'Shrapnel wound', 'Metal still lodged deep in you.', [{ target: 'res:health:max', add: -5 }]],
  ['ringing_ears', 'Ringing ears', 'You hear less than you used to.', [{ target: 'attr:charisma', add: -1 }]],
  ['grave_touch', 'Grave-touch', 'Gray, cold flesh where death-magic touched you.', [{ target: 'attr:charisma', add: -1 }, { target: 'res:health:max', add: -3 }]],
  ['summoner_scars', 'Summoner\'s scars', 'Claw marks from something not of this world.', [{ target: 'res:health:max', add: -5 }]],
  ['fractured_mind', 'Fractured mind', 'Some thoughts no longer connect.', [{ target: 'res:sanity:max', add: -5 }]],
  ['clouded_sight', 'Clouded sight', 'The present seems faint beside the visions.', [{ target: 'attr:intellect', add: -1 }]],
  ['crushed_ribs', 'Crushed ribs', 'Breathing hurts, always.', [{ target: 'res:stamina:max', add: -8 }]],
  ['misplaced_hand', 'Misplaced hand', 'Your hand came back wrong.', [{ target: 'attr:might', add: -1 }, { target: 'attr:agility', add: -1 }]],
  ['self_hexed', 'Self-hexed', 'Your own curse clings to you.', [{ target: 'attr:luck', add: -2 }]],
  ['rune_brand', 'Rune brand', 'A glyph burned into your skin that drinks your mana.', [{ target: 'res:mana:max', add: -5 }]],
  ['dragon_scarred', 'Dragon-scarred', 'Scales where skin should be; dragon cults can smell you.', [{ target: 'attr:charisma', add: -1 }]],
  ['frayed_thread', 'Frayed thread', 'Your fate is thin and fraying.', [{ target: 'attr:luck', add: -2 }]],
] as const;

export default [
  content('school', SCHOOLS as never[]),
  content('injury', injuries.map(([id, name, desc, mods]) => ({ id, name, desc, mods: [...mods] }))),
  content('spell', [
    { id: 'ember_bolt', school: 'fire', rank: 1, name: 'Ember Bolt', desc: 'A hurled coal of living flame.', kind: 'damage', cost: 5, power: 8 },
    { id: 'kindle', school: 'fire', rank: 2, name: 'Kindle', desc: 'A steady flame on your palm.', kind: 'utility', cost: 2, power: 0,
      utility: { desc: 'Light dark places and start fires anywhere.', tag: 'light' } },
    { id: 'water_lash', school: 'water', rank: 1, name: 'Water Lash', desc: 'A whip of pressurized water.', kind: 'damage', cost: 4, power: 7 },
    { id: 'purify', school: 'water', rank: 2, name: 'Purify', desc: 'Draw poison and filth out of water and flesh.', kind: 'heal', cost: 5, power: 6,
      utility: { desc: 'Make foul water safe; cleanse a poisoned wound.', tag: 'purify' } },
    { id: 'stone_skin', school: 'earth', rank: 1, name: 'Stone Skin', desc: 'Your skin hardens like granite.', kind: 'shield', cost: 5, power: 8 },
    { id: 'shape_stone', school: 'earth', rank: 2, name: 'Shape Stone', desc: 'Stone flows like clay under your hands.', kind: 'utility', cost: 4, power: 0,
      utility: { desc: 'Open a collapsed tunnel or dig through rock.', tag: 'dig' } },
    { id: 'gust', school: 'air', rank: 1, name: 'Gust', desc: 'A blast of wind that knocks foes off balance.', kind: 'control', cost: 4, power: 6 },
    { id: 'featherfall', school: 'air', rank: 2, name: 'Featherfall', desc: 'You drift down like a leaf.', kind: 'utility', cost: 3, power: 0,
      utility: { desc: 'Survive a fall; cross chasms and broken bridges.', tag: 'featherfall' } },
  ]),
];
