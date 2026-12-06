/**
 * DRAGON WAR — Vharoskar the Ember Tyrant wakes beneath the Ashen Slopes and calls the young dragons of the world
 * to burn the kingdoms of the short-lived. Counter chain `chain_dragon`: the war council in Aldermere → the raid on
 * Saltmere → dragonbane at Hammerdeep → the cult of Cinderpass → the Tyrant's lair on the Ashen Slopes.
 */
import { content } from '../schemas';
import {
  SHOW, USING, VILLAIN, adv, villainChoice, canStart, checked, doom, fame, fight, gold, hintCond, hurt, plain, rep, shaken,
  start, stepCond, time, tired, victory,
} from './kit';

const CAL = 'dragon_war';
const CH = 'chain_dragon';
const step = (s: string) => stepCond(CAL, CH, s);
const DRAGON_TONGUE = { any: [{ school: { id: 'dragon', rank: 1 } }, { race: 'dragonkin' }, { flag: 'dragon_bonded' }] };

export default [
  content('calamity', [{
    id: CAL, name: 'The Dragon War',
    desc: 'Vharoskar the Ember Tyrant, oldest of the red wyrms, has woken beneath the Ashen Slopes. He remembers when the world belonged to dragons, and he has called his children home to take it back.',
    doomMax: 100, perSeason: 0.5,
    stages: [
      { at: 0, name: 'The Mountain Breathes', text: 'Ash falls on Hammerdeep from a clear sky. The deep-forges run cold for a day.', decks: ['calamity:dragon'] },
      { at: 25, name: 'Wings Over the Peaks', text: 'Young dragons are seen over the Ironpeaks. Herds vanish; caravans burn.', effects: [{ op: 'res', id: 'sanity', amount: -2 }], decks: ['calamity:dragon:wings'] },
      { at: 50, name: 'The Burning', text: 'Coastal towns burn. Cults of the scaled lords preach in every port.', effects: [{ op: 'res', id: 'sanity', amount: -4 }], decks: ['calamity:dragon:burning'] },
      { at: 75, name: 'The Red Sky', text: 'The Tyrant himself flies. Where his shadow falls, nothing grows for a year.', effects: [{ op: 'res', id: 'sanity', amount: -6 }, { op: 'res', id: 'health', amount: -5 }], decks: ['calamity:dragon:red_sky'] },
      { at: 90, name: 'The Last Kingdom', text: 'Only Aldermere still flies its banners. The Tyrant circles it, patient as a cat.', effects: [{ op: 'res', id: 'sanity', amount: -8 }], decks: ['calamity:dragon:last'] },
    ],
    counterChain: CH,
    villainPath: 'Kneel to the Ember Tyrant and become his rider and herald, or steal the heart-flame from his hoard and make the dragons yours (win path dark_lord).',
  }]),

  content('eventChain', [{
    id: CH, name: 'The Ember Tyrant',
    desc: 'Unite the kingdoms, save the coast, forge dragonbane, break the cult and face Vharoskar in his lair.',
    steps: [
      { id: 'burning_sky', desc: 'A burned courier reaches you with the Crown’s summons.', event: 'dragon_c_courier' },
      { id: 'council', desc: 'Win the war council in Aldermere.' },
      { id: 'saltmere', desc: 'Defend Saltmere from the dragon raid (Tidelands).' },
      { id: 'forge', desc: 'Get a dragonbane weapon made at Hammerdeep.' },
      { id: 'cult', desc: 'Break the dragon cult in Cinderpass.' },
      { id: 'lair', desc: 'Face Vharoskar on the Ashen Slopes.' },
    ],
    reward: [{ op: 'feat', id: 'calamity_stopped' }, fame(60), rep(20, 'ironpeaks'), rep(20, 'tidelands'), rep(15, 'faction:crown_of_aldermere')],
  }]),

  content('event', [
    // ------------------------------------------------------------------ chain steps
    {
      id: 'dragon_c_courier', title: 'The Crown’s Summons',
      text: 'A royal courier staggers into the yard, cloak smoking, and presses a sealed letter into your hands. The Crown is calling a war council against the dragons, and someone has put your name on the list.',
      decks: ['chain:dragon'], kind: 'chain', rarity: 'rare',
      choices: [
        plain('Ride for Aldermere at once', { text: 'You leave before the courier’s horse has stopped steaming.', effects: [tired(10), ...adv(CH, 'council', 0)] }),
        plain('Tend the courier first', { text: 'He lives. He tells you what he saw at Cinderpass: men in scale masks, worshipping the fire.', effects: [{ op: 'meter', id: 'morality', amount: 3 }, time(1), ...adv(CH, 'council', -1)] }),
        checked({
          text: 'Read the seal: who really sent this?', dc: 12, using: USING.wits, label: 'insight',
          win: { text: 'The Chancellor’s seal, not the King’s. The court is divided, and you will walk in knowing it.', effects: [{ op: 'meter', id: 'influence', amount: 5 }, ...adv(CH, 'council', 0)] },
          fail: { text: 'Just a seal. You go anyway.', effects: adv(CH, 'council', 0) },
        }),
      ],
    },
    {
      id: 'dragon_c_council', title: 'The War Council',
      text: 'Lords, guildmasters, the Holy Order and three dwarf ambassadors shout over each other in the Hall of Banners. Half want to pay the dragon tribute. The other half want someone else to fight.',
      decks: ['aldermere'], kind: 'chain', cooldown: 2, cond: step('council'),
      choices: [
        checked({
          text: 'Rise and unite them with a speech', badge: 'Diplomacy', dc: 18, using: [...USING.diplomacy, { meter: 'fame', per: 0.02 }], label: 'persuade',
          win: { text: 'Silence, then a single lord pounding the table, then all of them. The realm will fight, and it will fight together.', effects: [{ op: 'meter', id: 'influence', amount: 10 }, rep(10, 'faction:crown_of_aldermere'), ...adv(CH, 'saltmere', -4)] },
          fail: { text: 'You are heckled into your seat. The council drags on for weeks.', effects: [{ op: 'meter', id: 'prestige', amount: -8 }, time(2)] },
        }),
        plain('Spend influence to buy the swing votes', { text: 'Favors called in, debts forgiven. The vote passes.', effects: adv(CH, 'saltmere', -2) }, { badge: 'Influence', show: { meter: { id: 'influence', min: 1 } }, enable: { meter: { id: 'influence', min: 30 } }, hint: 'Needs 30 Influence', cost: [{ op: 'meter', id: 'influence', amount: -30 }] }),
        checked({
          text: 'Lay a scale torn from a young dragon on the table', badge: 'Martial', show: { any: [SHOW.martial, { feat: 'named_slayer' }] }, dc: 16, using: [...USING.martial, { meter: 'fame', per: 0.02 }], label: 'intimidate',
          win: { text: '"It can be done," you say, and the scale proves it. Even the tribute-lords go quiet.', effects: [fame(5), ...adv(CH, 'saltmere')] },
          fail: { text: 'They think it is a trick. One lord calls it a lizard’s.', effects: [{ op: 'meter', id: 'prestige', amount: -5 }] },
        }),
        checked({
          text: 'Present a dragon-fire ward you designed', badge: 'Magic', show: SHOW.magic, dc: 16, using: [{ school: 'warding' }, { school: 'ice' }, { school: 'water' }, ...USING.magic], label: 'arcana',
          win: { text: 'You set your sleeve on fire and let it burn harmlessly. The guildmasters open their purses.', effects: [{ op: 'schoolXp', school: '*', amount: 25 }, ...adv(CH, 'saltmere')] },
          fail: { text: 'The ward fails. You lose a sleeve and some eyebrows.', effects: [hurt(5), { op: 'meter', id: 'prestige', amount: -5 }] },
        }),
        plain('Leave them to it and go see the coast yourself', { text: 'You will not wait for lords. Saltmere is already under the shadow.', effects: [{ op: 'meter', id: 'prestige', amount: -5 }, ...adv(CH, 'saltmere', 0)] }),
      ],
    },
    {
      id: 'dragon_c_saltmere', title: 'Fire on the Water',
      text: 'A young dragon comes in low over the harbour at dusk. The fishing fleet burns at anchor, and the warehouses of the Tide Consortium are next.',
      decks: ['saltmere', 'coralreach'], kind: 'chain', cooldown: 2, cond: step('saltmere'),
      choices: [
        plain('Meet it on the harbour wall', { text: 'It lands on the breakwater and turns its burning eyes to you.', effects: [fight('young_dragon', [{ op: 'feat', id: 'city_saved' }, fame(15), rep(15), ...adv(CH, 'forge', -5)], [hurt(20), doom(3)])] }, { badge: 'Duel' }),
        checked({
          text: 'Drown its fire in a wave from the bay', badge: 'Water', show: { any: [{ school: { id: 'water', rank: 3 } }, { school: { id: 'ice', rank: 3 } }] }, cost: [{ op: 'res', id: 'mana', amount: -25 }], dc: 18, using: [{ school: 'water' }, { school: 'ice' }, ...USING.magic], label: 'arcana',
          win: { text: 'The bay rises and slams the dragon out of the sky. It flees, hissing steam.', effects: [{ op: 'feat', id: 'city_saved' }, { op: 'schoolXp', school: '*', amount: 40 }, rep(15), ...adv(CH, 'forge', -5)] },
          fail: { text: 'The wave falls short and floods the lower town instead.', effects: [rep(-8), doom(2)] },
        }),
        checked({
          text: 'Hurl fire-quench bombs from the warehouse roofs', badge: 'Alchemy', show: SHOW.alchemy, cost: [{ op: 'potion', id: 'sleeping_draught', qty: -1 }], dc: 16, using: USING.alchemy, label: 'alchemy',
          win: { text: 'A cloud of sleeping-smoke engulfs it mid-dive. It crashes into the shallows and the harbour guard finishes it.', effects: [{ op: 'feat', id: 'city_saved' }, { op: 'alchemyXp', amount: 40 }, rep(15), ...adv(CH, 'forge', -5)] },
          fail: { text: 'The wind takes your smoke the wrong way. Half the harbour guard falls asleep.', effects: [doom(2), rep(-5)] },
        }),
        checked({
          text: 'Call your coral drake to draw it out over the sea', badge: 'Beasts', show: { any: [{ beast: { id: 'coral_drake' } }, { beast: { element: 'water' } }] }, dc: 16, using: USING.beasts, label: 'command',
          win: { text: 'Your beast leads the dragon in circles until it tires and flees. Saltmere cheers from the rooftops.', effects: [{ op: 'feat', id: 'city_saved' }, { op: 'beastBond', amount: 15, beast: '*' }, rep(15), ...adv(CH, 'forge', -5)] },
          fail: { text: 'Your beast comes back scorched and shaking.', effects: [{ op: 'beastBond', amount: -10, beast: '*' }] },
        }),
        plain('Get the people into the cellars and let the docks burn', { text: 'No one dies. The Consortium will never forgive the losses.', effects: [rep(5), rep(-15, 'faction:tide_consortium'), ...adv(CH, 'forge', 0)] }),
      ],
    },
    {
      id: 'dragon_c_forge', title: 'Dragonbane',
      text: 'In the deep forges of Hammerdeep, the old dwarf masters remember a recipe for dragonbane steel: iron quenched in salamander blood, folded under a forge-hymn to Ferrum. They will not make it for just anyone.',
      decks: ['hammerdeep', 'ironpeaks'], kind: 'chain', cooldown: 2, cond: step('forge'),
      choices: [
        checked({
          text: 'Forge the dragonbane yourself, under their eyes', badge: 'Smithing', show: { smithRank: { min: 2 } }, cost: [{ op: 'material', id: 'iron', qty: -3 }, time(2)], dc: 18, using: USING.smithing, label: 'forge',
          win: { text: 'Seven days at the anvil. The masters bang their hammers on the stone when you quench it. The blade drinks heat.', effects: [{ op: 'smithXp', amount: 80 }, { op: 'flag', id: 'dragonbane', value: true }, ...adv(CH, 'cult', -4)] },
          fail: { text: 'It cracks in the quench. The masters say nothing, which is worse.', effects: [tired(25)] },
        }),
        plain('Pay the guild of masters', { text: 'Three hundred gold and a season’s wait. Worth every coin.', effects: [{ op: 'flag', id: 'dragonbane', value: true }, ...adv(CH, 'cult', -2)] }, { cost: [gold(-300), time(4)] }),
        checked({
          text: 'Hunt an ash salamander for its blood', badge: 'Hunt', dc: 14, using: [...USING.martial, { tamer: true }], label: 'hunt',
          win: { text: 'You come back with a flask of burning blood. The masters agree to forge for a hunter who brings their own quench.', effects: [{ op: 'flag', id: 'dragonbane', value: true }, ...adv(CH, 'cult')] },
          fail: { text: 'The salamander fights back.', effects: [fight('ash_salamander', [{ op: 'flag', id: 'dragonbane', value: true }, ...adv(CH, 'cult')], [hurt(10)])] },
        }),
        checked({
          text: 'Brew a dragonfire salve instead of a blade', badge: 'Alchemy', show: { alchemyRank: { min: 2 } }, dc: 16, using: USING.alchemy, label: 'alchemy',
          win: { text: 'A salve that makes skin shrug off flame. The dwarves sniff at it, then ask for the recipe.', effects: [{ op: 'alchemyXp', amount: 60 }, { op: 'flag', id: 'dragonbane', value: true }, ...adv(CH, 'cult')] },
          fail: { text: 'The salve is flammable. You find out the hard way.', effects: [hurt(12)] },
        }),
        checked({
          text: 'Petition the Deep Holds as a friend of the dwarves', badge: 'Diplomacy', dc: 18, using: [...USING.diplomacy, { meter: 'reputation', key: 'faction:deep_holds', per: 0.2 }], label: 'persuade',
          win: { text: 'The Thane gifts you a dragonbane spear from the vault. "Bring it back red."', effects: [rep(5, 'faction:deep_holds'), { op: 'flag', id: 'dragonbane', value: true }, ...adv(CH, 'cult')] },
          fail: { text: '"Dwarves remember who helped them. We do not remember you."', effects: [time(1)] },
        }),
      ],
    },
    {
      id: 'dragon_c_cult', title: 'The Scaled Temple',
      text: 'In the mountain town of Cinderpass the dragon cult meets openly in a temple of black glass. They know the way to the Tyrant’s lair, and they spy on everyone who tries to find it.',
      decks: ['cinderpass'], kind: 'chain', cooldown: 2, cond: step('cult'),
      choices: [
        plain('Storm the temple', { text: 'The high priest meets you at the altar in scale armour.', effects: [fight('dragon_cultist', [fame(8), { op: 'loot', table: 'loot_t3' }, ...adv(CH, 'lair', -4)], [hurt(10), doom(2)])] }),
        checked({
          text: 'Infiltrate the next service in a scale mask', badge: 'Stealth', dc: 18, using: [...USING.stealth, { school: 'illusion' }], label: 'stealth',
          win: { text: 'You kneel with the faithful and walk out with the secret path to the lair, sketched on your arm.', effects: adv(CH, 'lair') },
          fail: { text: 'Your mask slips during the hymn.', effects: [fight('dragon_cultist', adv(CH, 'lair', 0), [hurt(10)])] },
        }),
        checked({
          text: 'Speak to the faithful in the dragon tongue', badge: 'Dragon', show: DRAGON_TONGUE, dc: 16, using: [{ school: 'dragon' }, { attr: 'charisma' }], label: 'persuade',
          win: { text: 'They fall on their faces. "The Tyrant’s own blood!" They will show you anything.', effects: adv(CH, 'lair', -4) },
          fail: { text: 'Your accent gives you away. The priest laughs.', effects: [{ op: 'meter', id: 'prestige', amount: -3 }] },
        }),
        checked({
          text: 'Turn the townsfolk against the cult', badge: 'Diplomacy', dc: 16, using: USING.diplomacy, label: 'persuade', cost: [gold(-40)],
          win: { text: 'Bread, ale, and the truth about what the cult does with its "chosen". The town rises and the priest flees toward the slopes, leading you straight to the lair.', effects: [rep(10), ...adv(CH, 'lair')] },
          fail: { text: 'The townsfolk are more afraid of the cult than of you.', effects: [rep(-3)] },
        }),
        checked({
          text: 'Dose the temple’s sacred incense with a dreamless draught', badge: 'Alchemy', show: SHOW.alchemy, cost: [{ op: 'ingredient', id: '*', qty: -2 }], dc: 16, using: USING.alchemy, label: 'alchemy',
          win: { text: 'The faithful nod off mid-hymn. The high priest’s map of the slopes is still on the altar when you leave.', effects: [{ op: 'alchemyXp', amount: 25 }, ...adv(CH, 'lair')] },
          fail: { text: 'The smoke goes the wrong way. You wake in an alley with a cultist’s boot in your ribs.', effects: [hurt(8), { op: 'res', id: 'toxicity', amount: 8 }] },
        }),
        plain('Join them, for now', { text: 'You take the mark of the scale. It burns for days, and the cultists trust you completely.', effects: [{ op: 'res', id: 'corruption', amount: 10 }, { op: 'meter', id: 'morality', amount: -8 }, { op: 'flag', id: 'dragon_cult_marked', value: true }, ...adv(CH, 'lair', 0)] }),
      ],
    },
    {
      id: 'dragon_c_lair', title: 'The Ember Tyrant',
      text: 'The lair is a caldera full of gold and fire. Vharoskar uncoils from his hoard, vast as a cathedral, and his voice shakes ash from the walls. "Little thing. You are the bravest of them. You will burn last."',
      decks: ['ashen_slopes'], kind: 'chain', rarity: 'uncommon', cooldown: 2, cond: step('lair'),
      choices: [
        checked({
          text: 'Drive dragonbane into the soft scales under his throat', badge: 'Dragonbane', show: { flag: 'dragonbane' }, dc: 20, using: [...USING.martial, { smithing: true }, { alchemy: true }, { tamer: true }, { attr: 'agility' }], label: 'strike',
          win: { text: 'The bane bites. Vharoskar’s roar becomes a gurgle, then a long, long silence. The fires of the caldera go out one by one.', effects: [fame(30), ...victory(CH)] },
          partial: { text: 'You wound him deeply. He flees into the deep vents to heal; he will be weaker when you return.', effects: [hurt(20), doom(-8)] },
          fail: { text: 'His tail catches you mid-leap.', effects: [hurt(30), doom(3)] },
        }),
        plain('Fight the Tyrant’s brood-guard first', { text: 'A young dragon drops from the caldera wall to defend its sire.', effects: [fight('young_dragon', [{ op: 'flag', id: 'dragonbane', value: true }, doom(-4), fame(10)], [hurt(20), doom(2)])] }, { badge: 'Martial', show: { notFlag: 'dragonbane' } }),
        checked({
          text: 'Freeze the caldera and the dragon in it', badge: 'Ice', show: { any: [{ school: { id: 'ice', rank: 4 } }, { school: { id: 'water', rank: 5 } }] }, cost: [{ op: 'res', id: 'mana', amount: -40 }], dc: 22, using: [{ school: 'ice' }, { school: 'water' }], label: 'arcana',
          win: { text: 'Frost races across gold and scale. The Tyrant’s fire fails in his chest, and his heart stops beating under a mountain of ice.', effects: [{ op: 'schoolXp', school: '*', amount: 100 }, ...victory(CH)] },
          fail: { text: 'The ice melts as fast as you make it. You are scalded by the steam.', effects: [hurt(25)] },
        }),
        checked({
          text: 'Speak to him as kin, and offer the dragons a peace', badge: 'Dragon', show: DRAGON_TONGUE, dc: 22, using: [{ school: 'dragon' }, ...USING.diplomacy], label: 'persuade',
          win: { text: 'He listens for a day and a night. In the end he takes the Ashen Slopes as his kingdom forever, and swears the old oath never to leave them.', effects: [rep(20, 'faction:crown_of_aldermere'), { op: 'flag', id: 'dragon_peace', value: true }, ...victory(CH)] },
          fail: { text: '"You speak like a dragon. You think like a mouse." He breathes.', effects: [hurt(30), doom(2)] },
        }),
        checked({
          text: 'Have your fiercest beast distract him while you climb his flank', badge: 'Beasts', show: { beast: { rarity: 'rare' } }, dc: 20, using: [...USING.beasts, { attr: 'agility' }], label: 'command',
          win: { text: 'Your beast dances in front of his jaws long enough. You reach the old scar behind his skull and drive your blade home.', effects: [{ op: 'beastBond', amount: 20, beast: '*' }, ...victory(CH)] },
          fail: { text: 'He ignores your beast entirely and flicks you off his shoulder.', effects: [hurt(20)] },
        }),
        villainChoice({
          text: 'Kneel, and offer to be his rider and his voice', label: 'persuade', champion: 'young_dragon',
          show: { any: [VILLAIN, { all: [{ flag: 'dragon_cult_marked' }, { meter: { id: 'morality', max: -30 } }] }] },
          using: [{ attr: 'charisma' }, { attr: 'willpower' }, { school: 'dragon' }],
          win: 'He laughs, and the laugh becomes fire, and the fire becomes a saddle of bone across his shoulders. The world will burn at your command.',
          darkLord: 'Astride the Ember Tyrant, you rule the burned world as the Dragon Lord.',
          partial: 'He lets you ride for one terrible night, then shakes you off like ash. You wake years older on the scree.',
          fail: '"A rider? I have eaten riders." He tosses you to his brood.',
        }),
      ],
    },

    // ------------------------------------------------------------------ hints & escalation
    {
      id: 'dragon_h_ash_rain', title: 'Ash From a Clear Sky',
      text: 'Fine grey ash drifts down out of a cloudless sky. Old miners make the sign of Ferrum. "The mountain is breathing," they say. "Something under it is waking."',
      decks: ['any'], kind: 'calamity', cond: hintCond(CAL), cooldown: 12,
      choices: [
        plain('Ask who is organizing against it', { text: 'A royal courier arrived this morning, they say, looking for someone brave or foolish.', effects: [start(CH)] }, { show: canStart(CH) }),
        plain('Buy up fire-buckets and sand to sell later', { text: 'Soon everyone will want them.', effects: [gold(25), { op: 'meter', id: 'morality', amount: -2 }] }, { cost: [gold(-15)] }),
        plain('Shrug and carry on', { text: 'It is only ash.', effects: [] }),
      ],
    },
    {
      id: 'dragon_h_burned_caravan', title: 'The Burned Caravan',
      text: 'Six wagons, burned to their axles. The horses are gone, eaten whole. A merchant crouches in the ditch, clutching a strongbox and sobbing.',
      decks: ['road', 'ironpeaks', 'kind:wild'], kind: 'calamity', cond: hintCond(CAL, { calamityStage: { min: 1 } }),
      choices: [
        plain('Escort him to the next town', { text: 'He pays you from the strongbox with shaking hands.', effects: [gold(30), rep(4)] }, { cost: [time(1)] }),
        plain('Search the wreckage', { text: 'Melted coins and one unburned crate.', effects: [{ op: 'loot', table: 'loot_t2' }] }),
        plain('Take the strongbox', { text: 'He is too frightened to stop you.', effects: [gold(80), { op: 'meter', id: 'morality', amount: -12 }, { op: 'meter', id: 'infamy', amount: 5 }] }),
      ],
    },
    {
      id: 'dragon_h_wyvern', title: 'Shadow on the Pass',
      text: 'A wyvern, driven down from the peaks by its greater cousins, has made its nest above a mountain pass. No one has crossed for a week.',
      decks: ['ironpeaks', 'northmarch', 'kind:wild'], kind: 'calamity', cond: hintCond(CAL),
      choices: [
        plain('Clear the pass', { text: 'It shrieks and dives.', effects: [fight('wyvern', [fame(8), rep(6), doom(-1)], [hurt(10)])] }),
        checked({
          text: 'Climb past the nest at night', dc: 16, using: [{ attr: 'agility' }, { itemTag: 'climbing_gear', bonus: 4 }], label: 'climb',
          win: { text: 'You pass beneath its sleeping bulk without a sound.', effects: [] },
          fail: { text: 'A rock clatters. It wakes.', effects: [hurt(10)] },
        }),
        plain('Wait for it to move on', { text: 'It takes two weeks.', effects: [time(2)] }),
      ],
    },
    {
      id: 'dragon_h_tribute', title: 'The Tribute Wagon',
      text: 'A town has gathered its gold, its cattle and three of its young men into a wagon bound for the Ashen Slopes. "If we pay, he will spare us," the reeve says. He does not believe it either.',
      decks: ['kind:town', 'ironpeaks', 'tidelands'], kind: 'calamity', cond: hintCond(CAL, { calamityStage: { min: 1 } }),
      choices: [
        checked({
          text: 'Convince them to hide instead of pay', dc: 16, using: USING.diplomacy, label: 'persuade',
          win: { text: 'They hide in the mines. The dragon that comes finds an empty town and flies on.', effects: [rep(10), { op: 'meter', id: 'morality', amount: 4 }] },
          fail: { text: 'They send the wagon anyway, and give you the dirty looks they wish they could give the dragon.', effects: [doom(1)] },
        }),
        plain('Free the three young men and send the gold alone', { text: 'The reeve curses you, but the mothers kiss your hands.', effects: [rep(5), { op: 'meter', id: 'honor', amount: 3 }] }),
        plain('Hijack the tribute yourself', { text: 'A wagon of gold and no one brave enough to chase you.', effects: [gold(120), { op: 'meter', id: 'morality', amount: -15 }, { op: 'meter', id: 'infamy', amount: 12 }, rep(-20), doom(2)] }),
      ],
    },
    {
      id: 'dragon_h_cult_preacher', title: 'The Scaled Gospel',
      text: 'A preacher with scales painted on his cheeks tells a crowd that the dragons are the true lords of the world, and that the faithful will be spared the fire.',
      decks: ['kind:city', 'tidelands'], kind: 'calamity', cond: hintCond(CAL),
      choices: [
        plain('Drag him off his crate', { text: 'His bodyguards object.', effects: [fight('dragon_cultist', [rep(5)], [hurt(8)])] }),
        checked({
          text: 'Follow him back to his masters', dc: 16, using: USING.stealth, label: 'stealth',
          win: { text: 'He leads you to a meeting where men talk of Cinderpass, and of a war council in Aldermere they mean to sabotage.', effects: [{ op: 'if', cond: canStart(CH), then: [start(CH)] }, doom(-1)] },
          fail: { text: 'You lose him in the market.', effects: [] },
        }),
        plain('Listen; maybe he is right', { text: 'The fire is coming whatever anyone does. Better to be on the winning side.', effects: [{ op: 'res', id: 'corruption', amount: 4 }, { op: 'meter', id: 'morality', amount: -3 }] }),
      ],
    },
    {
      id: 'dragon_h_egg_smugglers', title: 'Smoking Crates',
      text: 'Dockhands are unloading crates that smoke in the rain. You glimpse red, warm shells packed in straw. Dragon eggs, smuggled out of the war zone for rich collectors.',
      decks: ['saltmere', 'coralreach', 'kind:city'], kind: 'calamity', cond: hintCond(CAL),
      choices: [
        plain('Report them to the harbour watch', { text: 'The eggs are seized and sunk in the bay. The dragons will never know, and neither will the collectors.', effects: [rep(5), doom(-1)] }),
        plain('Buy an egg', { text: 'Two hundred gold for a warm, ticking stone. If its parents ever learn of this...', effects: [{ op: 'egg', id: '*' }, doom(2)] }, { cost: [gold(-200)] }),
        plain('Return the eggs to the mountains yourself', { text: 'A long, hot journey. Somewhere above you, wings stop circling.', effects: [doom(-3), { op: 'meter', id: 'piety', key: 'verdana', amount: 6 }] }, { cost: [time(4), tired(20)] }),
      ],
    },
    {
      id: 'dragon_h_burning_town', title: 'The Town Is Burning',
      text: 'Smoke on the horizon, and then the screams. A young dragon is circling a burning town, picking off anyone who runs.',
      decks: ['any'], kind: 'calamity', cond: hintCond(CAL, { calamityStage: { min: 2 } }), cooldown: 6,
      choices: [
        plain('Draw it off', { text: 'You stand in the square and shout until it notices you.', effects: [fight('young_dragon', [fame(15), rep(15), doom(-3)], [hurt(15)], true)] }),
        checked({
          text: 'Organize the bucket lines and the escape', dc: 16, using: [{ attr: 'charisma' }, { attr: 'intellect' }], label: 'command',
          win: { text: 'You get most of them out. The town is ash; its people are not.', effects: [rep(10), { op: 'meter', id: 'morality', amount: 4 }] },
          fail: { text: 'Chaos. You save who you can.', effects: [hurt(8), shaken(10)] },
        }),
        plain('Keep away from the smoke', { text: 'You watch from the hills until the fires burn out.', effects: [shaken(6), { op: 'meter', id: 'honor', amount: -3 }] }),
      ],
    },
    {
      id: 'dragon_h_dwarf_refugees', title: 'Refugees From the Deep',
      text: 'Dwarves in soot-black mail march down from the peaks with their forges on their backs. "Our halls are too close to the slopes," says their captain. "We need somewhere to keep the fires lit."',
      decks: ['heartlands', 'ironpeaks', 'kind:town'], kind: 'calamity', cond: hintCond(CAL, { calamityStage: { min: 1 } }),
      choices: [
        plain('Lend them your forge or your gold', { text: 'They work through the night and leave you a gift.', effects: [rep(10, 'faction:deep_holds'), { op: 'material', id: 'iron', qty: 3 }] }, { cost: [gold(-40)] }),
        checked({
          text: 'Work beside them at the anvil', badge: 'Smithing', show: SHOW.smithing, dc: 14, using: USING.smithing, label: 'forge',
          win: { text: 'They teach you a dwarven fold and drink to your health.', effects: [{ op: 'smithXp', amount: 40 }, rep(8, 'faction:deep_holds')] },
          fail: { text: 'They are polite about your technique, which is worse than criticism.', effects: [tired(10)] },
        }),
        plain('Point them down the road', { text: '"Humans," the captain spits.', effects: [rep(-5, 'faction:deep_holds')] }),
      ],
    },
    {
      id: 'dragon_h_red_sky', title: 'The Red Sky',
      text: 'The whole sky goes red at noon. Something vast passes high overhead, and for a long moment the sun is gone. Then the heat arrives.',
      decks: ['any'], kind: 'calamity', cond: hintCond(CAL, { calamityStage: { min: 3 } }), cooldown: 6,
      choices: [
        checked({
          text: 'Stand your ground and watch where he goes', dc: 18, using: [{ attr: 'willpower' }, { martial: true }], label: 'courage',
          win: { text: 'You see the Tyrant bank toward the Ashen Slopes, and you see an old scar on his flank.', effects: [doom(-2), { op: 'meter', id: 'honor', amount: 3 }] },
          fail: { text: 'The dragonfear drives you to your knees.', effects: [shaken(15)] },
        }),
        plain('Dive into the nearest river', { text: 'Wet and alive. Not everyone thought of it.', effects: [shaken(5)] }),
      ],
    },
    {
      id: 'dragon_h_dragonkin', title: 'Blood of the Wyrm',
      text: 'A dragonkin smith is being hounded by a mob that blames her people for the war. Her shop windows are already broken.',
      decks: ['kind:city', 'kind:town'], kind: 'calamity', cond: hintCond(CAL),
      choices: [
        checked({
          text: 'Face down the mob', dc: 16, using: [{ attr: 'charisma' }, { attr: 'might' }, { meter: 'fame', per: 0.02 }], label: 'intimidate',
          win: { text: 'They disperse, muttering. She offers you a whetstone that never wears down.', effects: [{ op: 'meter', id: 'honor', amount: 4 }, { op: 'meter', id: 'morality', amount: 4 }] },
          fail: { text: 'Someone throws a stone, and then everyone does.', effects: [hurt(8), rep(-3)] },
        }),
        plain('Ask her what her grandmother said about the Tyrant', { text: '"He has a scar under his throat where the first dragonbane went in, a thousand years ago."', effects: [start(CH)] }, { show: canStart(CH) }),
        plain('Join the mob', { text: 'It feels good to blame someone. That feeling is a lie.', effects: [{ op: 'meter', id: 'morality', amount: -8 }, rep(2)] }),
      ],
    },
  ]),
];
