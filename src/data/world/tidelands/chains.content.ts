import { content } from '../../schemas';
import { meter, rep, consortium, gold, res, flag, time, loot, relNpc, hiddenDeed } from './helpers';

/**
 * Two Tidelands quest chains. Steps carry no `event`: each step's event sits on deck `chain` and is gated by
 * `chain: {id, step}` + `location`, so it fires when you explore the right place while the step is active.
 */
const BT = 'chain_tidelands_black_tide';
const DB = 'chain_tidelands_drowned_bell';
const step = (id: string, s: string, location: string) => ({ all: [{ chain: { id, step: s } }, { location }] });

export default [
  content('eventChain', [
    {
      id: BT, name: 'The Black Tide', desc: 'A smuggling ring moves forbidden potions through the Mangrove Mire, and someone rich in Saltmere is paying the watch to look away.',
      steps: [
        { id: 'whispers', desc: 'Find out who moves the Black Tide cargo through Saltmere harbour.' },
        { id: 'cache', desc: 'Find the ring\'s cache in the Mangrove Mire.' },
        { id: 'captain', desc: 'Confront the gold-toothed captain who runs the channels.' },
        { id: 'reckoning', desc: 'Return to Saltmere and settle accounts with the ring\'s patron.' },
      ],
      reward: [meter('fame', 8), meter('prestige', 5), loot('loot_t3')],
    },
    {
      id: DB, name: 'The Drowned Bell', desc: 'The tide-folk\'s bronze bell once sang the Mire\'s serpent to sleep. It sank forty years ago. Find it, take it back, and ring it again.',
      steps: [
        { id: 'plea', desc: 'Hear Elder Maru out in Coralreach.' },
        { id: 'dive', desc: 'Dive the drowned tower off Coralreach for word of the bell.' },
        { id: 'serpent', desc: 'Recover the bell from the serpent\'s lair in the Mangrove Mire.' },
        { id: 'ringing', desc: 'Bring the bell home to Coralreach.' },
      ],
      reward: [meter('fame', 10), rep(10), { op: 'meter', id: 'piety', key: 'verdana', amount: 5 }],
    },
  ]),
  content('event', [
    // ---------------------------------------------------------------- The Black Tide
    {
      id: 'td_ch_bt_hook', title: 'The Black Tide', kind: 'chain', decks: ['saltmere'], once: true,
      cond: { all: [{ flag: 'td_black_tide_known' }, { not: { chain: { id: BT } } }, { notFlag: 'td_bt_closed' }] },
      text: 'Everywhere you go in Saltmere, the same name surfaces and sinks again: the Black Tide. Bodies in the shallows. Bribed watchmen. Potions that should not exist.',
      choices: [
        { text: 'Start pulling the thread', outcomes: [{ text: 'You start asking quiet questions in loud places.', effects: [{ op: 'chain', id: BT, to: 'start' }] }] },
        { text: 'Leave it alone', outcomes: [{ text: 'Some threads pull back.', effects: [flag('td_bt_closed')] }] },
      ],
    },
    {
      id: 'td_ch_bt_whispers', title: 'Following the Crates', kind: 'chain', decks: ['chain'], cooldown: 1, cond: step(BT, 'whispers', 'saltmere'),
      text: 'Black Tide crates leave the harbour on the dark of the moon. Someone on the quay knows which lighter carries them.',
      choices: [
        { text: 'Shadow a dockhand at night', cost: [time(1)], check: { dc: 15, using: [{ attr: 'agility' }, { school: 'shadow' }, { beastAbility: 'scout' }], label: 'stealth' }, outcomes: {
          success: [{ text: 'He leads you to a lighter, and the lighter leads up the Mire channel.', effects: [{ op: 'chain', id: BT, to: 'cache' }] }],
          fail: [{ text: 'He spots you and runs. Try again another night.', effects: [res('stamina', -6)] }],
        } },
        { text: 'Bribe the watch sergeant (30 gold)', cost: [gold(-30)], outcomes: [{ text: '"Hanged man\'s tree. Where the mangroves kneel. You didn\'t hear it from me."', effects: [{ op: 'chain', id: BT, to: 'cache' }, meter('honor', -1)] }] },
        { text: 'Ask Black Sal', show: { relTier: { npc: 'td_npc_black_sal', min: 'acquaintance' } }, outcomes: [{ text: 'Sal sighs. "The Tide undercuts my business. Go ruin them." Directions follow.', effects: [{ op: 'chain', id: BT, to: 'cache' }, relNpc(5, 'td_npc_black_sal')] }] },
        { text: 'Drop the matter', outcomes: [{ text: 'You let the Black Tide flow on without you.', effects: [{ op: 'chain', id: BT, to: 'failed' }] }] },
      ],
    },
    {
      id: 'td_ch_bt_cache', title: 'Where the Mangroves Kneel', kind: 'chain', decks: ['chain'], cooldown: 1, cond: step(BT, 'cache', 'mangrove_mire'),
      text: 'Under a dead mangrove bent like a man in prayer, oilcloth bundles are lashed beneath the waterline. Vials of black liquid that writhes when you shake it.',
      choices: [
        { text: 'Smash every vial', cost: [res('toxicity', 6)], outcomes: [{ text: 'The black stuff hisses into the water. Somewhere, someone just lost a fortune.', effects: [meter('morality', 5), { op: 'chain', id: BT, to: 'captain' }] }] },
        { text: 'Pocket a few vials for yourself', outcomes: [{ text: 'They are worth more than gold to the wrong buyer.', effects: [gold(40), meter('infamy', 3), meter('morality', -5), { op: 'chain', id: BT, to: 'captain' }] }] },
        { text: 'Analyse the brew', badge: 'Alchemist', show: { alchemyRank: { min: 2 } }, outcomes: [{ text: 'Bloodmoss, serpent-bile and something from the Underworld. It is bait: the smugglers feed it to the serpent to keep their channels safe.', effects: [{ op: 'alchemyXp', amount: 25, source: 'discovery' }, flag('td_serpent_bait'), { op: 'chain', id: BT, to: 'captain' }] }] },
      ],
    },
    {
      id: 'td_ch_bt_captain', title: 'Captain Gold-Tooth', kind: 'chain', decks: ['chain'], cooldown: 1, cond: step(BT, 'captain', 'mangrove_mire'),
      text: 'A skiff noses out of the fog: Captain Ilvar Gold-Tooth and four of his crew. "You have been in my larder. Join me, or feed what lives in the water."',
      choices: [
        { text: 'Fight', outcomes: [{ text: 'He draws a foreign blade and laughs.', effects: [{ op: 'combat', enemy: 'bandit_captain', onWin: [loot('loot_bandit'), meter('fame', 4), flag('td_ilvar_beaten'), { op: 'chain', id: BT, to: 'reckoning' }], onLose: [res('health', -15), { op: 'gold', amount: -30 }] }] }] },
        { text: 'Join him', outcomes: [{ text: 'He spits in his palm and shakes. You are Black Tide now.', effects: [flag('td_black_tide_joined'), gold(30), meter('infamy', 5), meter('morality', -8), { op: 'chain', id: BT, to: 'reckoning' }] }] },
        { text: 'Turn his crew against him', check: { dc: 18, using: [{ attr: 'charisma' }, { school: 'mind' }, { meter: 'fame', per: 0.05 }], label: 'persuade' }, outcomes: {
          success: [{ text: 'You remind them how little of the take they see. They throw him overboard themselves.', effects: [meter('fame', 3), flag('td_ilvar_beaten'), { op: 'chain', id: BT, to: 'reckoning' }] }],
          fail: [{ text: 'They laugh, and come at you together.', effects: [{ op: 'combat', enemy: 'bandit_captain', onWin: [flag('td_ilvar_beaten'), { op: 'chain', id: BT, to: 'reckoning' }], onLose: [res('health', -18)] }] }],
        } },
      ],
    },
    {
      id: 'td_ch_bt_reckoning', title: 'The House of Marr', kind: 'chain', decks: ['chain'], cooldown: 1, cond: step(BT, 'reckoning', 'saltmere'),
      npc: { id: 'td_npc_prince_aurelio' },
      text: 'Every ledger, every bribe, every drowned courier leads to one door: the palace of Prince Aurelio Marr. He receives you in a room full of maps. "Name your price," he says. "Everyone has one."',
      choices: [
        { text: 'Expose him to the harbourmaster', show: { notFlag: 'td_black_tide_joined' }, outcomes: [{ text: 'The Consortium sacrifices Marr to save itself. Saltmere\'s harbour is cleaner, for a while.', effects: [rep(10), meter('honor', 5), consortium(-8), relNpc(-50), relNpc(15, 'td_npc_harbormaster_vossa'), { op: 'chain', id: BT, to: 'done' }] }] },
        { text: 'Name your price', outcomes: [{ text: 'He pays without blinking. Now you are in his ledger too.', effects: [gold(120), meter('influence', 6), meter('morality', -8), relNpc(10), { op: 'chain', id: BT, to: 'done' }] }] },
        { text: 'Take the Black Tide for yourself', badge: 'Black Tide', show: { flag: 'td_black_tide_joined' }, outcomes: [{ text: 'With Ilvar\'s crew behind you and Marr\'s gold beneath you, the channels are yours.', effects: [gold(80), meter('infamy', 10), { op: 'guildRep', amount: 10 }, flag('td_black_tide_boss'), { op: 'chain', id: BT, to: 'done' }] }] },
        { text: 'Use the ledger at court', show: { any: [{ flag: 'td_marr_ledger' }, { flag: 'td_marr_scuttling' }] }, outcomes: [{ text: 'Crown magistrates arrive by the next tide. Marr is ruined; the Crown remembers who gave him to them.', effects: [meter('influence', 10), meter('prestige', 8), { op: 'meter', id: 'reputation', key: 'faction:crown_of_aldermere', amount: 10 }, consortium(-12), { op: 'chain', id: BT, to: 'done' }] }] },
      ],
    },
    // ---------------------------------------------------------------- The Drowned Bell
    {
      id: 'td_ch_db_hook', title: 'Elder Maru\'s Request', kind: 'chain', decks: ['coralreach'], once: true, npc: { id: 'td_npc_elder_maru' },
      cond: { all: [{ any: [{ flag: 'td_bell_rumor' }, { flag: 'td_serpent_binding' }, { flag: 'td_serpent_seen' }] }, { not: { chain: { id: DB } } }] },
      text: 'Elder Maru finds you on the slip. Her gills flutter as she speaks. "You have been asking about our bell. Then you will hear the rest. The serpent hunts our skiffs now. Bring the bell home, and we will owe you more than pearls."',
      choices: [
        { text: 'Swear to find it', outcomes: [{ text: 'She presses a pearl into your hand. "For luck. You will need it."', effects: [{ op: 'item', id: 'pearl' }, relNpc(8), { op: 'chain', id: DB, to: 'start' }, { op: 'chain', id: DB, to: 'dive' }] }] },
        { text: 'Ask for payment up front', outcomes: [{ text: '"Land-folk." She pays, coldly.', effects: [gold(20), relNpc(-4), { op: 'chain', id: DB, to: 'start' }, { op: 'chain', id: DB, to: 'dive' }] }] },
        { text: 'Refuse', outcomes: [{ text: 'She turns back to the sea without another word.', effects: [relNpc(-6)] }] },
      ],
    },
    {
      id: 'td_ch_db_dive', title: 'The Drowned Tower', kind: 'chain', decks: ['chain'], cooldown: 1, cond: step(DB, 'dive', 'coralreach'),
      text: 'Forty feet down, the old bell tower lies on its side in a forest of kelp. The bell is gone; the chains that held it are snapped, and gouged by teeth.',
      choices: [
        { text: 'Dive and search the tower', cost: [res('stamina', -12)], check: { dc: 16, using: [{ attr: 'might' }, { attr: 'willpower' }], label: 'swim' }, outcomes: {
          success: [{ text: 'In the bell-chamber, a trail of scales and a smear of Mire-mud. It was dragged inland.', effects: [{ op: 'chain', id: DB, to: 'serpent' }] }],
          fail: [{ text: 'Your lungs give out before you reach the chamber.', effects: [res('health', -12)] }],
        } },
        { text: 'Walk the seabed', badge: 'Water-breathing', show: { any: [{ spell: 'tag:water_breathing' }, { race: 'tidefolk' }] }, outcomes: [{ text: 'You take your time. Among the kelp you find the trail, and a little sunken silver.', effects: [gold(15), { op: 'chain', id: DB, to: 'serpent' }] }] },
        { text: 'Send your beast down', show: { beast: { element: 'water' } }, outcomes: [{ text: 'Your companion surfaces with a scale as large as a shield.', effects: [{ op: 'beastBond', amount: 8 }, { op: 'chain', id: DB, to: 'serpent' }] }] },
      ],
    },
    {
      id: 'td_ch_db_serpent', title: 'The Serpent\'s Hoard', kind: 'chain', decks: ['chain'], cooldown: 1, cond: step(DB, 'serpent', 'mangrove_mire'),
      text: 'In a drowned cave beneath the deepest pool of the Mire, the serpent sleeps coiled around its hoard. Green bronze shows between its coils: the bell.',
      choices: [
        { text: 'Fight it for the bell', show: { martialLevel: { min: 3 } }, outcomes: [{ text: 'It uncoils.', effects: [{ op: 'combat', enemy: 'sea_serpent', deadly: true, onWin: [loot('loot_t4'), meter('fame', 10), { op: 'feat', id: 'named_slayer' }, { op: 'chain', id: DB, to: 'ringing' }], onLose: [res('health', -20)] }] }] },
        { text: 'Lift the bell while it sleeps', check: { dc: 20, using: [{ attr: 'agility' }, { school: 'shadow' }, { school: 'gravity' }, { beastAbility: 'carry' }], label: 'stealth' }, outcomes: {
          success: [{ text: 'You ease the bell from between its coils. It sighs in its sleep.', effects: [{ op: 'chain', id: DB, to: 'ringing' }] }],
          fail: [{ text: 'One eye opens. You run. It does not follow, yet.', effects: [res('health', -10), res('sanity', -8)] }],
        } },
        { text: 'Lull it deeper with Black Tide bait', show: { flag: 'td_serpent_bait' }, cost: [res('toxicity', 5)], outcomes: [{ text: 'You pour the smugglers\' brew into the pool. The serpent sinks into a dreamless sleep.', effects: [{ op: 'chain', id: DB, to: 'ringing' }] }] },
        { text: 'Sing it a lullaby', badge: 'Sound', show: { school: { id: 'sound', rank: 2 } }, cost: [res('mana', -20)], outcomes: [{ text: 'It hums back. You walk out with the bell in your arms.', effects: [{ op: 'schoolXp', school: 'sound', amount: 20, source: 'practice' }, { op: 'chain', id: DB, to: 'ringing' }] }] },
      ],
    },
    {
      id: 'td_ch_db_ringing', title: 'The Bell Rings', kind: 'chain', decks: ['chain'], cooldown: 1, cond: step(DB, 'ringing', 'coralreach'), npc: { id: 'td_npc_elder_maru' },
      text: 'All Coralreach comes down to the slip as you bring the green bronze bell ashore. Elder Maru touches it and weeps. A Consortium agent at the back of the crowd is already counting its weight in gold.',
      choices: [
        { text: 'Give the bell to the tide-folk', outcomes: [{ text: 'They hang it in the lighthouse. When it rings, far away in the Mire, something settles into sleep.', effects: [relNpc(20), flag('td_serpent_sleeps'), { op: 'chain', id: DB, to: 'done' }] }] },
        { text: 'Sell it to the Consortium agent', outcomes: [{ text: 'Two hundred gold. The tide-folk will never forgive you, and the serpent never sleeps again.', effects: [gold(200), consortium(6), relNpc(-40), rep(-20), meter('morality', -10), { op: 'chain', id: DB, to: 'failed' }] }] },
      ],
    },
  ]),
];
