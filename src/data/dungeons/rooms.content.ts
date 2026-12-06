import { content, type Effect } from '../schemas';

/**
 * Dungeon room templates (§18). `themes: []` = generic (any dungeon). Themed rooms list dungeon themes,
 * roomTags (`bandits`, `undead`, `ruin`, `water`, `fire`, `deep`, `wild`, `frozen`) or modifiers (`cold`, `heat`, `flooded`…).
 * Combat/elite/boss/rest/merchant rooms get built-in choices; extra content choices here are optional alternatives.
 * Puzzle rooms: `requirement` + a choice with id `solve` (the reward when a capability is assigned).
 */
const LOOT: Effect = { op: 'loot', table: '$dungeon' };
const loot = (rolls = 1): Effect => ({ op: 'loot', table: '$dungeon', rolls });
const hp = (amount: number): Effect => ({ op: 'res', id: 'health', amount });
const st = (amount: number): Effect => ({ op: 'res', id: 'stamina', amount });
const san = (amount: number): Effect => ({ op: 'res', id: 'sanity', amount });
const cor = (amount: number): Effect => ({ op: 'res', id: 'corruption', amount });
const log = (text: string, tone: 'good' | 'bad' | 'info' | 'gold' = 'info'): Effect => ({ op: 'log', text, tone });

