import { content } from '../../schemas';
import {
  gold, pay, hp, sta, san, mana, time, injury, honor, fame, infamy, morality, rep, clan, crown, piety, flag, unflag, enc, item, loot,
  fight, mxp, schXp, sxp, MARTIAL, TALK, WILL, AGILE, HUNT,
} from './fx';

/** Northmarch region-wide and road events. Road events (deck `road`) are gated to arrivals in the Northmarch. */
const NM = { region: 'northmarch' };

export default content('event', [
  {
    id: 'nm_rd_clan_patrol', title: 'Clan Patrol', kind: 'npc', decks: ['road'], cond: NM,
    text: 'Six riders block the road, shields painted with a clan sign you do not know. "Name, clan, and business in our land."',
    choices: [
      { text: 'Answer plainly and truthfully', outcomes: [{ cond: { meter: { id: 'honor', min: 20 } }, text: 'One of them has heard your name. "Pass, and welcome."', effects: [clan(2)] }, { text: 'They search your packs, take a "road-gift", and let you pass.', effects: [pay(5)] }] },
      { text: 'Claim kinship with the Ironbraids', check: { dc: 14, using: TALK }, outcomes: {
        success: [{ text: 'They believe you, or they choose to. Escorted to the next ridge.', effects: [clan(1)] }],
        fail: [{ text: 'They are Ironbraids. Awkward.', effects: [pay(10), clan(-3), honor(-2)] }],
      } },
      { text: 'Show the jarl\'s favor', show: { flag: 'nm_oath_ragna' }, outcomes: [{ text: 'They salute and ride on.', effects: [] }] },
    ],
  },
  {
    id: 'nm_rd_frozen_cart', title: 'The Overturned Sledge', kind: 'loot', decks: ['road'], cond: NM,
    text: 'A merchant sledge lies on its side in the drifts, dogs gone, driver gone. The goods are still lashed down. The tracks leading away are not dog tracks.',
    choices: [
      { text: 'Loot it fast', outcomes: [{ weight: 3, text: 'Furs and salt. Nobody comes.', effects: [loot('loot_t1'), morality(-1)] }, { weight: 1, text: 'Whatever took the driver comes back.', effects: [fight('dire_wolf', [loot('loot_t2')], [hp(-12)])] }] },
      { text: 'Follow the tracks to find the driver', cost: [time(1)], check: { dc: 15, using: HUNT }, outcomes: {
        success: [{ text: 'Alive, up a tree. He gives you his best fur as thanks.', effects: [gold(15), morality(3), rep(3)] }],
        fail: [{ text: 'You find what is left of him.', effects: [san(-6)] }],
      } },
      { text: 'Leave it', outcomes: [{ text: 'Bad luck clings to dead men\'s goods.', effects: [] }] },
    ],
  },
  {
    id: 'nm_rd_ambush', title: 'Ambush at the Pass', kind: 'combat', decks: ['road'], cond: NM,
    text: 'Snow slides from a pine, and with it, a man with an axe. Two more behind him. "Purse or blood."',
    choices: [
      { text: 'Blood, then', outcomes: [{ text: 'They expected a merchant.', effects: [fight('bandit', [loot('loot_bandit'), mxp(10), rep(2)], [hp(-10), pay(10)])] }] },
      { text: 'Purse', cost: [pay(20)], outcomes: [{ text: 'They take it and vanish into the white.', effects: [] }] },
      { text: 'Hold the narrow path', badge: 'Technique', show: { techniqueTag: 'hold_gate' }, outcomes: [{ text: 'One at a time, in the narrow pass. They do not like those odds and flee.', effects: [sxp(10), fame(1)] }] },
    ],
  },
  {
    id: 'nm_rd_feud_avenger', title: 'The Greymane Remembers', kind: 'relationship', decks: ['road', 'northmarch'], cond: { all: [NM, { flagIs: { id: 'nm_feud_sided', value: 'ironbraid' } }] }, once: true,
    text: 'A Greymane warrior steps into the road ahead of you, unarmored, axe in hand. "You took Ironbraid silver over our dead. Face me, or pay the blood-price yourself."',
    choices: [
      { text: 'Face him', check: { dc: 16, using: MARTIAL, label: 'duel' }, outcomes: {
        success: [{ text: 'He yields. The feud, between you two at least, is ended.', effects: [honor(4), unflag('nm_feud_sided'), mxp(25)] }],
        fail: [{ text: 'He leaves you in the snow and the feud alive.', effects: [hp(-15), injury('deep_scar')] }],
      } },
      { text: 'Pay the blood-price', cost: [pay(40)], outcomes: [{ text: 'He weighs it, nods, and the feud is closed.', effects: [unflag('nm_feud_sided'), honor(2), clan(3)] }] },
      { text: 'Refuse and walk past', outcomes: [{ text: 'He does not strike an unready back. But he will tell every hall.', effects: [honor(-5), clan(-4)] }] },
    ],
  },
  {
    id: 'nm_ev_northern_lights', title: 'The Sky-Fire', kind: 'mystery', decks: ['northmarch'], cond: { time: ['night', 'dusk'], season: ['winter', 'autumn'] },
    text: 'Green and violet fire ripples over the whole sky. The clans say the dead are riding home. Your skin prickles with something like mana.',
    choices: [
      { text: 'Meditate beneath it', cost: [time(1)], outcomes: [{ text: 'Calm, cold, vast. You feel smaller and better.', effects: [san(12), mana(15)] }] },
      { text: 'Channel it', badge: 'Magic', show: { anySchool: { rank: 1 } }, check: { dc: 16, using: [{ school: '*' }, { attr: 'willpower' }] }, outcomes: {
        success: [{ text: 'The sky-fire pours through you. Your spells will remember it.', effects: [schXp(35)] }],
        fail: [{ text: 'It pours through you and keeps going.', effects: [san(-10), hp(-5)] }],
      } },
      { text: 'Listen for the riding dead', check: { dc: 14, using: WILL }, outcomes: {
        success: [{ text: 'You hear a name. Later, it matters.', effects: [flag('nm_heard_the_dead'), piety(2)] }],
        fail: [{ text: 'They hear you too.', effects: [san(-8)] }],
      } },
    ],
  },
  {
    id: 'nm_ev_wandering_skald', title: 'The Wandering Skald', kind: 'social', decks: ['northmarch'],
    text: 'A skald with a cracked harp shares your fire. He collects deeds to sing in the halls. "Have you any? A good deed, a bad one. Either sings."',
    choices: [
      { text: 'Tell him of your deeds, truly', outcomes: [{ cond: { meter: { id: 'fame', min: 20 } }, text: 'He already knows some. He will sing the rest.', effects: [fame(3)] }, { text: 'Short, honest, unremarkable. He is polite about it.', effects: [fame(1)] }] },
      { text: 'Pay him to sing you larger', cost: [pay(15)], outcomes: [{ text: 'By midsummer you slew a troll with a spoon.', effects: [fame(4), honor(-1)] }] },
      { text: 'Ask for his songs instead', outcomes: [{ text: 'Old songs of oath-brothers. You sleep well.', effects: [san(8)] }] },
    ],
  },
  {
    id: 'nm_ev_meadow_hawk', title: 'A Hawk Over the Snowfields', kind: 'beast', decks: ['northmarch'], cond: { locationKind: ['wild', 'town'] },
    text: 'A meadow hawk, blown north by a storm, circles you twice and lands on a fence-post, ruffled and hungry.',
    choices: [
      { text: 'Offer it meat', show: { item: 'rations' }, cost: [item('rations', -1)], outcomes: [{ text: 'It eats from your hand, and stays on the post, watching.', effects: [enc('meadow_hawk')] }] },
      { text: 'Hold out your arm', check: { dc: 13, using: [{ tamer: true }, { attr: 'agility' }] }, outcomes: {
        success: [{ text: 'Talons through your sleeve. It does not leave.', effects: [enc('meadow_hawk'), hp(-2)] }],
        fail: [{ text: 'It flies off, offended.', effects: [] }],
      } },
      { text: 'Let it be', outcomes: [{ text: 'It catches a vole and flies south.', effects: [] }] },
    ],
  },
  {
    id: 'nm_ev_oathbreaker', title: 'The Oathbreaker', kind: 'intrigue', decks: ['northmarch'],
    text: 'A man staggers out of the trees, wrists raw from rope. "I broke an oath. They mean to drown me in the fjord. Help me south." Riders crest the hill behind him.',
    choices: [
      { text: 'Hide him', check: { dc: 15, using: [{ attr: 'charisma' }, { school: 'illusion' }, { attr: 'agility' }] }, outcomes: {
        success: [{ text: 'The riders pass. He kisses your hand and runs.', effects: [morality(4), honor(-2)] }],
        fail: [{ text: 'They find him, and you. Clan justice is not gentle.', effects: [clan(-6), hp(-6), honor(-3)] }],
      } },
      { text: 'Hand him over to the riders', outcomes: [{ text: 'They thank you. The fjord is cold.', effects: [clan(4), honor(2), morality(-4)] }] },
      { text: 'Plead for his life with the riders', check: { dc: 16, using: TALK }, outcomes: {
        success: [{ text: 'Exile, not drowning. He walks south alive and shamed.', effects: [morality(3), clan(1), honor(2)] }],
        fail: [{ text: 'They do not argue law with strangers.', effects: [clan(-1), san(-4)] }],
      } },
    ],
  },
  {
    id: 'nm_ev_crown_spy', title: 'A Southern Spy', kind: 'intrigue', decks: ['northmarch'], cond: { meter: { id: 'reputation', key: 'faction:clans_of_northmarch', min: 5 } },
    text: 'A crown agent, dressed badly as a fur-trader, offers you gold to report which chiefs are buying southern steel. The clans trust you now. That is what he is buying.',
    choices: [
      { text: 'Take his coin and report', badge: 'Betrayal', outcomes: [{ text: 'Aldermere is grateful. If the clans ever learn of it...', effects: [gold(40), crown(8), honor(-6), flag('nm_crown_informant')] }] },
      { text: 'Feed him lies', check: { dc: 15, using: TALK }, outcomes: {
        success: [{ text: 'He pays for fiction. The jarl laughs when you tell her.', effects: [gold(20), clan(4), rel_jarl()] }],
        fail: [{ text: 'He sees through it and marks you as hostile.', effects: [crown(-5)] }],
      } },
      { text: 'Expose him to the clans', outcomes: [{ text: 'He is put on a ship south with no boots.', effects: [clan(5), crown(-6), honor(2)] }] },
    ],
  },
]);

function rel_jarl() { return { op: 'rel', npc: 'nm_jarl_ragna', amount: 5 } as const; }
