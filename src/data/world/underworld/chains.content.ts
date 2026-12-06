import { content } from '../../schemas';
import {
  UNDEAD, LIVING, gold, pay, hp, sta, san, cor, fame, honor, infamy, moral, prestige, influence, piety, rep, court, flag, item,
  time, loot, doom, rel, meet, schoolXp, chain, fight,
  SILVER, NECRO, SNEAK, MIGHT, NERVE,
} from './uw';

const THRONE = 'chain_underworld_bone_throne';
const SOUL = 'chain_underworld_lost_soul';

/**
 * Two Underworld quest chains. Step events are drawn from the location decks while the chain sits on that step
 * (chain events weigh ×3), so the player goes where the step description says.
 */
export default [
  content('eventChain', [
    {
      id: THRONE, name: 'The Hollow Crown',
      desc: 'King Malcanth has not moved in a century. Someone rules in his name. The Bone Throne could be taken — by a citizen of the dead, or by a very bold guest.',
      steps: [
        { id: 'allies', desc: 'Win a power of Duskhallow to your side: the Necromancers\' Court, the Ossuary Athenaeum or the Lantern Watch.' },
        { id: 'secret', desc: 'Learn the truth behind the silent King, in Duskhallow.' },
        { id: 'crown', desc: 'Recover the Crown of Ash from the knight who guards it in the River of Ash.' },
        { id: 'claim', desc: 'Return to Duskhallow and claim the Bone Throne before the Pale Court.' },
      ],
      reward: [prestige(20), fame(15)],
    },
    {
      id: SOUL, name: 'A Soul Misplaced',
      desc: 'A dead girl at the Bonegate begs you to find her living brother\'s soul, stolen while he slept and sold in the Glass Market.',
      steps: [
        { id: 'broker', desc: 'Find the stolen soul in Duskhallow\'s Glass Market.' },
        { id: 'river', desc: 'The jar went downriver on a corpse-barge. Search the River of Ash.' },
        { id: 'return', desc: 'Bring the soul back to the Bonegate so a guide can carry it home.' },
      ],
      reward: [moral(10), piety(10), fame(6)],
    },
  ]),
  content('event', [
    // ------------------------------------------------------------ The Hollow Crown
    {
      id: 'uw_ch_throne_whisper', title: 'A Whisper at Court',
      text: 'A masked courtier draws you behind a pillar of the Hall of Ribs. "The King has not blinked on his own in a hundred years. Someone blinks for him. The throne is empty — if you are bold enough to see it."',
      decks: ['duskhallow'], kind: 'chain', once: true,
      cond: { any: [UNDEAD, { meter: { id: 'reputation', key: 'faction:pale_court', min: 15 } }, { school: { id: 'necromancy', rank: 4 } }] },
      choices: [
        { text: 'Listen closely', outcomes: [{ text: 'The courtier names those who might back a new ruler, and vanishes before you can see his face.', effects: [chain(THRONE, 'start'), cor(1)] }] },
        { text: 'Report the treason to the Chancellor', outcomes: [{ text: 'Chancellor Grey thanks you and the courtier is never seen again. She will remember your loyalty.', effects: [court(8), rel('uw_chancellor_isolde', 10), honor(-2)] }] },
        { text: 'Pretend you heard nothing', outcomes: [{ text: 'Thrones are for other people.', effects: [] }] },
      ],
    },
    {
      id: 'uw_ch_throne_allies', title: 'Kingmakers of the Dead',
      text: 'A throne needs hands to lift you onto it. Duskhallow has three such hands: the Necromancers\' Court, the Ossuary Athenaeum, and the Lantern Watch.',
      decks: ['duskhallow', 'chain'], kind: 'chain', cond: { all: [{ chain: { id: THRONE, step: 'allies' } }, { location: 'duskhallow' }] },
      choices: [
        { text: 'Rally the Necromancers\' Court', show: { guild: { id: 'necromancers_court', rank: 2 } }, badge: 'Guild', check: { dc: 16, using: [...SILVER, { school: 'necromancy' }], label: 'rally' },
          outcomes: { success: [{ text: 'The Hall of Hands votes for you, palms raised.', effects: [chain(THRONE, 'secret'), influence(5), { op: 'guildRep', amount: 10 }] }], fail: [{ text: 'They want more power first. Return when you have it.', effects: [influence(-2)] }] } },
        { text: 'Win Magister Orvane\'s support', check: { dc: 18, using: [{ attr: 'intellect' }, { school: '*' }, { meter: 'prestige', per: 0.05 }], label: 'convince' },
          outcomes: { success: [{ text: '"A ruler who reads. How novel." The Athenaeum is with you.', effects: [chain(THRONE, 'secret'), rel('uw_magister_orvane', 10)] }], fail: [{ text: 'He finds your arguments thin.', effects: [rel('uw_magister_orvane', -3)] }] } },
        { text: 'Win Captain Rusk and the Lantern Watch', check: { dc: 18, using: [{ martial: true }, { meter: 'honor', per: 0.15 }, { attr: 'charisma' }], label: 'convince' },
          outcomes: { success: [{ text: '"The Watch serves the city, not a puppet." Rusk clasps your arm.', effects: [chain(THRONE, 'secret'), rel('uw_captain_rusk', 10), honor(2)] }], fail: [{ text: 'Rusk will not move against his oath without proof.', effects: [rel('uw_captain_rusk', -2)] }] } },
        { text: 'Buy enough lesser lords (150 gold)', cost: [gold(-150)], outcomes: [{ text: 'Gold buys the dead as well as the living, if less loyally.', effects: [chain(THRONE, 'secret'), infamy(3)] }] },
        { text: 'Give up on the throne', outcomes: [{ text: 'You let the whisper die.', effects: [chain(THRONE, 'failed')] }] },
      ],
    },
    {
      id: 'uw_ch_throne_secret', title: 'The Puppet King',
      text: 'Behind the throne room, a narrow stair. At its foot, a chamber of strings and mirrors where Chancellor Grey works the King\'s eyelids like a puppeteer. Malcanth\'s mind is long gone.',
      decks: ['duskhallow', 'chain'], kind: 'chain', cond: { all: [{ chain: { id: THRONE, step: 'secret' } }, { location: 'duskhallow' }] },
      choices: [
        { text: 'Steal her ledgers as proof', check: { dc: 18, using: SNEAK, label: 'steal' },
          outcomes: {
            success: [{ text: 'Proof in her own hand. The Chancellor will fall when you choose. The Crown of Ash is the last piece: she hid it in the river, with a guardian.', effects: [chain(THRONE, 'crown'), flag('uw_chancellor_proof', true)] }],
            fail: [{ text: 'A mirror shows her your face. She smiles. Assassins find you that night.', effects: [fight('assassin', [chain(THRONE, 'crown')], [hp(-15)], true), rel('uw_chancellor_isolde', -30)] }],
          } },
        { text: 'Confront her and offer a bargain', check: { dc: 20, using: SILVER, label: 'bargain' },
          outcomes: { success: [{ text: 'She is tired of pulling strings. She will step aside — for a seat at your right hand. She tells you where the Crown lies.', effects: [chain(THRONE, 'crown'), rel('uw_chancellor_isolde', 15), flag('uw_chancellor_bargain', true)] }], fail: [{ text: 'She calls the guard. You flee with a crossbow bolt in your shoulder.', effects: [hp(-18), court(-10)] }] } },
        { text: 'Read the King\'s fading mind', show: { any: [{ school: { id: 'mind', rank: 3 } }, { school: { id: 'necromancy', rank: 4 } }] }, badge: 'Mind', check: { dc: 17, using: [{ school: 'mind' }, ...NECRO], label: 'read' },
          outcomes: { success: [{ text: 'A last ember of Malcanth thanks you, and shows you where his crown was drowned.', effects: [chain(THRONE, 'crown'), schoolXp('*', 30)] }], fail: [{ text: 'His mind is a well of dark water. You nearly drown in it.', effects: [san(-20)] }] } },
      ],
    },
    {
      id: 'uw_ch_throne_crown', title: 'The Crown of Ash',
      text: 'On a drowned island, a death knight kneels beside a crown of grey iron set in the ash, sword across his knees. He rises as you approach.',
      decks: ['river_of_ash', 'chain'], kind: 'chain', cond: { all: [{ chain: { id: THRONE, step: 'crown' } }, { location: 'river_of_ash' }] },
      choices: [
        { text: 'Fight for the crown', outcomes: [{ text: '"Then prove yourself worthy of it."', effects: [fight('death_knight', [chain(THRONE, 'claim'), fame(8)], [hp(-10)], true)] }] },
        { text: 'Swear an oath to rule justly', check: { dc: 18, using: [{ meter: 'honor', per: 0.2 }, { attr: 'willpower' }], label: 'oath' },
          outcomes: { success: [{ text: 'He studies you, then kneels. "Long have I waited for one who would ask." He hands you the crown.', effects: [chain(THRONE, 'claim'), honor(5), flag('uw_oath_crown', true)] }], fail: [{ text: '"Liar." He raises his sword.', effects: [fight('death_knight', [chain(THRONE, 'claim')], [hp(-12)], true)] }] } },
        { text: 'Turn back for now', outcomes: [{ text: 'The knight kneels again, patient as stone.', effects: [] }] },
      ],
    },
    {
      id: 'uw_ch_throne_claim', title: 'The Bone Throne',
      text: 'You walk into the Hall of Ribs with the Crown of Ash. The court falls silent. The Bone Throne waits — and so does every lord who would rather it stayed empty.',
      decks: ['duskhallow', 'chain'], kind: 'chain', cond: { all: [{ chain: { id: THRONE, step: 'claim' } }, { location: 'duskhallow' }] },
      choices: [
        { text: 'Claim the throne as one of the dead', badge: 'Undead', show: UNDEAD, check: { dc: 20, using: [...SILVER, { meter: 'reputation', key: 'faction:pale_court', per: 0.15 }], label: 'claim' },
          outcomes: {
            success: [{ text: 'The dead kneel, rank on rank, bones clattering like applause. You are the Monarch of the Hollow Deep.', effects: [chain(THRONE, 'done'), court(30), { op: 'win', path: 'bone_throne', text: 'You sit the Bone Throne and rule the dead.' }] }],
            partial: [{ text: 'Half the court kneels. The other half draws steel. You must win more of them before you try again.', effects: [court(-5), hp(-10)] }],
            fail: [{ text: 'The lords rise against you. You flee the Hall with the crown and little else.', effects: [court(-15), hp(-20), infamy(5)] }],
          } },
        { text: 'Claim it as the warm-blooded ruler of the dead', badge: 'Living', show: LIVING,
          enable: { any: [{ school: { id: 'necromancy', rank: 5 } }, { meter: { id: 'reputation', key: 'faction:pale_court', min: 40 } }] }, hint: 'Needs Necromancy Master or Pale Court reputation 40',
          check: { dc: 24, using: [...SILVER, { school: 'necromancy' }, { meter: 'reputation', key: 'faction:pale_court', per: 0.15 }], label: 'claim' },
          outcomes: {
            success: [{ text: 'No living soul has ever sat the Bone Throne. You do. The dead bow to your heartbeat, awed and afraid.', effects: [chain(THRONE, 'done'), court(30), { op: 'win', path: 'bone_throne', text: 'A living ruler on the Bone Throne.' }] }],
            partial: [{ text: 'They will not kneel to a heartbeat. Not yet.', effects: [court(-5), san(-10)] }],
            fail: [{ text: 'The court turns on the warm intruder. You barely escape with your life.', effects: [court(-20), hp(-25)] }],
          } },
        { text: 'Expose the Chancellor and crown a regency council instead', show: { flag: 'uw_chancellor_proof' },
          outcomes: [{ text: 'You lay out the ledgers. Grey is unmade, the King laid to rest, and a council rules. You hold a seat, not the throne.', effects: [chain(THRONE, 'done'), influence(20), court(15), honor(5), { op: 'feat', id: 'lord_toppled' }] }] },
        { text: 'Walk away from the throne', outcomes: [{ text: 'You lay the crown on the empty seat and leave. Some thrones are better empty.', effects: [chain(THRONE, 'failed'), honor(3), moral(3)] }] },
      ],
    },
    // ------------------------------------------------------------ A Soul Misplaced
    {
      id: 'uw_ch_soul_plea', title: 'The Girl at the Gate',
      text: 'A small ghost in a nightdress tugs at your sleeve. "My brother Tam is still alive, up top. But a man took his soul while he slept and sold it down here. He won\'t wake up without it. Please."',
      decks: ['bonegate'], kind: 'chain', once: true,
      choices: [
        { text: 'Promise to find it', outcomes: [{ text: '"The lady in the Glass Market buys souls," she whispers. "Start there."', effects: [chain(SOUL, 'start'), honor(2)] }] },
        { text: 'Send her to Elsa Lanternhand', outcomes: [{ text: 'Elsa takes the girl\'s hand. She looks at you as if you have disappointed her.', effects: [rel('uw_guide_elsa', -3)] }] },
        { text: 'Tell her there is nothing to be done', outcomes: [{ text: 'She nods, as if she knew, and fades.', effects: [san(-4)] }] },
      ],
    },
    {
      id: 'uw_ch_soul_broker', title: 'Tam\'s Soul',
      text: 'Mother Quill turns a jar in her fingers. Inside, a soul flickers like a boy\'s candle. "Oh, this one? Sold. Well — promised. To a buyer downriver. Unless you outbid him."',
      decks: ['duskhallow', 'chain'], kind: 'chain', npc: { id: 'uw_mother_quill' }, cond: { all: [{ chain: { id: SOUL, step: 'broker' } }, { location: 'duskhallow' }] },
      choices: [
        { text: 'Outbid the buyer (80 gold)', cost: [gold(-80)], outcomes: [{ text: 'She smiles and hands it over. Fair trade, to her.', effects: [chain(SOUL, 'return')] }] },
        { text: 'Steal the jar', check: { dc: 18, using: SNEAK, label: 'steal' },
          outcomes: { success: [{ text: 'Jar in hand, you are gone before she counts her shelves.', effects: [chain(SOUL, 'return'), rel('$npc', -20), infamy(2)] }], fail: [{ text: 'She shrieks. The jar goes onto the next corpse-barge downriver, out of reach.', effects: [chain(SOUL, 'river'), rel('$npc', -15), pay(10)] }] } },
        { text: 'Shame her with the girl\'s story', check: { dc: 17, using: [{ attr: 'charisma' }, { meter: 'morality', per: 0.1 }], label: 'shame' },
          outcomes: { success: [{ text: 'Something in her that was once a mother flinches. She hands it over without a word.', effects: [chain(SOUL, 'return'), moral(2)] }], fail: [{ text: '"Sentiment is not currency." She sends it downriver to her buyer.', effects: [chain(SOUL, 'river')] }] } },
        { text: 'Let her sell it and follow the barge', outcomes: [{ text: 'You will take it from the buyer instead.', effects: [chain(SOUL, 'river')] }] },
      ],
    },
    {
      id: 'uw_ch_soul_river', title: 'The Corpse-Barge',
      text: 'The barge has run aground in the ash. Its pilot, a ghoul gone feral, crouches over a crate of soul-jars, crooning to them.',
      decks: ['river_of_ash', 'chain'], kind: 'chain', cond: { all: [{ chain: { id: SOUL, step: 'river' } }, { location: 'river_of_ash' }] },
      choices: [
        { text: 'Take the jar by force', outcomes: [{ text: 'It will not let go of its treasures.', effects: [fight('grave_ghoul', [chain(SOUL, 'return'), loot('loot_undead')], [hp(-8)])] }] },
        { text: 'Trade it something shinier', show: { any: [{ item: 'gemstone' }, { item: 'pearl' }] }, outcomes: [{ text: 'It snatches the bauble and lets you choose a jar. You find Tam by his flicker.', effects: [chain(SOUL, 'return'), { op: 'if', cond: { item: 'gemstone' }, then: [item('gemstone', -1)], else: [item('pearl', -1)] }] }] },
        { text: 'Free every soul on the barge', check: { dc: 17, using: [...NECRO, ...MIGHT], label: 'free' },
          outcomes: { success: [{ text: 'You break the jars. Dozens of souls rise. Tam\'s stays, circling you, waiting to be carried home.', effects: [chain(SOUL, 'return'), moral(8), piety(8)] }], fail: [{ text: 'The ghoul screams and attacks while you work.', effects: [fight('grave_ghoul', [chain(SOUL, 'return')], [hp(-10)])] }] } },
      ],
    },
    {
      id: 'uw_ch_soul_return', title: 'Carrying Tam Home',
      text: 'At the Bonegate, the little ghost waits beside Elsa Lanternhand. Her eyes go to the jar in your hands.',
      decks: ['bonegate', 'chain'], kind: 'chain', cond: { all: [{ chain: { id: SOUL, step: 'return' } }, { location: 'bonegate' }] },
      choices: [
        { text: 'Give the soul to Elsa to carry home', outcomes: [{ text: 'Elsa climbs the stair. Up in the living world, a boy wakes. The ghost girl smiles and, at last, moves on.', effects: [chain(SOUL, 'done'), rel('uw_guide_elsa', 12)] }] },
        { text: 'Carry it up yourself', show: { any: [LIVING, { itemTag: 'veil' }] }, cost: [time(2)], outcomes: [{ text: 'You set the jar by a sleeping boy\'s bed and uncork it. He breathes deep. You feel it too.', effects: [chain(SOUL, 'done'), fame(3), san(8)] }] },
        { text: 'Sell it back to Mother Quill after all', outcomes: [{ text: 'The ghost girl watches you go. She does not fade. She will wait at the Gate forever now.', effects: [chain(SOUL, 'failed'), gold(90), moral(-15), san(-10), rel('uw_mother_quill', 10)] }] },
      ],
    },
  ]),
];
