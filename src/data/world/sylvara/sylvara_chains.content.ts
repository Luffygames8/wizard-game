import { content } from '../../schemas';
import {
  rep, court, fame, honor, morality, prestige, influence, gold, hp, san, corrupt, time, flag, ing, rel, egg, doom, fight, chain,
  schoolXp, alchemyXp, COURTLY, WILDCRAFT, HERBAL, CLIMB,
} from './fx';

/**
 * Two Sylvara quest chains. Steps carry no `event` (nothing is force-queued); each step's event sits in the deck of the
 * location where it happens and is gated by `chain: { id, step }`, so the player must travel there to advance.
 */
const DS = 'chain_sylvara_dimming_stars';
const GR = 'chain_sylvara_grey_rot';

export default [
  content('eventChain', [
    {
      id: DS, name: 'The Dimming Stars',
      desc: 'Lumenhal\'s captive starlight is fading, and the sky above the forest grows darker each year. Someone is netting stars faster than they can be replaced.',
      steps: [
        { id: 'sy_ds_signs', desc: 'Consult the exiled astromancer Vaelith in the Star Archive of Lumenhal.' },
        { id: 'sy_ds_nets', desc: 'Find the hidden star-nets in the Deepwood.' },
        { id: 'sy_ds_proof', desc: 'Secure proof of who owns the nets, back in Lumenhal\'s root-markets.' },
        { id: 'sy_ds_court', desc: 'Bring the truth before the Sylvan Court.' },
      ],
      reward: [{ op: 'feat', id: 'city_saved' }, fame(10), court(10)],
    },
    {
      id: GR, name: 'The Grey Rot',
      desc: 'A colourless rot is creeping out of the Deepwood toward Thornvale\'s herb fields. The herbalists cannot cure what they cannot name.',
      steps: [
        { id: 'sy_gr_samples', desc: 'Gather rot samples on the edge of the Deepwood with Thornvale\'s herbalists.' },
        { id: 'sy_gr_source', desc: 'Find the heart of the rot deep in the Deepwood.' },
        { id: 'sy_gr_moonwater', desc: 'Draw moonwater from the hidden Moonwell.' },
        { id: 'sy_gr_cure', desc: 'Brew and spread the cure in Thornvale.' },
      ],
      reward: [{ op: 'feat', id: 'recipe_discovered' }, fame(8), rep(12), doom(-3)],
    },
  ]),
  content('event', [
    // ------------------------------------------------------------ The Dimming Stars
    {
      id: 'sy_ch_ds_start', title: 'A Darker Sky', kind: 'chain', decks: ['lumenhal'], rarity: 'uncommon', once: true, cond: { notFlag: 'sy_ds_begun' },
      text: 'An old lamplighter shows you the ledger his family has kept for three centuries: stars netted, stars released. The first number has grown every year. The second stopped a century ago. "Someone is starving the sky."',
      choices: [
        { text: 'Promise to find out who', outcomes: [{ text: 'He gives you the ledger and a name: the astromancer Vaelith, who was exiled for asking the same question.', effects: [flag('sy_ds_begun'), chain(DS, 'start')] }] },
        { text: 'It is not your sky', outcomes: [{ text: 'He closes the ledger. Overhead, a lantern flickers.', effects: [flag('sy_ds_begun')] }] },
      ],
    },
    {
      id: 'sy_ch_ds_signs', title: 'The Astromancer\'s Count', kind: 'chain', decks: ['lumenhal'], cond: { chain: { id: DS, step: 'sy_ds_signs' } }, npc: { id: 'sy_vaelith' },
      text: 'Vaelith laughs when she sees the ledger. "Three centuries of proof, and the court exiled me for one chart." She unrolls a map of the Deepwood with a circle drawn on it in red.',
      choices: [
        { text: 'Help her finish the calculation', check: { dc: 15, using: [{ school: 'divination' }, { school: 'light' }, { attr: 'intellect' }], label: 'scry' }, outcomes: {
          success: [{ text: 'The nets are in the old Ilvaren hunting grounds. She marks the place exactly.', effects: [rel('$npc', 8), schoolXp(20, '*', 'study'), flag('sy_ds_exact'), chain(DS, 'sy_ds_nets')] }],
          fail: [{ text: 'You get the rough area. It will take searching.', effects: [rel('$npc', 3), chain(DS, 'sy_ds_nets')] }] } },
        { text: 'Pay her for the map and go', cost: [gold(-20)], outcomes: [{ text: '"Coin. At least the court\'s exiles are still worth something."', effects: [chain(DS, 'sy_ds_nets')] }] },
        { text: 'Abandon the matter; it smells of court politics', outcomes: [{ text: 'Vaelith shrugs. "They always do."', effects: [chain(DS, 'failed')] }] },
      ],
    },
    {
      id: 'sy_ch_ds_nets', title: 'The Star-Nets', kind: 'chain', decks: ['deepwood'], cond: { chain: { id: DS, step: 'sy_ds_nets' } },
      text: 'High in the canopy, strung between the tallest trees, hang nets of silver thread, each one heavy with struggling light. Two Ilvaren huntsmen are hauling one down.',
      choices: [
        { text: 'Climb up and cut a net free', check: { dc: 17, using: CLIMB, label: 'climb' }, outcomes: {
          success: [{ text: 'A dozen stars spill up into the sky. You keep a strand of the silver net: it bears House Ilvaren\'s weave.', effects: [morality(5), flag('sy_ds_strand'), chain(DS, 'sy_ds_proof')] }],
          fail: [{ text: 'You fall. The huntsmen hear you, and flee to warn their master.', effects: [hp(-12), flag('sy_ds_warned'), chain(DS, 'sy_ds_proof')] }] } },
        { text: 'Confront the huntsmen', outcomes: [{ text: 'They draw blades rather than answer.', effects: [fight('bandit', [flag('sy_ds_strand'), chain(DS, 'sy_ds_proof')], [hp(-8), flag('sy_ds_warned'), chain(DS, 'sy_ds_proof')])] }] },
        { text: 'Follow them quietly', check: { dc: 15, using: [...WILDCRAFT, { attr: 'agility' }], label: 'track' }, outcomes: {
          success: [{ text: 'They lead you to a storehouse of caged stars beneath the roots of Lumenhal itself.', effects: [flag('sy_ds_storehouse'), chain(DS, 'sy_ds_proof')] }],
          fail: [{ text: 'They spot you and scatter.', effects: [flag('sy_ds_warned'), chain(DS, 'sy_ds_proof')] }] } },
      ],
    },
    {
      id: 'sy_ch_ds_proof', title: 'The Root-Market Ledger', kind: 'chain', decks: ['lumenhal'], cond: { chain: { id: DS, step: 'sy_ds_proof' } },
      text: 'Netted stars are sold somewhere. In the root-markets under the city, a factor of House Ilvaren keeps the books. The proof you need is in his strongbox.',
      choices: [
        { text: 'Have Kestrel lift the ledger', show: { rel: { npc: 'sy_kestrel', min: 10 } }, outcomes: [{ text: 'Kestrel returns in an hour with the ledger and a grin. "That was fun."', effects: [rel('sy_kestrel', 5), flag('sy_ds_ledger'), chain(DS, 'sy_ds_court')] }] },
        { text: 'Break in at night', check: { dc: 16, using: [{ attr: 'agility' }, { itemTag: 'lockpicks', bonus: 4 }, { school: 'illusion' }], label: 'burgle' }, outcomes: {
          success: [{ text: 'Ledger in hand, you are gone before the factor wakes.', effects: [flag('sy_ds_ledger'), chain(DS, 'sy_ds_court')] }],
          fail: [{ text: 'Caught. You escape, but without the book, and the wardens want a word.', effects: [infamyFx(5), chain(DS, 'sy_ds_court')] }] } },
        { text: 'Pose as a buyer', check: { dc: 15, using: [{ attr: 'charisma' }, { meter: 'influence', per: 0.1 }], label: 'deceive' }, outcomes: {
          success: [{ text: 'He sells you a jar and writes you a receipt. With his house seal on it.', effects: [gold(-30), flag('sy_ds_ledger'), chain(DS, 'sy_ds_court')] }],
          fail: [{ text: 'He knows who you are. The price of starlight just went up.', effects: [flag('sy_ds_warned'), chain(DS, 'sy_ds_court')] }] } },
      ],
    },
    {
      id: 'sy_ch_ds_court', title: 'Before the Sylvan Court', kind: 'chain', decks: ['lumenhal'], cond: { chain: { id: DS, step: 'sy_ds_court' } },
      text: 'The ring of living thrones. Cassiel Ilvaren sits three seats from the Speaker, smiling. You have what you have. It is time to use it.',
      choices: [
        { text: 'Lay your evidence before the court', check: { dc: 17, using: [...COURTLY, { meter: 'honor', per: 0.1 }], label: 'accuse' }, outcomes: {
          crit: [{ cond: { any: [{ flag: 'sy_ds_ledger' }, { flag: 'sy_ds_strand' }, { flag: 'sy_ds_storehouse' }] }, text: 'The ledger, the strand, the storehouse. Cassiel is stripped of the lanterns, and the stars go free in a night the elves will sing about for a thousand years.', effects: [rel('sy_aelindra', 20), rel('sy_ilvaren', -40), { op: 'feat', id: 'lord_toppled' }, chain(DS, 'done')] }],
          success: [{ cond: { any: [{ flag: 'sy_ds_ledger' }, { flag: 'sy_ds_strand' }, { flag: 'sy_ds_storehouse' }] }, text: 'The court believes you. House Ilvaren loses the lanterns; the caged stars are freed.', effects: [rel('sy_aelindra', 12), rel('sy_ilvaren', -30), chain(DS, 'done')] },
            { cond: { not: { any: [{ flag: 'sy_ds_ledger' }, { flag: 'sy_ds_strand' }, { flag: 'sy_ds_storehouse' }] } }, text: 'Your words move them, but without proof the court only "takes note". Cassiel smiles on.', effects: [court(-4), chain(DS, 'failed')] }],
          fail: [{ text: 'Cassiel turns your words against you with ease. You leave the court a laughing-stock.', effects: [court(-10), prestige(-6), rel('sy_ilvaren', -20), chain(DS, 'failed')] }] } },
        { text: 'Take the evidence to Cassiel privately, and name your price', show: { any: [{ flag: 'sy_ds_ledger' }, { flag: 'sy_ds_strand' }] }, outcomes: [
          { text: 'He pays, and pays well. The stars stay caged. You will never be able to look at the sky the same way.', effects: [gold(150), influence(10), rel('sy_ilvaren', 10), morality(-12), honor(-8), chain(DS, 'failed')] }] },
        { text: 'Hand everything to the Speaker and let her act', show: { flag: 'sy_speaker_agent' }, outcomes: [
          { text: 'Aelindra moves with four centuries of patience and none of mercy. By spring, House Ilvaren has no lanterns.', effects: [rel('sy_aelindra', 15), influence(6), chain(DS, 'done')] }] },
      ],
    },
    // ------------------------------------------------------------ The Grey Rot
    {
      id: 'sy_ch_gr_start', title: 'Grey in the Herb Fields', kind: 'chain', decks: ['thornvale'], rarity: 'uncommon', once: true, cond: { notFlag: 'sy_gr_begun' },
      text: 'Brannoc Hale holds up a stalk of silverleaf that has lost all colour, crumbling like ash between his fingers. "Three fields this month. It comes from the forest. The Circle will pay anyone who can stop it."',
      npc: { id: 'sy_brannoc' },
      choices: [
        { text: 'Take the job', outcomes: [{ text: 'He gives you sample jars and a worried look.', effects: [flag('sy_gr_begun'), rel('$npc', 4), chain(GR, 'start')] }] },
        { text: 'Tell him to burn the fields and move on', outcomes: [{ text: '"Burn the fields." He laughs without humour. "And next year?"', effects: [flag('sy_gr_begun')] }] },
      ],
    },
    {
      id: 'sy_ch_gr_samples', title: 'Samples at the Edge', kind: 'chain', decks: ['thornvale', 'deepwood'], cond: { chain: { id: GR, step: 'sy_gr_samples' } },
      text: 'Along the forest edge the rot runs in thin grey veins, all pointing the same way: inward, toward the old heart of the Deepwood.',
      choices: [
        { text: 'Take careful samples', check: { dc: 14, using: HERBAL, label: 'sample' }, outcomes: {
          success: [{ text: 'Clean samples, sealed in wax. The rot is not alive, and not dead. It is an absence.', effects: [alchemyXp(20, 'discovery'), chain(GR, 'sy_gr_source')] }],
          fail: [{ text: 'A jar cracks. Grey creeps up your thumb before you scrub it off.', effects: [corrupt(4), chain(GR, 'sy_gr_source')] }] } },
        { text: 'Follow the veins straight in', outcomes: [{ text: 'No time for jars.', effects: [time(1), chain(GR, 'sy_gr_source')] }] },
      ],
    },
    {
      id: 'sy_ch_gr_source', title: 'The Hollow at the Heart', kind: 'chain', decks: ['deepwood'], cond: { chain: { id: GR, step: 'sy_gr_source' } },
      text: 'At the centre of the grey lies a hollow where an ancient tree once stood. Only its stump remains, split open, and inside the split there is nothing: not dark, not empty — nothing. Something pale crawls out of it.',
      choices: [
        { text: 'Fight what comes out', outcomes: [{ text: 'It is wrong to look at.', effects: [fight('void_spawn', [doom(-1), chain(GR, 'sy_gr_moonwater')], [hp(-15), san(-10), chain(GR, 'sy_gr_moonwater')], true)] }] },
        { text: 'Seal the split with wards while it sleeps', check: { dc: 18, using: [{ school: 'warding' }, { school: 'runecraft' }, { school: 'nature' }, { attr: 'willpower' }], label: 'seal' }, outcomes: {
          success: [{ text: 'The seal holds, for now. The hermit\'s stories say only moonwater will close it for good.', effects: [schoolXp(20, '*', 'practice'), chain(GR, 'sy_gr_moonwater')] }],
          fail: [{ text: 'The nothing looks at you. Then the seal snaps.', effects: [san(-15), corrupt(6), chain(GR, 'sy_gr_moonwater')] }] } },
        { text: 'Flee and warn the Circle it is too big', outcomes: [{ text: 'Brannoc goes pale. The fields will burn.', effects: [chain(GR, 'failed'), rep(-4)] }] },
      ],
    },
    {
      id: 'sy_ch_gr_moonwater', title: 'Moonwater', kind: 'chain', decks: ['sy_moonwell', 'deepwood'], cooldown: 1, cond: { chain: { id: GR, step: 'sy_gr_moonwater' } },
      text: 'Only water that has held the moon can fill a hollow of nothing. The keepers of the Moonwell watch you approach with your jars.',
      choices: [
        { text: 'Ask the keepers for the water', check: { dc: 15, using: [{ attr: 'charisma' }, { meter: 'morality', per: 0.1 }], label: 'ask' }, outcomes: {
          success: [{ text: '"For the forest? Take it." Three jars of silver water.', effects: [chain(GR, 'sy_gr_cure')] }],
          fail: [{ text: 'They demand a price: a year of your life.', effects: [{ op: 'age', seasons: 4 }, chain(GR, 'sy_gr_cure')] }] } },
        { text: 'Call in the fae\'s favour', show: { flag: 'sy_fae_favor' }, outcomes: [{ text: 'The keepers bow and fill your jars themselves.', effects: [{ op: 'unflag', id: 'sy_fae_favor' }, chain(GR, 'sy_gr_cure')] }] },
        { text: 'Find the Moonwell first', show: { notFlag: 'sy_moonwell_found' }, check: { dc: 16, using: WILDCRAFT, label: 'search' }, outcomes: {
          success: [{ text: 'Following the moths, you find the glade, and the water.', effects: [{ op: 'discover', location: 'sy_moonwell' }, flag('sy_moonwell_found'), chain(GR, 'sy_gr_cure')] }],
          fail: [{ text: 'Lost for days.', effects: [time(2)] }] } },
      ],
    },
    {
      id: 'sy_ch_gr_cure', title: 'The Cure', kind: 'chain', decks: ['thornvale'], cooldown: 1, cond: { chain: { id: GR, step: 'sy_gr_cure' } }, npc: { id: 'sy_brannoc' },
      text: 'Moonwater, heartwood sap and silverleaf on the Circle\'s best still. Brannoc wipes his brow. "Get this wrong and we poison every field on the border."',
      choices: [
        { text: 'Brew the cure', check: { dc: 17, using: HERBAL, label: 'brew' }, outcomes: {
          crit: [{ text: 'Silver-green, clear and humming. The rot retreats from the fields in a single night. The Circle names the recipe after you.', effects: [alchemyXp(50, 'discovery'), rel('$npc', 15), ing('sy_heartwood_sap', 2), chain(GR, 'done')] }],
          success: [{ text: 'It works. Slowly, the colour comes back.', effects: [alchemyXp(35, 'discovery'), rel('$npc', 10), chain(GR, 'done')] }],
          fail: [{ text: 'The batch curdles. You have one more chance next season.', effects: [time(1)] }] } },
        { text: 'Pour the moonwater into the hollow yourself, raw', check: { dc: 16, using: [{ attr: 'willpower' }, { school: 'nature' }, { school: 'water' }], label: 'channel' }, outcomes: {
          success: [{ text: 'The nothing fills with moonlight and closes like an eye. The rot dies back on its own.', effects: [schoolXp(30, '*', 'practice'), chain(GR, 'done')] }],
          fail: [{ text: 'The moonwater boils away into the void. The fields are lost.', effects: [san(-10), chain(GR, 'failed')] }] } },
        { text: 'Sell the moonwater to Brannoc and let him try', outcomes: [{ text: 'He pays you well and works through the night. His cure half-works; the worst fields burn.', effects: [gold(60), rel('$npc', -5), chain(GR, 'failed')] }] },
      ],
    },
  ]),
];

function infamyFx(n: number) {
  return { op: 'meter' as const, id: 'infamy', amount: n };
}
