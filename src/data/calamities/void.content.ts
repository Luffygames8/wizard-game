/**
 * VOID RIFT — a star fell into Deepwood and tore a wound in the world. Things from the nothing-between crawl out,
 * and everything near the rift forgets how to exist. Counter chain `chain_void`: Lumenhal's star-readers →
 * the hunt at Thornvale → the anchor-stones of Skaldhold → the defence of Lumenhal → closing the rift in Deepwood.
 */
import { content } from '../schemas';
import {
  SHOW, USING, adv, villainChoice, canStart, checked, darkLord, doom, fame, fight, gold, hintCond, hurt, plain, rep, shaken,
  start, stepCond, time, tired, victory,
} from './kit';

const CAL = 'void_rift';
const CH = 'chain_void';
const step = (s: string) => stepCond(CAL, CH, s);

export default [
  content('calamity', [{
    id: CAL, name: 'The Void Rift',
    desc: 'A falling star split the sky over Deepwood and did not stop at the ground. A wound to the nothing-between now yawns among the elder trees, and it is growing. What it touches is not destroyed; it simply stops having ever been.',
    doomMax: 100, perSeason: 0.58,
    stages: [
      { at: 0, name: 'Starfall', text: 'Shepherds in Sylvara saw a star fall and not burn out.', decks: ['calamity:void'] },
      { at: 25, name: 'The Unravelling', text: 'Colours drain from the edges of Deepwood. Birds fly into the grey and are never seen again.', effects: [{ op: 'res', id: 'sanity', amount: -3 }], decks: ['calamity:void:unravel'] },
      { at: 50, name: 'The Spawning', text: 'Void-spawn walk the forest roads. Villages near the rift forget their own names.', effects: [{ op: 'res', id: 'sanity', amount: -6 }], decks: ['calamity:void:spawn'] },
      { at: 75, name: 'The Sky Opens', text: 'A second rift blinks open above the clouds. At night the stars are wrong.', effects: [{ op: 'res', id: 'sanity', amount: -8 }], decks: ['calamity:void:sky'] },
      { at: 90, name: 'The Forgetting', text: 'Whole valleys are gone, and no one remembers they were there.', effects: [{ op: 'res', id: 'sanity', amount: -12 }], decks: ['calamity:void:end'] },
    ],
    counterChain: CH,
    villainPath: 'Step through the rift and let the nothing-between fill you. Return as its voice, unmaking whatever refuses to kneel (win path dark_lord).',
  }]),

  content('eventChain', [{
    id: CH, name: 'Closing the Wound',
    desc: 'Measure the rift, protect its refugees, forge an anchor against it and seal it before the world forgets itself.',
    steps: [
      { id: 'starfall', desc: 'A star-reader brings word of what fell in Deepwood.', event: 'void_c_starfall' },
      { id: 'measure', desc: 'Help the star-readers of Lumenhal measure the rift.' },
      { id: 'hunt', desc: 'Stop the void-spawn hunting refugees around Thornvale.' },
      { id: 'anchor', desc: 'Win or forge an anchor-stone in Skaldhold (Northmarch).' },
      { id: 'lumenhal', desc: 'Defend Lumenhal when the rift vomits a swarm.' },
      { id: 'seal', desc: 'Carry the anchor into Deepwood and seal the rift.' },
    ],
    reward: [{ op: 'feat', id: 'calamity_stopped' }, fame(60), rep(30, 'sylvara'), rep(15, 'faction:sylvan_court')],
  }]),

  content('event', [
    // ------------------------------------------------------------------ chain steps
    {
      id: 'void_c_starfall', title: 'The Star-Reader',
      text: 'A young elf in a scorched observatory robe finds you at the inn, chart-case clutched to her chest. "The star did not land. It went through. Through the ground, through the world. If no one closes the hole, there will be nowhere left to stand."',
      decks: ['chain:void'], kind: 'chain', rarity: 'rare',
      choices: [
        plain('Escort her back to Lumenhal', { text: 'Three days on the road. She talks the whole way, and you begin to understand what a rift is.', effects: [time(1), ...adv(CH, 'measure', 0)] }),
        plain('Buy her charts and go alone', { text: 'Twenty gold for a scholar’s life work. She lets them go too easily.', effects: [{ op: 'item', id: 'map_fragment' }, ...adv(CH, 'measure', 0)] }, { cost: [gold(-20)] }),
        checked({
          text: 'Read the rift’s shape in her charts yourself', badge: 'Magic', show: SHOW.magic, dc: 14, using: [{ school: 'space' }, { school: 'void' }, ...USING.magic], label: 'arcana',
          win: { text: 'The geometry is beautiful and horrible. You understand where it will open next.', effects: [{ op: 'schoolXp', school: '*', amount: 20 }, ...adv(CH, 'measure', -2)] },
          fail: { text: 'You look too long at the shape on the page. It looks back.', effects: [shaken(8), ...adv(CH, 'measure', 0)] },
        }),
      ],
    },
    {
      id: 'void_c_measure', title: 'The Glass Tower',
      text: 'In the highest tower of Lumenhal the star-readers have built a lens of moonglass to see the rift. It is cracked, and the astronomers are terrified of what the crack shows.',
      decks: ['lumenhal'], kind: 'chain', cooldown: 2, cond: step('measure'),
      choices: [
        checked({
          text: 'Calibrate the lens with your own magic', badge: 'Magic', show: SHOW.magic, cost: [{ op: 'res', id: 'mana', amount: -15 }], dc: 16, using: [{ school: 'divination' }, { school: 'space' }, ...USING.magic], label: 'arcana',
          win: { text: 'The lens clears. The rift lies at the old stone circle in Deepwood, and it is breathing.', effects: adv(CH, 'hunt') },
          fail: { text: 'The lens shatters. The astronomers save the shards and curse your name.', effects: [hurt(6), rep(-5)] },
        }),
        checked({
          text: 'Grind a new lens from the shards', badge: 'Smithing', show: SHOW.smithing, cost: [time(2)], dc: 16, using: [{ smithing: true }, { attr: 'agility' }], label: 'craft',
          win: { text: 'Patient work with fine sand and finer tools. The new lens is better than the old.', effects: [{ op: 'smithXp', amount: 30 }, ...adv(CH, 'hunt')] },
          fail: { text: 'Two seasons’ worth of moonglass ground to dust.', effects: [tired(15)] },
        }),
        checked({
          text: 'Let your moon moth fly toward the wrongness', badge: 'Beasts', show: { beast: { id: 'moon_moth' } }, dc: 12, using: USING.beasts, label: 'guide',
          win: { text: 'It circles the tower, then flies south-west and will not be called back for a day. Now you know the way.', effects: [{ op: 'beastBond', amount: 10, beast: 'moon_moth' }, ...adv(CH, 'hunt')] },
          fail: { text: 'It flutters against the window all night, frightened.', effects: [{ op: 'beastBond', amount: -5, beast: 'moon_moth' }] },
        }),
        checked({
          text: 'Convince the Sylvan Court to share their old star-maps', badge: 'Diplomacy', dc: 16, using: USING.diplomacy, label: 'persuade',
          win: { text: 'The elder maps mark the same spot, three thousand years ago. It has happened before.', effects: [rep(5, 'faction:sylvan_court'), ...adv(CH, 'hunt')] },
          fail: { text: 'Elves do not show their maps to the short-lived.', effects: [time(1)] },
        }),
        plain('Fund a new lens from the glassblowers’ guild', { text: 'Ninety gold. Slow, but sure.', effects: adv(CH, 'hunt', -1) }, { cost: [gold(-90), time(2)] }),
      ],
    },
    {
      id: 'void_c_hunt', title: 'The Grey Road',
      text: 'Refugees stream out of Deepwood past Thornvale, carrying what they remember of their lives. Something follows them: a shape like a hole cut in the evening, wearing the shadows of the people it has eaten.',
      decks: ['thornvale', 'deepwood'], kind: 'chain', cooldown: 2, cond: step('hunt'),
      choices: [
        plain('Turn and face the thing on the road', { text: 'It has no face. It turns toward you anyway.', effects: [fight('void_spawn', [fame(8), rep(8), ...adv(CH, 'anchor')], [hurt(8), shaken(8), doom(2)])] }),
        checked({
          text: 'Lead the refugees by hidden paths', dc: 16, using: [{ attr: 'intellect' }, { attr: 'luck' }, { beastAbility: 'scout' }], label: 'pathfind',
          win: { text: 'Through bramble and badger-run to Thornvale’s walls. The thing loses the scent.', effects: [rep(10), ...adv(CH, 'anchor')] },
          fail: { text: 'You lose three families in the fog. You will remember their faces even if the world does not.', effects: [shaken(10), doom(2)] },
        }),
        checked({
          text: 'Hold it off with a volley of fire bombs', badge: 'Alchemy', show: SHOW.alchemy, cost: [{ op: 'potion', id: 'fire_bomb', qty: -1 }], dc: 14, using: USING.alchemy, label: 'alchemy',
          win: { text: 'Fire is real. The void-spawn shrinks from it like a shadow from noon.', effects: [{ op: 'alchemyXp', amount: 25 }, ...adv(CH, 'anchor')] },
          fail: { text: 'The flame vanishes into it without a sound.', effects: [hurt(8)] },
        }),
        checked({
          text: 'Set your pack on its trail', badge: 'Beasts', show: SHOW.beasts, dc: 16, using: USING.beasts, label: 'command',
          win: { text: 'Your beasts harry it into the river, where it unravels like smoke.', effects: [{ op: 'beastBond', amount: 10, beast: '*' }, ...adv(CH, 'anchor')] },
          fail: { text: 'One of your beasts comes back unable to remember its name.', effects: [{ op: 'beastBond', amount: -10, beast: '*' }] },
        }),
      ],
    },
    {
      id: 'void_c_anchor', title: 'The Anchor-Stones',
      text: 'The skalds of Skaldhold keep anchor-stones: rune-cut menhirs their ancestors raised "to keep the sky from falling in". The clan elders will not give one up to a southern stranger lightly.',
      decks: ['skaldhold', 'northmarch'], kind: 'chain', cooldown: 2, cond: step('anchor'),
      choices: [
        checked({
          text: 'Challenge the clan champion for the right to a stone', badge: 'Martial', show: SHOW.martial, dc: 18, using: USING.martial, label: 'duel',
          win: { text: 'You win to roars and spilled mead. The champion carves your name on the stone himself.', effects: [{ op: 'martialXp', amount: 50, source: 'combat' }, rep(10, 'faction:clans_of_northmarch'), ...adv(CH, 'lumenhal')] },
          partial: { text: 'A draw, bloody and honest. The elders lend the stone for a season.', effects: [hurt(12), ...adv(CH, 'lumenhal', -1)] },
          fail: { text: 'You wake in the snow with a broken nose and no stone.', effects: [hurt(15), { op: 'meter', id: 'honor', amount: -3 }] },
        }),
        checked({
          text: 'Forge a new anchor of iron and rune-steel', badge: 'Smithing', show: { smithRank: { min: 2 } }, cost: [{ op: 'material', id: 'iron', qty: -3 }, time(2)], dc: 18, using: USING.smithing, label: 'forge',
          win: { text: 'The skalds watch you cut their runes into iron. When it cools, it hums. "Better than ours," the eldest admits.', effects: [{ op: 'smithXp', amount: 70 }, ...adv(CH, 'lumenhal', -5)] },
          fail: { text: 'The runes crack in the quench.', effects: [tired(20)] },
        }),
        checked({
          text: 'Wake a sleeping stone with runecraft', badge: 'Runes', show: { any: [{ school: { id: 'runecraft', rank: 2 } }, { school: { id: 'earth', rank: 3 } }] }, cost: [{ op: 'res', id: 'mana', amount: -20 }], dc: 18, using: [{ school: 'runecraft' }, { school: 'earth' }, ...USING.magic], label: 'arcana',
          win: { text: 'A fallen stone at the edge of the hold rises, runes burning blue. No one had to give it up.', effects: [{ op: 'schoolXp', school: '*', amount: 40 }, ...adv(CH, 'lumenhal')] },
          fail: { text: 'The stone wakes angry.', effects: [hurt(10), shaken(5)] },
        }),
        checked({
          text: 'Speak before the clan moot', badge: 'Diplomacy', dc: 18, using: [...USING.diplomacy, { meter: 'reputation', key: 'faction:clans_of_northmarch', per: 0.2 }], label: 'persuade', cost: [gold(-30)],
          win: { text: 'Mead, oaths and a long speech. The moot votes you a stone and twelve skalds to carry it.', effects: [rep(10, 'faction:clans_of_northmarch'), ...adv(CH, 'lumenhal')] },
          fail: { text: 'The moot laughs you out of the longhouse.', effects: [rep(-5, 'faction:clans_of_northmarch')] },
        }),
        plain('Steal a stone in the night', { text: 'Ox-sledge, no moon, a lot of sweat. The clans will hate you, and they will be right to.', effects: [{ op: 'meter', id: 'honor', amount: -10 }, rep(-20, 'faction:clans_of_northmarch'), { op: 'meter', id: 'infamy', amount: 6 }, ...adv(CH, 'lumenhal', 0)] }, { cost: [tired(30)] }),
      ],
    },
    {
      id: 'void_c_lumenhal', title: 'The Swarm',
      text: 'You are hauling the anchor through Lumenhal when the rift answers. A swarm of void-spawn pours across the sky toward the city of light, and the bells ring in every tower.',
      decks: ['lumenhal', 'sylvara'], kind: 'chain', cooldown: 2, cond: step('lumenhal'),
      choices: [
        checked({
          text: 'Raise the anchor in the great square and let it sing', dc: 18, using: [{ attr: 'willpower' }, { school: 'runecraft' }, { smithing: true }], label: 'anchor',
          win: { text: 'The stone’s note fills the city. The swarm breaks against it like waves on a cliff. Lumenhal stands.', effects: [{ op: 'feat', id: 'city_saved' }, rep(15), ...adv(CH, 'seal', -5)] },
          fail: { text: 'The anchor sings, but too quietly. The swarm takes a district before it retreats.', effects: [shaken(10), doom(3)] },
        }),
        checked({
          text: 'Hold the bridge with the city guard', badge: 'Martial', show: SHOW.martial, dc: 18, using: USING.martial, label: 'battle',
          win: { text: 'The bridge is choked with unmade things by dawn. None reached the far bank.', effects: [{ op: 'feat', id: 'city_saved' }, { op: 'martialXp', amount: 60, source: 'combat' }, rep(15), ...adv(CH, 'seal', -5)] },
          fail: { text: 'You fall back step by step until the bridge is gone.', effects: [hurt(18), doom(3)] },
        }),
        checked({
          text: 'Weave the conservatory’s starlight into a dome', badge: 'Magic', show: SHOW.magic, cost: [{ op: 'res', id: 'mana', amount: -25 }], dc: 18, using: [{ school: 'light' }, { school: 'warding' }, ...USING.magic], label: 'ward',
          win: { text: 'A dome of pale starlight closes over Lumenhal. The swarm cannot find its way in.', effects: [{ op: 'feat', id: 'city_saved' }, { op: 'schoolXp', school: '*', amount: 40 }, rep(15), ...adv(CH, 'seal', -5)] },
          fail: { text: 'The dome flickers and fails at the worst moment.', effects: [shaken(12), doom(3)] },
        }),
        checked({
          text: 'Send every beast of the Starlight Conservatory into the sky', badge: 'Beasts', show: SHOW.beasts, dc: 16, using: USING.beasts, label: 'command',
          win: { text: 'Hawks, moths and drakes meet the swarm above the towers. You lead them, and they follow.', effects: [{ op: 'feat', id: 'city_saved' }, { op: 'beastBond', amount: 15, beast: '*' }, rep(15), ...adv(CH, 'seal', -5)] },
          fail: { text: 'The flock scatters in terror.', effects: [{ op: 'beastBond', amount: -10, beast: '*' }, doom(3)] },
        }),
        plain('Get the anchor out of the city before the swarm reaches it', { text: 'You save the stone. Lumenhal pays for it.', effects: [rep(-15), { op: 'meter', id: 'morality', amount: -5 }, ...adv(CH, 'seal', 0)] }),
      ],
    },
    {
      id: 'void_c_seal', title: 'The Wound in the World',
      text: 'At the old stone circle in Deepwood there is no forest any more, only a grey hush and a hole hung in the air like a torn curtain. Beyond it is nothing, and the nothing is hungry. The anchor-stone hums against your back.',
      decks: ['deepwood'], kind: 'chain', rarity: 'rare', cooldown: 2, cond: step('seal'),
      choices: [
        checked({
          text: 'Drive the anchor into the heart of the circle', dc: 20, using: [{ attr: 'might' }, { attr: 'willpower' }, { martial: true }, { smithing: true }], label: 'anchor',
          win: { text: 'Stone meets nothing with a sound like the world taking breath. The edges of the rift pull shut, and colour floods back into the trees.', effects: victory(CH) },
          partial: { text: 'The anchor holds the rift half-closed. It will need finishing.', effects: [hurt(15), doom(-6)] },
          fail: { text: 'The rift spits a void-spawn at you as the anchor slips.', effects: [fight('void_spawn', [], [hurt(20)]), doom(2)] },
        }),
        checked({
          text: 'Fold space around the wound and stitch it shut', badge: 'Space', show: { any: [{ school: { id: 'space', rank: 3 } }, { school: { id: 'void', rank: 3 } }, { school: { id: 'gravity', rank: 3 } }] }, cost: [{ op: 'res', id: 'mana', amount: -35 }], dc: 21, using: [{ school: 'space' }, { school: 'void' }, { school: 'gravity' }, ...USING.magic], label: 'arcana',
          win: { text: 'You pull the edges together one thread of reality at a time. When you finish there is only a scar in the air, and then not even that.', effects: [{ op: 'schoolXp', school: '*', amount: 100 }, ...victory(CH)] },
          fail: { text: 'For a moment you are nowhere. You come back with parts of your memory missing.', effects: [shaken(25), doom(2)] },
        }),
        checked({
          text: 'Pour a reality-binding draught into the anchor’s runes', badge: 'Alchemy', show: { alchemyRank: { min: 2 } }, cost: [{ op: 'ingredient', id: '*', qty: -3 }], dc: 20, using: USING.alchemy, label: 'alchemy',
          win: { text: 'The stone drinks the draught and becomes something more than stone. The rift cannot bear its certainty.', effects: victory(CH) },
          partial: { text: 'The runes drink half of it. The rift shrinks, sullen, and will need finishing.', effects: [doom(-5), { op: 'res', id: 'toxicity', amount: 10 }] },
          fail: { text: 'The draught evaporates into the void, and the fumes into you.', effects: [doom(2), { op: 'res', id: 'toxicity', amount: 15 }] },
        }),
        checked({
          text: 'Have your strongest beast carry the anchor through the rift', badge: 'Beasts', show: { beast: { rarity: 'rare' } }, dc: 20, using: USING.beasts, label: 'command',
          win: { text: 'It goes in. A heartbeat later the rift folds around it and closes — and your beast steps back out, shaking off the grey.', effects: [{ op: 'beastBond', amount: 20, beast: '*' }, ...victory(CH)] },
          fail: { text: 'It refuses, cowering. You cannot blame it.', effects: [{ op: 'beastBond', amount: -10, beast: '*' }] },
        }),
        villainChoice({
          text: 'Step into the rift and let the nothing fill you', using: [{ attr: 'willpower' }, { school: 'void' }], champion: 'void_spawn',
          win: 'You are nothing and everything. When you step back out, the rift follows you like a cloak, waiting for your word.',
          darkLord: 'The Void speaks with one voice now: yours.',
          partial: 'You come back. Not all of you, and not as young.',
          fail: 'The nothing does not want a master. It sends its children to take you apart.',
        }),
      ],
    },

    // ------------------------------------------------------------------ hints & escalation
    {
      id: 'void_h_falling_star', title: 'A Star That Did Not Burn Out',
      text: 'Travellers argue at the inn about the light they all saw fall over Sylvara. One swears it went into the ground, "like a needle into cloth".',
      decks: ['any'], kind: 'calamity', cond: hintCond(CAL), cooldown: 12,
      choices: [
        plain('Ask who else is asking questions', { text: 'An elf in a scorched observatory robe, they say. She is sitting in the corner, waiting for someone to believe her.', effects: [start(CH)] }, { show: canStart(CH) }),
        plain('Buy a round and listen to the stories', { text: 'Wild tales, but a few details repeat: grey trees, missing birds, silence.', effects: [gold(-5), { op: 'schoolXp', school: '*', amount: 5 }] }),
        plain('Go to bed. Stars fall all the time.', { text: 'You dream of a hole in the sky.', effects: [shaken(2)] }),
      ],
    },
    {
      id: 'void_h_forgotten_village', title: 'The Village That Wasn’t',
      text: 'Your map shows a village here. There is a well, a road, and a meadow of grey grass. No one at the next farm remembers there was ever a village at all.',
      decks: ['sylvara', 'kind:wild'], kind: 'calamity', cond: hintCond(CAL),
      choices: [
        checked({
          text: 'Try to remember it for them', dc: 16, using: USING.will, label: 'remember',
          win: { text: 'You write the names you find on the well-stones. The world flickers, and one family walks out of the grey, blinking.', effects: [rep(8), { op: 'meter', id: 'morality', amount: 4 }, doom(-1)] },
          fail: { text: 'The harder you try, the less you remember why you came.', effects: [shaken(10)] },
        }),
        plain('Search the grey for anything left', { text: 'Tools with no owners, coin with no faces.', effects: [{ op: 'loot', table: 'loot_t2' }, shaken(5)] }),
        plain('Walk on quickly', { text: 'The grey grass whispers behind you.', effects: [doom(1)] }),
      ],
    },
    {
      id: 'void_h_spawn_road', title: 'The Hole in the Evening',
      text: 'On the road ahead, something shaped like a person-shaped hole stands very still. The birds have stopped singing.',
      decks: ['road', 'kind:wild'], kind: 'calamity', cond: hintCond(CAL, { calamityStage: { min: 2 } }),
      choices: [
        plain('Fight it', { text: 'It does not move until you are close. Then it moves very fast.', effects: [fight('void_spawn', [fame(6), doom(-2), { op: 'loot', table: 'loot_arcane' }], [hurt(8), shaken(6)])] }),
        checked({
          text: 'Back away without looking at it', dc: 14, using: [{ attr: 'willpower' }, { attr: 'agility' }], label: 'escape',
          win: { text: 'You do not look. You do not look. You make it to the next town.', effects: [] },
          fail: { text: 'You look.', effects: [shaken(14)] },
        }),
      ],
    },
    {
      id: 'void_h_grey_madness', title: 'The Man Who Saw Nothing',
      text: 'A wild-eyed man in the square grabs at passers-by. "I saw it! Between the stars! Nothing is looking back at us!" The guards are reaching for their clubs.',
      decks: ['kind:city', 'kind:town'], kind: 'calamity', cond: hintCond(CAL),
      choices: [
        checked({
          text: 'Calm him and hear him out', dc: 14, using: [{ attr: 'charisma' }, { school: 'mind' }, { alchemy: true }], label: 'calm',
          win: { text: 'He tells you exactly where in Deepwood the star went down. Then he sleeps for the first time in a week.', effects: [{ op: 'meter', id: 'morality', amount: 3 }, { op: 'if', cond: canStart(CH), then: [start(CH)] }] },
          fail: { text: 'He bites you and runs.', effects: [hurt(3)] },
        }),
        plain('Let the guards take him', { text: 'He is still screaming about the stars as they drag him off.', effects: [shaken(2)] }),
        plain('Pay a healer to sedate him', { text: 'Fifteen gold for a sleeping draught and a clean bed.', effects: [rep(3)] }, { cost: [gold(-15)] }),
      ],
    },
    {
      id: 'void_h_wrong_stars', title: 'The Wrong Stars',
      text: 'Tonight the constellations are wrong. The Hunter has an extra hand. The Plough points nowhere. Everyone in the town is out in the street, staring up.',
      decks: ['any'], kind: 'calamity', cond: hintCond(CAL, { calamityStage: { min: 3 } }), cooldown: 6,
      choices: [
        checked({
          text: 'Read what the wrong stars are saying', badge: 'Divination', show: { any: [{ school: { id: 'divination', rank: 2 } }, { spell: 'tag:scry' }] }, dc: 18, using: [{ school: 'divination' }, { attr: 'intellect' }], label: 'scry',
          win: { text: 'A countdown. You do not like the number, but you know it now.', effects: [{ op: 'schoolXp', school: 'divination', amount: 30 }, doom(-2)] },
          fail: { text: 'The stars read you instead.', effects: [shaken(15)] },
        }),
        plain('Go inside and shutter the windows', { text: 'You hear people laughing in the street. They do not stop until dawn.', effects: [shaken(5)] }),
        plain('Lead the town in lighting every lamp and fire', { text: 'A whole town blazing against the sky. It feels like defiance, and maybe it is.', effects: [rep(5), tired(10), doom(-1)] }, { cost: [gold(-20)] }),
      ],
    },
    {
      id: 'void_h_cultists', title: 'The Hollow Choir',
      text: 'Robed cultists hum by the roadside shrine, eyes painted out with grey ash. "The Void is mercy. No pain where nothing is." They offer you a cup of grey water.',
      decks: ['kind:wild', 'road', 'sylvara'], kind: 'calamity', cond: hintCond(CAL),
      choices: [
        plain('Break up the gathering', { text: 'One of them draws a knife made of nothing.', effects: [fight('cultist', [rep(5), doom(-1)], [hurt(6)])] }),
        plain('Drink the grey water', { text: 'For a moment you feel nothing at all. It is wonderful, and that is the worst part.', effects: [{ op: 'res', id: 'sanity', amount: 10 }, { op: 'res', id: 'corruption', amount: 8 }, doom(1)] }),
        plain('Walk on', { text: 'Their humming follows you for a mile.', effects: [] }),
      ],
    },
    {
      id: 'void_h_refugees', title: 'Grey-Eyed Refugees',
      text: 'A caravan of Sylvaran refugees has stopped outside the walls. Their eyes have gone grey at the edges and some cannot remember their children’s names. The townsfolk want them gone.',
      decks: ['kind:settlement', 'heartlands'], kind: 'calamity', cond: hintCond(CAL, { calamityStage: { min: 1 } }),
      choices: [
        plain('Pay for food and shelter', { text: 'Fifty gold of bread and blankets. A girl gives you a wooden star she carved.', effects: [rep(4, 'sylvara'), { op: 'meter', id: 'morality', amount: 6 }, fame(3)] }, { cost: [gold(-50)] }),
        checked({
          text: 'Argue their case before the town council', dc: 16, using: USING.diplomacy, label: 'persuade',
          win: { text: 'The council grants them the old tannery. It is not much; it is not nothing.', effects: [rep(5, 'sylvara'), { op: 'meter', id: 'honor', amount: 3 }] },
          fail: { text: 'The council votes to drive them off. You are thanked for your trouble with cold looks.', effects: [rep(-4)] },
        }),
        plain('Side with the townsfolk', { text: 'The refugees move on. Some of them will not reach the next town.', effects: [rep(3), rep(-8, 'sylvara'), { op: 'meter', id: 'morality', amount: -6 }] }),
      ],
    },
    {
      id: 'void_h_greyleaf', title: 'Greyleaf',
      text: 'An herbalist offers "greyleaf": ordinary leaves gone colourless near the rift. Chewed, they make pain go away entirely. And other things.',
      decks: ['kind:city', 'tidelands', 'sylvara'], kind: 'calamity', cond: hintCond(CAL), cooldown: 14,
      choices: [
        checked({
          text: 'Study a sample', badge: 'Alchemy', show: SHOW.alchemy, cost: [gold(-10)], dc: 14, using: USING.alchemy, label: 'alchemy',
          win: { text: 'The leaf is not poisoned; it is missing pieces. Fascinating, and useful knowledge for anyone fighting the rift.', effects: [{ op: 'alchemyXp', amount: 30 }, doom(-1)] },
          fail: { text: 'You test it on yourself. You lose an afternoon you never get back.', effects: [{ op: 'res', id: 'toxicity', amount: 8 }, time(1)] },
        }),
        plain('Buy a bundle to resell', { text: 'People will pay anything to feel nothing.', effects: [gold(35), { op: 'meter', id: 'morality', amount: -5 }, { op: 'meter', id: 'infamy', amount: 3 }] }, { cost: [gold(-15)] }),
        plain('Report the herbalist to the watch', { text: 'The watch burns the stock. The herbalist promises to remember you.', effects: [rep(3)] }),
      ],
    },
    {
      id: 'void_h_unmade_beast', title: 'The Half-Made Stag',
      text: 'A great stag stumbles out of the trees, half its body grey and translucent. It is dying of not existing, and it is terrified.',
      decks: ['kind:wild', 'sylvara', 'northmarch'], kind: 'calamity', cond: hintCond(CAL, { calamityStage: { min: 1 } }),
      choices: [
        checked({
          text: 'Soothe it and pull it back into the world', dc: 16, using: [{ tamer: true }, { school: 'nature' }, { school: 'healing' }, { attr: 'charisma' }], label: 'soothe',
          win: { text: 'Colour seeps back into its flank. It nuzzles you once and bounds away, whole.', effects: [{ op: 'meter', id: 'piety', key: 'verdana', amount: 6 }, { op: 'res', id: 'sanity', amount: 5 }] },
          fail: { text: 'It fades under your hands.', effects: [shaken(8)] },
        }),
        plain('Give it a clean death', { text: 'Quick, and kinder than the void.', effects: [{ op: 'meter', id: 'honor', amount: 2 }, { op: 'ingredient', id: '*', qty: 1 }] }),
        plain('Leave it be', { text: 'Behind you, it simply stops.', effects: [shaken(3)] }),
      ],
    },
    {
      id: 'void_h_skald_omen', title: 'The Singing Stones',
      text: 'In the north the old menhirs have begun to hum at night. The skalds say their ancestors raised them against "the hunger behind the sky", and that the hunger has returned.',
      decks: ['northmarch', 'kind:city'], kind: 'calamity', cond: hintCond(CAL),
      choices: [
        plain('Ask the skalds what the stones are for', { text: 'Anchor-stones, they say. Their grandfathers’ grandfathers used them to close the last rift.', effects: [{ op: 'if', cond: canStart(CH), then: [start(CH)] }, { op: 'schoolXp', school: '*', amount: 10 }] }),
        plain('Chip a piece off one to sell in the south', { text: 'Rune-stone fetches a fair price. The skalds would kill you if they knew.', effects: [gold(30), { op: 'meter', id: 'honor', amount: -5 }, doom(1)] }),
        plain('Spend a night listening to the stones', { text: 'Their song is old and steady. You feel more real by morning.', effects: [{ op: 'res', id: 'sanity', amount: 8 }] }, { cost: [time(1)] }),
      ],
    },
  ]),
];
