import { content } from '../../schemas';
import { hiddenDeed } from '../../standing/witness';
import { rep, court, fame, honor, morality, prestige, infamy, piety, gold, pay, hp, sta, san, tox, time, flag, item, ing, potion, loot, rel, meet, encounter, bond, egg, fight, schoolXp, martialXp, styleXp, alchemyXp, smithXp, CHA, AGI, LUCK, BEASTLY, FIGHT, CLIMB, HERBAL, WILDCRAFT } from './fx';
import { anyLegendReached } from '../../legends/kit';

const guildRep = (key: string, amount: number) => ({ op: 'meter' as const, id: 'reputation', key, amount });

/** Thornvale (town, T1): border herbalists, wardens, the Alchemists' Circle. Deck = "thornvale". */
export default content('event', [
  // ------------------------------------------------------------ class events
  {
    id: 'sy_tho_hedge_witch', title: 'The Hedge Witch\'s Price', kind: 'class', decks: ['thornvale'], cond: { class: 'wizard' }, npc: { id: 'sy_marta' },
    text: 'Old Marta squints at your hands. "Academy magic. All theory, no dirt." She offers to teach you the green craft: in exchange for a favour, to be named later.',
    choices: [
      { text: 'Accept the lesson and the favour', outcomes: [
        { text: 'You learn more about roots in an afternoon than in a year of books. The favour hangs over you like weather.', effects: [{ op: 'learnSchool', school: 'nature' }, schoolXp(20, 'nature', 'mentor'), meet('sy_marta'), flag('sy_marta_favor_owed')] }] },
      { text: 'Pay her in coin instead', cost: [gold(-30)], outcomes: [
        { text: '"Coin. How dull." She teaches you anyway, grumbling.', effects: [schoolXp(25, '*', 'mentor'), meet('sy_marta'), rel('$npc', 2)] }] },
      { text: 'Trade spells, school for school', badge: 'Wizard', show: { anySchool: { rank: 3 } }, check: { dc: 14, using: [{ school: '*' }, { attr: 'intellect' }], label: 'teach' }, outcomes: {
        success: [{ text: 'She learns a trick of yours and cackles. You learn three of hers.', effects: [schoolXp(30, 'nature', 'mentor'), rel('$npc', 10), meet('sy_marta')] }],
        fail: [{ text: 'Your demonstration sets her thatch smoking.', effects: [pay(10), rel('$npc', -5)] }] } },
      { text: 'Decline politely', outcomes: [{ text: '"Your loss, dearie."', effects: [] }] },
    ],
  },
  {
    id: 'sy_tho_rival_herbalist', title: 'A Rival at the Herb Market', kind: 'class', decks: ['thornvale'], cond: { class: 'alchemist' },
    text: 'A new herbalist has set up beside your usual supplier, selling remedies at half your price. Half of them are chalk. The other half are worse.',
    choices: [
      { text: 'Publicly test her remedies', check: { dc: 15, using: [{ alchemy: true }, { attr: 'intellect' }], label: 'assay' }, outcomes: {
        success: [{ text: 'Chalk, sugar and a pinch of bloodmoss. She is run out of town.', effects: [rep(5), alchemyXp(20, 'experiment'), honor(2)] }],
        fail: [{ text: 'Your test is inconclusive. People think you\'re just jealous.', effects: [rep(-3)] }] } },
      { text: 'Undercut her with honest work', cost: [time(1)], outcomes: [
        { text: 'A season of cheap, real cures. Little profit; a lot of goodwill.', effects: [alchemyXp(25, 'brew'), rep(6), gold(5)] }] },
      { text: 'Slip something into her stock', outcomes: [
        { text: 'Her next batch makes half the town sick. She is blamed. You are not, yet.', effects: [gold(20), ...hiddenDeed(-12, 0.3, { reputation: -10, infamy: 6 })] }] },
      { text: 'Offer to partner with her', check: { dc: 13, using: CHA, label: 'persuade' }, outcomes: {
        success: [{ text: 'She has a knack for sales and none for chemistry. Together, a fine business.', effects: [gold(25), honor(-1)] }],
        fail: [{ text: 'She steals your best recipe and leaves for Millbrook.', effects: [rep(-1)] }] } },
    ],
  },
  {
    id: 'sy_tho_bandit_toll', title: 'Toll on the Farm Road', kind: 'class', decks: ['thornvale'], cond: { class: 'swordsman' },
    text: 'Bandits have set up a "toll" on the farm road, and the farmers pay it in seed grain. A boy runs up to you: "You have a sword. Do swords help?"',
    choices: [
      { text: 'Walk up and challenge their captain', outcomes: [{ text: 'The captain laughs, then draws.', effects: [fight('bandit_captain', [martialXp(35, 'combat'), rep(8), fame(2), loot('loot_bandit')], [hp(-10), rep(-2)])] }] },
      { text: 'Train the farmers to defend themselves', cost: [time(2)], check: { dc: 15, using: [{ martial: true }, { attr: 'charisma' }], label: 'train' }, outcomes: {
        success: [{ text: 'Pitchforks in a line. The bandits find easier pickings elsewhere.', effects: [martialXp(25, 'drill'), rep(10), honor(3)] }],
        fail: [{ text: 'The farmers scatter at the first shout. You fight alone.', effects: [fight('bandit', [rep(4)], [hp(-12)])] }] } },
      { text: 'Pick them off from the treeline', badge: 'Hawk Eye', show: { style: { id: 'hawk_eye' } }, outcomes: [
        { text: 'Three arrows, three bandits fleeing with holes in their hats.', effects: [styleXp('hawk_eye', 30, 'combat'), rep(6)] }] },
      { text: '"Not my farm."', outcomes: [{ text: 'The boy watches you leave.', effects: [honor(-2), morality(-2)] }] },
    ],
  },
  {
    id: 'sy_tho_ploughshares', title: 'Before the Planting', kind: 'class', decks: ['thornvale'], cond: { class: 'blacksmith' }, npc: { id: 'sy_dunstan' },
    text: 'Dunstan Rook\'s forge is buried in broken ploughshares two weeks before planting. The dwarf grunts at you. "You. Hammer. Help, or get out of my light."',
    choices: [
      { text: 'Work alongside him for a season', cost: [time(2), sta(-12)], outcomes: [
        { text: 'Sparks, sweat, and two hundred ploughshares. Dunstan shares his beer, which is a dwarven sacrament.', effects: [smithXp(40, 'repair'), rel('$npc', 12), meet('sy_dunstan'), rep(6), gold(15)] }] },
      { text: 'Show him a faster way to fold the edge', show: { smithRank: { min: 2 } }, check: { dc: 15, using: [{ smithing: true }], label: 'forge' }, outcomes: {
        success: [{ text: 'He grumbles, tries it, and grumbles more quietly.', effects: [smithXp(30, 'mentor'), rel('$npc', 8), meet('sy_dunstan')] }],
        fail: [{ text: 'Your edge cracks. He does not let you forget it.', effects: [rel('$npc', -6)] }] } },
      { text: 'Buy his spare iron and go', cost: [gold(-20)], outcomes: [{ text: 'Good border iron.', effects: [{ op: 'material', id: 'iron', qty: 3 }, meet('sy_dunstan')] }] },
    ],
  },
  {
    id: 'sy_tho_spooked_goats', title: 'Something in the Pasture', kind: 'class', decks: ['thornvale'], cond: { class: 'beast_tamer' },
    text: 'Herders\' goats refuse to graze the east pasture. Something has been there at night: claw marks too fine for a wolf, and the smell of sparks.',
    choices: [
      { text: 'Track it with your beasts', check: { dc: 14, using: [{ beastAbility: 'scout' }, { tamer: true }], label: 'track' }, outcomes: {
        success: [{ text: 'An ash hound, half-starved, strayed from the mountains. It lets you approach.', effects: [encounter('ash_hound'), rep(4)] }],
        fail: [{ text: 'You lose the trail in the hedge. A goat goes missing that night.', effects: [rep(-2)] }] } },
      { text: 'Sit up with the herd all night', cost: [time(1), sta(-8)], outcomes: [
        { text: 'At midnight a smouldering hound slinks in. It is more frightened than the goats.', effects: [encounter('ash_hound'), rep(3), bond(5)] }] },
      { text: 'Tell the herders to call the wardens', outcomes: [{ text: 'The wardens shoot whatever it was. The herders are grateful. You are not sure you are.', effects: [rep(2), morality(-1)] }] },
    ],
  },
  // ------------------------------------------------------------ town life
  {
    id: 'sy_tho_herb_market', title: 'Herb Market Day', kind: 'merchant', decks: ['thornvale'], npc: { id: 'sy_brannoc' },
    text: 'Baskets of silverleaf, bundled bloodmoss, jars of amber sap from the Deepwood. Brannoc Hale of the Alchemists\' Circle presides over it all with a ledger.',
    choices: [
      { text: 'Buy silverleaf and sap (20 gold)', cost: [gold(-20)], outcomes: [{ text: 'Fresh, fragrant and fairly priced.', effects: [ing('silverleaf', 3), ing('sy_heartwood_sap', 1), meet('sy_brannoc')] }] },
      { text: 'Sell him your surplus', check: { dc: 13, using: [{ attr: 'charisma' }, { alchemy: true }], label: 'haggle' }, outcomes: {
        success: [{ text: 'He pays fair, and asks where you found such good stock.', effects: [gold(25), rel('$npc', 4), meet('sy_brannoc')] }],
        fail: [{ text: 'He pays a pittance and smiles while doing it.', effects: [gold(8)] }] } },
      { text: 'Spot the rare stock he is hiding', badge: 'Herbal', show: { any: [{ alchemyRank: { min: 2 } }, { school: { id: 'nature' } }] }, cost: [gold(-30)], outcomes: [
        { text: 'Under the counter: a jar of glamour dust and a sprig of starbloom.', effects: [ing('sy_glamour_dust', 1), ing('sy_starbloom', 1), rel('$npc', 3)] }] },
      { text: 'Just browse', outcomes: [{ text: 'You learn the season\'s prices.', effects: [] }] },
    ],
  },
  {
    id: 'sy_tho_warden_checkpoint', title: 'The Hedge Gate', kind: 'npc', decks: ['thornvale'], npc: { id: 'sy_ysolde' },
    text: 'At the hedge gate into the elven forest, Warden Ysolde inspects every pack. "Iron, fire, poisons, outlawed beasts. Declare them, or turn back."',
    choices: [
      { text: 'Open your pack and declare everything', cost: [time(1)], outcomes: [
        { text: 'Tedious and thorough. She stamps your hand with a leaf-mark.', effects: [rel('$npc', 6), meet('sy_ysolde'), court(3)] }] },
      { text: 'Slip past while she argues with a carter', check: { dc: 15, using: [{ attr: 'agility' }, { itemTag: 'veil', bonus: 4 }], label: 'sneak' }, outcomes: {
        success: [{ text: 'You are through. Nobody saw. Probably.', effects: [infamy(1)] }],
        fail: [{ text: 'An arrow thunks into the post beside your head. "Declare. Everything."', effects: [rel('$npc', -10), pay(15), infamy(2)] }] } },
      { text: 'Show your leaf-seal from the court', show: { meter: { id: 'reputation', key: 'faction:sylvan_court', min: 20 } }, outcomes: [
        { text: 'She waves you through with a bow.', effects: [rel('$npc', 3), meet('sy_ysolde')] }] },
    ],
  },
  {
    id: 'sy_tho_circle_test', title: 'The Circle\'s Test', kind: 'guild', decks: ['thornvale'],
    text: 'The Alchemists\' Circle posts a challenge on the chapter-house door: whoever brews the clearest healing draught from Deepwood sap wins a purse and the Circle\'s attention.',
    choices: [
      { text: 'Enter the contest', cost: [time(1)], check: { dc: 16, using: HERBAL, label: 'brew' }, outcomes: {
        crit: [{ text: 'Clear as spring water. The Circle offers you membership on the spot.', effects: [gold(40), alchemyXp(35, 'brew'), potion('healing_draught', 2), guildRep('guild:alchemists_circle', 15)] }],
        success: [{ text: 'Second place, and a nod from the factor.', effects: [gold(20), alchemyXp(25, 'brew'), guildRep('guild:alchemists_circle', 8)] }],
        fail: [{ text: 'Your draught turns brown and smells of feet.', effects: [alchemyXp(10, 'experiment'), tox(4)] }] } },
      { text: 'Join the Circle', show: { not: { guild: {} } }, enable: { any: [{ class: 'alchemist' }, { alchemyRank: { min: 1 } }] }, hint: 'Needs some alchemy',
        cost: [gold(-20)], outcomes: [{ text: 'A copper ring and a key to the chapter-house stillroom.', effects: [{ op: 'joinGuild', guild: 'alchemists_circle' }] }] },
      { text: 'Bet on the winner', cost: [gold(-10)], check: { dc: 14, using: [{ attr: 'luck' }, { alchemy: true }], label: 'bet' }, outcomes: {
        success: [{ text: 'You picked the quiet one in the corner. Correctly.', effects: [gold(25)] }],
        fail: [{ text: 'Your favourite exploded.', effects: [] }] } },
    ],
  },
  {
    id: 'sy_tho_poisoned_well', title: 'The Bitter Well', kind: 'mystery', decks: ['thornvale'],
    text: 'Thornvale\'s well water has turned bitter and grey. Two children are sick. Some blame the elves, some the alchemists, some the fae.',
    choices: [
      { text: 'Investigate the source', check: { dc: 16, using: [{ attr: 'intellect' }, { alchemy: true }, { school: 'water' }, { beastAbility: 'scout' }], label: 'investigate' }, outcomes: {
        success: [{ text: 'A dead bog lurker wedged in the underground channel. Gruesome, but simple.', effects: [rep(8), honor(2), flag('sy_well_solved')] }],
        partial: [{ text: 'Something rotting upstream. You clear most of it.', effects: [rep(4), hp(-4)] }],
        fail: [{ text: 'You drink to taste it. Mistake.', effects: [tox(10), hp(-6)] }] } },
      { text: 'Purify the well with magic', badge: 'Purify', show: { spell: 'tag:purify' }, outcomes: [
        { text: 'The water clears. The town gathers to watch, then cheer.', effects: [rep(10), fame(2), schoolXp(15, '*', 'practice')] }] },
      { text: 'Treat the sick children', show: { any: [{ potion: 'antidote' }, { class: 'alchemist' }] }, cost: [time(1)], outcomes: [
        { text: 'Both children recover. Their mother presses honey cakes on you.', effects: [rep(6), morality(5), item('rations', 2)] }] },
      { text: 'Blame the fae, loudly', outcomes: [{ text: 'A mob goes looking for mushroom rings to trample. The fae will remember who sent them.', effects: [rep(2), flag('sy_fae_grudge')] }] },
    ],
  },
  // ------------------------------------------------------------ beasts, eggs, ingredients
  {
    id: 'sy_tho_wolves_at_pens', title: 'Wolves at the Pens', kind: 'combat', decks: ['thornvale'], cond: { season: ['autumn', 'winter'] },
    text: 'In the cold months the wolves come out of the Deepwood. Tonight they are at the sheep pens, and one of them is very large.',
    choices: [
      { text: 'Fight off the pack leader', outcomes: [{ text: 'A dire wolf turns from the pen to face you.', effects: [fight('dire_wolf', [rep(6), martialXp(20, 'combat'), loot('loot_beast')], [hp(-8), rep(-2)])] }] },
      { text: 'Face it down and turn it', badge: 'Tamer', show: { class: 'beast_tamer' }, check: { dc: 16, using: BEASTLY, label: 'tame' }, outcomes: {
        success: [{ text: 'It stops. It looks at you a long time. Then it leads the pack away, and comes back alone.', effects: [rep(4), flag('sy_wolf_respect')] }],
        fail: [{ text: 'It does not stop.', effects: [fight('dire_wolf', [rep(4)], [hp(-12)])] }] } },
      { text: 'Scare them with fire and noise', check: { dc: 13, using: [{ school: 'fire' }, { attr: 'willpower' }, { itemTag: 'light', bonus: 3 }], label: 'scare' }, outcomes: {
        success: [{ text: 'The pack melts back into the trees.', effects: [rep(3)] }],
        fail: [{ text: 'Two sheep lost, and a bite on your arm.', effects: [hp(-6)] }] } },
      { text: 'Bar your door', outcomes: [{ text: 'In the morning, the town counts its losses.', effects: [rep(-3)] }] },
    ],
  },
  {
    id: 'sy_tho_bramble_boar', title: 'Boar in the Bramble', kind: 'beast', decks: ['thornvale'],
    text: 'A young mossback boar has got itself tangled in the living hedge, and the hedge is tightening. The wardens want it shot before it tears the hedge apart.',
    choices: [
      { text: 'Cut it free', check: { dc: 14, using: [{ attr: 'might' }, { tamer: true }], label: 'free' }, outcomes: {
        success: [{ text: 'Free, it trots off, then stops and looks back at you, snorting.', effects: [encounter('mossback_boar'), morality(2), court(-2)] }],
        fail: [{ text: 'It gores you on the way out.', effects: [hp(-10), encounter('mossback_boar')] }] } },
      { text: 'Ask the hedge to let go', badge: 'Nature', show: { school: { id: 'nature' } }, outcomes: [
        { text: 'The thorns loosen at your word. The wardens stare.', effects: [encounter('mossback_boar'), court(4), schoolXp(15, 'nature', 'practice')] }] },
      { text: 'Let the wardens shoot it', outcomes: [{ text: 'Roast boar for the warden post. You get a plate.', effects: [rel('sy_ysolde', 3), sta(5)] }] },
    ],
  },
  {
    id: 'sy_tho_cliff_eyrie', title: 'The Cliff Eyrie', kind: 'egg', decks: ['thornvale'], cond: { season: 'spring' },
    text: 'Above the quarry a pair of meadow hawks nest on a ledge. Herders say there are eggs. The hawks say, loudly, that this is none of your business.',
    choices: [
      { text: 'Climb for an egg', check: { dc: 16, using: CLIMB, label: 'climb' }, outcomes: {
        success: [{ text: 'You come down with a warm egg and scratches from both hawks.', effects: [egg('sy_hawk_egg'), hp(-4)] }],
        fail: [{ text: 'The hawks win. You fall the last ten feet.', effects: [hp(-14)] }] } },
      { text: 'Watch the hawks for a while instead', cost: [time(1)], outcomes: [
        { text: 'One of the young ones grows curious about you.', effects: [encounter('meadow_hawk')] }] },
      { text: 'Buy an egg from the quarry boys', cost: [gold(-25)], outcomes: [{ text: 'Somebody else\'s scratches.', effects: [egg('sy_hawk_egg')] }] },
    ],
  },
  {
    id: 'sy_tho_bloodmoss_cave', title: 'The Bloodmoss Cave', kind: 'ingredient', decks: ['thornvale'],
    text: 'A cave above the town glows a dull red with bloodmoss. It also squeaks. Many things in the cave squeak.',
    choices: [
      { text: 'Go in and harvest', outcomes: [{ text: 'The squeaking resolves into a giant rat.', effects: [fight('giant_rat', [ing('bloodmoss', 4)], [hp(-6), ing('bloodmoss', 1)])] }] },
      { text: 'Smoke them out first', cost: [time(1)], check: { dc: 13, using: [{ attr: 'intellect' }, { school: 'fire' }, { alchemy: true }], label: 'smoke' }, outcomes: {
        success: [{ text: 'The rats flee. The moss is yours.', effects: [ing('bloodmoss', 3)] }],
        fail: [{ text: 'You smoke yourself out instead.', effects: [hp(-4), sta(-6)] }] } },
      { text: 'Send your beast in', badge: 'Beast', show: { beastCount: { min: 1 } }, outcomes: [{ text: 'It comes out proud and bloody, dragging moss.', effects: [ing('bloodmoss', 2), bond(5)] }] },
    ],
  },
  // ------------------------------------------------------------ crime, social, faith, calamity
  {
    id: 'sy_tho_dust_smugglers', title: 'Glittering Cargo', kind: 'crime', decks: ['thornvale'],
    text: 'Behind the inn, two carters are re-packing a crate that sparkles when the lid shifts. Glamour dust: worth a fortune in Aldermere and banned by the wardens.',
    choices: [
      { text: 'Report them to the wardens', outcomes: [{ text: 'The wardens seize the crate. The carters see who pointed.', effects: [rel('sy_ysolde', 8), court(4), honor(2), flag('sy_smugglers_grudge')] }] },
      { text: 'Demand a cut for your silence', check: { dc: 14, using: [{ attr: 'charisma' }, { meter: 'infamy', per: 0.1 }], label: 'intimidate' }, outcomes: {
        success: [{ text: 'They pay, and a pinch of dust besides.', effects: [gold(30), ing('sy_glamour_dust', 1), ...hiddenDeed(-5, 0.25, { infamy: 3 })] }],
        fail: [{ text: 'They pull knives.', effects: [fight('cutpurse', [gold(15)], [hp(-8), pay(10)])] }] } },
      { text: 'Offer to carry it yourself', badge: 'Shadow', show: { any: [{ guild: { id: 'shadowhand' } }, { meter: { id: 'infamy', min: 20 } }] }, outcomes: [
        { text: 'A fat fee for one quiet trip east.', effects: [gold(60), infamy(4), court(-5)] }] },
      { text: 'Mind your own business', outcomes: [{ text: 'The crate is gone by morning.', effects: [] }] },
    ],
  },
  {
    id: 'sy_tho_harvest_fair', title: 'The Harvest Fair', kind: 'social', decks: ['thornvale'], cond: { season: 'autumn' },
    text: 'Thornvale\'s harvest fair: cider, archery butts, a pie contest and a greased pig that has eluded capture for three years.',
    choices: [
      { text: 'Enter the archery contest', check: { dc: 15, using: [{ style: 'hawk_eye' }, { attr: 'agility' }, { martial: true }], label: 'shoot' }, outcomes: {
        success: [{ text: 'Bullseye. A ribbon, a purse and the elven wardens\' grudging respect.', effects: [gold(15), fame(2), rel('sy_ysolde', 5)] }],
        fail: [{ text: 'You hit the judge\'s hat. Laughter.', effects: [rep(1)] }] } },
      { text: 'Catch the pig', check: { dc: 18, using: [{ attr: 'agility' }, { tamer: true }, { attr: 'luck' }], label: 'catch' }, outcomes: {
        success: [{ text: 'Legend. The pig is yours (and you give it back).', effects: [fame(3), rep(5)] }],
        fail: [{ text: 'Grease to the eyebrows.', effects: [rep(2), sta(-5)] }] } },
      { text: 'Drink cider with the farmers', cost: [gold(-3)], outcomes: [{ text: 'You hear every rumour on the border.', effects: [san(5), flag('sy_border_rumors')] }] },
    ],
  },
  {
    id: 'sy_tho_wandering_healer', title: 'Verdana\'s Pilgrim', kind: 'blessing', decks: ['thornvale'],
    text: 'A barefoot pilgrim of Verdana sets up under the town oak, healing anyone who asks. She asks only that you plant something before you leave.',
    choices: [
      { text: 'Ask her to tend your wounds', show: { res: { id: 'health', max: 70, pct: true } }, outcomes: [{ text: 'Green warmth. Bruises fade.', effects: [hp(20), piety(3)] }] },
      { text: 'Plant a tree with her', cost: [time(1)], outcomes: [{ text: 'An afternoon of digging and quiet talk.', effects: [piety(8), san(6), morality(2)] }] },
      { text: 'Give a donation', cost: [gold(-10)], outcomes: [{ text: 'She blesses your road.', effects: [piety(5), san(3)] }] },
    ],
  },
  {
    id: 'sy_tho_living_hedge', title: 'The Hedge Closes', kind: 'trap', decks: ['thornvale'],
    text: 'You take the old shortcut through the border hedge and the thorns close behind you. And ahead. And above. The hedge is awake, and it is hungry for blood.',
    choices: [
      { text: 'Hack your way out', check: { dc: 15, using: [{ attr: 'might' }, { martial: true }, { school: 'fire' }], label: 'cut' }, outcomes: {
        success: [{ text: 'Torn and bleeding, but out. The wardens will want a word about their hedge.', effects: [hp(-6), court(-3)] }],
        fail: [{ text: 'The thorns drink deep before letting go.', effects: [hp(-16)] }] } },
      { text: 'Stand very still and wait for a warden', cost: [time(1)], outcomes: [{ text: 'Hours later, Ysolde whistles and the hedge relaxes. She is not amused.', effects: [rel('sy_ysolde', -2), sta(-6)] }] },
      { text: 'Sing to it', badge: 'Elf', show: { any: [{ race: ['elf', 'fae_touched'] }, { school: { id: 'nature' } }, { school: { id: 'sound' } }] }, outcomes: [{ text: 'The old song. The thorns part like a curtain.', effects: [court(2)] }] },
    ],
  },
  {
    id: 'sy_tho_refugees', title: 'Strangers on the Millbrook Road', kind: 'calamity', decks: ['thornvale'], cond: anyLegendReached(1), cooldown: 14,
    text: 'Refugees from the east crowd the Millbrook road, fleeing whatever is spreading out there. The wardens will not let them into the forest. Thornvale has little to spare.',
    choices: [
      { text: 'Organise food and shelter', cost: [gold(-30), time(1)], outcomes: [{ text: 'A camp, soup, blankets. Some of them will remember you for the rest of their lives.', effects: [rep(10), morality(6), fame(3)] }] },
      { text: 'Argue with the wardens to let them in', check: { dc: 18, using: COURTLY_LITE(), label: 'persuade' }, outcomes: {
        success: [{ text: 'Ysolde opens the hedge gate, against orders.', effects: [morality(5), rel('sy_ysolde', 8), court(-5), fame(2)] }],
        fail: [{ text: 'The gate stays shut.', effects: [rel('sy_ysolde', -3)] }] } },
      { text: 'Ask what they fled from', outcomes: [{ text: 'Their stories are grim and very specific. You learn the shape of the coming doom.', effects: [flag('sy_calamity_lore'), san(-5)] }] },
      { text: 'Sell them supplies at a markup', outcomes: [{ text: 'Business is business.', effects: [gold(40), morality(-6), rep(-5)] }] },
    ],
  },
  {
    id: 'sy_tho_young_warden', title: 'A Warden Who Wants Out', kind: 'recruitment', decks: ['thornvale'],
    text: 'A young elf warden, bored of hedges, follows you to the inn. "Take me with you. I can shoot, track, and I know every path to the Deepwood."',
    choices: [
      { text: 'Take her on as a companion-in-training', outcomes: [{ text: 'She grins. Ysolde will be furious.', effects: [{ op: 'meetNpc', role: 'guard' }, rel('$npc', 15), rel('sy_ysolde', -5)] }] },
      { text: 'Take her on as your apprentice', show: { any: [{ martialLevel: { min: 5 } }, { anySchool: { rank: 4 } }] }, outcomes: [{ text: 'An apprentice with sharp eyes and no patience.', effects: [{ op: 'apprentice' }] }] },
      { text: 'Tell her to finish her service first', outcomes: [{ text: 'She sulks. Ysolde thanks you quietly.', effects: [rel('sy_ysolde', 5), honor(1)] }] },
    ],
  },
  {
    id: 'sy_tho_fae_ring', title: 'The Mushroom Ring', kind: 'mystery', decks: ['thornvale'], cond: { time: ['dusk', 'night'] },
    text: 'At dusk, a ring of pale mushrooms appears in the common. Music without musicians drifts from inside it. Locals bolt their doors.',
    choices: [
      { text: 'Step into the ring', outcomes: [
        { weight: 2, text: 'You dance until dawn with things that have too many joints. You wake a year younger, and very tired.', effects: [{ op: 'age', seasons: -1 }, sta(-20), san(-6)] },
        { weight: 2, text: 'They gift you a pouch of glittering dust and send you home.', effects: [ing('sy_glamour_dust', 2)] },
        { weight: 1, text: 'You dance for a season. Nobody noticed you were gone.', effects: [time(4), san(-10)] }] },
      { text: 'Leave an offering at the edge', cost: [item('rations', -1)], outcomes: [{ text: 'The music swells, pleased. Your luck turns, a little.', effects: [flag('sy_fae_favor'), san(4)] }] },
      { text: 'Break the ring', show: { notFlag: 'sy_fae_favor' }, outcomes: [{ text: 'Silence. Then whispering, everywhere, for a week.', effects: [flag('sy_fae_grudge'), san(-8), rep(2)] }] },
      { text: 'Bolt your door like everyone else', outcomes: [{ text: 'Wise.', effects: [] }] },
    ],
  },
]);

function COURTLY_LITE() {
  return [{ attr: 'charisma' as const }, { meter: 'honor', per: 0.1 }, { meter: 'reputation', key: 'faction:sylvan_court', per: 0.15 }];
}
