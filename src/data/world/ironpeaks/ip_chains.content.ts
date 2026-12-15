import { content } from '../../schemas';
import {
  gold, hp, stam, san, rep, holds, fame, honor, infamy, moral, prestige, influence, flag, rel, time, loot, item,
  smithXp, schoolXp, doom, fight, chain, ifDragon,
  MIGHT, AGI, INT, WIL, CHA, SMITH, MAGIC, school,
} from './ip_lib';

const AF = 'chain_ironpeaks_ancestor_forge';
const HS = 'chain_ironpeaks_hollow_seam';

/**
 * Two Ironpeaks quest chains. Steps carry no `event` (nothing fires instantly); each step's follow-up event sits on the
 * deck of the place it happens, gated by `cond: { chain: { id, step } }`, so the story continues when you go there.
 * - Ancestor Forge: started by ip_hd_ancestor_whispers (Hammerdeep) → Hadda → the Ashen Slopes → the hidden forge.
 * - Hollow Seam: started by ip_cp_seam_cavein (Cinderpass) → Foreman Brask → cult camp on the slopes → the Thane's court.
 */
export default [
  content('eventChain', [
    {
      id: AF, name: 'The Ancestor Forge',
      desc: 'A name chiselled from the Hall of Ancestors, a hammer ringing in the stone, and a forge the Thanes sealed beneath the ash.',
      steps: [
        { id: 'whispers', desc: 'Bring the chiselled name to Lorekeeper Hadda in Hammerdeep.' },
        { id: 'deciphered', desc: 'Find Kharum\'s sealed door on the Ashen Slopes.' },
        { id: 'opened', desc: 'Enter the Ancestor Forge and rekindle it, or let it lie.' },
      ],
      reward: [smithXp(60), item('ip_ancestor_rune'), fame(8), prestige(5), flag('ip_ancestor_forge_lit')],
    },
    {
      id: HS, name: 'The Hollow Seam',
      desc: 'A mine collapse in Cinderpass exposes a tunnel lined with dragon sigils, dug toward something sleeping beneath the mountains.',
      steps: [
        { id: 'trapped', desc: 'Find out who Foreman Brask is really digging for.' },
        { id: 'confronted', desc: 'Find the dragon cult\'s camp on the Ashen Slopes.' },
        { id: 'camp_burned', desc: 'Bring the evidence to Thane Brunhild in Hammerdeep.' },
      ],
      reward: [fame(10), holds(8), honor(4), ifDragon([doom(-6)], [doom(-2)])],
    },
  ]),
  content('event', [
    // ------------------------------------------------------------ The Ancestor Forge
    {
      id: 'ip_ch_af_decipher', title: 'Hadda\'s Answer', kind: 'chain', decks: ['hammerdeep'], cond: { chain: { id: AF, step: 'whispers' } }, cooldown: 2,
      npc: { id: 'ip_lorekeeper_hadda' },
      text: 'Hadda draws you behind a pillar. "Kharum. Forge-Lord. His forge burned so hot it cracked the old hold, and the Thanes sealed it and struck his name. The way is lost. Unless you can read this."',
      choices: [
        { text: 'Puzzle out the runic map with her', cost: [time(1)], check: { dc: 15, using: [INT, MAGIC, school('runecraft')] }, outcomes: {
          success: [{ text: 'The runes become a path: a door under a cinder-cone shaped like an anvil.', effects: [rel('ip_lorekeeper_hadda', 6), chain(AF, 'deciphered')] }],
          fail: [{ text: 'Your head aches and the runes stay runes. Hadda sighs. "Come back fresher."', effects: [san(-4)] }],
        } },
        { text: 'Bring her Kharum\'s hilt or a map', show: { any: [{ item: 'map_fragment' }, { flag: 'ip_heard_ancestor_forge' }] }, badge: 'Clue', outcomes: [{ text: 'With what you have learned, the pieces click into place at once.', effects: [rel('ip_lorekeeper_hadda', 8), chain(AF, 'deciphered')] }] },
        { text: 'Tell the Thane instead', outcomes: [{ text: 'Brunhild thanks you coldly and orders the Hall\'s records sealed. Hadda will not speak to you. The trail ends.', effects: [rel('ip_thane_brunhild', 6), rel('ip_lorekeeper_hadda', -15), influence(2), chain(AF, 'failed')] }] },
      ],
    },
    {
      id: 'ip_ch_af_door', title: 'The Anvil-Shaped Cone', kind: 'chain', decks: ['ashen_slopes'], cond: { chain: { id: AF, step: 'deciphered' } }, cooldown: 2,
      text: 'There: a cinder-cone like an anvil, and in its flank a door of black iron, warm to the touch and sealed with seven Thanes\' marks.',
      choices: [
        { text: 'Break the seals with force', cost: [stam(-20)], check: { dc: 17, using: [MIGHT, SMITH] }, outcomes: {
          success: [{ text: 'The last seal shears. Heat breathes out of the dark like a sigh.', effects: [{ op: 'discover', location: 'ip_ancestor_forge' }, chain(AF, 'opened'), holds(-3)] }],
          fail: [{ text: 'The seals hold. The iron burns your hands.', effects: [hp(-10)] }],
        } },
        { text: 'Unpick the seals with runes', badge: 'Runecraft', show: { school: { id: 'runecraft', rank: 2 } }, outcomes: [{ text: 'Seven locks, seven keys of grammar. The door swings open politely.', effects: [{ op: 'discover', location: 'ip_ancestor_forge' }, chain(AF, 'opened'), schoolXp('runecraft', 30)] }] },
        { text: 'Present the Thane\'s seal', show: { item: 'ip_hold_seal' }, badge: 'Seal', outcomes: [{ text: 'The seven marks recognize their heir\'s seal and release.', effects: [{ op: 'discover', location: 'ip_ancestor_forge' }, chain(AF, 'opened')] }] },
        { text: 'Fight off the cultists who followed you', outcomes: [{ text: 'You were not the only one hunting this door.', effects: [fight('dragon_cultist', [{ op: 'discover', location: 'ip_ancestor_forge' }, chain(AF, 'opened'), loot('loot_t3')], [hp(-8)])] }] },
      ],
    },
    {
      id: 'ip_ch_af_rekindle', title: 'Rekindling Kharum\'s Forge', kind: 'chain', decks: ['ip_ancestor_forge'], cond: { chain: { id: AF, step: 'opened' } }, cooldown: 1, rarity: 'rare',
      text: 'The great hearth is banked, not dead. Something in the coals is waiting: a salamander older than the hold, guardian of the fire Kharum woke.',
      choices: [
        { text: 'Face the guardian', outcomes: [{ text: 'It uncoils from the coals.', effects: [fight('ash_salamander', [chain(AF, 'done'), { op: 'feat', id: 'deep_delver' }], [hp(-12)], true)] }] },
        { text: 'Feed the hearth your best work', show: { smithRank: { min: 3 } }, badge: 'Smith', check: { dc: 18, using: [SMITH] }, outcomes: {
          success: [{ text: 'The guardian takes your offering and curls back to sleep. The forge roars alight.', effects: [chain(AF, 'done'), smithXp(40)] }],
          fail: [{ text: 'It is not impressed.', effects: [hp(-10), san(-5)] }],
        } },
        { text: 'Restore Kharum\'s name and ask for peace', show: { flag: 'ip_restore_kharum' }, badge: 'Kharum', outcomes: [{ text: 'You speak his name aloud. The guardian bows its head; the hearth lights itself.', effects: [chain(AF, 'done'), honor(3)] }] },
        { text: 'Leave it banked', outcomes: [{ text: 'Some fires should sleep. You reseal the door behind you and tell Hadda.', effects: [rel('ip_lorekeeper_hadda', 6), honor(2), chain(AF, 'failed')] }] },
      ],
    },
    // ------------------------------------------------------------ The Hollow Seam
    {
      id: 'ip_ch_hs_foreman', title: 'Brask\'s Ledger', kind: 'chain', decks: ['cinderpass'], cond: { chain: { id: HS, step: 'trapped' } }, cooldown: 2,
      npc: { id: 'ip_foreman_brask' },
      text: 'Foreman Brask is burning papers in his office stove when you walk in. He freezes, then smiles. "Terrible accident. Terrible."',
      choices: [
        { text: 'Grab the papers from the fire', check: { dc: 15, using: [AGI, MIGHT] }, outcomes: {
          success: [{ text: 'Half-burnt pages: payments in Aldermere silver from "the Wakeful Flame", and a map of a camp on the slopes.', effects: [flag('ip_brask_ledger'), rel('ip_foreman_brask', -20), chain(HS, 'confronted')] }],
          fail: [{ text: 'He shoves you back. The papers are ash. The miners outside, though, saw who comes and goes at night.', effects: [hp(-5), chain(HS, 'confronted')] }],
        } },
        { text: 'Read his mind', badge: 'Mind', show: { school: { id: 'mind', rank: 2 } }, outcomes: [{ text: 'Fear, greed, and a camp of robed figures on a basalt shelf.', effects: [schoolXp('mind', 25), chain(HS, 'confronted')] }] },
        { text: 'Beat it out of him', outcomes: [{ text: 'He talks. You will not be proud of how.', effects: [honor(-4), infamy(2), chain(HS, 'confronted'), fight('bandit_captain', [], [hp(-6)])] }] },
        { text: 'Take his offer of silver to forget', outcomes: [{ text: 'A hundred gold. The tunnel goes on. So does whatever waits at the end of it.', effects: [gold(100), moral(-6), ifDragon([doom(4)], [doom(1)]), chain(HS, 'failed')] }] },
      ],
    },
    {
      id: 'ip_ch_hs_camp', title: 'The Wakeful Flame', kind: 'chain', decks: ['ashen_slopes'], cond: { chain: { id: HS, step: 'confronted' } }, cooldown: 2,
      text: 'The cult camp: tents of red hide, a pit of glowing coals, and a basalt altar carved with the same sigils as Brask\'s tunnel. Twenty cultists. One leader in a skull mask.',
      choices: [
        { text: 'Strike the leader', outcomes: [{ text: 'Through the smoke, at the mask.', effects: [fight('dragon_cultist', [flag('ip_cult_evidence'), loot('loot_t3'), chain(HS, 'camp_burned')], [hp(-10)], true)] }] },
        { text: 'Steal the altar-scroll in the night', check: { dc: 17, using: [AGI, { itemTag: 'veil', bonus: 4 }] }, outcomes: {
          success: [{ text: 'You slip out with their plans, unseen.', effects: [flag('ip_cult_evidence'), chain(HS, 'camp_burned')] }],
          fail: [{ text: 'Spotted. You fight your way out with the scroll.', effects: [fight('dragon_cultist', [flag('ip_cult_evidence'), chain(HS, 'camp_burned')], [hp(-8)])] }],
        } },
        { text: 'Burn the camp from a distance', badge: 'Fire', show: { school: { id: 'fire', rank: 3 } }, outcomes: [{ text: 'Fanatics of fire, undone by fire. A scroll case survives in the embers.', effects: [flag('ip_cult_evidence'), schoolXp('fire', 30), chain(HS, 'camp_burned')] }] },
        { text: 'Fetch the Hold Guard first', cost: [time(2)], outcomes: [{ text: 'Dorrik\'s guards storm the camp beside you. Slower, safer, and the credit is shared.', effects: [rel('ip_captain_dorrik', 8), flag('ip_cult_evidence'), chain(HS, 'camp_burned')] }] },
      ],
    },
    {
      id: 'ip_ch_hs_verdict', title: 'Before the Thane', kind: 'chain', decks: ['hammerdeep'], cond: { chain: { id: HS, step: 'camp_burned' } }, cooldown: 1,
      npc: { id: 'ip_thane_brunhild' },
      text: 'Thane Brunhild reads the cult\'s scroll twice. "They meant to wake the Sleeper under my hold." She looks at you. "And who paid for the digging?"',
      choices: [
        { text: 'Name Foreman Brask', outcomes: [{ text: 'Brask is dragged from Cinderpass in chains. The Thane grants you her seal.', effects: [item('ip_hold_seal'), rel('ip_thane_brunhild', 12), rel('ip_foreman_brask', -40), chain(HS, 'done')] }] },
        { text: 'Argue for mercy: he was a pawn', check: { dc: 16, using: [CHA, WIL] }, outcomes: {
          success: [{ text: 'Brask is exiled, not executed. The Thane respects your restraint.', effects: [rel('ip_thane_brunhild', 8), moral(3), chain(HS, 'done')] }],
          fail: [{ text: '"Mercy is for those who did not dig toward a dragon." He hangs.', effects: [rel('ip_thane_brunhild', 4), san(-3), chain(HS, 'done')] }],
        } },
        { text: 'Ask for a reward in gold', outcomes: [{ text: 'She pays, and remembers that you asked.', effects: [gold(120), rel('ip_thane_brunhild', -4), chain(HS, 'done')] }] },
      ],
    },
  ]),
];
