import { content } from '../../schemas';
import { meter, rep, consortium, gold, res, flag, time, loot, relNpc, encounter, hiddenDeed } from './helpers';

/** Saltmere (city, T2): port, merchant princes, Tidewright College, Shadowhand. 25 events on deck `saltmere`. */
export default content('event', [
  // ------------------------------------------------------------ smuggling & crime
  {
    id: 'td_sm_night_unloading', title: 'Crates After Midnight', kind: 'crime', decks: ['saltmere'], cond: { time: ['dusk', 'night'] },
    text: 'On the Fishgut Quay, a lighter is unloading crates with no customs chalk. A dockhand presses a coin into your palm. "You saw gulls, friend. Only gulls."',
    choices: [
      { text: 'Pocket the coin and keep walking', outcomes: [{ text: 'Twelve silver for a short memory.', effects: [gold(12), ...hiddenDeed(-4, 0.2, { reputation: -4, infamy: 2 })] }] },
      {
        text: 'Squeeze them for a real cut', check: { dc: 16, using: [{ attr: 'charisma' }, { attr: 'might' }], label: 'intimidate' },
        outcomes: {
          success: [{ text: 'The foreman counts out forty silver and memorises your face.', effects: [gold(40), meter('infamy', 3), meter('morality', -5)] }],
          fail: [{ text: 'Four men with boathooks explain the going rate.', effects: [res('health', -12), meter('infamy', 1)] }],
        },
      },
      { text: 'Report them to the harbour watch', cost: [time(1)], outcomes: [
        { weight: 3, text: 'The watch seizes the cargo. The harbourmaster nods at you; the dockhands spit.', effects: [rep(4), meter('honor', 2), consortium(2), flag('td_snitch')] },
        { weight: 1, text: 'The watch sergeant is on the smugglers\' payroll. Your name reaches the wrong ears.', effects: [rep(1), flag('td_snitch'), meter('honor', 1)] },
      ] },
      { text: 'Lend a shoulder for the Shadowhand', badge: 'Shadowhand', show: { guild: { id: 'shadowhand' } }, cost: [res('stamina', -10)], outcomes: [
        { text: 'You work the crates until dawn. The guild remembers who sweats for it.', effects: [{ op: 'guildRep', amount: 8 }, gold(15), meter('infamy', 1)] },
      ] },
    ],
  },
  {
    id: 'td_sm_black_market_tinctures', title: 'The Back-Alley Apothecary', kind: 'merchant', decks: ['saltmere'],
    text: 'Behind a tannery, a hooded seller unrolls oilcloth lined with vials: veil elixirs, sleeping draughts, "dragon\'s blood" that smells suspiciously of beetroot.',
    choices: [
      { text: 'Buy a veil elixir (45 gold)', cost: [gold(-45)], outcomes: [
        { weight: 3, text: 'The vial shimmers when you tilt it. Genuine, probably.', effects: [{ op: 'potion', id: 'veil_elixir' }, meter('infamy', 1)] },
        { weight: 1, text: 'It is dyed seawater. The seller is long gone.', effects: [] },
      ] },
      { text: 'Buy a sleeping draught (20 gold)', cost: [gold(-20)], outcomes: [{ text: 'Wrapped in a page torn from a prayer book.', effects: [{ op: 'potion', id: 'sleeping_draught' }] }] },
      {
        text: 'Inspect the stock with a trained eye', badge: 'Alchemist', show: { class: 'alchemist' }, check: { dc: 14, using: [{ alchemy: true }, { attr: 'intellect' }], label: 'appraise' },
        outcomes: {
          success: [{ text: 'You name every fake on the cloth. The seller pays you to keep quiet and throws in a real vial.', effects: [gold(20), { op: 'potion', id: 'sleeping_draught' }, { op: 'alchemyXp', amount: 15, source: 'discovery' }] }],
          fail: [{ text: 'You argue over a vial that turns out to be genuine. The seller shoos you off.', effects: [meter('prestige', -1)] }],
        },
      },
      { text: 'Tip off the Alchemists\' Circle', cost: [time(1)], outcomes: [{ text: 'Licensed brewers hate competition. They thank you warmly; the alley does not.', effects: [rep(3), meter('honor', 2), flag('td_snitch')] }] },
    ],
  },
  {
    id: 'td_sm_cutpurse', title: 'A Light Touch', kind: 'crime', decks: ['saltmere'], cooldown: 6,
    text: 'In the crush of the Lantern Market, a boy in a sailor\'s cap bumps you, apologises, and is already three stalls away with your purse.',
    choices: [
      {
        text: 'Give chase', check: { dc: 14, using: [{ attr: 'agility' }, { style: 'gale_step' }], label: 'chase' },
        outcomes: {
          success: [{ text: 'You collar him by a fish stall. He returns the purse, plus someone else\'s.', effects: [gold(8), meter('fame', 1)] }],
          fail: [{ text: 'He vanishes into the rope-walks. Your purse is lighter.', effects: [{ op: 'gold', amount: -15 }, res('stamina', -6)] }],
        },
      },
      { text: 'Let it go', outcomes: [{ text: 'Saltmere takes its toll. You lose a handful of coin.', effects: [{ op: 'gold', amount: -10 }] }] },
      { text: 'Send your beast after him', badge: 'Beast', show: { beast: { ability: 'scout' } }, outcomes: [{ text: 'Your beast corners him in a dead-end alley. He drops the purse and flees.', effects: [{ op: 'beastBond', amount: 6 }] }] },
      { text: 'Fight the gang waiting for him', show: { attr: { id: 'might', min: 8 } }, outcomes: [{ text: 'The boy leads you straight to his friends.', effects: [{ op: 'combat', enemy: 'cutpurse', onWin: [gold(20), rep(2)], onLose: [{ op: 'gold', amount: -20 }] }] }] },
    ],
  },
  {
    id: 'td_sm_gambling_den', title: 'The Gilded Gull', kind: 'social', decks: ['saltmere'], cond: { time: ['dusk', 'night'] }, cooldown: 4,
    text: 'Gambling is legal in Saltmere, which only means the cheating is better dressed. A table of bone dice rattles under a chandelier made of a ship\'s wheel.',
    choices: [
      { text: 'Wager 10 gold on the bones', cost: [gold(-10)], fatigue: 'td_dice', check: { dc: 14, using: [{ attr: 'luck' }], label: 'gamble' }, outcomes: {
        crit: [{ text: 'Triple sixes. The table groans.', effects: [gold(35), meter('fame', 1)] }],
        success: [{ text: 'You double your stake.', effects: [gold(20)] }],
        partial: [{ text: 'You break even after an hour of sweat.', effects: [gold(10)] }],
        fail: [{ text: 'The house wins. It always does.', effects: [] }],
      } },
      {
        text: 'Load the dice with an illusion', badge: 'Illusion', show: { school: { id: 'illusion', rank: 1 } }, cost: [gold(-10)], check: { dc: 16, using: [{ school: 'illusion' }], label: 'cheat' },
        outcomes: {
          success: [{ text: 'The pips show what you wish them to. You leave before anyone counts.', effects: [gold(45), meter('morality', -3)] }],
          fail: [{ text: 'A house warder sees the shimmer. You are thrown down the stairs and named a cheat.', effects: [res('health', -8), meter('infamy', 4), rep(-4)] }],
        },
      },
      { text: 'Watch the house dealer\'s hands instead', check: { dc: 18, using: [{ attr: 'intellect' }, { attr: 'agility' }], label: 'spot' }, outcomes: {
        success: [{ text: 'You spot the shaved die. The owner pays well for your silence.', effects: [gold(30), meter('morality', -1)] }],
        fail: [{ text: 'Hours wasted squinting at knuckles.', effects: [time(1)] }],
      } },
    ],
  },
  {
    id: 'td_sm_shadowhand_offer', title: 'A Word in the Dark', kind: 'recruitment', decks: ['saltmere'], once: true,
    cond: { all: [{ not: { guild: { id: 'shadowhand' } } }, { any: [{ meter: { id: 'infamy', min: 8 } }, { attr: { id: 'agility', min: 9 } }] }] },
    npc: { id: 'td_npc_black_sal' },
    text: 'Black Sal, who fences half the stolen silver on the coast, slides onto the bench beside you. "You have a talent for being where you shouldn\'t. The Shadowhand pays for talent."',
    choices: [
      { text: 'Join the Shadowhand', show: { not: { guild: {} } }, outcomes: [{ text: 'A knife pricks your thumb; a drop of blood on a black glove. You are in.', effects: [{ op: 'joinGuild', guild: 'shadowhand' }, meter('infamy', 3), relNpc(10)] }] },
      { text: 'Take a single job, no oaths', outcomes: [{ text: 'A ledger lifted from a counting-house. Easy money, and Sal owes you a smile.', effects: [gold(30), relNpc(5), ...hiddenDeed(-6, 0.25, { infamy: 4 })] }] },
      { text: 'Refuse politely', outcomes: [{ text: '"Offer stands, as long as you live." Sal leaves the tab unpaid.', effects: [{ op: 'gold', amount: -3 }, relNpc(-2)] }] },
      { text: 'Turn Sal in to the harbour watch', cost: [time(1)], outcomes: [
        { weight: 1, text: 'Sal is gone before the watch arrives. You have made a patient enemy.', effects: [relNpc(-40), meter('honor', 2), rep(3)] },
        { weight: 1, text: 'Sal spends a season in the cells and a lifetime remembering you.', effects: [relNpc(-50), meter('honor', 3), rep(5), consortium(3)] },
      ] },
    ],
  },
  // ------------------------------------------------------------ trade & consortium
  {
    id: 'td_sm_mystery_crate', title: 'Unclaimed Cargo', kind: 'merchant', decks: ['saltmere'], rarity: 'uncommon',
    text: 'The customs house auctions crates nobody claimed. Lot nineteen is sealed with a wax sigil you don\'t recognise, and it hums faintly.',
    choices: [
      { text: 'Bid 40 gold blind', cost: [gold(-40)], outcomes: [
        { weight: 3, text: 'Inside, packed in straw: something worth far more than you paid.', effects: [loot('loot_t2')] },
        { weight: 2, text: 'Bolts of mildewed silk. You sell them on for a pittance.', effects: [gold(15)] },
        { weight: 1, text: 'Something in the crate bites. You slam the lid but the curse is already in your blood.', effects: [res('sanity', -10), res('corruption', 5), loot('loot_arcane')] },
      ] },
      {
        text: 'Scry the crate before bidding', badge: 'Divination', show: { spell: 'tag:scry' }, cost: [gold(-40), res('mana', -10)],
        outcomes: [{ text: 'You see what sleeps in the straw, and bid accordingly.', effects: [loot('loot_arcane'), { op: 'schoolXp', school: 'divination', amount: 10, source: 'practice' }] }],
      },
      { text: 'Ask a Consortium broker to bid for you', badge: 'Merchant', show: { guild: { id: 'merchants_consortium' } }, cost: [gold(-30)], outcomes: [{ text: 'Guild brokers get the reserve price. You still get the crate.', effects: [loot('loot_t2'), { op: 'guildRep', amount: 3 }] }] },
      { text: 'Pass', outcomes: [{ text: 'A dwarf wins the lot and leaves whistling. You will never know.', effects: [] }] },
    ],
  },
  {
    id: 'td_sm_spice_speculation', title: 'Pepper Fever', kind: 'merchant', decks: ['saltmere'], cooldown: 8,
    text: 'Word on the Exchange steps: a pepper fleet is overdue. Clerks are buying futures as if the ships are already at the bottom of the sea.',
    choices: [
      { text: 'Buy futures (50 gold)', cost: [gold(-50)], outcomes: [
        { weight: 2, text: 'The fleet sinks. Pepper triples. You are briefly a genius.', effects: [gold(120), meter('prestige', 2)] },
        { weight: 3, text: 'The fleet limps in late. You sell at a modest loss.', effects: [gold(35)] },
        { weight: 1, text: 'The rumour was planted. Your paper is worthless.', effects: [] },
      ] },
      {
        text: 'Read the Exchange board for the real story', check: { dc: 16, using: [{ attr: 'intellect' }, { meter: 'influence', per: 0.2 }], label: 'trade' },
        outcomes: {
          success: [{ text: 'You trace the rumour to a Consortium house shorting its rivals. Selling that knowledge pays.', effects: [gold(40), meter('influence', 2)] }],
          fail: [{ text: 'The numbers swim. You leave with a headache.', effects: [res('sanity', -4)] }],
        },
      },
      { text: 'Stay out of it', outcomes: [{ text: 'You watch a clerk weep on the Exchange steps by sunset.', effects: [] }] },
    ],
  },
  {
    id: 'td_sm_debt_collectors', title: 'Interest Due', kind: 'intrigue', decks: ['saltmere'],
    text: 'Two Consortium collectors are carrying a ropemaker\'s spinning wheel out of his shop. He owes 30 gold. His apprentices watch from the rope-walk, white-faced.',
    choices: [
      { text: 'Pay the debt yourself (30 gold)', cost: [gold(-30)], outcomes: [{ text: 'The wheel goes back inside. The ropemaker swears he will repay you. Saltmere hears about it.', effects: [meter('morality', 5), rep(5), meter('fame', 1), { op: 'item', id: 'rope' }] }] },
      {
        text: 'Lean on the collectors', check: { dc: 16, using: [{ attr: 'might' }, { martial: true }, { attr: 'charisma' }], label: 'intimidate' },
        outcomes: {
          success: [{ text: 'They decide the debt can wait a season. The Consortium notes your name.', effects: [rep(4), consortium(-5), meter('honor', 1)] }],
          fail: [{ text: 'They have friends with clubs. The wheel leaves anyway, and so does some of your blood.', effects: [res('health', -12), consortium(-3)] }],
        },
      },
      { text: 'Help the collectors and ask for a fee', outcomes: [{ text: 'Ten silver for carrying a man\'s livelihood out of his door.', effects: [gold(10), consortium(3), ...hiddenDeed(-5, 0.5, { reputation: -4 })] }] },
      { text: 'Walk on', outcomes: [{ text: 'Saltmere: everything has a price.', effects: [] }] },
    ],
  },
  {
    id: 'td_sm_consortium_invite', title: 'The Brokers\' Table', kind: 'guild', decks: ['saltmere'], once: true,
    cond: { all: [{ not: { guild: {} } }, { gold: { min: 40 } }] },
    text: 'A broker of the Merchants\' Consortium notices the weight of your purse. "Money that sits still is money that dies. Join us and learn to make it swim."',
    choices: [
      { text: 'Pay the 40 gold entry and join', cost: [gold(-40)], outcomes: [{ text: 'You sign the ledger in green ink. Doors open on the Exchange floor.', effects: [{ op: 'joinGuild', guild: 'merchants_consortium' }, consortium(5)] }] },
      {
        text: 'Haggle the entry down', check: { dc: 18, using: [{ attr: 'charisma' }, { meter: 'prestige', per: 0.05 }], label: 'haggle' },
        outcomes: {
          success: [{ text: '"Anyone who can haggle a broker belongs with us." Free entry.', effects: [{ op: 'joinGuild', guild: 'merchants_consortium' }, consortium(5)] }],
          fail: [{ text: 'The broker laughs and pockets his pen. The offer is withdrawn.', effects: [consortium(-2)] }],
        },
      },
      { text: 'Decline', outcomes: [{ text: '"Your loss," he says, and clearly means it.', effects: [] }] },
    ],
  },
  {
    id: 'td_sm_merchant_prince_gala', title: 'Lanterns on the Water', kind: 'social', decks: ['saltmere'], rarity: 'uncommon',
    cond: { any: [{ meter: { id: 'prestige', min: 20 } }, { meter: { id: 'social_class', min: 3 } }, { meter: { id: 'fame', min: 40 } }] },
    npc: { id: 'td_npc_prince_aurelio' },
    text: 'Prince Aurelio Marr, richest of the Consortium, throws a gala on a barge strung with a thousand lanterns. Your invitation is gilt-edged. Your boots are not.',
    choices: [
      { text: 'Buy fine clothes and attend (25 gold)', cost: [gold(-25), time(1)], outcomes: [{ text: 'You trade compliments with men who own fleets.', effects: [meter('prestige', 6), meter('influence', 3), relNpc(6)] }] },
      { text: 'Attend as you are', cost: [time(1)], check: { dc: 16, using: [{ attr: 'charisma' }, { meter: 'fame', per: 0.05 }], label: 'impress' }, outcomes: {
        success: [{ text: 'Your rough edges are the talk of the barge. "So authentic!"', effects: [meter('prestige', 4), relNpc(4)] }],
        fail: [{ text: 'A steward mistakes you for staff and hands you a tray.', effects: [meter('prestige', -3)] }],
      } },
      { text: 'Slip below deck and read the prince\'s letters', badge: 'Shadowhand', show: { any: [{ guild: { id: 'shadowhand' } }, { attr: { id: 'agility', min: 10 } }] }, check: { dc: 18, using: [{ attr: 'agility' }, { itemTag: 'lockpicks', bonus: 3 }], label: 'stealth' }, outcomes: {
        success: [{ text: 'A ledger of bribes to Aldermere officials. That is worth something to someone.', effects: [flag('td_marr_ledger'), meter('morality', -2), meter('influence', 4)] }],
        fail: [{ text: 'Caught by a steward. Thrown into the harbour in front of three hundred guests.', effects: [meter('prestige', -8), meter('infamy', 4), relNpc(-15), res('health', -4)] }],
      } },
      { text: 'Decline the invitation', outcomes: [{ text: 'Declining a prince is a statement. Some find it charming.', effects: [meter('honor', 1), relNpc(-3)] }] },
    ],
  },
  // ------------------------------------------------------------ piracy, storms, sea
  {
    id: 'td_sm_pirate_raid', title: 'Black Sails at Dusk', kind: 'combat', decks: ['saltmere'], rarity: 'uncommon', cooldown: 12,
    text: 'Bells clang along the harbour wall. A corsair cutter has slipped the boom and its crew are swarming the warehouses with torches and cutlasses.',
    choices: [
      { text: 'Hold the warehouse door', outcomes: [{ text: 'The corsair captain comes for you personally.', effects: [{ op: 'combat', enemy: 'bandit_captain', onWin: [rep(6), meter('fame', 3), consortium(4), loot('loot_bandit')], onLose: [res('health', -10), rep(-1)] }] }] },
      { text: 'Help the dockfolk flee', cost: [res('stamina', -12)], outcomes: [{ text: 'You lead families up the stairs to the temple. No glory, many lives.', effects: [meter('morality', 6), rep(5), meter('honor', 2)] }] },
      {
        text: 'Raise a wave against the cutter', badge: 'Water', show: { school: { id: 'water', rank: 2 } }, cost: [res('mana', -20)], check: { dc: 18, using: [{ school: 'water', minRank: 2 }], label: 'spell' },
        outcomes: {
          success: [{ text: 'The harbour heaves and the cutter rolls onto its beam ends. The raid collapses.', effects: [rep(8), meter('fame', 5), consortium(5), { op: 'schoolXp', school: 'water', amount: 20, source: 'combat' }] }],
          fail: [{ text: 'Your wave swamps the fish market instead. The corsairs escape laughing.', effects: [rep(-3), res('sanity', -5)] }],
        },
      },
      { text: 'Loot a burning warehouse while nobody watches', outcomes: [{ text: 'Silks, spice and a strongbox. The fire covers your tracks, mostly.', effects: [loot('loot_t2'), gold(15), ...hiddenDeed(-10, 0.3, { reputation: -8, infamy: 5 })] }] },
    ],
  },
  {
    id: 'td_sm_storm_season', title: 'The Widowmaker Gale', kind: 'calamity', decks: ['saltmere'], cond: { season: ['autumn', 'winter'] },
    text: 'The sky goes the colour of a bruise. Harbour flags snap straight out. Ships drag their anchors, and someone screams that the Saint Ysolde is breaking loose.',
    choices: [
      { text: 'Help the crews double the moorings', cost: [res('stamina', -15)], outcomes: [
        { weight: 3, text: 'Rope burns and soaked to the bone, but the fleet holds.', effects: [rep(4), consortium(2), gold(10)] },
        { weight: 1, text: 'A snapping hawser lashes across your ribs.', effects: [rep(4), { op: 'injury', id: 'cracked_ribs' }] },
      ] },
      {
        text: 'Turn the wind', badge: 'Air', show: { school: { id: 'air', rank: 2 } }, cost: [res('mana', -25)], check: { dc: 20, using: [{ school: 'air', minRank: 2 }], label: 'spell' },
        outcomes: {
          crit: [{ text: 'The gale bends around the harbour like water round a stone. Captains toast you for a year.', effects: [rep(10), meter('fame', 8), consortium(6), { op: 'feat', id: 'city_saved' }] }],
          success: [{ text: 'You blunt the worst of it. Only one ship is lost.', effects: [rep(6), meter('fame', 4), { op: 'schoolXp', school: 'air', amount: 20, source: 'practice' }] }],
          fail: [{ text: 'The storm is older and stronger than you. It throws you off the sea wall.', effects: [res('health', -15), res('sanity', -6)] }],
        },
      },
      { text: 'Shelter in the temple and pray', cost: [time(1)], outcomes: [{ text: 'Solenne\'s priests sing through the night. You sing with them.', effects: [{ op: 'meter', id: 'piety', key: 'solenne', amount: 4 }, res('sanity', 5)] }] },
      { text: 'Comb the beach for wreckage at dawn', outcomes: [{ text: 'The sea gives back what it took, to whoever gets there first.', effects: [loot('loot_t1'), ...hiddenDeed(-3, 0.2, { reputation: -2 })] }] },
    ],
  },
  {
    id: 'td_sm_drowned_sailor', title: 'The Man on Pier Nine', kind: 'mystery', decks: ['saltmere'], cond: { time: 'night' }, rarity: 'uncommon',
    text: 'A sailor in a coat of weed sits on the end of Pier Nine, staring at the water. When you walk past, you see the moon through his chest.',
    choices: [
      { text: 'Speak with the dead', badge: 'Speak Dead', show: { spell: 'tag:speak_dead' }, outcomes: [{ text: '"My ship was scuttled for insurance. Tell the Marr house I remember." He names the ship, the date, the price.', effects: [flag('td_marr_scuttling'), { op: 'meter', id: 'piety', key: 'morrowen', amount: 3 }, meter('influence', 2)] }] },
      { text: 'Say a prayer for him', check: { dc: 14, using: [{ attr: 'willpower' }, { meter: 'piety', key: 'solenne', per: 0.2 }], label: 'faith' }, outcomes: {
        success: [{ text: 'He turns, nods once, and is gone. The air smells of clean salt.', effects: [{ op: 'meter', id: 'piety', key: 'solenne', amount: 4 }, res('sanity', 4), meter('morality', 2)] }],
        fail: [{ text: 'He turns. His eyes are full of crabs. You do not sleep well.', effects: [res('sanity', -10)] }],
      } },
      { text: 'Leave quickly', outcomes: [{ text: 'You do not look back. You still hear dripping all the way home.', effects: [res('sanity', -3)] }] },
    ],
  },
  {
    id: 'td_sm_dredged_relic', title: 'What the Dredger Found', kind: 'artifact', decks: ['saltmere'], rarity: 'rare',
    text: 'A harbour dredger has hauled up a barnacled thing: a bronze hand, larger than a man\'s, still gripping a broken rod of black glass. The crew want it gone. A scholar from Tidewright wants it badly.',
    choices: [
      { text: 'Buy it from the crew (35 gold)', cost: [gold(-35)], outcomes: [
        { weight: 2, text: 'Inside the hollow wrist, packed in pitch: something old and potent.', effects: [loot('loot_arcane'), flag('td_bronze_hand')] },
        { weight: 1, text: 'Merely bronze. You sell it to the scholar for a small profit.', effects: [gold(45)] },
      ] },
      { text: 'Broker it to the scholar for a fee', check: { dc: 14, using: [{ attr: 'charisma' }], label: 'haggle' }, outcomes: {
        success: [{ text: 'Both sides pay you. The scholar promises a word at the College.', effects: [gold(25), flag('sponsor:tidewright_college')] }],
        fail: [{ text: 'They cut you out and deal directly.', effects: [] }],
      } },
      { text: 'Read the runes on the glass', badge: 'Runecraft', show: { any: [{ school: { id: 'runecraft', rank: 1 } }, { school: { id: 'divination', rank: 2 } }] }, cost: [res('sanity', -6)], outcomes: [{ text: 'The glass rod is a key, and the runes name a drowned door somewhere in the Mire.', effects: [flag('td_glass_key_lore'), { op: 'schoolXp', school: '*', amount: 15, source: 'study' }] }] },
    ],
  },
  {
    id: 'td_sm_quarantine_ship', title: 'The Yellow Flag', kind: 'calamity', decks: ['saltmere'], rarity: 'uncommon',
    text: 'A merchantman rides at anchor under a yellow flag. Nobody has rowed ashore in four days. Rumour says the hold is full of silk, and the crew full of fever.',
    choices: [
      { text: 'Row out with medicine', cost: [{ op: 'potion', id: 'antidote', qty: -1 }], hint: 'Needs an antidote', outcomes: [{ text: 'Half the crew live because of you. The other half you bury at sea.', effects: [meter('morality', 6), rep(6), meter('fame', 3), res('toxicity', 6)] }] },
      {
        text: 'Heal them with magic', badge: 'Healing', show: { school: { id: 'healing', rank: 2 } }, cost: [res('mana', -25)], check: { dc: 18, using: [{ school: 'healing', minRank: 2 }], label: 'spell' },
        outcomes: {
          success: [{ text: 'You burn the fever out of thirty bodies. Solenne\'s priests ask how.', effects: [meter('morality', 6), rep(8), meter('fame', 4), { op: 'meter', id: 'piety', key: 'solenne', amount: 5 }] }],
          fail: [{ text: 'The fever leaps into you instead.', effects: [res('health', -15), { op: 'injury', id: 'poisoned_blood' }] }],
        },
      },
      { text: 'Study the fever for the College', badge: 'Alchemist', show: { class: 'alchemist' }, cost: [time(1), res('toxicity', 10)], outcomes: [{ text: 'You draw samples from the sick and the dead. A grim work, and a great one.', effects: [{ op: 'alchemyXp', amount: 30, source: 'experiment' }, flag('alchemy:great_work'), meter('prestige', 3)] }] },
      { text: 'Sneak aboard for the silk', check: { dc: 16, using: [{ attr: 'agility' }], label: 'stealth' }, outcomes: {
        success: [{ text: 'You come back with an armful of silk and a cough.', effects: [gold(40), res('toxicity', 8), ...hiddenDeed(-8, 0.3, { reputation: -6 })] }],
        fail: [{ text: 'The fever finds you in the dark hold.', effects: [res('health', -12), res('toxicity', 15)] }],
      } },
    ],
  },
  // ------------------------------------------------------------ college & guild
  {
    id: 'td_sm_tidewright_lecture', title: 'The Open Lecture', kind: 'guild', decks: ['saltmere'], cooldown: 6, npc: { id: 'td_npc_magister_lenne' },
    text: 'Once a season, Tidewright College opens its tiered hall to the public. Magister Lenne Quill demonstrates how kelp ash turns poison into medicine, and explodes only one beaker.',
    choices: [
      { text: 'Sit and listen', cost: [time(1)], fatigue: 'td_lecture', outcomes: [{ text: 'You understand perhaps half. That half is useful.', effects: [{ op: 'alchemyXp', amount: 15, source: 'mentor', scale: true }, res('stagnation', -5)] }] },
      { text: 'Ask a sharp question', check: { dc: 16, using: [{ attr: 'intellect' }, { alchemy: true }], label: 'academic' }, outcomes: {
        success: [{ text: 'Lenne stops, smiles, and asks your name. "Come and sit the entrance exam. I will see to the fees."', effects: [flag('sponsor:tidewright_college'), relNpc(10)] }],
        fail: [{ text: 'Your question is answered in the first chapter of the set text. Students snigger.', effects: [meter('prestige', -1)] }],
      } },
      { text: 'Volunteer for the demonstration', cost: [res('toxicity', 8)], outcomes: [
        { weight: 3, text: 'You drink the cured poison. You live. The hall applauds.', effects: [meter('fame', 2), relNpc(5)] },
        { weight: 1, text: 'The cure was a little early. You spend a day sweating.', effects: [res('health', -8), relNpc(3)] },
      ] },
      { text: 'Pick a student\'s satchel during the applause', show: { any: [{ guild: { id: 'shadowhand' } }, { meter: { id: 'infamy', min: 15 } }] }, outcomes: [{ text: 'Lecture notes, a reagent pouch, and a love of chemistry for the wrong reasons.', effects: [{ op: 'item', id: 'reagent_pouch' }, ...hiddenDeed(-4, 0.3, { infamy: 3 })] }] },
    ],
  },
  {
    id: 'td_sm_college_explosion', title: 'Smoke over the College', kind: 'ingredient', decks: ['saltmere'], rarity: 'uncommon',
    text: 'Green smoke pours from a Tidewright laboratory window. Students flee coughing. Someone shouts that the reagent store is about to go up.',
    choices: [
      { text: 'Run in and drag people out', cost: [res('health', -8)], outcomes: [{ text: 'You haul two students and a magister out by the collars. The College does not forget.', effects: [meter('fame', 3), meter('morality', 4), flag('sponsor:tidewright_college')] }] },
      {
        text: 'Neutralise the reaction', badge: 'Alchemy', show: { alchemyRank: { min: 2 } }, check: { dc: 18, using: [{ alchemy: true }], label: 'alchemy' },
        outcomes: {
          success: [{ text: 'Chalk, vinegar, a prayer. The smoke turns white and harmless. The faculty takes notice.', effects: [{ op: 'alchemyXp', amount: 25, source: 'experiment' }, meter('prestige', 5), { op: 'ingredient', id: 'silverleaf', qty: 2 }] }],
          fail: [{ text: 'It goes up anyway, with you in the doorway.', effects: [res('health', -15), res('toxicity', 10)] }],
        },
      },
      { text: 'Salvage reagents from the courtyard', outcomes: [{ text: 'Shattered jars, scattered roots. You fill your pockets before the porters arrive.', effects: [{ op: 'ingredient', id: '*', qty: 2 }, ...hiddenDeed(-2, 0.4, { reputation: -2 })] }] },
    ],
  },
  {
    id: 'td_sm_pit_fight', title: 'The Bilge Pit', kind: 'arena', decks: ['saltmere'], npc: { id: 'td_npc_duelist_corvin' },
    text: 'Below the Gilded Gull is the Bilge Pit, Saltmere\'s arena: a dry-dock floored with sand. Corvin the Red, its reigning favourite, is taking challengers.',
    choices: [
      { text: 'Sign the arena book', outcomes: [{ text: 'The bookmaker writes your name in the bronze column.', effects: [{ op: 'arenaInvite', bracket: 'bronze' }] }] },
      { text: 'Fight Corvin for a purse', show: { martialLevel: { min: 2 } }, outcomes: [{ text: 'He bows, and lunges before he finishes the bow.', effects: [{ op: 'combat', enemy: 'duelist', context: 'arena', onWin: [gold(40), meter('fame', 5), relNpc(8)], onLose: [res('health', -10), meter('fame', -1), relNpc(3)] }] }] },
      { text: 'Bet 15 gold on Corvin\'s next bout', cost: [gold(-15)], outcomes: [
        { weight: 3, text: 'Corvin wins in three passes. You collect.', effects: [gold(25)] },
        { weight: 2, text: 'A newcomer drops him with a lucky elbow. Your coin is gone.', effects: [] },
      ] },
    ],
  },
  // ------------------------------------------------------------ beasts, pearls, rumours
  {
    id: 'td_sm_pearl_hawker', title: 'Pearls by the Handful', kind: 'merchant', decks: ['saltmere'],
    text: 'A tide-folk girl with gills fluttering at her neck sells pearls from a clam shell. "Coralreach pearls. Real ones. Bite them."',
    choices: [
      { text: 'Buy a pearl (25 gold)', cost: [gold(-25)], outcomes: [
        { weight: 4, text: 'Real, and lustrous. Worth more inland.', effects: [{ op: 'item', id: 'pearl' }] },
        { weight: 1, text: 'Fish-scale paste over a glass bead. The girl has vanished.', effects: [] },
      ] },
      { text: 'Greet her in the tide-tongue', badge: 'Tide-folk', show: { race: 'tidefolk' }, outcomes: [{ text: 'She laughs and gives you the kin price, and a warning: "The Consortium is buying up the reef."', effects: [{ op: 'item', id: 'pearl' }, { op: 'gold', amount: -10 }, flag('td_reef_rumor')] }] },
      { text: 'Test a pearl with a blade-edge', check: { dc: 12, using: [{ attr: 'intellect' }, { smithing: true }], label: 'appraise' }, outcomes: {
        success: [{ text: 'You sort the real from the fake, and she gives you one for the lesson.', effects: [{ op: 'item', id: 'pearl' }, { op: 'gold', amount: -15 }] }],
        fail: [{ text: 'You scratch a real pearl. Now you must buy it.', effects: [{ op: 'gold', amount: -25 }, { op: 'item', id: 'pearl' }] }],
      } },
    ],
  },
  {
    id: 'td_sm_harbour_rumor', title: 'Loose Lips at the Anchor & Eel', kind: 'rumor', decks: ['saltmere', 'rumor'], cooldown: 6,
    text: 'A one-eyed smuggler, deep in his fourth rum, is telling anyone who will listen about a cache of Black Tide contraband rotting in the Mire.',
    choices: [
      { text: 'Buy him another round (3 gold)', cost: [gold(-3)], outcomes: [{ text: 'He draws the channel on the table in spilled rum: "Past the hanged man\'s tree, where the mangroves kneel."', effects: [flag('td_mire_cache'), log('Rumour: a smugglers\' cache in the Mangrove Mire.', 'info')] }] },
      { text: 'Pretend to be Black Tide yourself', check: { dc: 16, using: [{ attr: 'charisma' }, { school: 'illusion' }], label: 'bluff' }, outcomes: {
        success: [{ text: 'He panics and tells you everything, including who runs the ring.', effects: [flag('td_mire_cache'), flag('td_black_tide_known')] }],
        fail: [{ text: 'He sobers instantly and leaves. Someone at the bar watches you go.', effects: [flag('td_black_tide_watching')] }],
      } },
      { text: 'Ignore drunken talk', outcomes: [{ text: 'There are a hundred caches in a hundred stories.', effects: [] }] },
    ],
  },
  {
    id: 'td_sm_festival_of_lanterns', title: 'The Festival of Returning Ships', kind: 'social', decks: ['saltmere'], cond: { season: 'summer' }, cooldown: 4,
    text: 'Every summer Saltmere floats ten thousand paper lanterns for the sailors lost at sea. The quays are packed, and the crowd wants a show.',
    choices: [
      { text: 'Float a lantern and give alms (5 gold)', cost: [gold(-5)], outcomes: [{ text: 'Your lantern drifts out with the others. A small peace.', effects: [res('sanity', 6), { op: 'meter', id: 'piety', key: 'solenne', amount: 2 }] }] },
      { text: 'Lead the procession as a famous hero', badge: 'Title', show: { any: [{ title: 'hero' }, { title: 'seasoned_adventurer' }] }, outcomes: [{ text: 'Children cheer your name. Merchant princes jostle to stand beside you.', effects: [meter('fame', 4), meter('influence', 3), rep(5)] }] },
      { text: 'Duel exhibition on the Lantern Bridge', badge: 'Blade', show: { any: [{ title: 'blade' }, { style: { id: 'flowing_river' } }] }, check: { dc: 16, using: [{ martial: true }, { style: 'flowing_river' }], label: 'exhibition' }, outcomes: {
        success: [{ text: 'Your blade traces lantern-light across the bridge. They will talk of it until next summer.', effects: [meter('fame', 6), { op: 'martialXp', amount: 15, source: 'spar' }] }],
        fail: [{ text: 'You slip on wet planks and nearly join the lanterns.', effects: [meter('fame', -1), res('health', -4)] }],
      } },
      { text: 'Work the crowd\'s pockets', show: { guild: { id: 'shadowhand' } }, outcomes: [{ text: 'A good night for business, a bad one for morals.', effects: [gold(25), { op: 'guildRep', amount: 4 }, ...hiddenDeed(-6, 0.25, { infamy: 4, reputation: -3 })] }] },
    ],
  },
  // ------------------------------------------------------------ class events (all 5 core classes)
  {
    id: 'td_sm_wizard_vault', title: 'A Vault That Speaks', kind: 'class', decks: ['saltmere'], cond: { class: 'wizard' },
    text: 'A Consortium counting-house has a problem: its vault door has started whispering prices in a dead man\'s voice. They want a wizard, discreetly, tonight.',
    choices: [
      {
        text: 'Unbind the spirit in the lock', check: { dc: 16, using: [{ school: '*' }, { attr: 'intellect' }], label: 'arcana' },
        outcomes: {
          crit: [{ text: 'The ghost of the old accountant thanks you and reveals a hidden ledger. The house pays double.', effects: [gold(70), consortium(5), { op: 'schoolXp', school: '*', amount: 20, source: 'practice' }] }],
          success: [{ text: 'A sigh, a chill, and silence. The house pays well.', effects: [gold(40), consortium(3), { op: 'schoolXp', school: '*', amount: 12, source: 'practice' }] }],
          fail: [{ text: 'The voice crawls into your head and recites interest rates for a week.', effects: [res('sanity', -12), gold(10)] }],
        },
      },
      { text: 'Ward it shut forever', badge: 'Warding', show: { school: { id: 'warding', rank: 1 } }, cost: [res('mana', -15)], outcomes: [{ text: 'The voice is muffled behind your ward. So is the vault, for a week, until they pay a second fee.', effects: [gold(55), consortium(2), meter('honor', -1)] }] },
      { text: 'Ask the voice what it knows first', cost: [res('sanity', -5)], outcomes: [{ text: 'It knows where the house hides its smuggled gold. You keep that to yourself, for now.', effects: [flag('td_counting_house_secret'), gold(25)] }] },
      { text: 'Refuse: ghosts are the clergy\'s business', outcomes: [{ text: 'They hire a hedge-witch who sets the vault on fire.', effects: [consortium(-1)] }] },
    ],
  },
  {
    id: 'td_sm_alchemist_poisoning', title: 'Suspected', kind: 'class', decks: ['saltmere'], cond: { class: 'alchemist' }, rarity: 'uncommon',
    text: 'A spice merchant you sold a tonic to last week is dead, lips blue. His family has your name. The watch has the family. A crowd has the watch.',
    choices: [
      {
        text: 'Demand the body and prove the poison isn\'t yours', check: { dc: 16, using: [{ alchemy: true }, { attr: 'intellect' }], label: 'alchemy' },
        outcomes: {
          crit: [{ text: 'Bloodmoss, cut with lamp oil: a rival house\'s signature. You name the poisoner before the magistrate.', effects: [rep(8), meter('fame', 4), { op: 'alchemyXp', amount: 25, source: 'discovery' }, consortium(3)] }],
          success: [{ text: 'Your tonic is cleared. The real poison remains a mystery, but your name is clean.', effects: [rep(3), { op: 'alchemyXp', amount: 15, source: 'discovery' }] }],
          fail: [{ text: 'The tests are inconclusive. The whispers stick to you like tar.', effects: [rep(-6), meter('infamy', 4)] }],
        },
      },
      { text: 'Bribe the watch sergeant (40 gold)', cost: [gold(-40)], outcomes: [{ text: 'The case is quietly filed as "misadventure". The family does not believe it.', effects: [meter('honor', -3), rep(-2)] }] },
      { text: 'Leave Saltmere until it blows over', outcomes: [{ text: 'You slip out on the Coralreach road. Running looks like guilt.', effects: [{ op: 'travel', location: 'coralreach' }, rep(-5), meter('infamy', 3)] }] },
      { text: 'Have your friends vouch for you', badge: 'Ally', show: { relTier: { role: 'merchant', min: 'friend' } }, outcomes: [{ text: 'A respected merchant swears to your craft. The crowd mutters and disperses.', effects: [rep(2), meter('influence', -2)] }] },
    ],
  },
  {
    id: 'td_sm_swordsman_quay_duel', title: 'Steel on the Quay', kind: 'class', decks: ['saltmere'], cond: { class: 'swordsman' },
    text: 'A privateer with a gold tooth and a foreign blade blocks the quay. "They say you are a swordsman. In Ilvar, a swordsman draws when he is insulted. Your mother was a mackerel."',
    choices: [
      { text: 'Draw', outcomes: [{ text: 'The crowd forms a circle before your blade clears the scabbard.', effects: [{ op: 'combat', enemy: 'duelist', onWin: [meter('fame', 4), meter('honor', 2), { op: 'martialXp', amount: 20, source: 'combat' }, gold(15)], onLose: [res('health', -8), meter('fame', -2)] }] }] },
      {
        text: 'Disarm him without bloodshed', badge: 'Flowing River', show: { style: { id: 'flowing_river' } }, check: { dc: 18, using: [{ style: 'flowing_river' }, { martial: true }], label: 'duel' },
        outcomes: {
          success: [{ text: 'His sword spins into the harbour. He laughs, bows, and buys you a drink.', effects: [meter('fame', 5), meter('honor', 4), { op: 'styleXp', style: 'flowing_river', amount: 20, source: 'spar' }] }],
          fail: [{ text: 'He reads the river and opens your sleeve to the elbow.', effects: [res('health', -10), meter('fame', -1)] }],
        },
      },
      { text: 'Laugh it off', outcomes: [{ text: '"My mother was a halibut, actually." The crowd laughs. He doesn\'t.', effects: [meter('honor', -2), res('sanity', 2)] }] },
    ],
  },
  {
    id: 'td_sm_blacksmith_anchor', title: 'Salt-Eaten Steel', kind: 'class', decks: ['saltmere'], cond: { class: 'blacksmith' },
    text: 'A ship\'s chandler brings you a crate of harpoon heads and an anchor fluke, rotten with salt. "The Saint Ysolde sails at dawn. Can you make them whole?"',
    choices: [
      {
        text: 'Work through the night', cost: [time(1), res('stamina', -10)], check: { dc: 15, using: [{ smithing: true }, { attr: 'might' }], label: 'forge' },
        outcomes: {
          crit: [{ text: 'You quench them in brine and oil; they come out harder than new. The captain sends you a share of the catch.', effects: [gold(45), { op: 'smithXp', amount: 25, source: 'commission' }, meter('fame', 2)] }],
          success: [{ text: 'Done by dawn. Paid in coin and a little respect.', effects: [gold(30), { op: 'smithXp', amount: 15, source: 'commission' }] }],
          fail: [{ text: 'The anchor fluke cracks in the quench. You refund half.', effects: [gold(8), { op: 'smithXp', amount: 5, source: 'repair' }] }],
        },
      },
      { text: 'Recommend a better smith (and take a finder\'s fee)', outcomes: [{ text: 'Ironside Maela pays you three silver and a look of professional pity.', effects: [gold(3), relNpc(2, 'td_npc_ironside_maela')] }] },
      { text: 'Ask for payment in iron instead', outcomes: [{ text: 'He pays in pig iron off a Hammerdeep barge.', effects: [{ op: 'material', id: 'iron', qty: 3 }, time(1), { op: 'smithXp', amount: 10, source: 'repair' }] }] },
    ],
  },
  {
    id: 'td_sm_tamer_menagerie', title: 'The Caged Drake', kind: 'class', decks: ['saltmere'], cond: { class: 'beast_tamer' }, rarity: 'uncommon', npc: { id: 'td_npc_reza' },
    text: 'Reza Hallowell\'s menagerie wagon holds a coral drake hatchling in a cage too small for it. Its scales are dull and its eyes are not. "One hundred and twenty," says Reza. "It bites."',
    choices: [
      { text: 'Buy it (120 gold)', cost: [gold(-120)], outcomes: [{ text: 'It bites. Then it eats from your hand.', effects: [{ op: 'beast', id: 'coral_drake', bond: 1 }, relNpc(5)] }] },
      { text: 'Talk Reza into letting you calm it first', check: { dc: 16, using: [{ tamer: true }, { attr: 'charisma' }], label: 'tame' }, outcomes: {
        success: [{ text: 'The drake settles at your touch. Reza, impressed, knocks fifty off the price and asks you to work for her.', effects: [encounter('coral_drake'), relNpc(10), { op: 'beastBond', amount: 5 }] }],
        fail: [{ text: 'The drake sinks its teeth into your forearm.', effects: [res('health', -8)] }],
      } },
      { text: 'Open the cage at night', cost: [time(1)], outcomes: [{ text: 'The drake slips into the harbour. Reza knows exactly who did it.', effects: [meter('morality', 5), relNpc(-25), ...hiddenDeed(0, 0.5, { infamy: 3 })] }] },
      { text: 'Report the cruelty to the Beastmasters\' Lodge', outcomes: [{ text: 'The Lodge confiscates the drake and fines Reza. They thank you; she does not.', effects: [relNpc(-15), meter('honor', 2), rep(2)] }] },
    ],
  },
]);
