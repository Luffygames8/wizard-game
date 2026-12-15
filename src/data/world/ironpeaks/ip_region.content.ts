import { content } from '../../schemas';
import { gold, hp, stam, san, rep, holds, fame, honor, infamy, moral, prestige, influence, piety, flag, rel, time, loot, item, mat, smithXp, schoolXp, bond, injury, fight, ifDragon, MIGHT, AGI, INT, WIL, CHA, LUCK, SMITH, MARTIAL, CLASS } from './ip_lib';
import { legendOpen } from '../../legends/kit';

const IP = { region: 'ironpeaks' };

/** Region ("ironpeaks") and road events, the Ancestor Forge's own deck, and NPC secret events. */
export default content('event', [
  // ------------------------------------------------------------ road (drawn on arrival; region-gated)
  {
    id: 'ip_rd_rockslide', title: 'Rockslide on the Switchbacks', kind: 'trap', decks: ['road'], cond: IP,
    text: 'A rumble above. The scree starts to move, then the whole slope does.',
    choices: [
      { text: 'Sprint for the overhang', check: { dc: 14, using: [AGI, LUCK] }, outcomes: {
        success: [{ text: 'Rocks thunder past a foot away.', effects: [stam(-5)] }],
        fail: [{ text: 'A stone the size of a head finds your shoulder.', effects: [hp(-10), injury('torn_shoulder')] }],
      } },
      { text: 'Hold the slope with magic', badge: 'Earth', show: { school: { id: 'earth', rank: 2 } }, outcomes: [{ text: 'The slide grinds to a stop at your word. A drover behind you starts praying.', effects: [schoolXp('earth', 20), rep(2)] }] },
      { text: 'Shove a drover\'s cart clear first', cost: [stam(-12)], check: { dc: 15, using: [MIGHT] }, outcomes: {
        success: [{ text: 'Cart, mule and drover saved. He swears to tell everyone.', effects: [rep(3), honor(2)] }],
        fail: [{ text: 'You save the drover; the mule and your pack go over the edge.', effects: [gold(-15), rep(2)] }],
      } },
    ],
  },
  {
    id: 'ip_rd_hold_patrol', title: 'The Hold Patrol', kind: 'npc', decks: ['road'], cond: IP,
    text: 'Six dwarven guards in soot-black mail stop you on the road. "Papers, purpose, and whether you\'ve seen any robed fanatics."',
    choices: [
      { text: 'Answer plainly', outcomes: [{ text: 'They wave you through. One shares his flask.', effects: [stam(5)] }] },
      { text: 'Report the cultists you saw', show: { flag: 'ip_cult_plan_known' }, badge: 'Intel', outcomes: [{ text: 'The sergeant\'s face hardens. "The Thane will hear of this." She does.', effects: [rel('ip_thane_brunhild', 6), holds(3)] }] },
      { text: 'Show the Thane\'s seal', show: { item: 'ip_hold_seal' }, badge: 'Seal', outcomes: [{ text: 'They salute and escort you a stretch. Nobody bothers you.', effects: [influence(1)] }] },
      { text: 'Refuse to be searched', check: { dc: 15, using: [CHA, { meter: 'fame', per: 0.05 }] }, outcomes: {
        success: [{ text: 'They recognize your name and let it go.', effects: [] }],
        fail: [{ text: 'They search you anyway, roughly, and "confiscate" some coin.', effects: [gold(-15), holds(-2)] }],
      } },
    ],
  },
  {
    id: 'ip_rd_toll_bandits', title: 'An Unofficial Toll', kind: 'combat', decks: ['road'], cond: IP,
    text: 'A rope across the road, a barrel for a tollbooth, and four bandits with crossbows. "Mountain tax."',
    choices: [
      { text: 'Pay', cost: [gold(-15)], outcomes: [{ text: 'They count it twice and let you pass.', effects: [] }] },
      { text: 'Fight', outcomes: [{ text: 'You cut the rope with a sword-stroke.', effects: [fight('bandit', [loot('loot_bandit'), rep(2)], [gold(-20)])] }] },
      { text: 'Talk them down', check: { dc: 15, using: [CHA, MARTIAL] }, outcomes: {
        success: [{ text: 'They decide you are more trouble than you are worth.', effects: [] }],
        fail: [{ text: 'They decide you are worth exactly your purse.', effects: [gold(-25)] }],
      } },
      { text: 'Set your beast on them', badge: 'Beast', show: { beastCount: { min: 1 } }, outcomes: [{ text: 'They scatter shrieking. Your beast is very pleased with itself.', effects: [bond(10), loot('loot_bandit')] }] },
    ],
  },
  {
    id: 'ip_rd_stubborn_mule', title: 'The Mule That Sat Down', kind: 'merchant', decks: ['road'], cond: IP,
    text: 'A pedlar\'s mule has sat down in the middle of the switchback and refuses to rise. Behind it, an increasingly loud queue.',
    choices: [
      { text: 'Help shift the load', cost: [stam(-8)], outcomes: [{ text: 'The pedlar pays you in goods.', effects: [item('ip_deepcap_ale', 2), item('rope')] }] },
      { text: 'Coax the mule', badge: 'Tamer', show: CLASS.tamer, outcomes: [{ text: 'A word in its ear. It stands up and nuzzles you. The queue applauds.', effects: [rep(2), gold(5)] }] },
      { text: 'Buy something to lighten the load', cost: [gold(-20)], outcomes: [{ text: 'A bundle of climbing gear at a road-bargain price.', effects: [item('climbing_gear')] }] },
    ],
  },
  // ------------------------------------------------------------ region deck
  {
    id: 'ip_rg_pilgrims', title: 'Pilgrims of the Forge', kind: 'blessing', decks: ['ironpeaks'],
    text: 'A file of pilgrims climbs toward Hammerdeep\'s temple, each carrying a hammer they intend to have blessed.',
    choices: [
      { text: 'Walk with them', cost: [time(1)], outcomes: [{ text: 'Songs about iron and fire. Ferrum seems closer for it.', effects: [piety(4), san(4)] }] },
      { text: 'Sharpen their hammers for a coin each', show: { smithRank: { min: 1 } }, outcomes: [{ text: 'Honest work for pious folk.', effects: [gold(15), smithXp(10), piety(1)] }] },
      { text: 'Guard them from bandits', cost: [stam(-10)], outcomes: [{ text: 'Uneventful. They are grateful anyway.', effects: [honor(1), rep(2)] }] },
    ],
  },
  {
    id: 'ip_rg_earthquake', title: 'The Peaks Shake', kind: 'calamity', decks: ['ironpeaks'],
    cond: legendOpen('dragon_war'),
    text: 'A deep quake rolls under the whole range. Somewhere far below, something vast exhales, and every forge in the Ironpeaks flares at once.',
    choices: [
      { text: 'Help the injured', cost: [time(1)], outcomes: [{ text: 'Bandages, splints and a long night.', effects: [rep(3), moral(2)] }] },
      { text: 'Track the quake to its source', check: { dc: 18, using: [INT, WIL, { school: 'earth' }] }, outcomes: {
        success: [{ text: 'You chart the tremors to a point beneath Hammerdeep. Your map changes how the holds prepare.', effects: [prestige(3)] }],
        fail: [{ text: 'The aftershock drops you into a fissure.', effects: [hp(-12)] }],
      } },
      { text: 'Profit from the panic', outcomes: [{ text: 'Shovels and timber, sold at triple.', effects: [gold(40), rep(-4), moral(-2)] }] },
    ],
  },
  {
    id: 'ip_rg_wandering_smith', title: 'The Journeying Smith', kind: 'npc', decks: ['ironpeaks'],
    text: 'A dwarf on her journeyman\'s walk sets up a portable anvil by the roadside, offering to trade a lesson for a meal.',
    choices: [
      { text: 'Feed her and learn', cost: [gold(-5), time(1)], outcomes: [{ text: 'She shows you a quench trick from the northern holds.', effects: [smithXp(20)] }] },
      { text: 'Trade lessons, smith to smith', badge: 'Smith', show: CLASS.smith, check: { dc: 13, using: [SMITH] }, outcomes: {
        success: [{ text: 'Each of you leaves better. She promises to spread your name.', effects: [smithXp(30), fame(1)] }],
        fail: [{ text: 'She knows everything you know, and more. Humbling.', effects: [smithXp(15)] }],
      } },
      { text: 'Have her repair your blade', cost: [gold(-15)], outcomes: [{ text: 'Your edge sings again.', effects: [stam(5)] }] },
    ],
  },
  {
    id: 'ip_rg_grudge_collector', title: 'The Grudge Collector', kind: 'intrigue', decks: ['ironpeaks'], cond: { flag: 'ip_grudge_copperhand' },
    text: 'A grey-bearded dwarf with a ledger falls into step beside you. "Clan Copperhand has entered your name in the Book. Debts of honor can be paid in coin. Or otherwise."',
    choices: [
      { text: 'Pay the blood-price', cost: [gold(-60)], outcomes: [{ text: 'He strikes your name through with a single neat line.', effects: [{ op: 'unflag', id: 'ip_grudge_copperhand' }, honor(2)] }] },
      { text: 'Refuse', outcomes: [{ text: 'He writes something more. Three Copperhand cousins are waiting at the next bend.', effects: [fight('bandit_captain', [infamy(2)], [hp(-10)])] }] },
      { text: 'Appeal to the Thane\'s favor', show: { relTier: { npc: 'ip_thane_brunhild', min: 'friend' } }, badge: 'Thane', outcomes: [{ text: 'A word from Brunhild, and the grudge is quietly closed.', effects: [{ op: 'unflag', id: 'ip_grudge_copperhand' }, influence(-2)] }] },
    ],
  },
  // ------------------------------------------------------------ the Ancestor Forge (hidden location)
  {
    id: 'ip_af_anvil_song', title: 'The Singing Anvils', kind: 'material', decks: ['ip_ancestor_forge'],
    text: 'Seven anvils stand around a channel of living magma. Strike any of them and the others answer in chords.',
    choices: [
      { text: 'Work iron on the first anvil', cost: [mat('iron', -2), time(2)], fatigue: 'ip:ancestor_anvil', check: { dc: 15, using: [SMITH, MIGHT] }, outcomes: {
        crit: [{ text: 'The anvils sing a full chord. Your steel comes out finer than anything you have made.', effects: [smithXp(60), fame(2)] }],
        success: [{ text: 'Good, honest work, and a lesson in heat.', effects: [smithXp(40)] }],
        fail: [{ text: 'The anvils clash. Your work cracks; your ears ring for a day.', effects: [smithXp(10), san(-4)] }],
      } },
      { text: 'Listen to the chords', outcomes: [{ text: 'They are names. Every smith who worked here, singing.', effects: [san(5), piety(2)] }] },
    ],
  },
  {
    id: 'ip_af_ghost_smith', title: 'Kharum at the Bellows', kind: 'mystery', decks: ['ip_ancestor_forge'], rarity: 'uncommon',
    text: 'A translucent dwarf works the bellows. He does not look up. "The Thanes struck my name for forging too hot," he says. "Was I wrong?"',
    choices: [
      { text: '"You were right. Fire is a tool."', outcomes: [{ text: 'He smiles and shows you a fold no living smith knows.', effects: [smithXp(35), flag('ip_kharum_favor')] }] },
      { text: '"You were wrong. Some fires should stay banked."', outcomes: [{ text: 'He nods slowly. "Then remember why they sealed it." He fades, at peace.', effects: [honor(3), san(4)] }] },
      { text: 'Promise to restore his name', outcomes: [{ text: '"Then do it." He waits. The dead are patient, but not endlessly.', effects: [flag('ip_restore_kharum'), rel('ip_lorekeeper_hadda', 2)] }] },
    ],
  },
  {
    id: 'ip_af_magma_vein', title: 'The Living Vein', kind: 'loot', decks: ['ip_ancestor_forge'],
    text: 'Behind the forge the magma channel feeds from a vein glittering with crystal, opal and old dwarven treasure caught in the cooled rock.',
    choices: [
      { text: 'Chip out what you can', cost: [stam(-15)], outcomes: [{ text: 'A good haul.', effects: [item('ip_fire_opal'), loot('loot_t3')] }] },
      { text: 'Reach deeper', check: { dc: 17, using: [AGI, LUCK] }, outcomes: {
        success: [{ text: 'An ancestor rune, sealed in glass for a thousand years.', effects: [item('ip_ancestor_rune'), loot('loot_t3')] }],
        fail: [{ text: 'The magma surges. Your arm will carry the memory.', effects: [hp(-15), injury('burn_scars')] }],
      } },
      { text: 'Take nothing from the dead', outcomes: [{ text: 'The anvils sound one approving note.', effects: [piety(3), honor(1)] }] },
    ],
  },
  // ------------------------------------------------------------ NPC secrets (social_secrets)
  {
    id: 'ip_secret_okkar', title: 'Okkar\'s Failure', kind: 'npc', decks: ['secret'], npc: { id: 'ip_master_okkar' }, once: true,
    text: 'Late, by the cold forge, Okkar tells you about the one blade he could not finish: a Unique for the old Thane, which shattered the night she died. "I still have the pieces."',
    choices: [
      { text: 'Ask to see them', outcomes: [{ text: 'He gives you a shard. "If you ever reforge it, put her name on it."', effects: [item('ip_ancestor_rune'), rel('ip_master_okkar', 10)] }] },
      { text: 'Tell him to let it go', outcomes: [{ text: 'He is quiet a long time. "Maybe." He seems lighter after.', effects: [rel('ip_master_okkar', 6), san(3)] }] },
    ],
  },
  {
    id: 'ip_secret_hadda', title: 'The Lorekeeper\'s Ledger', kind: 'mystery', decks: ['secret'], npc: { id: 'ip_lorekeeper_hadda' }, once: true,
    text: 'Hadda unlocks a ledger bound in iron. "Every name the Thanes ever struck from the Hall. I keep them. Someone must."',
    choices: [
      { text: 'Read Kharum\'s entry', outcomes: [{ text: 'Kharum, Forge-Lord. Sealed below the Ashen Slopes with his forge. The way is written in the margin.', effects: [flag('ip_heard_ancestor_forge'), { op: 'discover', location: 'ip_ancestor_forge' }] }] },
      { text: 'Promise to keep her secret', outcomes: [{ text: 'She clasps your arm. Trust, among dwarves, is iron.', effects: [rel('ip_lorekeeper_hadda', 12)] }] },
    ],
  },
  {
    id: 'ip_secret_nim', title: 'Nim\'s Map of the Shafts', kind: 'crime', decks: ['secret'], npc: { id: 'ip_nim_quickfingers' }, once: true,
    text: 'Nim unrolls a map scrawled on a stolen tablecloth: every vent, shaft and drain in Hammerdeep. "Don\'t say I never gave you anything."',
    choices: [
      { text: 'Take the map', outcomes: [{ text: 'Every lock in the hold just got easier.', effects: [item('map_fragment'), item('lockpicks'), infamy(1)] }] },
      { text: 'Turn it over to Captain Dorrik', outcomes: [{ text: 'Dorrik seals half the vents. Nim never speaks to you again.', effects: [rel('ip_captain_dorrik', 10), rel('ip_nim_quickfingers', -30), honor(2)] }] },
    ],
  },
]);
