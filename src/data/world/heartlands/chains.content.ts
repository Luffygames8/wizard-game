import { content } from '../../schemas';
import { hiddenDeed } from '../../standing/witness';
import {
  gold, crown, fame, honor, infamy, prestige, influence, morality, hp, sanity, time, flag, item, rel, chain, fight,
  CHA, FIGHT, SNEAK, LOCKS, COURT, ARCANA,
} from './hl_helpers';

const DOOR = 'chain_heartlands_iron_door';
const KNIFE = 'chain_heartlands_crowns_knife';

/**
 * Heartlands quest chains.
 * - The Iron Door (starts in Millbrook, `hl_mb_old_soldier`): Greywood → Aldermere archive → Greywood → below.
 * - The Crown's Knife (starts in Aldermere, `hl_al_cloakroom`): Millbrook courier → Greywood camp → Aldermere → the ambush.
 * Step events live in the location decks with a `chain` condition, so they are drawn (×3 weight) when you explore there.
 * The final step of each chain has an `event` and is queued the moment the chain reaches it.
 */
export default [
  content('eventChain', [
    {
      id: DOOR, name: 'The Iron Door', desc: 'An old soldier\'s story of an iron door in the Greywood that the crown once guarded, and of the key it hid in Aldermere.',
      steps: [
        { id: 'whispers', desc: 'Find the iron door under the split oak in the Greywood.' },
        { id: 'the_door', desc: 'The door has a keyhole shaped like a sun. Find its key in Aldermere\'s Royal Archive.' },
        { id: 'the_key', desc: 'Return to the Greywood with the sun-key and decide whether to open the door.' },
        { id: 'beyond', desc: 'Go through the door.', event: 'hl_chain_door_beyond' },
      ],
      reward: [fame(10), { op: 'meter', id: 'legacy', amount: 3 }],
    },
    {
      id: KNIFE, name: 'The Crown\'s Knife', desc: 'A plot to ambush the royal harvest progress on the King\'s Road, and the question of who paid for it.',
      steps: [
        { id: 'overheard', desc: 'Find the plotters\' courier in Millbrook.' },
        { id: 'the_camp', desc: 'Find the wolf\'s-head camp of hired swords in the Greywood.' },
        { id: 'the_proof', desc: 'Bring the proof to someone in Aldermere who can act on it.' },
        { id: 'the_reckoning', desc: 'The harvest progress rides out. Stop the ambush.', event: 'hl_chain_knife_reckoning' },
      ],
      reward: [{ op: 'feat', id: 'lord_toppled' }, crown(15), prestige(15), influence(15)],
    },
  ]),
  content('event', [
    // ------------------------------------------------------------ The Iron Door
    {
      id: 'hl_chain_door_found', title: 'The Door Under the Split Oak', kind: 'chain', decks: ['greywood'], once: true,
      cond: { chain: { id: DOOR, step: 'whispers' } },
      text: 'The soldier\'s directions were good: a stream, a split oak, and in the hillside a door of black iron. In its centre, worn almost smooth, is a keyhole shaped like a rayed sun.',
      choices: [
        { text: 'Take a rubbing of the keyhole', outcomes: [{ text: 'Charcoal and paper. The royal sun of Solenne, but older, with thirteen rays instead of twelve.', effects: [chain(DOOR, 'the_door')] }] },
        { text: 'Study the wards on the frame', check: { dc: 16, using: ARCANA },
          outcomes: {
            success: [{ text: 'A binding, not a lock. It keeps something IN. The key is half of the spell; it will be wherever the crown keeps dangerous things.', effects: [chain(DOOR, 'the_door'), flag('hl_door_wards_read')] }],
            fail: [{ text: 'The wards bite. You come to on the grass, nose bleeding, but you remember the keyhole.', effects: [chain(DOOR, 'the_door'), hp(-6), sanity(-4)] }],
          },
        },
        { text: 'Walk away and forget it', outcomes: [{ text: 'Some doors are shut for good reasons.', effects: [chain(DOOR, 'failed')] }] },
      ],
    },
    {
      id: 'hl_chain_door_key', title: 'The Thirteenth Ray', kind: 'chain', decks: ['aldermere'], once: true,
      cond: { chain: { id: DOOR, step: 'the_door' } },
      text: 'The Royal Archive catalogue lists it in faded ink: "Item 13. Sun-key, Greywood custody. NOT TO LEAVE THE VAULT." The vault is under the Archive, guarded, and locked by three different clerks.',
      choices: [
        { text: 'Ask Magister Quill to requisition it', show: { relTier: { npc: 'hl_magister_quill', min: 'friend' } }, outcomes: [{ text: 'Quill signs for it with a flourish. "I want a full report, and I want to come next time."', effects: [chain(DOOR, 'the_key'), rel('hl_magister_quill', 6)] }] },
        { text: 'Bribe the vault clerks (40 gold)', cost: [gold(-40)], check: { dc: 14, using: CHA },
          outcomes: {
            success: [{ text: 'Three clerks, three purses, one key in a velvet bag.', effects: [chain(DOOR, 'the_key'), honor(-2)] }],
            fail: [{ text: 'The third clerk reports you. You flee with the key and a warrant.', effects: [chain(DOOR, 'the_key'), infamy(8), crown(-6)] }],
          },
        },
        { text: 'Break into the vault at night', check: { dc: 18, using: LOCKS },
          outcomes: {
            success: [{ text: 'In and out between the bells. Nobody will notice for a year.', effects: [chain(DOOR, 'the_key'), ...hiddenDeed(-4, 0.2, { infamy: 6 })] }],
            fail: [{ text: 'Guards. You get the key and a sword-cut on the way out.', effects: [chain(DOOR, 'the_key'), hp(-12), infamy(6)] }],
          },
        },
        { text: 'Petition the crown for it openly', cost: [time(2)], check: { dc: 18, using: COURT },
          outcomes: {
            success: [{ text: 'A minister signs it over, curious what you will find. The crown will want to know.', effects: [chain(DOOR, 'the_key'), crown(3)] }],
            fail: [{ text: 'Refused, and now the vault is watched. The trail goes cold.', effects: [chain(DOOR, 'failed')] }],
          },
        },
      ],
    },
    {
      id: 'hl_chain_door_open', title: 'The Sun-Key Turns', kind: 'chain', decks: ['greywood'], once: true,
      cond: { chain: { id: DOOR, step: 'the_key' } },
      text: 'The sun-key fits. You feel it before you turn it: the cold on the other side pressing against the iron like a held breath.',
      choices: [
        { text: 'Turn the key and go down', outcomes: [{ text: 'The door swings inward on stairs that go down much further than the hill is high.', effects: [chain(DOOR, 'beyond')] }] },
        { text: 'Lock it forever and throw the key in Cold Beck', outcomes: [{ text: 'Whatever is down there stays down there. The knocking stops. You did a good thing that nobody will ever know about.', effects: [morality(6), sanity(4), chain(DOOR, 'done')] }] },
        { text: 'Renew the binding before you decide', badge: 'Warding', show: { school: { id: 'warding', rank: 2 } }, outcomes: [{ text: 'You strengthen the old wards. Now you can go down and still be sure nothing follows you up.', effects: [flag('hl_door_rebound'), { op: 'schoolXp', school: 'warding', amount: 15 }, chain(DOOR, 'beyond')] }] },
      ],
    },
    {
      id: 'hl_chain_door_beyond', title: 'Below the Greywood', kind: 'chain', decks: ['chain'], once: true,
      cond: { chain: { id: DOOR, step: 'beyond' } },
      text: 'The stairs end in a pillared hall lit by a river of grey light. A wraith in rotted crown livery stands at the far arch. "Forty years," it says. "Relieved at last?" Behind it, a passage slopes toward Bonegate.',
      choices: [
        { text: '"Yes. You are relieved, soldier."', check: { dc: 16, using: [{ attr: 'charisma' }, { attr: 'willpower' }, { school: 'necromancy' }, { school: 'spirit' }] },
          outcomes: {
            success: [{ text: 'It salutes, and fades. On the floor where it stood: a warden\'s writ for the gate below.', effects: [item('underworld_writ'), { op: 'discover', location: 'bonegate' }, morality(4), chain(DOOR, 'done')] }],
            fail: [{ text: '"You lie." It draws a grey blade.', effects: [fight('wraith', [item('underworld_writ'), { op: 'discover', location: 'bonegate' }, chain(DOOR, 'done')], [chain(DOOR, 'failed')])] }],
          },
        },
        { text: 'Destroy it', outcomes: [{ text: 'It was waiting for that, too.', effects: [fight('wraith', [item('underworld_writ'), fame(5), { op: 'discover', location: 'bonegate' }, chain(DOOR, 'done')], [chain(DOOR, 'failed'), sanity(-6)])] }] },
        { text: 'Flee back up the stairs', outcomes: [{ text: 'You lock the door behind you with shaking hands. Some secrets are bigger than you.', effects: [sanity(-6), chain(DOOR, 'failed')] }] },
      ],
    },
    // ------------------------------------------------------------ The Crown's Knife
    {
      id: 'hl_chain_knife_camp', title: 'The Wolf\'s-Head Camp', kind: 'chain', decks: ['greywood'], once: true,
      cond: { chain: { id: KNIFE, step: 'the_camp' } },
      text: 'A disciplined camp, not a bandit rabble: twelve hired swords in good boots, drilling, with a wolf\'s head painted on a shield by the command tent.',
      choices: [
        { text: 'Slip into the command tent', check: { dc: 16, using: SNEAK },
          outcomes: {
            success: [{ text: 'Orders, a purse of crown silver, and a seal: the private signet of Chancellor Orrin Vale. He means to kill the king and hang it on the Duchess.', effects: [chain(KNIFE, 'the_proof'), gold(20)] }],
            fail: [{ text: 'A sentry spots you. You grab the orders and run, with the captain on your heels.', effects: [fight('bandit_captain', [chain(KNIFE, 'the_proof')], [chain(KNIFE, 'failed'), hp(-6)])] }],
          },
        },
        { text: 'Pose as a recruit', check: { dc: 18, using: [{ attr: 'charisma' }, { meter: 'infamy', per: 0.15 }] },
          outcomes: {
            success: [{ text: 'They hire you. At night you copy the orders by candlelight. Chancellor Vale\'s seal is on every page.', effects: [chain(KNIFE, 'the_proof'), gold(10)] }],
            fail: [{ text: 'Someone recognizes you from the courier\'s description.', effects: [fight('bandit_captain', [chain(KNIFE, 'the_proof')], [chain(KNIFE, 'failed')])] }],
          },
        },
        { text: 'Scout from the trees with your beast', badge: 'Beast', show: { beast: { ability: 'scout' } }, outcomes: [{ text: 'Your companion steals a dispatch case from the tent and brings it to you. Vale\'s seal, plain as day.', effects: [chain(KNIFE, 'the_proof'), { op: 'beastBond', amount: 10 }] }] },
        { text: 'Burn the camp and be done with it', check: { dc: 16, using: FIGHT },
          outcomes: {
            success: [{ text: 'The camp burns; the plot is crippled. But the proof burns too. Whoever paid for it walks free.', effects: [chain(KNIFE, 'failed'), fame(6), crown(4)] }],
            fail: [{ text: 'They put out the fire, and you.', effects: [chain(KNIFE, 'failed'), hp(-15)] }],
          },
        },
      ],
    },
    {
      id: 'hl_chain_knife_proof', title: 'A Seal That Hangs a Chancellor', kind: 'chain', decks: ['aldermere'], once: true,
      cond: { chain: { id: KNIFE, step: 'the_proof' } },
      text: 'You hold Orrin Vale\'s signet on orders to murder the king. In Aldermere, who you show this to decides whether you live through the season.',
      choices: [
        { text: 'Take it to Captain Brannoch', outcomes: [{ text: 'The honest captain reads it twice and goes white. "The progress rides in a week. We do this quietly, and we do it on the road."', effects: [rel('hl_captain_brannoch', 15), chain(KNIFE, 'the_reckoning')] }] },
        { text: 'Take it to Duchess Corve', outcomes: [{ text: 'She smiles like a cat at an open cage. "Leave it to me. And ride with the progress; I want a witness."', effects: [rel('hl_duchess_maelis', 20), flag('hl_knife_duchess'), chain(KNIFE, 'the_reckoning')] }] },
        { text: 'Blackmail the Chancellor', check: { dc: 18, using: [{ attr: 'charisma' }, { meter: 'infamy', per: 0.15 }, { meter: 'influence', per: 0.1 }] },
          outcomes: {
            success: [{ text: 'Orrin pays, and pays, and calls off the ambush. He will never stop looking for a way to kill you.', effects: [gold(150), influence(15), rel('hl_chancellor_orrin', -60), ...hiddenDeed(-15, 0.2, { infamy: 10 }), chain(KNIFE, 'failed')] }],
            fail: [{ text: 'Orrin smiles. "Arrest this forger." The proof burns in his fire.', effects: [chain(KNIFE, 'failed'), { op: 'startEvent', event: 'standing_arrest' }] }],
          },
        },
        { text: 'Burn it and stay out of it', outcomes: [{ text: 'A king\'s life is a heavy thing to carry. You set it down.', effects: [chain(KNIFE, 'failed'), sanity(-4), morality(-4)] }] },
      ],
    },
    {
      id: 'hl_chain_knife_reckoning', title: 'Ambush on the King\'s Road', kind: 'chain', decks: ['chain'], once: true,
      cond: { chain: { id: KNIFE, step: 'the_reckoning' } },
      text: 'Banners, trumpets, the royal carriage. Then crossbow bolts from the hedgerows and twelve wolf\'s-head swords on the road, led by a knight in black-painted plate.',
      choices: [
        { text: 'Hold the road against their knight', outcomes: [{ text: 'You meet the black knight before the carriage.', effects: [fight('knight', [fame(15), honor(5), flag('hl_orrin_disgraced'), chain(KNIFE, 'done')], [hp(-10), chain(KNIFE, 'failed')])] }] },
        { text: 'Rally the escort', check: { dc: 18, using: [{ attr: 'charisma' }, { martial: true }, { meter: 'honor', per: 0.1 }] },
          outcomes: {
            success: [{ text: 'You turn a rout into a wall of shields. The ambush breaks; the prisoners name Vale before nightfall.', effects: [fame(12), flag('hl_orrin_disgraced'), chain(KNIFE, 'done')] }],
            fail: [{ text: 'The escort scatters. The king survives, barely, and the plotters escape into the Greywood.', effects: [hp(-8), crown(4), chain(KNIFE, 'failed')] }],
          },
        },
        { text: 'Shield the carriage with magic', badge: 'Warding', show: { any: [{ spell: 'tag:ward' }, { anySchool: { rank: 4 } }] }, check: { dc: 16, using: ARCANA },
          outcomes: {
            success: [{ text: 'Bolts shatter on your ward. Brannoch\'s men take the plotters alive, and they sing.', effects: [fame(12), { op: 'schoolXp', school: '*', amount: 20, source: 'combat' }, flag('hl_orrin_disgraced'), chain(KNIFE, 'done')] }],
            fail: [{ text: 'Your ward cracks. The king lives, but the knight escapes and the trail goes cold.', effects: [hp(-6), crown(4), chain(KNIFE, 'failed')] }],
          },
        },
      ],
    },
  ]),
];

