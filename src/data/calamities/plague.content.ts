/**
 * PLAGUE OF SILENCE — the Hush, a drowned spirit sealed under a sunken bell in Mangrove Mire, has slipped its
 * chain. Its sickness steals the voice, then the name, then the self. Counter chain `chain_plague`: quarantine at
 * Coralreach → saving Saltmere → moonbloom in Deepwood → the Drowned Bell in Mangrove Mire → the Hushed Cathedral
 * in Aldermere. Alchemy shines here: the cure is a Great Work (sets `alchemy:great_work`).
 */
import { content } from '../schemas';
import {
  SHOW, USING, adv, villainChoice, canStart, checked, darkLord, doom, fame, fight, gold, hintCond, hurt, plain, rep, shaken,
  start, stepCond, time, tired, victory,
} from './kit';

const CAL = 'plague_of_silence';
const CH = 'chain_plague';
const step = (s: string) => stepCond(CAL, CH, s);
const sick = (n: number) => ({ op: 'res' as const, id: 'toxicity', amount: n });

export default [
  content('calamity', [{
    id: CAL, name: 'The Plague of Silence',
    desc: 'It begins with a hoarse throat. Then the voice goes, then the names of things, then the self. The Hush, a drowned spirit sealed beneath a sunken bell for a thousand years, is loose in the Tidelands, and it wants a world with no voices left in it.',
    doomMax: 100, perSeason: 0.55,
    stages: [
      { at: 0, name: 'The Hoarse Season', text: 'Fishermen in the Tidelands lose their voices and do not get them back.', decks: ['calamity:plague'] },
      { at: 25, name: 'The Quiet Streets', text: 'Saltmere’s markets fall silent. Ships are turned away from every port.', effects: [{ op: 'res', id: 'health', amount: -3 }], decks: ['calamity:plague:quiet'] },
      { at: 50, name: 'The Forgetting Sickness', text: 'The silent begin to forget their own names. Whole villages sit staring at the sea.', effects: [{ op: 'res', id: 'health', amount: -5 }, { op: 'res', id: 'sanity', amount: -3 }], decks: ['calamity:plague:forget'] },
      { at: 75, name: 'The Bells Stop', text: 'Temple bells across the realm fall silent of their own accord. Aldermere quarantines its gates.', effects: [{ op: 'res', id: 'health', amount: -6 }, { op: 'res', id: 'sanity', amount: -5 }], decks: ['calamity:plague:bells'] },
      { at: 90, name: 'The Great Hush', text: 'In the capital, no one speaks any more. The Hush walks the cathedral aisles like a bride.', effects: [{ op: 'res', id: 'sanity', amount: -10 }], decks: ['calamity:plague:hush'] },
    ],
    counterChain: CH,
    villainPath: 'Let the Hush speak through you: become the one voice left in a silent world, and every hushed soul will obey it (win path dark_lord).',
  }]),

  content('eventChain', [{
    id: CH, name: 'The Hush',
    desc: 'Trace the sickness to its source, save Saltmere, gather moonbloom for a cure, raise the Drowned Bell and silence the Hush in Aldermere.',
    steps: [
      { id: 'first_silence', desc: 'A mute healer writes you a message.', event: 'plague_c_first_silence' },
      { id: 'quarantine', desc: 'Find the first sufferer at Coralreach.' },
      { id: 'saltmere', desc: 'Save Saltmere from the sickness.' },
      { id: 'moonbloom', desc: 'Gather moonbloom in Deepwood for the cure.' },
      { id: 'bell', desc: 'Raise the Drowned Bell from Mangrove Mire.' },
      { id: 'cathedral', desc: 'Silence the Hush in Aldermere’s cathedral.' },
    ],
    reward: [{ op: 'feat', id: 'calamity_stopped' }, fame(60), rep(25, 'tidelands'), rep(15, 'heartlands'), { op: 'meter', id: 'piety', key: 'solenne', amount: 10 }],
  }]),

  content('event', [
    // ------------------------------------------------------------------ chain steps
    {
      id: 'plague_c_first_silence', title: 'The Mute Healer',
      text: 'A healer of the Order, voice gone, presses a wax tablet into your hands. "Coralreach. The first one was a pearl-diver. Something came up with him from the deep. They will not listen to me any more — I cannot make them."',
      decks: ['chain:plague'], kind: 'chain', rarity: 'rare',
      choices: [
        plain('Take her tablet and her task', { text: 'She bows. When you look back, she is writing the same word over and over: hurry.', effects: adv(CH, 'quarantine', 0) }),
        checked({
          text: 'Examine her throat', badge: 'Healing', dc: 14, using: [{ school: 'healing' }, { alchemy: true }, { attr: 'intellect' }], label: 'medicine',
          win: { text: 'No wound, no swelling. Her voice has not been damaged; it has been taken. That is not a disease. That is a theft.', effects: [{ op: 'alchemyXp', amount: 15 }, ...adv(CH, 'quarantine', -2)] },
          fail: { text: 'You find nothing, and leave with a faint itch in your own throat.', effects: [sick(5), ...adv(CH, 'quarantine', 0)] },
        }),
        plain('Ask what the Order will pay', { text: 'She writes a number. It is not much. You go anyway.', effects: [gold(25), { op: 'meter', id: 'honor', amount: -2 }, ...adv(CH, 'quarantine', 0)] }),
      ],
    },
    {
      id: 'plague_c_quarantine', title: 'The Pearl-Diver',
      text: 'Coralreach is under quarantine, its harbour chained. In a shuttered hut lies the pearl-diver who brought the sickness up, silent and staring. Clutched in his hand is a sliver of green bronze, like a piece of a bell.',
      decks: ['coralreach', 'tidelands'], kind: 'chain', cooldown: 2, cond: step('quarantine'),
      choices: [
        checked({
          text: 'Treat him and study the sickness', badge: 'Alchemy', show: SHOW.alchemy, cost: [{ op: 'potion', id: 'antidote', qty: -1 }], dc: 16, using: USING.alchemy, label: 'medicine',
          win: { text: 'He whispers one word before the silence takes him again: "Bell." You have the first piece of the cure.', effects: [{ op: 'alchemyXp', amount: 40 }, ...adv(CH, 'saltmere', -4)] },
          fail: { text: 'He slips further away under your hands.', effects: [sick(8)] },
        }),
        checked({
          text: 'Speak with what is left of his mind', badge: 'Mind', show: { any: [{ school: { id: 'mind', rank: 2 } }, { school: { id: 'spirit', rank: 2 } }] }, cost: [{ op: 'res', id: 'mana', amount: -15 }], dc: 16, using: [{ school: 'mind' }, { school: 'spirit' }, ...USING.magic], label: 'arcana',
          win: { text: 'In his memory: green water, a vast bronze bell on the seabed of the mire, and something beneath it, smiling.', effects: [{ op: 'schoolXp', school: '*', amount: 30 }, ...adv(CH, 'saltmere')] },
          fail: { text: 'The silence in him is contagious.', effects: [shaken(12)] },
        }),
        checked({
          text: 'Slip past the quarantine guard to see him at all', dc: 14, using: USING.stealth, label: 'stealth',
          win: { text: 'You see the bronze sliver, sketch it, and slip back out unseen.', effects: adv(CH, 'saltmere') },
          fail: { text: 'Caught. A night in the quarantine cells, among the coughing.', effects: [sick(10), time(1)] },
        }),
        checked({
          text: 'Persuade the harbourmaster to let you in', dc: 14, using: USING.diplomacy, label: 'persuade', cost: [gold(-20)],
          win: { text: '"Your funeral," he says, and unlocks the chain.', effects: adv(CH, 'saltmere') },
          fail: { text: 'He pockets the coin and keeps the chain locked.', effects: [] },
        }),
      ],
    },
    {
      id: 'plague_c_saltmere', title: 'The Silent Port',
      text: 'Saltmere, greatest port of the Tidelands, is falling silent. Merchants trade by hand-signs, the sick fill the warehouses, and the Tide Consortium is talking about burning the poor quarter to stop the spread.',
      decks: ['saltmere'], kind: 'chain', cooldown: 2, cond: step('saltmere'),
      choices: [
        checked({
          text: 'Brew a stopgap tonic for the whole city', badge: 'Alchemy', show: SHOW.alchemy, cost: [{ op: 'ingredient', id: '*', qty: -3 }, time(2)], dc: 18, using: USING.alchemy, label: 'alchemy',
          win: { text: 'Vats of bitter tonic in every square. The spread slows; voices return to some. Saltmere lives.', effects: [{ op: 'feat', id: 'city_saved' }, { op: 'alchemyXp', amount: 60 }, rep(15), ...adv(CH, 'moonbloom', -5)] },
          fail: { text: 'The tonic does nothing but make people sick in new ways.', effects: [rep(-8), doom(2)] },
        }),
        checked({
          text: 'Lay healing hands on the sick for a season', badge: 'Healing', show: { any: [{ school: { id: 'healing', rank: 2 } }, { school: { id: 'light', rank: 3 } }] }, cost: [time(4)], dc: 18, using: [{ school: 'healing' }, { school: 'light' }, { attr: 'willpower' }], label: 'faith',
          win: { text: 'A season of exhaustion and miracles. The warehouses empty, one cured soul at a time.', effects: [{ op: 'feat', id: 'city_saved' }, { op: 'schoolXp', school: '*', amount: 50 }, rep(15), ...adv(CH, 'moonbloom', -5)] },
          fail: { text: 'You heal dozens. Hundreds more fall silent.', effects: [tired(30), doom(2)] },
        }),
        checked({
          text: 'Stop the Consortium from burning the poor quarter', badge: 'Diplomacy', dc: 18, using: [...USING.diplomacy, { meter: 'reputation', key: 'faction:tide_consortium', per: 0.2 }], label: 'persuade',
          win: { text: 'You talk them into quarantine instead of fire, and pay for the first week’s bread yourself. The city holds.', effects: [{ op: 'feat', id: 'city_saved' }, gold(-50), rep(15), { op: 'meter', id: 'morality', amount: 5 }, ...adv(CH, 'moonbloom', -4)] },
          fail: { text: 'You smell the smoke from the harbour.', effects: [shaken(10), rep(-5), doom(3)] },
        }),
        checked({
          text: 'Enforce the quarantine with your blade', badge: 'Martial', show: SHOW.martial, dc: 16, using: USING.martial, label: 'command',
          win: { text: 'Hard days. Nobody gets through the cordon, in or out. The sickness burns itself out in the closed streets.', effects: [{ op: 'feat', id: 'city_saved' }, { op: 'meter', id: 'honor', amount: 3 }, { op: 'meter', id: 'morality', amount: -3 }, ...adv(CH, 'moonbloom', -3)] },
          fail: { text: 'A riot at the cordon. You do things you will not tell anyone about.', effects: [hurt(12), { op: 'meter', id: 'morality', amount: -8 }] },
        }),
        plain('Let the Consortium burn the quarter and move on', { text: 'It slows the spread. It is also a massacre, and the survivors know who stood aside.', effects: [rep(-20), { op: 'meter', id: 'morality', amount: -12 }, rep(8, 'faction:tide_consortium'), ...adv(CH, 'moonbloom', 0)] }),
      ],
    },
    {
      id: 'plague_c_moonbloom', title: 'Moonbloom',
      text: 'The old herbals agree: moonbloom, a flower that opens only under the full moon in the deepest glades of Deepwood, gives back what has been taken. A great bog-thing lairs in the glade, and it likes the flowers too.',
      decks: ['deepwood', 'mangrove_mire'], kind: 'chain', cooldown: 2, cond: step('moonbloom'),
      choices: [
        plain('Clear the glade', { text: 'The bog rises up and grows teeth.', effects: [fight('bog_lurker', [{ op: 'ingredient', id: '*', qty: 2 }, ...adv(CH, 'bell')], [hurt(8)])] }),
        checked({
          text: 'Harvest under its nose in perfect stillness', dc: 18, using: [...USING.stealth, { alchemy: true }], label: 'gather',
          win: { text: 'A basket of pale flowers and not a ripple on the bog.', effects: adv(CH, 'bell') },
          fail: { text: 'A splash, a hiss.', effects: [fight('bog_lurker', adv(CH, 'bell', 0), [hurt(10)])] },
        }),
        checked({
          text: 'Send your beasts to gather while it sleeps', badge: 'Beasts', show: SHOW.beasts, dc: 14, using: USING.beasts, label: 'command',
          win: { text: 'Your beasts come back with flowers in their mouths, very pleased with themselves.', effects: [{ op: 'beastBond', amount: 10, beast: '*' }, ...adv(CH, 'bell')] },
          fail: { text: 'One of them eats the flowers.', effects: [time(1)] },
        }),
        checked({
          text: 'Ask Verdana to open a bloom for you', badge: 'Nature', show: { any: [{ school: { id: 'nature', rank: 2 } }, { meter: { id: 'piety', key: 'verdana', min: 25 } }] }, dc: 16, using: [{ school: 'nature' }, { meter: 'piety', key: 'verdana', per: 0.2 }, { attr: 'willpower' }], label: 'faith',
          win: { text: 'A bud uncurls in your palm out of season, glowing faintly. The bog-thing never stirs.', effects: [{ op: 'meter', id: 'piety', key: 'verdana', amount: 5 }, ...adv(CH, 'bell')] },
          fail: { text: 'The wild does not answer.', effects: [shaken(4)] },
        }),
        plain('Buy moonbloom from Sylvan herbalists', { text: 'They charge what it is worth: a great deal.', effects: adv(CH, 'bell', -1) }, { cost: [gold(-120)] }),
      ],
    },
    {
      id: 'plague_c_bell', title: 'The Drowned Bell',
      text: 'Deep in Mangrove Mire, under black water, lies a bronze bell the size of a house: the prison of the Hush, cracked open from below. To reforge its voice, someone has to raise it, or go down to it.',
      decks: ['mangrove_mire'], kind: 'chain', cooldown: 2, cond: step('bell'),
      choices: [
        checked({
          text: 'Mend the crack with bronze and a forge-barge', badge: 'Smithing', show: { smithRank: { min: 2 } }, cost: [{ op: 'material', id: 'iron', qty: -2 }, time(2)], dc: 18, using: USING.smithing, label: 'forge',
          win: { text: 'You weld the crack shut under a tarpaulin in the swamp heat. When you strike the bell, it rings true, and far away something screams.', effects: [{ op: 'smithXp', amount: 70 }, { op: 'flag', id: 'bell_rung', value: true }, ...adv(CH, 'cathedral', -5)] },
          fail: { text: 'The weld cracks as it cools.', effects: [tired(20)] },
        }),
        checked({
          text: 'Dive to the bell and ring it where it lies', dc: 18, using: [{ attr: 'might' }, { school: 'water' }, { beastAbility: 'swim' }], label: 'dive',
          win: { text: 'Lungs burning, you strike the bronze with all your strength. The note travels through the water and into your bones.', effects: [{ op: 'flag', id: 'bell_rung', value: true }, ...adv(CH, 'cathedral')] },
          fail: { text: 'You come up choking, with the itch of silence in your throat.', effects: [hurt(10), sick(10)] },
        }),
        plain('Fight the things that guard the bell', { text: 'Pale shapes rise from the water, faces wiped blank.', effects: [fight('wraith', [{ op: 'flag', id: 'bell_rung', value: true }, ...adv(CH, 'cathedral')], [hurt(10), doom(2)])] }),
        checked({
          text: 'Hire Consortium divers and a salvage barge', badge: 'Diplomacy', dc: 16, using: USING.diplomacy, label: 'persuade', cost: [gold(-100)],
          win: { text: 'Chains, winches and forty sweating divers. The bell breaks the surface at dawn, ringing.', effects: [{ op: 'flag', id: 'bell_rung', value: true }, ...adv(CH, 'cathedral')] },
          fail: { text: 'The divers take your gold, take one look at the water, and refuse.', effects: [] },
        }),
      ],
    },
    {
      id: 'plague_c_cathedral', title: 'The Hushed Cathedral',
      text: 'Aldermere’s great cathedral is full of the silent, kneeling in rows. At the altar stands the Hush: a drowned woman in a veil of seaweed, mouth sewn shut, wearing the stolen voices of thousands like a cloak that whispers. She turns her blind face to you.',
      decks: ['aldermere'], kind: 'chain', rarity: 'rare', cooldown: 2, cond: step('cathedral'),
      choices: [
        checked({
          text: 'Brew the cure here, at the altar, from moonbloom and bell-bronze', badge: 'Alchemy', show: { alchemyRank: { min: 2 } }, dc: 20, using: USING.alchemy, label: 'alchemy',
          win: { text: 'The vapour rises through the nave. Voices return in a roar — and the Hush, stripped of her cloak, shrinks to a drowned girl, and then to nothing.', effects: [{ op: 'flag', id: 'alchemy:great_work', value: true }, { op: 'alchemyXp', amount: 120 }, ...victory(CH)] },
          partial: { text: 'Half the congregation wakes. The Hush flees into the bell tower. She is weaker now.', effects: [doom(-6), sick(10)] },
          fail: { text: 'The brew boils away into silence.', effects: [sick(15), doom(2)] },
        }),
        checked({
          text: 'Ring the cathedral bells with the note of the Drowned Bell', show: { flag: 'bell_rung' }, dc: 18, using: [{ attr: 'might' }, { attr: 'willpower' }, { school: 'sound' }, { smithing: true }, { martial: true }], label: 'ring',
          win: { text: 'The bells of Aldermere sing the old prison-note. The Hush screams without a mouth, and is dragged back down into the deep forever.', effects: victory(CH) },
          fail: { text: 'The rope tears through your hands. The bells answer her instead of you.', effects: [hurt(15), shaken(10)] },
        }),
        checked({
          text: 'Shout her back into silence with a voice of your own', badge: 'Sound', show: { any: [{ school: { id: 'sound', rank: 3 } }, { school: { id: 'light', rank: 4 } }] }, cost: [{ op: 'res', id: 'mana', amount: -35 }], dc: 21, using: [{ school: 'sound' }, { school: 'light' }, ...USING.magic], label: 'arcana',
          win: { text: 'Your voice fills the cathedral, then the city. Every stolen voice tears loose from her cloak and flies home.', effects: [{ op: 'schoolXp', school: '*', amount: 100 }, ...victory(CH)] },
          fail: { text: 'She takes your voice too, for a while.', effects: [shaken(20)] },
        }),
        plain('Cut through her silent congregation to the altar', { text: 'The kneeling rise as one, eyes empty, and between them rises a death knight drowned in the same black water.', effects: [fight('death_knight', [{ op: 'random', options: [{ weight: 2, effects: victory(CH) }, { weight: 1, effects: [doom(-6), { op: 'log', text: 'The Hush flees into the bell tower.', tone: 'info' }] }] }], [hurt(20), doom(3)])] }, { badge: 'Martial' }),
        checked({
          text: 'Let your beasts howl the silence out of the nave', badge: 'Beasts', show: { beast: { rarity: 'rare' } }, dc: 20, using: USING.beasts, label: 'command',
          win: { text: 'Your beasts raise a din no cloak of stolen voices can swallow. The kneeling wake one by one, and the Hush comes apart like wet paper.', effects: [{ op: 'beastBond', amount: 20, beast: '*' }, ...victory(CH)] },
          partial: { text: 'Half the nave wakes before your beasts fall silent. The Hush retreats to the bell tower.', effects: [doom(-5), shaken(8)] },
          fail: { text: 'The silence swallows their voices too. They cower at your feet.', effects: [{ op: 'beastBond', amount: -10, beast: '*' }, shaken(12)] },
        }),
        villainChoice({
          text: 'Lift the veil and take her cloak of voices', using: [{ attr: 'willpower' }, { school: 'curse' }, { school: 'mind' }], champion: 'death_knight',
          win: 'Ten thousand voices settle on your shoulders. They whisper only what you tell them to. The silent world will hear one voice: yours.',
          darkLord: 'In a silent realm, only your voice is heard, and every soul obeys it.',
          partial: 'The cloak tries to wear you instead. You tear free, years older, with voices still whispering in your skull.',
          fail: 'The Hush lets the veil fall. Her drowned knight rises from the font to punish the thief.',
        }),
      ],
    },

    // ------------------------------------------------------------------ hints & escalation
    {
      id: 'plague_h_hoarse', title: 'A Hoarse Throat',
      text: 'The innkeeper speaks in a whisper and apologizes for it. Half the fishermen in from the Tidelands are the same, he says. One of them has stopped talking altogether.',
      decks: ['any'], kind: 'calamity', cond: hintCond(CAL), cooldown: 12,
      choices: [
        plain('Find the healer who has been asking about it', { text: 'She cannot speak either, but she can write.', effects: [start(CH)] }, { show: canStart(CH) }),
        plain('Buy honey and lemon for the whole common room', { text: 'It does nothing for the sickness, but everyone remembers your kindness.', effects: [rep(3)] }, { cost: [gold(-10)] }),
        plain('Move to another inn', { text: 'You do not want whatever this is.', effects: [] }),
      ],
    },
    {
      id: 'plague_h_silent_ship', title: 'The Silent Ship',
      text: 'A merchant ship drifts into harbour with every sail set and no one at the wheel. Its crew sit on deck, alive, staring, and utterly silent.',
      decks: ['tidelands', 'kind:city'], kind: 'calamity', cond: hintCond(CAL), cooldown: 14,
      choices: [
        plain('Board her and tend the crew', { text: 'You get water into them and names onto them. Some of them may recover.', effects: [rep(6), { op: 'meter', id: 'morality', amount: 4 }, sick(6)] }),
        plain('Salvage the cargo before the harbour watch arrives', { text: 'Silks and spices. No one aboard can object.', effects: [{ op: 'loot', table: 'loot_t2' }, { op: 'meter', id: 'morality', amount: -6 }, sick(4)] }),
        plain('Tell the watch to tow her out and burn her', { text: 'The harbour is safer. The crew drift out to sea in silence.', effects: [{ op: 'meter', id: 'morality', amount: -4 }, doom(-1)] }),
      ],
    },
    {
      id: 'plague_h_quack', title: 'The Miracle Cure',
      text: 'A smiling man on a wagon sells "Doctor Vellum’s Voice-Restoring Elixir" at five gold the bottle. People are buying it by the crate.',
      decks: ['kind:city', 'kind:town'], kind: 'calamity', cond: hintCond(CAL), cooldown: 14,
      choices: [
        checked({
          text: 'Test the elixir in front of the crowd', dc: 14, using: [{ alchemy: true }, { attr: 'intellect' }], label: 'alchemy',
          win: { text: 'Coloured water and laudanum. The crowd turns on him, and you get their money back.', effects: [rep(6), { op: 'alchemyXp', amount: 15 }] },
          fail: { text: 'You cannot prove anything. The crowd jeers you.', effects: [{ op: 'meter', id: 'prestige', amount: -3 }] },
        }),
        plain('Buy his whole stock and pour it away', { text: 'An expensive kindness.', effects: [rep(3)] }, { cost: [gold(-40)] }),
        plain('Go into business with him', { text: 'Profits are excellent. Your conscience is quiet. Too quiet.', effects: [gold(50), { op: 'meter', id: 'morality', amount: -10 }, { op: 'meter', id: 'infamy', amount: 5 }] }),
      ],
    },
    {
      id: 'plague_h_border', title: 'The Quarantine Line',
      text: 'Soldiers have chained the road. No one from the coast may pass inland. On the far side, a family begs to be let through; their daughter is not sick, they swear.',
      decks: ['road', 'tidelands', 'heartlands'], kind: 'calamity', cond: hintCond(CAL, { calamityStage: { min: 1 } }),
      choices: [
        checked({
          text: 'Examine the girl and vouch for her', dc: 16, using: [{ school: 'healing' }, { alchemy: true }, { attr: 'intellect' }], label: 'medicine',
          win: { text: 'Clean. You stake your name on it, and the sergeant lets them through.', effects: [{ op: 'meter', id: 'honor', amount: 3 }, rep(4)] },
          fail: { text: 'You are not sure. You let them through anyway. Three weeks later the town beyond falls quiet.', effects: [doom(2), shaken(6)] },
        }),
        plain('Bribe the sergeant to look away', { text: 'The family slips through. So, perhaps, does the plague.', effects: [{ op: 'meter', id: 'morality', amount: 2 }, doom(1)] }, { cost: [gold(-20)] }),
        plain('Hold the line with the soldiers', { text: 'The law is the law. The mother’s silent stare stays with you.', effects: [{ op: 'meter', id: 'honor', amount: 2 }, shaken(4)] }),
      ],
    },
    {
      id: 'plague_h_forgetting', title: 'The Woman Who Forgot Her Name',
      text: 'An old woman stands in the rain holding a basket, smiling politely. She does not know where she lives, or who she is. She has forgotten the word for "home".',
      decks: ['kind:settlement'], kind: 'calamity', cond: hintCond(CAL, { calamityStage: { min: 2 } }),
      choices: [
        plain('Spend the day finding her family', { text: 'A son who had given up hope. She does not recognize him; he holds her anyway.', effects: [{ op: 'meter', id: 'morality', amount: 5 }, rep(4)] }, { cost: [time(1)] }),
        checked({
          text: 'Reach into her memory and pull her name back', badge: 'Mind', show: { school: { id: 'mind', rank: 2 } }, dc: 18, using: [{ school: 'mind' }, { school: 'spirit' }], label: 'arcana',
          win: { text: '"Marta," she says, astonished. "My name is Marta." You learn something about how the Hush steals.', effects: [{ op: 'schoolXp', school: 'mind', amount: 25 }, doom(-1)] },
          fail: { text: 'You find only silence in her, and a little of it follows you out.', effects: [shaken(10)] },
        }),
        plain('Walk on', { text: 'She is still smiling as you go.', effects: [shaken(3)] }),
      ],
    },
    {
      id: 'plague_h_silent_mob', title: 'The Silent Mob',
      text: 'A crowd of the silent surrounds an apothecary’s shop, hammering on the shutters without a sound. The apothecary is screaming that she has no cure.',
      decks: ['kind:city'], kind: 'calamity', cond: hintCond(CAL, { calamityStage: { min: 1 } }),
      choices: [
        checked({
          text: 'Calm the crowd with signs and patience', dc: 16, using: [{ attr: 'charisma' }, { attr: 'willpower' }], label: 'calm',
          win: { text: 'They drift away one by one. The apothecary gives you her best remedy as thanks.', effects: [{ op: 'potion', id: 'healing_draught', qty: 1 }, rep(4)] },
          fail: { text: 'They push past you and break the shutters.', effects: [hurt(6)] },
        }),
        plain('Hand out what medicine you carry', { text: 'It is not a cure, but it is something.', effects: [rep(6), { op: 'meter', id: 'morality', amount: 4 }] }, { cost: [{ op: 'potion', id: 'healing_draught', qty: -1 }] }),
        plain('Fetch the watch', { text: 'Clubs and silence. You do not stay to watch.', effects: [shaken(4)] }),
      ],
    },
    {
      id: 'plague_h_wraiths', title: 'Voices in the Fog',
      text: 'Fog rolls in from the marsh, full of whispering. The voices are familiar: the stolen voices of the silent, calling your name.',
      decks: ['kind:wild', 'tidelands', 'road'], kind: 'calamity', cond: hintCond(CAL, { calamityStage: { min: 2 } }),
      choices: [
        plain('Fight what speaks with them', { text: 'A blank-faced wraith drifts out of the fog.', effects: [fight('wraith', [doom(-1), { op: 'loot', table: 'loot_undead' }], [shaken(8)])] }),
        checked({
          text: 'Stop your ears and walk straight through', dc: 16, using: USING.will, label: 'will',
          win: { text: 'You come out on the other side shaking, but yourself.', effects: [] },
          fail: { text: 'You answer one of them. A little of your voice stays behind in the fog.', effects: [shaken(12), sick(6)] },
        }),
      ],
    },
    {
      id: 'plague_h_bronze_shard', title: 'A Shard of Green Bronze',
      text: 'A beachcomber offers you a curl of green bronze washed up from the mire. "Hums at night," he says. "Makes my dog howl." It is warm, and it is humming.',
      decks: ['tidelands', 'kind:wild'], kind: 'calamity', cond: hintCond(CAL),
      choices: [
        plain('Buy it and follow the hum', { text: 'The hum is a note — the remains of a bell’s voice. Someone at Coralreach, he says, found another piece.', effects: [start(CH)] }, { cost: [gold(-10)], show: canStart(CH) }),
        checked({
          text: 'Have it assayed', badge: 'Smithing', show: SHOW.smithing, dc: 14, using: USING.smithing, label: 'assay',
          win: { text: 'Temple bronze, a thousand years old, cast with salt and prayer. Something was imprisoned with this metal.', effects: [{ op: 'smithXp', amount: 20 }, doom(-1)] },
          fail: { text: 'Just old bronze, as far as you can tell.', effects: [] },
        }),
        plain('Throw it back into the sea', { text: 'The humming stops. Something under the water is displeased.', effects: [doom(1)] }),
      ],
    },
    {
      id: 'plague_h_stopped_bells', title: 'The Bells Stop',
      text: 'At noon every bell in the town falls silent mid-peal. The ropes hang still. The priest weeps; the bell-ringer cannot say why, because he can no longer speak.',
      decks: ['any'], kind: 'calamity', cond: hintCond(CAL, { calamityStage: { min: 3 } }), cooldown: 6,
      choices: [
        checked({
          text: 'Climb the tower and ring it by hand', dc: 18, using: [{ attr: 'might' }, { attr: 'willpower' }], label: 'ring',
          win: { text: 'One clang, then another. The town looks up. The silence retreats a little.', effects: [rep(8), fame(5), doom(-2)] },
          fail: { text: 'The bell will not move for you.', effects: [tired(15), shaken(6)] },
        }),
        plain('Lead the town in singing instead', { text: 'Ragged, defiant, beautiful.', effects: [rep(5), { op: 'res', id: 'sanity', amount: 6 }] }, { cost: [time(1)] }),
        plain('Leave before the silence reaches you', { text: 'You hurry out of town with a scarf over your mouth.', effects: [shaken(4)] }),
      ],
    },
    {
      id: 'plague_h_bog_cult', title: 'The Sewn Mouths',
      text: 'In a reed village, the villagers have sewn their own mouths shut and kneel facing the mire. Their headman offers you a needle and thread. "She is coming. Be quiet first and she will be kind."',
      decks: ['mangrove_mire', 'tidelands'], kind: 'calamity', cond: hintCond(CAL),
      choices: [
        checked({
          text: 'Break their trance', dc: 18, using: [{ attr: 'charisma' }, { school: 'mind' }, { school: 'light' }], label: 'persuade',
          win: { text: 'One by one they cut the threads, weeping. The headman tells you where the Drowned Bell lies.', effects: [rep(6), doom(-1), { op: 'if', cond: canStart(CH), then: [start(CH)] }] },
          fail: { text: 'They stare at you in reproachful silence until you leave.', effects: [shaken(6)] },
        }),
        plain('Take the needle', { text: 'A single stitch. The silence inside is very peaceful.', effects: [{ op: 'res', id: 'sanity', amount: 8 }, { op: 'res', id: 'corruption', amount: 6 }, doom(2)] }),
        plain('Back away slowly', { text: 'No one follows. No one says anything.', effects: [] }),
      ],
    },
  ]),
];