export default content('dungeonRoom', [
  // ================================================================ generic combat / elite
  {
    id: 'room_ambush_hall', kind: 'combat', title: 'Ambush Hall',
    text: 'Pillars, rubble and too many shadows. You hear breathing that is not yours.',
    choices: [{
      text: 'Slip between the pillars and avoid the fight', hint: 'No loot if you sneak past',
      check: { dc: 14, using: [{ attr: 'agility' }, { style: 'moonless_edge' }, { beastAbility: 'scout' }], label: 'sneak' },
      outcomes: {
        success: [{ text: 'You pass like a draft. Whatever waited there never knew.', effects: [] }],
        partial: [{ text: 'A blade nicks you as you bolt past, but you are through.', effects: [hp(-6)] }],
        fail: [{ text: 'They spot you mid-stride and cut at you from three sides before you break away.', effects: [hp(-12), st(-5)] }],
      },
    }],
  },
  {
    id: 'room_guard_post', kind: 'combat', title: 'Guard Post',
    text: 'A barricade of crates and a brazier. Someone posted a watch here, and the watch has seen you.',
    choices: [{
      text: 'Bluff: claim you were sent from below', check: { dc: 16, using: [{ attr: 'charisma' }, { school: 'illusion' }, { school: 'mind' }], label: 'bluff' },
      outcomes: {
        success: [{ text: 'They wave you through and even point out the loose step.', effects: [] }],
        partial: [{ text: 'They let you pass, for a toll.', effects: [{ op: 'gold', amount: -10 }] }],
        fail: [{ text: 'The lie falls apart. A crossbow bolt follows you down the corridor.', effects: [hp(-10)] }],
      },
    }],
  },
  {
    id: 'room_beast_den', kind: 'combat', title: 'Den of Bones', themes: ['beast_nest', 'wild'],
    text: 'Gnawed bones and matted fur. Whatever lives here is home, and hungry.',
    choices: [{
      text: 'Leave meat and back away slowly', cost: [{ op: 'item', id: 'rations', qty: -1 }], enable: { item: 'rations' }, hint: 'Needs rations (an item, not delve food)',
      outcomes: [{ weight: 3, text: 'It drags the meat into the dark. You are not worth the trouble.', effects: [] }, { weight: 1, text: 'It eats the meat, then comes for you anyway. You flee, bleeding.', effects: [hp(-10)] }],
    }, {
      text: 'Calm it as a tamer would', badge: 'Tamer', show: { class: 'beast_tamer' },
      check: { dc: 15, using: [{ tamer: true }], label: 'calm' },
      outcomes: { success: [{ text: 'It lowers its head and lets you pass, sniffing your hand.', effects: [{ op: 'beastBond', amount: 1, beast: '*' }] }], fail: [{ text: 'It snaps at your outstretched hand before you retreat.', effects: [hp(-8)] }] },
    }],
  },
  {
    id: 'room_elite_champion', kind: 'elite', title: 'The Champion’s Hall',
    text: 'Banners rot on the walls of a hall built for single combat. Something strong stands in the ring, waiting for a worthy opponent.',
  },
  {
    id: 'room_elite_guardian', kind: 'elite', title: 'Sealed Antechamber', minTier: 2,
    text: 'Behind a door of bronze, a guardian has been set to watch over something valuable. It turns towards you with terrible patience.',
  },

  // ================================================================ generic traps
  {
    id: 'room_spike_pit', kind: 'trap', title: 'False Floor',
    text: 'The flagstones ahead are too clean. Under one of them is a pit lined with old iron spikes.',
    choices: [
      { text: 'Test every stone with your staff', hint: 'Slow and tiring', cost: [st(-6)], outcomes: [{ text: 'Tap, tap, tap. You find the hollow stones and walk around them.', effects: [] }] },
      {
        text: 'Leap across where it looks safe', check: { dc: 14, using: [{ attr: 'agility' }, { style: 'gale_step' }, { itemTag: 'climbing_gear', bonus: 3 }], label: 'leap' },
        outcomes: {
          crit: [{ text: 'A clean jump, and a glint in the pit: someone else was less lucky.', effects: [LOOT] }],
          success: [{ text: 'You land on solid stone.', effects: [] }],
          partial: [{ text: 'A stone tilts; you catch the edge and haul yourself out, scraped raw.', effects: [hp(-6)] }],
          fail: [{ text: 'The floor gives way. Spikes. Pain. Climbing out takes everything you have.', effects: [hp(-16), st(-6)] }],
        },
      },
      { text: 'Drift across on a featherfall spell', badge: 'Spell', show: { spell: 'tag:featherfall' }, cost: [{ op: 'res', id: 'mana', amount: -6 }], outcomes: [{ text: 'You float over the trap like a seed on the wind.', effects: [] }] },
    ],
  },
  {
    id: 'room_needle_chest', kind: 'trap', title: 'The Locked Chest',
    text: 'An iron-bound chest sits alone in a bare room. That alone is suspicious. A tiny hole beside the lock glistens.',
    choices: [
      {
        text: 'Pick the lock carefully', show: { itemTag: 'lockpicks' }, badge: 'Lockpicks',
        check: { dc: 14, using: [{ attr: 'agility' }, { itemTag: 'lockpicks', bonus: 4 }], label: 'lockpick' },
        outcomes: {
          success: [{ text: 'Click. The needle never fires. Inside: someone’s savings.', effects: [loot(2)] }],
          partial: [{ text: 'The lock opens, the needle grazes you. Your fingers go numb.', effects: [LOOT, hp(-6)] }],
          fail: [{ text: 'The needle bites deep. Poison burns up your arm.', effects: [hp(-12), { op: 'res', id: 'toxicity', amount: 8 }] }],
        },
      },
      {
        text: 'Smash it open from a distance', cost: [st(-8)],
        outcomes: [{ weight: 2, text: 'The lid splinters. Half the contents survive.', effects: [LOOT] }, { weight: 1, text: 'Inside, a glass vial shatters and ruins everything but a few coins.', effects: [{ op: 'gold', amount: 3 }] }],
      },
      { text: 'Leave it. Nobody leaves a chest like that by accident.', outcomes: [{ text: 'You walk on, wondering.', effects: [] }] },
    ],
  },
  {
    id: 'room_collapsing_ceiling', kind: 'trap', title: 'Groaning Ceiling',
    text: 'The ceiling sags. Dust trickles with every step. A tripwire glints at ankle height, but the whole passage might come down anyway.',
    choices: [
      {
        text: 'Run for it', check: { dc: 15, using: [{ attr: 'agility' }, { attr: 'might' }, { martial: true }], label: 'dash' },
        outcomes: {
          success: [{ text: 'Stone crashes behind you. You are through, coughing.', effects: [st(-4)] }],
          partial: [{ text: 'A falling block clips your shoulder.', effects: [hp(-8), st(-4)] }],
          fail: [{ text: 'You are half-buried and dig yourself out by hand.', effects: [hp(-15), st(-10)] }],
        },
      },
      { text: 'Blink past the danger', badge: 'Spell', show: { spell: 'tag:blink' }, cost: [{ op: 'res', id: 'mana', amount: -8 }], outcomes: [{ text: 'You step through space to the far side. The ceiling falls on nothing.', effects: [] }] },
      { text: 'Let your beast dig a side tunnel', badge: 'Beast', show: { beast: { ability: 'dig' } }, cost: [st(-3)], outcomes: [{ text: 'Your beast burrows a crawlway around the trap. It even turns up something shiny.', effects: [LOOT] }] },
      { text: 'Shore it up with timbers before crossing', cost: [st(-10)], check: { dc: 12, using: [{ attr: 'might' }, { smithing: true }], label: 'brace' }, outcomes: { success: [{ text: 'It holds. Barely. Long enough.', effects: [] }], fail: [{ text: 'A timber snaps and the rubble catches your leg.', effects: [hp(-10)] }] } },
    ],
  },
  {
    id: 'room_rune_ward', kind: 'trap', title: 'Glyph of Warding', minTier: 2,
    text: 'A circle of runes covers the floor, faintly humming. Whoever drew it did not want company.',
    choices: [
      {
        text: 'Unpick the ward', check: { dc: 17, using: [{ school: 'warding' }, { school: 'runecraft' }, { school: '*', minRank: 3 }, { attr: 'intellect' }], label: 'dispel' },
        outcomes: {
          crit: [{ text: 'You unravel it thread by thread and pocket the focus stone at its center.', effects: [LOOT, { op: 'schoolXp', school: '*', amount: 15, source: 'dungeon' }] }],
          success: [{ text: 'The runes dim and go dark.', effects: [{ op: 'schoolXp', school: '*', amount: 8, source: 'dungeon' }] }],
          fail: [{ text: 'The ward flares. Your hair smokes and your thoughts scatter.', effects: [hp(-12), san(-6)] }],
        },
      },
      { text: 'Walk through it and endure the blast', cost: [hp(-10)], outcomes: [{ text: 'It hurts exactly as much as you feared. You are through.', effects: [san(-3)] }] },
      { text: 'Douse it with a purifying spell', badge: 'Spell', show: { spell: 'tag:purify' }, cost: [{ op: 'res', id: 'mana', amount: -8 }], outcomes: [{ text: 'Clean light washes the glyph away.', effects: [] }] },
    ],
  },
  {
    id: 'room_gas_vent', kind: 'trap', title: 'Yellow Mist', themes: ['poison_air', 'deep', 'flooded_mine', 'sunken_temple'],
    text: 'A sweet-smelling mist rolls from a crack in the floor. The rats lying here did not die of age.',
    choices: [
      { text: 'Hold your breath and push through', check: { dc: 15, using: [{ attr: 'might' }, { attr: 'willpower' }], label: 'endure' }, outcomes: { success: [{ text: 'Lungs burning, you make it out the other side.', effects: [st(-5)] }], fail: [{ text: 'You breathe. You cough for an hour.', effects: [hp(-12), { op: 'res', id: 'toxicity', amount: 10 }] }] } },
      { text: 'Drink an antidote first', badge: 'Potion', show: { item: 'antidote' }, enable: { item: 'antidote' }, outcomes: [{ text: 'The antidote turns the mist to a bad taste and nothing more.', effects: [] }] },
      { text: 'Bottle some of the gas for later', badge: 'Alchemist', show: { alchemyRank: { min: 2 } }, check: { dc: 16, using: [{ alchemy: true }], label: 'collect' }, outcomes: { success: [{ text: 'A stoppered flask of pure poison. Useful, and illegal.', effects: [{ op: 'alchemyXp', amount: 12, source: 'dungeon' }, { op: 'ingredient', id: 'bloodmoss', qty: 2 }] }], fail: [{ text: 'The flask cracks in your hand.', effects: [hp(-10), { op: 'res', id: 'toxicity', amount: 12 }] }] } },
    ],
  },
  {
    id: 'room_mimic_chest', kind: 'trap', title: 'A Chest with Teeth',
    text: 'A beautiful chest, gilded and open just a crack. Something inside is breathing.',
    choices: [
      { text: 'Stab it before it wakes', check: { dc: 15, using: [{ martial: true }, { attr: 'might' }, { school: '*' }], label: 'strike' }, outcomes: { success: [{ text: 'It dies with a gurgle. Its belly is full of the coins of its victims.', effects: [loot(2)] }], partial: [{ text: 'It bites before it dies.', effects: [hp(-8), LOOT] }], fail: [{ text: 'It clamps onto your arm and you have to tear free, leaving skin behind.', effects: [hp(-16)] }] } },
      { text: 'Feed it something and slip past', cost: [{ op: 'item', id: 'rations', qty: -1 }], enable: { item: 'rations' }, hint: 'Needs rations', outcomes: [{ text: 'It chews contentedly as you tiptoe by.', effects: [] }] },
      { text: 'Back away', outcomes: [{ text: 'The chest sighs, disappointed.', effects: [] }] },
    ],
  },
  {
    id: 'room_frozen_falls', kind: 'trap', title: 'Frozen Waterfall', themes: ['cold', 'frozen'],
    text: 'A stair of ice winds beside a waterfall frozen mid-plunge. One slip and the fall goes on forever.',
    choices: [
      { text: 'Climb down slowly', check: { dc: 15, using: [{ attr: 'agility' }, { itemTag: 'climbing_gear', bonus: 5 }, { techniqueTag: 'climb' } as never], label: 'climb' }, outcomes: { success: [{ text: 'Step by frozen step, you reach the bottom.', effects: [st(-4)] }], fail: [{ text: 'You slide, crash, and lie bruised on the ice below.', effects: [hp(-14)] }] } },
      { text: 'Melt a safer path with fire', badge: 'Fire', show: { school: { id: 'fire' } }, cost: [{ op: 'res', id: 'mana', amount: -6 }], outcomes: [{ text: 'Steam hisses; you carve wet steps into the ice.', effects: [] }] },
      { text: 'Rope down', badge: 'Rope', show: { item: 'rope' }, outcomes: [{ weight: 4, text: 'The rope holds. You reach the bottom dry and whole.', effects: [] }, { weight: 1, text: 'The rope freezes to the ice and you have to leave it.', effects: [{ op: 'item', id: 'rope', qty: -1 }] }] },
    ],
  },
  {
    id: 'room_magma_bridge', kind: 'trap', title: 'Bridge over Fire', themes: ['heat', 'fire', 'dragon_lair'], minTier: 3,
    text: 'A basalt bridge, no wider than a cart, spans a river of molten rock. Heat shimmers rise in waves.',
    choices: [
      { text: 'Cross quickly', check: { dc: 17, using: [{ attr: 'agility' }, { attr: 'willpower' }], label: 'cross' }, outcomes: { success: [{ text: 'Eyes streaming, you reach the far side.', effects: [st(-6)] }], partial: [{ text: 'A gout of flame singes you.', effects: [hp(-10), st(-6)] }], fail: [{ text: 'The bridge shifts; you fall to your knees on stone hot as a forge.', effects: [hp(-22)] }] } },
      { text: 'Wrap yourself in cold', badge: 'Ice', show: { any: [{ school: { id: 'ice' } }, { school: { id: 'water' } }] }, cost: [{ op: 'res', id: 'mana', amount: -10 }], outcomes: [{ text: 'Frost hisses into steam around you as you walk across untouched.', effects: [] }] },
      { text: 'Fly over', badge: 'Fly', show: { any: [{ spell: 'tag:fly' }, { beast: { ability: 'fly' } }] }, outcomes: [{ text: 'You soar above the heat and land soft on the far side.', effects: [] }] },
    ],
  },
  {
    id: 'room_rising_tide', kind: 'trap', title: 'The Tide Comes In', themes: ['sea_cave', 'flooded', 'water'],
    text: 'Water pours through a crack, filling the passage fast. You have minutes, maybe less.',
    choices: [
      { text: 'Swim for the far tunnel', check: { dc: 15, using: [{ attr: 'might' }, { itemTag: 'swim', bonus: 5 }, { beastAbility: 'swim' }], label: 'swim' }, outcomes: { success: [{ text: 'You surface, gasping, in a dry chamber.', effects: [st(-6)] }], fail: [{ text: 'You nearly drown, and lose your grip on some of what you carried.', effects: [hp(-14), st(-8), { op: 'gold', amount: -10 }] }] } },
      { text: 'Breathe the water', badge: 'Spell', show: { spell: 'tag:water_breathing' }, cost: [{ op: 'res', id: 'mana', amount: -6 }], outcomes: [{ text: 'You walk the flooded floor at leisure, and find a drowned purse on the way.', effects: [LOOT] }] },
      { text: 'Climb to the ceiling and wait it out', cost: [st(-12), san(-4)], outcomes: [{ text: 'Hours clinging to wet rock. The tide recedes at last.', effects: [] }] },
    ],
  },

  // ================================================================ generic puzzles
  {
    id: 'room_dark_chasm', kind: 'puzzle', title: 'The Chasm',
    text: 'The floor ends. A crack in the world drops away into blackness, and the far ledge is a long way off. A glimmer of gold sits on the other side.',
    requirement: { id: 'cross_chasm', label: 'Cross the chasm', anyOf: [{ itemTag: 'climbing_gear' }, { spellTag: 'fly' }, { spellTag: 'featherfall' }, { spellTag: 'blink' }, { beastAbility: 'fly' }, { techniqueTag: 'climb' }] },
    choices: [
      { id: 'solve', text: 'Cross', outcomes: [{ text: 'You reach the far ledge. The previous owner of the gold is still there, in pieces.', effects: [loot(2)] }] },
      { text: 'Jump', check: { dc: 18, using: [{ attr: 'agility' }, { style: 'gale_step' }], label: 'jump' }, outcomes: { success: [{ text: 'You land rolling. The gold is yours.', effects: [loot(2)] }], partial: [{ text: 'You catch the edge with your fingertips and drag yourself up, bleeding.', effects: [hp(-10), LOOT] }], fail: [{ text: 'You fall short and land on a ledge far below. The climb back costs you dearly.', effects: [hp(-20), st(-10)] }] } },
    ],
  },
  {
    id: 'room_sealed_door', kind: 'puzzle', title: 'The Sealed Door',
    text: 'A heavy door, banded in old iron, with three locks and no handle. Something rattles faintly behind it.',
    requirement: { id: 'open_door', label: 'Open the sealed door', anyOf: [{ itemTag: 'lockpicks' }, { spellTag: 'gravity_open' }, { school: 'space', rank: 2 }, { smithRank: 2 }, { weaponType: 'hammer', martialLevel: 2 }, { techniqueTag: 'disarm' }] },
    choices: [
      { id: 'solve', text: 'Open it', outcomes: [{ text: 'The locks give one by one. Inside: a forgotten storeroom.', effects: [loot(2)] }] },
      { text: 'Batter it down', cost: [st(-12)], check: { dc: 17, using: [{ attr: 'might' }], label: 'force' }, outcomes: { success: [{ text: 'The door crashes in. The noise will carry, but the room is yours.', effects: [LOOT] }], fail: [{ text: 'Your shoulder gives before the door does.', effects: [hp(-8)] }] } },
    ],
  },
  {
    id: 'room_pitch_black_gallery', kind: 'puzzle', title: 'The Lightless Gallery', themes: ['darkness'],
    text: 'A darkness so thick your torch dies at arm’s length. Paintings line the walls — you can feel the frames — and something on the floor clinks when you kick it.',
    requirement: { id: 'light_gallery', label: 'Bring real light', anyOf: [{ itemTag: 'light' }, { spellTag: 'light' }, { potion: 'glow_draught' }, { beastAbility: 'light' }, { school: 'light', rank: 1 }] },
    choices: [
      { id: 'solve', text: 'Light it up', outcomes: [{ text: 'Light floods the gallery: murals of a forgotten court, and coins scattered under them.', effects: [loot(2), san(3)] }] },
      { text: 'Grope along the floor in the dark', cost: [san(-5)], outcomes: [{ weight: 2, text: 'You find a few coins — and something cold that grips your wrist before you tear free.', effects: [{ op: 'gold', amount: 6 }, hp(-5)] }, { weight: 1, text: 'Your hand closes on a purse.', effects: [LOOT] }] },
    ],
  },
  {
    id: 'room_speaking_bones', kind: 'puzzle', title: 'The Bones That Know', themes: ['undead', 'crypt', 'necropolis'],
    text: 'A skeleton sits propped against a wall, finger raised as if mid-sentence. The dead here know the way to the hidden vault.',
    requirement: { id: 'speak_dead', label: 'Speak with the dead', anyOf: [{ spellTag: 'speak_dead' }, { school: 'necromancy', rank: 2 }, { school: 'spirit', rank: 2 }, { beastAbility: 'speak_dead' }] },
    choices: [
      { id: 'solve', text: 'Ask the bones', outcomes: [{ text: '“Third stone from the left,” it rasps. “Tell my wife I’m sorry.” The vault is real.', effects: [loot(3), san(-2)] }] },
      { text: 'Search the body instead', outcomes: [{ text: 'A few coins and a cold feeling of being watched.', effects: [{ op: 'gold', amount: 5 }, san(-3)] }] },
    ],
  },
  {
    id: 'room_riddle_door', kind: 'puzzle', title: 'The Riddling Door',
    text: 'A face carved into a door opens its stone mouth: “I have cities but no houses, rivers but no water. What am I?”',
    requirement: { id: 'riddle', label: 'Answer the riddle (or see through it)', anyOf: [{ school: 'mind', rank: 1 }, { spellTag: 'scry' }, { school: 'divination', rank: 1 }, { ally: { role: 'scholar' } }] },
    choices: [
      { id: 'solve', text: 'Give the answer', outcomes: [{ text: '“A map,” you say. The door laughs and swings open on a little treasury.', effects: [loot(2)] }] },
      { text: 'Think hard and guess', check: { dc: 15, using: [{ attr: 'intellect' }, { item: 'map_fragment' } as never].filter(x => 'attr' in x) as never, label: 'riddle' }, outcomes: { success: [{ text: '“A map!” The door grumbles and opens.', effects: [loot(2)] }], fail: [{ text: 'Wrong. The mouth spits a jet of freezing water in your face.', effects: [hp(-6), san(-4)] }] } },
    ],
  },
  {
    id: 'room_drowned_passage', kind: 'puzzle', title: 'The Drowned Passage', themes: ['flooded', 'water', 'sea_cave', 'sunken_temple', 'flooded_mine'],
    text: 'The way forward is under water: a sunken corridor, black and silent. A side room beyond it glints with something worth the swim.',
    requirement: { id: 'underwater', label: 'Travel under water', anyOf: [{ spellTag: 'water_breathing' }, { itemTag: 'swim' }, { beastAbility: 'swim' }, { school: 'water', rank: 2 }, { itemTag: 'breathing' }] },
    choices: [
      { id: 'solve', text: 'Dive', outcomes: [{ text: 'You explore the drowned rooms at leisure and come up with your arms full.', effects: [loot(2)] }] },
      { text: 'Hold your breath and try it', check: { dc: 17, using: [{ attr: 'might' }, { attr: 'willpower' }], label: 'dive' }, outcomes: { success: [{ text: 'Lungs screaming, you grab what you can and kick back.', effects: [LOOT, st(-6)] }], fail: [{ text: 'You surface choking with nothing to show for it.', effects: [hp(-12), st(-6)] }] } },
    ],
  },
  {
    id: 'room_weighted_plates', kind: 'puzzle', title: 'The Scales of the Builder', minTier: 2,
    text: 'Four pressure plates, four stone weights, a door with four empty sockets. Someone built this to be clever.',
    requirement: { id: 'scales', label: 'Solve the mechanism', anyOf: [{ smithRank: 2 }, { spellTag: 'gravity_open' }, { school: 'gravity', rank: 1 }, { school: 'earth', rank: 2 }, { alchemyRank: 3 }, { ally: { role: 'smith' } }] },
    choices: [
      { id: 'solve', text: 'Work the mechanism', outcomes: [{ text: 'Gears turn deep in the wall; the door sinks into the floor. The builder kept his tools — and his pay — inside.', effects: [loot(2), { op: 'material', id: 'iron', qty: 2 }] }] },
      { text: 'Try combinations until something happens', cost: [st(-6)], check: { dc: 16, using: [{ attr: 'intellect' }, { attr: 'luck' }], label: 'puzzle' }, outcomes: { success: [{ text: 'On the ninth try, it opens.', effects: [LOOT] }], fail: [{ text: 'A wrong plate. Darts hiss from the walls.', effects: [hp(-10)] }] } },
    ],
  },
  {
    id: 'room_veiled_watchers', kind: 'puzzle', title: 'The Watching Eyes', minTier: 3,
    text: 'Stone eyes line a corridor, and each one follows you. Ahead, a treasury door that only opens for those the eyes cannot see.',
    requirement: { id: 'unseen', label: 'Pass unseen', anyOf: [{ spellTag: 'veil' }, { itemTag: 'veil' }, { potion: 'veil_elixir' }, { school: 'shadow', rank: 2 }, { school: 'illusion', rank: 2 }] },
    choices: [
      { id: 'solve', text: 'Vanish and walk in', outcomes: [{ text: 'The eyes slide past you, puzzled. The treasury is very old and very full.', effects: [loot(3)] }] },
      { text: 'Smash the nearest eye', cost: [st(-6)], outcomes: [{ text: 'It shatters — and every other eye begins to scream. You flee with your ears ringing.', effects: [san(-6), hp(-6)] }] },
    ],
  },

  // ================================================================ generic shrines
  {
    id: 'room_forgotten_shrine', kind: 'shrine', title: 'Forgotten Shrine',
    text: 'A little stone shrine, its god’s face worn smooth. A bowl at its feet holds old offerings.',
    choices: [
      { text: 'Leave an offering and pray', cost: [{ op: 'gold', amount: -10 }], outcomes: [{ weight: 3, text: 'Warmth spreads through you, as if someone remembered your name.', effects: [hp(12), san(8)] }, { weight: 1, text: 'Nothing happens. Perhaps no one is listening any more.', effects: [san(2)] }] },
      { text: 'Pray to Solenne in her old house', badge: 'Faith', show: { meter: { id: 'piety', key: 'solenne', min: 10 } }, outcomes: [{ text: 'The worn face seems to smile. Light, warmth, strength.', effects: [hp(20), san(10), { op: 'meter', id: 'piety', key: 'solenne', amount: 2 }] }] },
      { text: 'Take the old offerings', outcomes: [{ weight: 2, text: 'A handful of tarnished coins. Your conscience is a little lighter than your purse.', effects: [{ op: 'gold', amount: 12 }, { op: 'meter', id: 'morality', amount: -2 }] }, { weight: 1, text: 'As your fingers close on the coins, a cold weight settles on your shoulders.', effects: [{ op: 'gold', amount: 12 }, san(-8), { op: 'meter', id: 'morality', amount: -2 }] }] },
    ],
  },
  {
    id: 'room_cursed_altar', kind: 'shrine', title: 'The Black Altar',
    text: 'A slab of black stone, stained dark. Whispers promise strength in exchange for a little blood.',
    choices: [
      { text: 'Bleed on the altar', cost: [hp(-12)], outcomes: [{ weight: 2, text: 'Power floods your veins, cold and sweet.', effects: [{ op: 'attr', id: 'might', amount: 1 }, cor(6)] }, { weight: 1, text: 'The altar drinks, and gives nothing back but nightmares.', effects: [san(-10), cor(4)] }] },
      { text: 'Feed it with blood magic and master it', badge: 'Blood', show: { school: { id: 'blood' } }, cost: [hp(-8)], outcomes: [{ text: 'You drink from the altar instead of it from you.', effects: [{ op: 'schoolXp', school: 'blood', amount: 20, source: 'dungeon' }, cor(3)] }] },
      { text: 'Purify it', badge: 'Spell', show: { spell: 'tag:purify' }, cost: [{ op: 'res', id: 'mana', amount: -10 }], outcomes: [{ text: 'The stone cracks and the whispers die. You feel cleaner for it.', effects: [san(6), { op: 'meter', id: 'morality', amount: 3 }, { op: 'res', id: 'corruption', amount: -4 }] }] },
      { text: 'Smash the altar', cost: [st(-8)], outcomes: [{ text: 'It breaks. Something unseen howls and is gone. Inside the stone: a cache of old offerings.', effects: [LOOT, san(-3)] }] },
    ],
  },
  {
    id: 'room_moon_pool', kind: 'shrine', title: 'The Moon Pool', themes: ['elven_ruin', 'wild', 'ruin'],
    text: 'A still pool reflects a moon that is not in the sky. Silver light pours up from the water.',
    choices: [
      { text: 'Drink', outcomes: [{ weight: 3, text: 'The water tastes of starlight. Your mind clears and your wounds close.', effects: [san(12), hp(10)] }, { weight: 1, text: 'You see your own death in the reflection. It is not soon, but it is vivid.', effects: [san(-8), { op: 'attr', id: 'willpower', amount: 1 }] }] },
      { text: 'Scry in the water', badge: 'Divination', show: { spell: 'tag:scry' }, outcomes: [{ text: 'The pool shows you the dungeon’s hidden rooms — and a cache two corridors over.', effects: [loot(2)] }] },
      { text: 'Fill a flask for brewing', badge: 'Alchemy', show: { alchemyRank: { min: 1 } }, outcomes: [{ text: 'Moon-water, carefully stoppered. It hums faintly.', effects: [{ op: 'ingredient', id: 'silverleaf', qty: 3 }, { op: 'alchemyXp', amount: 8, source: 'dungeon' }] }] },
    ],
  },
  {
    id: 'room_warrior_tomb', kind: 'shrine', title: 'Tomb of a Swordmaster', minTier: 2,
    text: 'A plain sarcophagus with a sword carved on the lid and a single line: “Draw only to protect.” The air thrums like a plucked string.',
    choices: [
      { text: 'Kneel and meditate on the inscription', badge: 'Martial', show: { martialLevel: { min: 1 } }, cost: [st(-6)], outcomes: [{ text: 'An old master’s certainty settles into your stance.', effects: [{ op: 'martialXp', amount: 20, source: 'dungeon' }, { op: 'meter', id: 'honor', amount: 2 }] }] },
      { text: 'Pay respects', outcomes: [{ text: 'You bow. Somewhere, someone approves.', effects: [{ op: 'meter', id: 'honor', amount: 1 }, san(4)] }] },
      { text: 'Pry open the lid', cost: [st(-8)], outcomes: [{ text: 'Grave goods — and a sudden pressure on your chest, like an accusing stare.', effects: [loot(2), { op: 'meter', id: 'honor', amount: -4 }, san(-6)] }] },
    ],
  },

  // ================================================================ generic treasure / secret
  {
    id: 'room_treasure_cache', kind: 'treasure', title: 'A Forgotten Cache',
    text: 'Behind a fallen tapestry: a niche stacked with sacks and a strongbox nobody came back for.',
    choices: [
      { text: 'Grab it all', outcomes: [{ weight: 4, text: 'Heavy, clinking, yours.', effects: [loot(2)] }, { weight: 1, text: 'A tripwire! A blade swings from the dark.', effects: [LOOT, hp(-10)] }] },
      { text: 'Check for traps first', check: { dc: 13, using: [{ attr: 'intellect' }, { attr: 'luck' }, { itemTag: 'lockpicks', bonus: 3 }], label: 'search' }, outcomes: { success: [{ text: 'You cut a tripwire and take everything at leisure.', effects: [loot(2)] }], fail: [{ text: 'Your fumbling springs the trap anyway, but the loot is still there.', effects: [LOOT, hp(-6)] }] } },
    ],
  },
  {
    id: 'room_fallen_adventurer', kind: 'treasure', title: 'A Fallen Delver',
    text: 'A body in a guild cloak, slumped against a wall, still clutching a pack. They made it this far.',
    choices: [
      { text: 'Take the pack', outcomes: [{ text: 'Supplies, coin, a half-finished map. They will not need it.', effects: [LOOT] }] },
      { text: 'Take the pack and the guild token to return', outcomes: [{ text: 'Someone at the guild hall will want to know. You carry their token with care.', effects: [LOOT, { op: 'item', id: 'guild_token' }, { op: 'meter', id: 'honor', amount: 1 }] }] },
      { text: 'Bury them properly', cost: [st(-6)], outcomes: [{ text: 'You lay them out and say what words you know. The dungeon feels a little less hungry.', effects: [san(6), { op: 'meter', id: 'morality', amount: 2 }] }] },
    ],
  },
  {
    id: 'room_hidden_niche', kind: 'secret', title: 'The Hidden Niche',
    text: 'A draft where no draft should be. Behind a loose stone, a narrow room that no map shows.',
    choices: [{ text: 'Search it thoroughly', outcomes: [{ text: 'Whoever hid this meant to come back. They never did.', effects: [loot(3)] }] }],
  },
  {
    id: 'room_builders_vault', kind: 'secret', title: 'The Builder’s Vault', minTier: 3,
    text: 'A false wall slides away to reveal the private vault of whoever built this place: shelves, coffers, and dust untouched for centuries.',
    choices: [
      { text: 'Take what you can carry', outcomes: [{ text: 'You fill your pack until it hurts to stand.', effects: [loot(3), st(-4)] }] },
      { text: 'Study the builder’s notes', badge: 'Scholar', show: { attr: { id: 'intellect', min: 6 } }, outcomes: [{ text: 'Margins full of formulae and old craft. You leave with less coin and more mind.', effects: [LOOT, { op: 'item', id: 'old_tome' }] }] },
    ],
  },

  // ================================================================ generic merchants / rests / events
  {
    id: 'room_wandering_peddler', kind: 'merchant', title: 'A Peddler in the Dark',
    text: 'A hunched figure with a lantern and a mule loaded with packs. “Torches, bread, potions. Prices are high down here, friend. So are the stakes.”',
    choices: [{ text: 'Buy news of the rooms ahead', cost: [{ op: 'gold', amount: -15 }], outcomes: [{ weight: 2, text: '“Third door on the left, there’s a cache nobody’s touched.” He is right.', effects: [LOOT] }, { weight: 1, text: '“Watch the floor near the pillars.” Useful, if not lucrative.', effects: [san(3)] }] }],
  },
  {
    id: 'room_goblin_trader', kind: 'merchant', title: 'The Toll-Taker’s Stall', minTier: 2,
    text: 'Somebody has set up a stall in a side cave: a scale, a cashbox, and a crossbow resting within easy reach. “Everything costs. Including leaving.”',
    choices: [{ text: 'Sell some trinkets you carry', show: { item: 'silver_ring' }, cost: [{ op: 'item', id: 'silver_ring', qty: -1 }], outcomes: [{ text: 'He bites the ring, nods, and pays more than a surface jeweler would.', effects: [{ op: 'gold', amount: 30 }] }] }],
  },
  {
    id: 'room_quiet_alcove', kind: 'rest', title: 'A Quiet Alcove',
    text: 'A dry corner with a defensible entrance. Old soot marks the ceiling: others camped here and lived.',
  },
  {
    id: 'room_spring_grotto', kind: 'rest', title: 'Spring Grotto',
    text: 'Clean water trickles from the rock into a shallow basin. A rare mercy underground.',
    choices: [{ text: 'Wash your wounds and drink deep', outcomes: [{ text: 'Cold, clean, and better than any ale.', effects: [hp(6), st(6)] }] }],
  },
  {
    id: 'room_strange_echo', kind: 'event', title: 'Strange Echoes',
    text: 'Voices echo from a side passage — your own voice, saying things you have not said yet.',
    choices: [
      { text: 'Follow the voices', check: { dc: 14, using: [{ attr: 'willpower' }], label: 'resolve' }, outcomes: { success: [{ text: 'At the end of the passage: a nook where an echo-moth nests on a pile of dropped coins.', effects: [LOOT] }], fail: [{ text: 'The voices start whispering your fears. You stumble back hours later.', effects: [san(-10)] }] } },
      { text: 'Block your ears and move on', outcomes: [{ text: 'The voices fade behind you, disappointed.', effects: [san(-2)] }] },
    ],
  },
  {
    id: 'room_chained_prisoner', kind: 'event', title: 'The Prisoner',
    text: 'A gaunt figure chained to the wall lifts their head. “Please. They’ll be back soon.”',
    choices: [
      { text: 'Free them', cost: [st(-6)], outcomes: [{ weight: 3, text: 'They thank you, weeping, and promise to remember. They know a shortcut to a stash, too.', effects: [LOOT, { op: 'meter', id: 'morality', amount: 3 }, { op: 'meetNpc', role: 'adventurer' }] }, { weight: 1, text: 'The moment the chains drop, they grab your purse and run.', effects: [{ op: 'gold', amount: -15 }, { op: 'meter', id: 'morality', amount: 2 }] }] },
      { text: 'Ask what they know first', check: { dc: 13, using: [{ attr: 'charisma' }, { school: 'mind' }], label: 'question' }, outcomes: { success: [{ text: 'They tell you the guards’ routine and where the loot is kept, then you free them.', effects: [loot(2), { op: 'meter', id: 'morality', amount: 2 }] }], fail: [{ text: 'They clam up, terrified. You free them anyway; they run without a word.', effects: [{ op: 'meter', id: 'morality', amount: 2 }] }] } },
      { text: 'Leave them', outcomes: [{ text: 'Their pleas follow you down the corridor for a long time.', effects: [san(-5), { op: 'meter', id: 'morality', amount: -3 }] }] },
    ],
  },

  // ================================================================ themed: bandit_den
  {
    id: 'room_bandit_mess', kind: 'combat', title: 'The Mess Hall', themes: ['bandit_den', 'bandits'],
    text: 'Long tables, spilled ale and a cookpot still bubbling. The diners look up from their stew and reach for their knives.',
    choices: [{ text: 'Toss them a purse and claim you’re a new recruit', cost: [{ op: 'gold', amount: -20 }], check: { dc: 13, using: [{ attr: 'charisma' }, { attr: 'luck' }], label: 'bluff' }, outcomes: { success: [{ text: '“Sit, sit, have some stew.” You do, and slip out later.', effects: [st(5)] }], fail: [{ text: 'They take the purse and then the rest of the joke. You barely escape.', effects: [hp(-10)] }] } }],
  },
  {
    id: 'room_bandit_stash', kind: 'treasure', title: 'The Stolen Goods', themes: ['bandit_den', 'bandits'],
    text: 'Crates stamped with merchant marks, sacks of grain, and a ledger of everything taken from the roads.',
    choices: [
      { text: 'Loot it', outcomes: [{ text: 'Stolen once, stolen twice.', effects: [loot(2), { op: 'meter', id: 'morality', amount: -1 }] }] },
      { text: 'Take the ledger to return goods to their owners', outcomes: [{ text: 'A list of names and debts. The merchants of the Heartlands will be grateful.', effects: [LOOT, { op: 'item', id: 'bounty_notice' }, { op: 'meter', id: 'reputation', key: 'heartlands', amount: 3 }, { op: 'meter', id: 'honor', amount: 2 }] }] },
    ],
  },
  {
    id: 'boss_harrow_throne', kind: 'boss', title: 'The Strongbox Throne', themes: ['bandit_den'],
    text: 'Old Harrow sits on a throne of stolen strongboxes, one eye glittering. “Another hero. I have a pit for heroes. It’s nearly full.”',
  },
  // ================================================================ themed: sea_cave
  {
    id: 'room_smugglers_dock', kind: 'combat', title: 'The Hidden Dock', themes: ['sea_cave'],
    text: 'A rowboat bobs at a wooden jetty lit by a green lantern. Smugglers are unloading barrels, and they do not want witnesses.',
    choices: [{ text: 'Cut the boat loose as a distraction', check: { dc: 13, using: [{ attr: 'agility' }, { attr: 'luck' }], label: 'sabotage' }, outcomes: { success: [{ text: 'They dive after their cargo. You slip past.', effects: [] }], fail: [{ text: 'You are seen. A gaff hook catches your arm as you run.', effects: [hp(-9)] }] } }],
  },
  {
    id: 'room_contraband_cave', kind: 'secret', title: 'Contraband Cave', themes: ['sea_cave', 'bandits'],
    text: 'A cave stacked with untaxed brandy, pearls in wax, and crates of something that smells of the Underworld.',
    choices: [
      { text: 'Take the pearls and brandy', outcomes: [{ text: 'The Tide Consortium would pay well to know about this — and so do you.', effects: [{ op: 'item', id: 'pearl', qty: 2 }, { op: 'item', id: 'fine_wine' }, LOOT] }] },
      { text: 'Open the strange crates', check: { dc: 14, using: [{ attr: 'willpower' }], label: 'nerve' }, outcomes: { success: [{ text: 'Grave salts and a sealed writ for the Underworld ferry. Dangerous cargo.', effects: [{ op: 'item', id: 'grave_salts' }, { op: 'item', id: 'underworld_writ' }] }], fail: [{ text: 'Something in the crate moves. You slam it shut, shaking.', effects: [san(-8)] }] } },
    ],
  },
  {
    id: 'boss_saltjaw_deck', kind: 'boss', title: 'The Wreck of the Gull', themes: ['sea_cave'],
    text: 'A ship wedged inside the cavern, half wreck, half fortress. Captain Saltjaw stands on its deck, iron jaw grinding. “You’ve seen too much, landlubber.”',
  },
  // ================================================================ themed: crypt / undead
  {
    id: 'room_ossuary_wall', kind: 'combat', title: 'The Ossuary', themes: ['crypt', 'undead', 'necropolis'],
    text: 'Skulls stacked to the ceiling in neat rows. As your light passes, the rows begin to turn and look at you.',
    choices: [{ text: 'Raise a holy symbol and command them back', badge: 'Holy', show: { item: 'holy_symbol' }, check: { dc: 15, using: [{ attr: 'willpower' }, { meter: 'piety', key: 'solenne', per: 0.2 }, { school: 'light' }], label: 'turn' }, outcomes: { success: [{ text: 'The dead recoil. Bones clatter back into their niches.', effects: [] }], fail: [{ text: 'They do not believe you. Bony fingers rake you as you flee.', effects: [hp(-10), san(-4)] }] } }],
  },
  {
    id: 'room_sarcophagus', kind: 'treasure', title: 'The Gilded Sarcophagus', themes: ['crypt', 'undead', 'necropolis', 'sunken_temple'],
    text: 'A sarcophagus covered in gold leaf and warnings. The warnings are very specific.',
    choices: [
      { text: 'Open it', outcomes: [{ weight: 2, text: 'Grave goods, gleaming. The occupant does not stir.', effects: [loot(2), cor(1)] }, { weight: 1, text: 'The occupant stirs. You grab a fistful of gold and run while it climbs out.', effects: [LOOT, hp(-10), san(-6)] }] },
      { text: 'Scrape off the gold leaf only', cost: [st(-4)], outcomes: [{ text: 'Patient work. A little gold, no curses.', effects: [{ op: 'gold', amount: 15 }] }] },
      { text: 'Seal it with grave salts', badge: 'Item', show: { item: 'grave_salts' }, cost: [{ op: 'item', id: 'grave_salts', qty: -1 }], outcomes: [{ text: 'The salts bind the dead. You loot it at leisure.', effects: [loot(3)] }] },
    ],
  },
  {
    id: 'room_barrow_hall', kind: 'event', title: 'Hall of the Frozen Thanes', themes: ['crypt', 'frozen'],
    text: 'Warriors sit around a long table, frozen in ice, their cups raised in a toast that never ended. One empty seat waits.',
    choices: [
      { text: 'Sit and raise a cup', check: { dc: 15, using: [{ attr: 'willpower' }, { meter: 'honor', per: 0.1 }], label: 'toast' }, outcomes: { success: [{ text: 'The ice cracks into a smile. A thane’s gift lies on your plate when you stand.', effects: [loot(2), { op: 'meter', id: 'honor', amount: 1 }] }], fail: [{ text: 'The cold climbs into your bones. You wrench yourself up, shivering.', effects: [hp(-10), st(-8)] }] } },
      { text: 'Rob the frozen dead', cost: [st(-6)], outcomes: [{ text: 'You chip their jewelry free. Every eye in the ice follows you.', effects: [LOOT, san(-8), { op: 'meter', id: 'honor', amount: -2 }] }] },
      { text: 'Back away respectfully', outcomes: [{ text: 'You bow and leave the toast unfinished.', effects: [] }] },
    ],
  },
  {
    id: 'boss_barrow_throne', kind: 'boss', title: 'The Barrow Throne', themes: ['crypt'],
    text: 'At the heart of the mound a frost-rimed king sits on a throne of shields. His eyes open with the sound of cracking ice. “Thief.”',
  },
  // ================================================================ themed: elven_ruin
  {
    id: 'room_root_maze', kind: 'puzzle', title: 'The Root Maze', themes: ['elven_ruin', 'wild'],
    text: 'Roots thick as pillars have grown into a living maze. Paths shift when you are not looking.',
    requirement: { id: 'root_maze', label: 'Find the true path', anyOf: [{ school: 'nature', rank: 1 }, { beastAbility: 'scout' }, { spellTag: 'scry' }, { spellTag: 'charm' }, { ally: { role: 'tamer' } }] },
    choices: [
      { id: 'solve', text: 'Lead the way', outcomes: [{ text: 'The roots part for you. At the center, a forgotten elven reliquary.', effects: [loot(2)] }] },
      { text: 'Cut your way through', cost: [st(-10)], outcomes: [{ text: 'Sap like blood. The forest will remember this.', effects: [{ op: 'meter', id: 'reputation', key: 'sylvara', amount: -2 }] }] },
    ],
  },
  {
    id: 'room_glimmer_glade', kind: 'event', title: 'The Glimmering Glade', themes: ['elven_ruin'],
    text: 'Sunlight falls through a broken dome onto a glade of silver flowers. A fox with a tail like a comet watches you from the grass.',
    choices: [
      { text: 'Try to befriend the fox', badge: 'Beast', outcomes: [{ text: 'It tilts its head, considering you.', effects: [{ op: 'flag', id: 'encounter:glimmer_fox' }, { op: 'tame', beast: 'glimmer_fox' }] }] },
      { text: 'Gather the silver flowers', outcomes: [{ text: 'Silverleaf, and plenty of it.', effects: [{ op: 'ingredient', id: 'silverleaf', qty: 3 }] }] },
      { text: 'Rest in the sunlight', outcomes: [{ text: 'For an hour you forget you are underground.', effects: [san(8), st(6)] }] },
    ],
  },
  {
    id: 'boss_thorn_heart', kind: 'boss', title: 'The Heart of the Garden', themes: ['elven_ruin'],
    text: 'The great garden of Ilvessa: a cathedral of briars around a pulsing green fire. The Thornmother unfolds from the hedges, petals opening like mouths.',
  },
  // ================================================================ themed: sunken_temple / water
  {
    id: 'room_drowned_choir', kind: 'trap', title: 'The Drowned Choir', themes: ['sunken_temple', 'water'], minTier: 2,
    text: 'Drowned priests stand waist-deep in a flooded nave, singing a hymn with no breath. The song pulls at you like a tide.',
    choices: [
      { text: 'Resist the song', check: { dc: 17, using: [{ attr: 'willpower' }, { school: 'sound' }, { school: 'mind' }], label: 'resist' }, outcomes: { success: [{ text: 'You walk through the choir without wading in.', effects: [] }], partial: [{ text: 'You come to your senses chest-deep in the water.', effects: [san(-6), st(-6)] }], fail: [{ text: 'You join the hymn. Someone else’s memories fill your head until a cold wave knocks you free.', effects: [san(-14), hp(-6)] }] } },
      { text: 'Stuff your ears with wax and cloth', cost: [st(-4)], outcomes: [{ weight: 2, text: 'Silence. You pass.', effects: [] }, { weight: 1, text: 'Some of the song still gets in.', effects: [san(-6)] }] },
    ],
  },
  {
    id: 'room_tide_altar', kind: 'shrine', title: 'Altar of the Sunken God', themes: ['sunken_temple', 'water', 'sea_cave'],
    text: 'An altar of coral and pearl, its god a nameless thing with too many eyes. Offerings of pearls glimmer in the basin.',
    choices: [
      { text: 'Offer a pearl', show: { item: 'pearl' }, cost: [{ op: 'item', id: 'pearl', qty: -1 }], outcomes: [{ text: 'The water warms. Your lungs feel larger, your fears smaller.', effects: [hp(15), san(10), st(10)] }] },
      { text: 'Steal the pearls', outcomes: [{ text: 'Three fat pearls. Somewhere far below, something opens an eye.', effects: [{ op: 'item', id: 'pearl', qty: 3 }, san(-10), cor(3)] }] },
    ],
  },
  {
    id: 'boss_hierophant_sanctum', kind: 'boss', title: 'The Flooded Sanctum', themes: ['sunken_temple'],
    text: 'In the deepest chapel the water rises to your chest. The Drowned Hierophant lifts his arms, and his congregation turns to face you.',
  },
  // ================================================================ themed: flooded_mine / deep
  {
    id: 'room_runic_forge', kind: 'puzzle', title: 'The Runic Forge', themes: ['flooded_mine', 'deep'], minTier: 3,
    text: 'An ancestral dwarven forge, cold for centuries. The runes on its anvil promise its secrets to whoever can wake it.',
    requirement: { id: 'wake_forge', label: 'Wake the forge', anyOf: [{ smithRank: 3 }, { school: 'fire', rank: 3 }, { school: 'runecraft', rank: 2 }, { beastAbility: 'fire' }, { ally: { role: 'smith' } }] },
    choices: [
      { id: 'solve', text: 'Light the forge', outcomes: [{ text: 'Blue fire roars to life. The dwarves left ingots, tools and a smith’s notes in the coal-bins.', effects: [{ op: 'material', id: 'iron', qty: 6 }, { op: 'smithXp', amount: 15, source: 'dungeon' }, LOOT] }] },
      { text: 'Strip the brass fittings', cost: [st(-6)], outcomes: [{ text: 'Worth something on the surface, if you can carry it.', effects: [{ op: 'gold', amount: 25 }, { op: 'meter', id: 'reputation', key: 'ironpeaks', amount: -2 }] }] },
    ],
  },
  {
    id: 'room_runaway_cart', kind: 'trap', title: 'The Ore Rails', themes: ['flooded_mine', 'deep'],
    text: 'Rusted rails run steeply down into the dark. A loaded ore cart sits at the top, chocked by a single rotten wedge.',
    choices: [
      { text: 'Ride the cart down', check: { dc: 16, using: [{ attr: 'agility' }, { attr: 'luck' }], label: 'ride' }, outcomes: { success: [{ text: 'A screaming, sparking, glorious descent. You save hours.', effects: [st(4)] }], partial: [{ text: 'The cart jumps the rails at the bottom. You are bruised but alive.', effects: [hp(-8)] }], fail: [{ text: 'The cart flips. You wake in the dark with a ringing head.', effects: [hp(-18), san(-4)] }] } },
      { text: 'Walk down beside the rails', cost: [st(-6)], outcomes: [{ weight: 3, text: 'Slow, safe and dull.', effects: [] }, { weight: 1, text: 'The wedge snaps behind you. You dive aside as the cart thunders past.', effects: [hp(-6)] }] },
    ],
  },
  {
    id: 'room_sealed_bulkhead', kind: 'event', title: 'The Sealed Bulkhead', themes: ['flooded_mine'],
    text: 'A massive door bricked shut with rune-stamped bricks. Water seeps through the seams. On the other side: something knocking, slowly.',
    choices: [
      { text: 'Knock back', outcomes: [{ weight: 1, text: 'The knocking stops. Then a single brick slides out, and a gloved hand offers you a coin of ancient dwarven gold.', effects: [{ op: 'gold', amount: 40 }, san(-4)] }, { weight: 1, text: 'The knocking becomes pounding. You hurry away as the bricks begin to shift.', effects: [san(-8)] }] },
      { text: 'Reinforce the seal with fresh runes', badge: 'Runecraft', show: { any: [{ school: { id: 'runecraft' } }, { smithRank: { min: 3 } }] }, outcomes: [{ text: 'You add your mark to the dwarves’. The knocking fades. The Deep Holds would thank you.', effects: [{ op: 'meter', id: 'reputation', key: 'ironpeaks', amount: 4 }, { op: 'meter', id: 'prestige', amount: 2 }] }] },
      { text: 'Leave well alone', outcomes: [{ text: 'Some doors are shut for a reason.', effects: [] }] },
    ],
  },
  {
    id: 'boss_warden_vault', kind: 'boss', title: 'The Warden’s Gate', themes: ['flooded_mine'],
    text: 'A gate of black iron, and before it a colossus of plate and runes, kneeling as if in prayer. It stands. The floor shakes. It has waited a thousand years to stop someone.',
  },
  // ================================================================ themed: dragon_lair / fire
  {
    id: 'room_hoard_spill', kind: 'treasure', title: 'Spill of the Hoard', themes: ['dragon_lair'],
    text: 'Coins, crowns and melted goblets flow down a slope like a frozen river. Somewhere above, something enormous breathes.',
    choices: [
      { text: 'Fill your pack quietly', check: { dc: 15, using: [{ attr: 'agility' }, { school: 'shadow' }, { itemTag: 'veil', bonus: 4 }], label: 'stealth' }, outcomes: { success: [{ text: 'Not a single coin slides. You leave much richer.', effects: [loot(3)] }], fail: [{ text: 'An avalanche of gold. Something above roars. You run with what you’ve got.', effects: [LOOT, hp(-12)] }] } },
      { text: 'Take only what is in reach', outcomes: [{ text: 'A careful handful.', effects: [LOOT] }] },
    ],
  },
  {
    id: 'room_dragon_eggs', kind: 'event', title: 'The Clutch', themes: ['dragon_lair', 'fire'], minTier: 4,
    text: 'A nest of warm stone and ash, three eggs glowing like coals. Their mother is not here. Yet.',
    choices: [
      { text: 'Steal an egg', check: { dc: 18, using: [{ attr: 'agility' }, { tamer: true }], label: 'theft' }, outcomes: { success: [{ text: 'You wrap the burning egg in your cloak and slip away.', effects: [{ op: 'egg', id: '*' }, hp(-4)] }], fail: [{ text: 'The egg sears your hands, and a roar shakes the cavern. You drop it and run.', effects: [hp(-18)] }] } },
      { text: 'Smash the clutch', cost: [st(-6)], outcomes: [{ text: 'Fewer dragons in the world. The cavern trembles with grief and fury.', effects: [{ op: 'meter', id: 'morality', amount: -2 }, { op: 'meter', id: 'fame', amount: 3 }, hp(-6)] }] },
      { text: 'Leave them be', outcomes: [{ text: 'You leave the nest untouched.', effects: [] }] },
    ],
  },
  {
    id: 'boss_cinderwing_roost', kind: 'boss', title: 'The Roost of Cinderwing', themes: ['dragon_lair'],
    text: 'A cavern so vast it has weather. On a mountain of molten treasure the elder dragon uncoils, and its voice is a landslide: “I have eaten kings for less.”',
  },
  // ================================================================ themed: necropolis
  {
    id: 'room_bone_bridge', kind: 'trap', title: 'The Bridge of Hands', themes: ['necropolis'], minTier: 4,
    text: 'A bridge of skeletal arms spans a gulf of ash. The hands grasp at anything that crosses.',
    choices: [
      { text: 'Cross fast', check: { dc: 19, using: [{ attr: 'agility' }, { attr: 'might' }], label: 'cross' }, outcomes: { success: [{ text: 'Fingers brush your ankles, nothing more.', effects: [st(-6)] }], fail: [{ text: 'They drag you down to your knees and squeeze until you tear free.', effects: [hp(-22), san(-8)] }] } },
      { text: 'Pass under an underworld writ', badge: 'Writ', show: { itemTag: 'underworld_passage' }, outcomes: [{ text: 'The hands withdraw and fold, respectfully.', effects: [] }] },
      { text: 'Command them as a necromancer', badge: 'Necromancy', show: { school: { id: 'necromancy' } }, outcomes: [{ text: 'The hands lift you across like a palanquin.', effects: [{ op: 'schoolXp', school: 'necromancy', amount: 15, source: 'dungeon' }, cor(2)] }] },
    ],
  },
  {
    id: 'room_ferryman_stall', kind: 'merchant', title: 'The Ferryman’s Shadow', themes: ['necropolis', 'undead'], minTier: 3,
    text: 'A cloaked figure sits on an upturned boat beside a candle that burns black. “Torches. Bread. Tonics. I take coin. I also take years.”',
    choices: [{ text: 'Pay in years instead of coin', outcomes: [{ text: 'You feel older. You feel stronger. A bargain, of a sort.', effects: [{ op: 'age', seasons: 4 }, hp(25), st(20), san(10)] }] }],
  },
  {
    id: 'boss_hollow_throne', kind: 'boss', title: 'The Throne Beneath', themes: ['necropolis'],
    text: 'Twelve levels down, a throne of fused skulls, and on it a king with no face. He stands, and every dead thing in the necropolis kneels.',
  },
  // ================================================================ themed: void_tear
  {
    id: 'room_unreal_stair', kind: 'puzzle', title: 'The Impossible Stair', themes: ['void_tear'],
    text: 'A staircase that climbs down. Walking it in the obvious direction brings you back to where you started, slightly older.',
    requirement: { id: 'unreal_stair', label: 'Walk the impossible', anyOf: [{ school: 'space', rank: 3 }, { school: 'void', rank: 2 }, { school: 'time', rank: 2 }, { spellTag: 'rewind' }, { spellTag: 'blink' }] },
    choices: [
      { id: 'solve', text: 'Take the step nobody else can see', outcomes: [{ text: 'The stair folds, and you are in a room full of things that fell out of other worlds.', effects: [loot(3)] }] },
      { text: 'Keep walking until it ends', cost: [{ op: 'age', seasons: 1 }], outcomes: [{ text: 'It ends. Eventually. You do not remember how.', effects: [san(-10)] }] },
    ],
  },
  {
    id: 'room_void_mirror', kind: 'event', title: 'The Mirror of Elsewhere', themes: ['void_tear'],
    text: 'A pane of nothing hangs in the air. In it, another you lives a better life — and beckons.',
    choices: [
      { text: 'Reach through', check: { dc: 20, using: [{ attr: 'willpower' }, { school: 'void' }], label: 'will' }, outcomes: { success: [{ text: 'You take something from the other you. They do not miss it.', effects: [loot(2), { op: 'attr', id: 'luck', amount: 1 }] }], fail: [{ text: 'They take something from you instead.', effects: [san(-15), cor(5)] }] } },
      { text: 'Shatter it', cost: [hp(-8)], outcomes: [{ text: 'The pieces fall upward and are gone. The Rift shrinks by a hair.', effects: [{ op: 'doom', amount: -1 }] }] },
    ],
  },
  {
    id: 'boss_void_heart', kind: 'boss', title: 'The Unmade Hall', themes: ['void_tear'],
    text: 'There is no floor here, only a polite figure in a coat of stars who bows. “You are early. Everyone is early. Shall we begin the ending?”',
  },
]);
