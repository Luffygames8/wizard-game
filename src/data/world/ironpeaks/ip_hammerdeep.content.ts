import { content } from '../../schemas';
import { gold, pay, hp, stam, san, tox, rep, holds, fame, honor, infamy, moral, prestige, influence, piety, flag, rel, meet, time, loot, item, ingr, potion, mat, smithXp, alcXp, martialXp, schoolXp, bond, injury, fight, encounter, chain, ifDragon, MIGHT, AGI, INT, WIL, CHA, LUCK, SMITH, MARTIAL, ALC, TAMER, MAGIC, school, CLASS } from './ip_lib';

/** Hammerdeep (city, T2): 25 events on deck "hammerdeep". */
export default content('event', [
  // ------------------------------------------------------------ class events
  {
    id: 'ip_hd_smith_trial_of_okkar', title: 'The Grandmaster\'s Scrap Pile', kind: 'class', decks: ['hammerdeep'], cond: CLASS.smith, rarity: 'uncommon',
    text: 'Grandmaster Okkar drops a sack of ruined blades at your feet. "Students bring me excuses. You bring me this back as one good knife, and we talk."',
    npc: { id: 'ip_master_okkar' },
    choices: [
      {
        text: 'Work the scrap through the night', cost: [stam(-15), time(1)], check: { dc: 15, using: [SMITH, MIGHT], label: 'forge' },
        outcomes: {
          crit: [{ text: 'Okkar turns the knife in the light for a long time. "Huh." He writes your name on a slate. The College will hear of you.', effects: [smithXp(40), rel('ip_master_okkar', 10), flag('sponsor:anvil_college'), prestige(3)] }],
          success: [{ text: 'A plain, true knife. Okkar grunts, which from him is applause.', effects: [smithXp(25), rel('ip_master_okkar', 6)] }],
          partial: [{ text: 'It holds an edge, barely. "Again," he says, and leaves.', effects: [smithXp(12)] }],
          fail: [{ text: 'The billet cracks in the quench. Okkar does not even look.', effects: [smithXp(5), rel('ip_master_okkar', -3), san(-3)] }],
        },
      },
      {
        text: 'Ask him to show you the fold first', cost: [gold(-20)], outcomes: [{ text: 'He shows you once, fast, and swears at you twice. You remember all of it.', effects: [smithXp(20), rel('ip_master_okkar', 2)] }],
      },
      {
        text: 'Hand back the sack: "I make my own steel"', badge: 'Pride', outcomes: [
          { weight: 1, text: 'Okkar laughs, a sound like gravel. "Good. Go make it, then." A grudging respect.', effects: [rel('ip_master_okkar', 3), honor(1)] },
          { weight: 2, text: 'He shrugs and gives the sack to Sigrun instead. She smirks at you all week.', effects: [rel('ip_sigrun_coalhand', -3), rel('ip_master_okkar', -2)] },
        ],
      },
      {
        text: 'Fold the scrap with a rune of binding', badge: 'Runecraft', show: { school: { id: 'runecraft', rank: 1 } }, cost: [time(1)],
        outcomes: [{ text: 'The rune drinks the cracks away. Okkar stares, then fetches Hadda to look. You have made two interested enemies of boredom.', effects: [smithXp(30), schoolXp('runecraft', 20), rel('ip_master_okkar', 8), rel('ip_lorekeeper_hadda', 5)] }],
      },
    ],
  },
  {
    id: 'ip_hd_wizard_runestones', title: 'Stones That Remember', kind: 'class', decks: ['hammerdeep'], cond: CLASS.wizard,
    text: 'In the Hall of Ancestors, Lorekeeper Hadda catches you staring at a runestone that is very faintly glowing. "Wizards," she sighs. "You may look. You may not touch."',
    npc: { id: 'ip_lorekeeper_hadda' },
    choices: [
      {
        text: 'Study the runes with her, properly', cost: [time(1), gold(-10)], outcomes: [{ text: 'Dwarven runes are spells written in stone grammar. Your own magic feels clumsier, and then clearer.', effects: [schoolXp('*', 30), rel('ip_lorekeeper_hadda', 5)] }],
      },
      {
        text: 'Touch it anyway', check: { dc: 16, using: [MAGIC, WIL], label: 'rune' },
        outcomes: {
          success: [{ text: 'A dead smith\'s memory floods you: the heat, the hammer, the name of a forge under the ash. Hadda goes very pale.', effects: [schoolXp('*', 45), flag('ip_heard_ancestor_forge'), rel('ip_lorekeeper_hadda', -4)] }],
          fail: [{ text: 'The stone bites. You wake on the floor with Hadda\'s boot on your chest and a rune-shaped burn on your palm.', effects: [hp(-8), san(-6), rel('ip_lorekeeper_hadda', -8), holds(-2)] }],
        },
      },
      {
        text: 'Read it from afar with earth-sense', badge: 'Earth', show: { school: { id: 'earth', rank: 2 } },
        outcomes: [{ text: 'You feel how the stone was quarried, not what it says, but that is lesson enough.', effects: [schoolXp('earth', 25)] }],
      },
      { text: 'Bow to the ancestors and leave', outcomes: [{ text: 'Hadda nods. A small courtesy, noted.', effects: [rel('ip_lorekeeper_hadda', 2), piety(1)] }] },
    ],
  },
  {
    id: 'ip_hd_alchemist_bad_batch', title: 'A Bad Batch of Deepcap', kind: 'class', decks: ['hammerdeep'], cond: CLASS.alchemist,
    text: 'Six miners are retching in the street after a night on Deepcap ale, and someone remembers that the new alchemist bought mushrooms from the same supplier as Kelda.',
    choices: [
      {
        text: 'Brew a purge on the spot', cost: [stam(-10)], check: { dc: 14, using: [ALC, INT], label: 'brew' },
        outcomes: {
          success: [{ text: 'They purge, they live, and the crowd decides you are a hero after all.', effects: [alcXp(30), rep(3), rel('ip_kelda_brewmother', 6)] }],
          partial: [{ text: 'Four recover fast; two take a week. Nobody is quite sure whom to blame.', effects: [alcXp(15), tox(4)] }],
          fail: [{ text: 'Your purge makes it worse. The Hold Guard asks you to stay in town.', effects: [alcXp(5), rep(-5), infamy(2)] }],
        },
      },
      {
        text: 'Test Kelda\'s vats and find the true cause', cost: [time(1)], check: { dc: 15, using: [ALC, INT], label: 'investigate' },
        outcomes: {
          success: [{ text: 'Grave-cap spores in one vat, planted. Kelda is cleared and in your debt; someone wanted her ruined.', effects: [rel('ip_kelda_brewmother', 12), flag('ip_kelda_sabotaged'), alcXp(20)] }],
          fail: [{ text: 'You find nothing, and Kelda is insulted you looked.', effects: [rel('ip_kelda_brewmother', -6)] }],
        },
      },
      {
        text: 'Hand out antidote from your own stock', show: { potion: 'antidote' }, badge: 'Antidote', cost: [potion('antidote', -1)],
        outcomes: [{ text: 'One dose, carefully split, steadies the worst of them. Generous, and expensive.', effects: [rep(4), moral(2)] }],
      },
      { text: 'Keep your head down', outcomes: [{ text: 'The rumor sticks to you for a season like soot.', effects: [rep(-3)] }] },
    ],
  },
  {
    id: 'ip_hd_tamer_pit_pony', title: 'The Pony That Won\'t Go Down', kind: 'class', decks: ['hammerdeep'], cond: CLASS.tamer,
    text: 'A pit pony has planted itself at the mouth of the ninth shaft, shaking and screaming. The overseer is reaching for a mallet. Ulfar Beastwarden is reaching for the overseer.',
    choices: [
      {
        text: 'Calm the pony and listen to what it fears', check: { dc: 14, using: [TAMER, CHA], label: 'calm' },
        outcomes: {
          success: [{ text: 'It smells firedamp. You clear the shaft before the spark. Ulfar shakes your hand for a long time.', effects: [meet('ip_ulfar_beastwarden'), rel('ip_ulfar_beastwarden', 10), rep(3), { op: 'tame', beast: 'ash_hound', dcMod: 4 }] }],
          fail: [{ text: 'It kicks you square in the chest. The overseer gets his way.', effects: [hp(-8), moral(-1)] }],
        },
      },
      {
        text: 'Let your own beast walk it down', show: { beastCount: { min: 1 } }, badge: 'Beast',
        outcomes: [{ text: 'Two animals settle each other better than any whisper. Your beast earns a dwarven sausage.', effects: [bond(15), rel('ip_ulfar_beastwarden', 6)] }],
      },
      {
        text: 'Buy the pony off the overseer', cost: [gold(-25)],
        outcomes: [{ text: 'He takes the coin and spits. The pony follows you about all day, then goes to Ulfar\'s stables to retire.', effects: [rel('ip_ulfar_beastwarden', 8), moral(2)] }],
      },
      { text: 'It is not your pony', outcomes: [{ text: 'You hear the mallet from three streets away.', effects: [san(-3), moral(-1)] }] },
    ],
  },
  {
    id: 'ip_hd_swordsman_shieldwall', title: 'Break the Shield-Wall', kind: 'class', decks: ['hammerdeep'], cond: CLASS.swordsman,
    text: 'Captain Dorrik plants six guardsmen shield-to-shield in the training yard. "Outlander blade-dancers," he says. "Let\'s see you dance through that."',
    npc: { id: 'ip_captain_dorrik' },
    choices: [
      {
        text: 'Go through them', cost: [stam(-15)], check: { dc: 17, using: [MARTIAL, MIGHT], label: 'duel' },
        outcomes: {
          crit: [{ text: 'You go over the second shield, under the fourth and out the back. Dorrik roars with laughter and buys the barrel.', effects: [martialXp(45), fame(4), rel('ip_captain_dorrik', 10)] }],
          success: [{ text: 'You break the wall at the cost of bruises. Dorrik claps your back hard enough to bruise more.', effects: [martialXp(30), rel('ip_captain_dorrik', 6), hp(-4)] }],
          fail: [{ text: 'Six shields close like a door. You wake up in the barracks with ice on your head.', effects: [martialXp(10), hp(-10), injury('concussion')] }],
        },
      },
      {
        text: 'Feint and slip the flank', badge: 'Gale Step', show: { style: { id: 'gale_step' } }, cost: [stam(-10)],
        outcomes: [{ text: 'They never touch you. They also say it does not count. Dorrik says it does.', effects: [{ op: 'styleXp', style: 'gale_step', amount: 30 }, rel('ip_captain_dorrik', 5)] }],
      },
      {
        text: 'Meet weight with weight', badge: 'Iron Mountain', show: { style: { id: 'iron_mountain' } }, cost: [stam(-20)],
        outcomes: [{ text: 'You hit the wall like a falling beam. Two shields split. The dwarves cheer you as one of their own.', effects: [{ op: 'styleXp', style: 'iron_mountain', amount: 35 }, holds(4), hp(-5)] }],
      },
      { text: 'Decline: "I don\'t fight friends"', outcomes: [{ text: 'Dorrik shrugs. "Then you\'ll never fight dwarves." The yard snickers.', effects: [rel('ip_captain_dorrik', -2)] }] },
    ],
  },
  // ------------------------------------------------------------ forge & materials
  {
    id: 'ip_hd_noble_commission', title: 'A Commission From Above', kind: 'merchant', decks: ['hammerdeep'],
    text: 'A clan-lord\'s steward in a velvet apron wants a ceremonial war-hammer for his master\'s name-day. Fine work, quickly, and nobody is to know it was outsourced.',
    choices: [
      {
        text: 'Forge it yourself', show: { smithRank: { min: 2 } }, cost: [mat('iron', -2), time(2)], check: { dc: 16, using: [SMITH], label: 'forge' },
        outcomes: {
          crit: [{ text: 'The lord wears it to court. He tells everyone who made it, which was not the deal, but you do not complain.', effects: [gold(120), smithXp(35), fame(3), influence(3)] }],
          success: [{ text: 'Paid in full, plus a quiet bonus for discretion.', effects: [gold(85), smithXp(25)] }],
          fail: [{ text: 'The head shears off in testing. You return the advance and your pride.', effects: [smithXp(8), rep(-2)] }],
        },
      },
      {
        text: 'Broker it to Sigrun for a cut', outcomes: [{ text: 'Sigrun does good work and resents every coin you keep.', effects: [gold(20), rel('ip_sigrun_coalhand', -2), influence(1)] }],
      },
      {
        text: 'Point him to the Anvil College', outcomes: [{ text: 'Okkar hears you sent him business. That is worth more than coin, eventually.', effects: [rel('ip_master_okkar', 4)] }],
      },
    ],
  },
  {
    id: 'ip_hd_ore_auction', title: 'The Upstairs Ore Auction', kind: 'material', decks: ['hammerdeep'],
    text: 'Vasska the Oremonger auctions the week\'s haul from a balcony. A sealed crate in the last lot is marked only with a red hand.',
    choices: [
      { text: 'Buy honest iron by the hundredweight', cost: [gold(-30)], outcomes: [{ text: 'Good iron, fairly weighed. For once.', effects: [mat('iron', 4)] }] },
      {
        text: 'Bid on the red-hand crate', cost: [gold(-60)], outcomes: [
          { weight: 2, text: 'Fire opals, packed in ash. A smith\'s fortune.', effects: [item('ip_fire_opal', 2)] },
          { weight: 2, text: 'Gemstones and a lot of straw.', effects: [item('gemstone')] },
          { weight: 1, text: 'Rocks. Vasska looks deeply sympathetic.', effects: [rel('ip_vasska_oremonger', 3)] },
        ],
      },
      {
        text: 'Weigh the crate with an earth-sense first', badge: 'Earth', show: { school: { id: 'earth', rank: 1 } }, cost: [gold(-60)],
        outcomes: [{ text: 'You feel the crystal lattice through the wood and outbid a smith who hasn\'t a clue.', effects: [item('ip_fire_opal', 2), schoolXp('earth', 10)] }],
      },
      {
        text: 'Expose the weighted scales', check: { dc: 15, using: [INT, LUCK] },
        outcomes: {
          success: [{ text: 'A lead plug in the counterweight. The crowd turns on Vasska; she will remember this.', effects: [rep(4), honor(2), rel('ip_vasska_oremonger', -15)] }],
          fail: [{ text: 'The scales are honest. You are not popular.', effects: [rep(-3), rel('ip_vasska_oremonger', -5)] }],
        },
      },
    ],
  },
  {
    id: 'ip_hd_college_lecture', title: 'Open Day at the Anvil College', kind: 'guild', decks: ['hammerdeep'],
    text: 'Once a year the Anvil College opens its gallery to the public. Below, a master pours bronze while three hundred dwarves shout advice.',
    choices: [
      { text: 'Watch and take notes', cost: [time(1)], outcomes: [{ text: 'You learn more from the mistakes than the pour.', effects: [smithXp(15)] }] },
      {
        text: 'Sit the entrance trial on the spot', show: { all: [{ enrolled: false }, { not: { flag: 'graduated:anvil_college' } }, { not: { flag: 'expelled:anvil_college' } }, { not: { flag: 'dropout:anvil_college' } }] }, check: { dc: 16, using: [SMITH, MIGHT], label: 'academy_exam' },
        outcomes: {
          success: [{ text: 'The examiners mark your name. Your bench is waiting.', effects: [{ op: 'enroll', academy: 'anvil_college' }, prestige(2)] }],
          fail: [{ text: '"Come back with calluses," the examiner says.', effects: [san(-2)] }],
        },
      },
      {
        text: 'Lecture from the floor as an alumnus', badge: 'Graduate', show: { flag: 'graduated:anvil_college' },
        outcomes: [{ text: 'They ask you to speak. Young smiths crowd around you afterwards.', effects: [prestige(4), fame(2)] }],
      },
      {
        text: 'Heckle the master', outcomes: [
          { weight: 1, text: 'You were right about the vent. The master concedes, sourly. The gallery loves you.', effects: [fame(2), rel('ip_master_okkar', -2)] },
          { weight: 2, text: 'You were wrong about the vent. You are escorted out.', effects: [rep(-2)] },
        ],
      },
    ],
  },
  {
    id: 'ip_hd_sigrun_sabotage', title: 'Sand in the Quench', kind: 'relationship', decks: ['hammerdeep'], cond: { smithRank: { min: 1 } },
    text: 'Your quench barrel is gritty with sand, and Sigrun Coalhand is very busy not looking at you.',
    npc: { id: 'ip_sigrun_coalhand' },
    choices: [
      {
        text: 'Confront her in front of the forge', check: { dc: 14, using: [CHA, MIGHT] },
        outcomes: {
          success: [{ text: 'She goes red and denies it, and the other smiths take your side. She will not try again.', effects: [rel('ip_sigrun_coalhand', -8), rep(2)] }],
          fail: [{ text: 'She shouts you down. Half the forge thinks you sanded it yourself for sympathy.', effects: [rel('ip_sigrun_coalhand', -10), rep(-2)] }],
        },
      },
      {
        text: 'Challenge her to a forging contest', cost: [time(1), mat('iron', -1)], check: { dc: 16, using: [SMITH] },
        outcomes: {
          success: [{ text: 'Your blade bends hers. She stares at it, then at you, and, slowly, laughs. Rivals, but honest ones.', effects: [rel('ip_sigrun_coalhand', 10), smithXp(25), fame(1)] }],
          fail: [{ text: 'Her blade wins. She is insufferable for a month.', effects: [rel('ip_sigrun_coalhand', 3), smithXp(10)] }],
        },
      },
      { text: 'Say nothing, change the water', outcomes: [{ text: 'She does it again next week, emboldened.', effects: [rel('ip_sigrun_coalhand', -3), stam(-5)] }] },
      {
        text: 'Offer her a share of your next commission', cost: [gold(-20)],
        outcomes: [{ text: 'She takes the coin with suspicion and stops the sabotage. Perhaps she just needed a seat at the table.', effects: [rel('ip_sigrun_coalhand', 12)] }],
      },
    ],
  },
  // ------------------------------------------------------------ hold life & politics
  {
    id: 'ip_hd_thane_court', title: 'The Grudge Court', kind: 'intrigue', decks: ['hammerdeep'], rarity: 'uncommon',
    text: 'Thane Brunhild sits the Grudge Court. Two clans dispute a seam neither can afford to lose. Both look at the outsider in the gallery as a convenient tiebreaker.',
    npc: { id: 'ip_thane_brunhild' },
    choices: [
      {
        text: 'Argue for Clan Deepdelve, who found it', check: { dc: 15, using: [CHA, INT], label: 'court' },
        outcomes: {
          success: [{ text: 'The Thane rules in their favor. Deepdelve toasts you; Copperhand carves your name in their own grudge-book.', effects: [influence(4), rel('ip_thane_brunhild', 4), flag('ip_grudge_copperhand')] }],
          fail: [{ text: 'You fumble a point of clan law. The Thane rebukes you publicly.', effects: [rel('ip_thane_brunhild', -5), prestige(-2)] }],
        },
      },
      {
        text: 'Argue that the seam be shared', check: { dc: 18, using: [CHA, WIL], label: 'court' },
        outcomes: {
          success: [{ text: 'Neither clan is happy. Both obey. The Thane looks at you with real interest.', effects: [rel('ip_thane_brunhild', 10), holds(5), honor(2)] }],
          fail: [{ text: 'Both clans now dislike you equally.', effects: [holds(-4)] }],
        },
      },
      {
        text: 'Speak as a titled smith', badge: 'Mastersmith', show: { title: 'mastersmith' },
        outcomes: [{ text: 'A master\'s word on ore carries weight here. The clans accept your survey of the seam.', effects: [rel('ip_thane_brunhild', 8), influence(6), prestige(3)] }],
      },
      {
        text: 'Take Copperhand\'s quiet purse', outcomes: [{ text: 'Forty gold, and a lie told well. The Thane does not catch it. Ferrum might.', effects: [gold(40), honor(-4), moral(-3)] }],
      },
      { text: 'Stay silent', outcomes: [{ text: 'Wise, perhaps. The case drags on without you.', effects: [] }] },
    ],
  },
  {
    id: 'ip_hd_race_welcome', title: 'Measured at the Gate', kind: 'social', decks: ['hammerdeep'], once: true,
    text: 'The gate-warden of the Deep Gate looks you up and down and opens a ledger. Every outsider is written in. Some are written in red.',
    choices: [
      {
        text: 'Give your clan-name', show: { race: 'dwarf' }, badge: 'Dwarf',
        outcomes: [{ text: 'Kin. He clasps your arm and writes you in the black ink of the holds.', effects: [holds(6), rep(3)] }],
      },
      {
        text: 'Bear the elf-tax with grace', show: { race: 'elf' }, badge: 'Elf', cost: [gold(-10)],
        outcomes: [{ text: '"Tree-folk pay double." You pay. Later, a few dwarves who saw your patience buy you a drink.', effects: [honor(2), rep(1)] }],
      },
      {
        text: 'Show the Thane\'s seal', show: { item: 'ip_hold_seal' }, badge: 'Seal',
        outcomes: [{ text: 'He bows and closes the ledger without writing anything at all.', effects: [influence(2)] }],
      },
      {
        text: 'Pay the outsider\'s toll', cost: [gold(-5)], outcomes: [{ text: 'Written in plain grey ink. Neither friend nor grudge.', effects: [rep(1)] }],
      },
      {
        text: 'Argue the toll is unlawful', check: { dc: 14, using: [CHA, INT] },
        outcomes: {
          success: [{ text: 'You cite the old charter. He is impressed despite himself.', effects: [rep(2)] }],
          fail: [{ text: 'Written in red. Prices are higher for you in Hammerdeep now.', effects: [rep(-4), flag('ip_red_ink')] }],
        },
      },
    ],
  },
  {
    id: 'ip_hd_ale_contest', title: 'The Deepcap Drinking Hall', kind: 'social', decks: ['hammerdeep'],
    text: 'Kelda Brewmother\'s hall is thick with smoke and song. A miner the size of a door bets he can drink anyone under the bench.',
    choices: [
      {
        text: 'Take the bet', cost: [gold(-10)], check: { dc: 15, using: [MIGHT, WIL] },
        outcomes: {
          success: [{ text: 'He goes over like a felled tree. The hall chants your name, badly.', effects: [gold(30), fame(2), holds(2), tox(3)] }],
          fail: [{ text: 'You remember the fourth tankard. Nobody will tell you about the seventh.', effects: [tox(6), hp(-3), rep(-1)] }],
        },
      },
      {
        text: 'Cheat with a sobering draught', badge: 'Alchemy', show: { alchemyRank: { min: 1 } }, cost: [gold(-10)],
        outcomes: [
          { weight: 3, text: 'Clear-headed as a temple bell, you win. Kelda narrows her eyes at your empty phial.', effects: [gold(30), alcXp(10), rel('ip_kelda_brewmother', -2)] },
          { weight: 1, text: 'Kelda sees the phial. You are thrown out, with the miner holding the door.', effects: [rep(-3), honor(-2)] },
        ],
      },
      { text: 'Buy a round for the hall', cost: [gold(-20)], outcomes: [{ text: 'Generosity is the only currency dwarves never doubt.', effects: [holds(3), rep(2), rel('ip_kelda_brewmother', 3)] }] },
      { text: 'Listen to the miners\' gossip', outcomes: [
        { weight: 2, text: 'They talk of a forge under the ash where the first smiths worked. Old tales. Probably.', effects: [flag('ip_heard_ancestor_forge')] },
        { weight: 1, text: 'They talk of a foreman in Cinderpass who pays too well. Odd.', effects: [] },
      ] },
    ],
  },
  {
    id: 'ip_hd_ferrum_rite', title: 'The Rite of the Glowing Anvil', kind: 'blessing', decks: ['hammerdeep'],
    text: 'Forge-Father Tormund heats the temple anvil until it glows and invites the faithful to lay a hand on it. "Ferrum burns the liar," he says cheerfully.',
    npc: { id: 'ip_father_tormund' },
    choices: [
      {
        text: 'Lay your hand on the anvil', check: { dc: 14, using: [WIL, { meter: 'honor', per: 0.1 }], label: 'faith' },
        outcomes: {
          success: [{ text: 'It is hot. It does not burn. Tormund beams and marks your brow with soot.', effects: [piety(6), honor(2), hp(5)] }],
          fail: [{ text: 'It burns. Tormund is kind about it, which is worse.', effects: [hp(-6), injury('burn_scars'), piety(2)] }],
        },
      },
      { text: 'Make an offering of iron', cost: [mat('iron', -1)], show: { smithRank: { min: 1 } }, outcomes: [{ text: 'Tormund melts your ingot into the temple bell. Ferrum hears every peal.', effects: [piety(4), smithXp(10)] }] },
      { text: 'Tithe gold', cost: [gold(-15)], outcomes: [{ text: 'A blessing of the forge. Small, warm, real.', effects: [piety(3), stam(10)] }] },
      { text: 'Watch from the back', outcomes: [{ text: 'You see a liar flinch from the anvil and slink out. Interesting.', effects: [] }] },
    ],
  },
  {
    id: 'ip_hd_smiths_forge_invite', title: 'The Smiths\' Forge Calls', kind: 'recruitment', decks: ['hammerdeep'], cond: { all: [{ smithRank: { min: 2 } }, { not: { guild: { id: 'smiths_forge' } } }] },
    text: 'A guild runner in a leather apron presses a token into your hand. "The Smiths\' Forge has seen your work. The hall wants a word."',
    choices: [
      { text: 'Join the guild', cost: [gold(-30)], outcomes: [{ text: 'Your name is stamped into the guild\'s copper roll. Dues are due each season.', effects: [{ op: 'joinGuild', guild: 'smiths_forge' }, prestige(2)] }] },
      { text: 'Ask what the guild wants first', outcomes: [{ text: 'A season of work, cheap. You take a trial contract instead of the oath.', effects: [{ op: 'offerContract', contract: 'ip_c_college_commission' }] }] },
      { text: 'Refuse: you work alone', outcomes: [{ text: 'The runner shrugs. Guild smiths will remember you undercut them.', effects: [honor(1), rep(-1)] }] },
    ],
  },
  {
    id: 'ip_hd_nim_job', title: 'A Halfling in the Ventilation', kind: 'crime', decks: ['hammerdeep'],
    text: 'A grille above your bed slides open and a halfling face appears, upside down. "Hello! You look tall and morally flexible."',
    npc: { id: 'ip_nim_quickfingers' },
    choices: [
      { text: 'Hear her out', outcomes: [{ text: 'Nim has a plan involving Vasska\'s vault, a rope, and you. The job is on your board if you want it.', effects: [meet('ip_nim_quickfingers'), { op: 'offerContract', contract: 'ip_c_gem_heist' }] }] },
      {
        text: 'Grab her and call the guard', check: { dc: 15, using: [AGI] },
        outcomes: {
          success: [{ text: 'Dorrik\'s guards haul her off. She waves cheerfully. She will be out by supper.', effects: [honor(2), rel('ip_captain_dorrik', 4), rel('ip_nim_quickfingers', -15)] }],
          fail: [{ text: 'She is gone. So is your purse.', effects: [gold(-15), rel('ip_nim_quickfingers', -5)] }],
        },
      },
      {
        text: 'Trade thieves\' cant', badge: 'Infamous', show: { meter: { id: 'infamy', min: 20 } },
        outcomes: [{ text: 'She brightens. "Oh, you\'re *that* one." A friend in low places.', effects: [meet('ip_nim_quickfingers'), rel('ip_nim_quickfingers', 10)] }],
      },
      { text: 'Close the grille', outcomes: [{ text: 'She knocks politely for an hour.', effects: [san(-2)] }] },
    ],
  },
  {
    id: 'ip_hd_vasska_futures', title: 'Ore Futures', kind: 'merchant', decks: ['hammerdeep'],
    text: 'Vasska offers you a share of next season\'s haul from the deep shafts: pay now, collect double later. If the shafts hold.',
    npc: { id: 'ip_vasska_oremonger' },
    choices: [
      { text: 'Invest 50 gold', cost: [gold(-50)], outcomes: [
        { weight: 3, text: 'The shafts hold. Vasska pays out with a smile that never reaches her eyes.', effects: [gold(95), rel('ip_vasska_oremonger', 3)] },
        { weight: 2, text: '"A collapse, tragic." Your share was in the collapsed section. Of course it was.', effects: [rel('ip_vasska_oremonger', -2)] },
      ] },
      { text: 'Read the contract with care', check: { dc: 15, using: [INT, { school: 'divination' }] }, outcomes: {
        success: [{ text: 'A clause lets her declare any collapse "total". You strike it and invest small.', effects: [gold(20), rel('ip_vasska_oremonger', -3)] }],
        fail: [{ text: 'It all looks fine. That is how she wins.', effects: [gold(-30)] }],
      } },
      { text: 'Decline', outcomes: [{ text: 'She is already talking to the next fool.', effects: [] }] },
    ],
  },
  // ------------------------------------------------------------ danger below
  {
    id: 'ip_hd_cavein', title: 'Rumble in the Lower Gallery', kind: 'trap', decks: ['hammerdeep'],
    text: 'Dust sifts from the ceiling. Then stones. Then the whole gallery groans like a ship. Behind you, a miner\'s lamp goes out under a fall of rock.',
    choices: [
      { text: 'Run for the stair', check: { dc: 13, using: [AGI, LUCK] }, outcomes: {
        success: [{ text: 'You make it out ahead of the roar. Coughing. Alive.', effects: [san(-3)] }],
        fail: [{ text: 'A beam clips you as it falls.', effects: [hp(-12), injury('cracked_ribs')] }],
      } },
      { text: 'Dig for the miner', cost: [stam(-15)], check: { dc: 16, using: [MIGHT, { school: 'earth' }] }, outcomes: {
        success: [{ text: 'You drag him out by his belt. His clan will not forget your name.', effects: [holds(6), honor(3), rep(3)] }],
        fail: [{ text: 'The second fall catches both of you. The rescue crews pull you out a day later.', effects: [hp(-15), time(1), holds(2)] }],
      } },
      { text: 'Open the rock with a spell', badge: 'Dig', show: { spell: 'tag:dig' }, outcomes: [{ text: 'Stone parts like curtains. The miner walks out, gaping. Word spreads.', effects: [holds(6), fame(3), schoolXp('*', 15)] }] },
      { text: 'Send your beast to dig', badge: 'Beast', show: { beast: { ability: 'dig' } }, outcomes: [{ text: 'Claws and stubbornness. Your beast pulls him free and gets all the credit.', effects: [bond(15), holds(4)] }] },
    ],
  },
  {
    id: 'ip_hd_troll_breach', title: 'Troll in the Seventh Gallery', kind: 'combat', decks: ['hammerdeep'], rarity: 'uncommon',
    text: 'The alarm-gongs sound. A cave troll has come up through an old seam and is eating the pit ponies. The Hold Guard is three galleries away.',
    choices: [
      { text: 'Fight it', outcomes: [{ text: 'You charge.', effects: [fight('troll', [holds(5), fame(3), rel('ip_captain_dorrik', 5), loot('loot_t2')], [hp(-5)])] }] },
      { text: 'Lure it into a dead shaft with fire', badge: 'Fire', show: { school: { id: 'fire', rank: 1 } }, check: { dc: 15, using: [school('fire'), INT] }, outcomes: {
        success: [{ text: 'It follows the flame into a sealed shaft. The guards brick it in.', effects: [holds(4), schoolXp('fire', 15)] }],
        fail: [{ text: 'It is not afraid of fire. It is angry at fire.', effects: [fight('troll', [holds(4)], [hp(-6)])] }],
      } },
      { text: 'Get the miners out and let the guard handle it', outcomes: [{ text: 'Eleven miners owe you their necks. Dorrik takes the troll\'s head.', effects: [rep(2), moral(2)] }] },
    ],
  },
  {
    id: 'ip_hd_tremors', title: 'The Mountain Shrugs', kind: 'calamity', decks: ['hammerdeep'],
    text: 'The whole hold shudders. Lamps swing. Far below, the magma that feeds the great forges is rising, and the oldest dwarves are muttering about something that sleeps under the mountain.',
    choices: [
      { text: 'Go down with the surveyors', cost: [time(1)], check: { dc: 16, using: [WIL, INT, { school: 'earth' }] }, outcomes: {
        success: [{ text: 'In the magma\'s glow you see scales the size of shields. Something enormous is turning in its sleep.', effects: [flag('ip_saw_sleeper'), ifDragon([fame(3)], [prestige(2)])] }],
        fail: [{ text: 'The heat drives you back with blistered skin.', effects: [hp(-8)] }],
      } },
      { text: 'Help shore the upper halls', cost: [stam(-15)], outcomes: [{ text: 'Grim work, but the halls hold.', effects: [holds(3), rep(2)] }] },
      { text: 'Pray at the temple of Ferrum', outcomes: [{ text: 'Tormund leads a chant that lasts all night. The tremors ease. Coincidence, surely.', effects: [piety(3)] }] },
    ],
  },
  {
    id: 'ip_hd_ancestor_whispers', title: 'The Name That Was Chiselled Out', kind: 'mystery', decks: ['hammerdeep'], once: true, rarity: 'uncommon',
    cond: { not: { chain: { id: 'chain_ironpeaks_ancestor_forge' } } },
    text: 'In the Hall of Ancestors one name has been chiselled from the wall: a gap between two great smiths. Tonight, the gap is warm, and from it comes the faint ring of a hammer.',
    choices: [
      { text: 'Bring this to the Lorekeeper', outcomes: [{ text: 'Hadda listens with her face carefully still. "Come back when I have looked into it. Tell no one."', effects: [meet('ip_lorekeeper_hadda'), chain('chain_ironpeaks_ancestor_forge', 'start')] }] },
      { text: 'Take a rubbing of the gap', cost: [time(1)], check: { dc: 15, using: [INT, { school: 'runecraft' }] }, outcomes: {
        success: [{ text: 'Faint, under the chisel marks: KHARUM. And a map-sign for "beneath the ash".', effects: [flag('ip_heard_ancestor_forge'), chain('chain_ironpeaks_ancestor_forge', 'start')] }],
        fail: [{ text: 'The guards catch you defacing the Hall.', effects: [holds(-5), gold(-20)] }],
      } },
      { text: 'Leave the dead in peace', outcomes: [{ text: 'The ringing stops as you walk away. You dream of anvils.', effects: [san(-2)] }] },
    ],
  },
  {
    id: 'ip_hd_broken_hilt', title: 'A Hilt in the Ossuary', kind: 'artifact', decks: ['hammerdeep'], rarity: 'rare',
    text: 'Beneath the Hall, in a niche of bones, lies a hilt without a blade, wrapped in rotted leather and still faintly warm.',
    choices: [
      { text: 'Take it', outcomes: [
        { weight: 2, text: 'The hilt is a key: its pommel unscrews to reveal a map of the lower holds.', effects: [item('map_fragment'), moral(-1), holds(-2)] },
        { weight: 1, text: 'It hums against your palm, then goes cold. It is just old gold now.', effects: [gold(40), holds(-2)] },
      ] },
      { text: 'Ask Hadda whose it was', outcomes: [{ text: '"Kharum\'s," she says, and nothing else. She takes it back to the Hall.', effects: [rel('ip_lorekeeper_hadda', 5), flag('ip_heard_ancestor_forge')] }] },
      { text: 'Speak to the bones', badge: 'Speak Dead', show: { spell: 'tag:speak_dead' }, outcomes: [{ text: 'The skull whispers of a forge sealed by the Thanes because it burned too bright. Then it asks to be left alone.', effects: [flag('ip_heard_ancestor_forge'), san(-4), schoolXp('*', 20)] }] },
    ],
  },
  {
    id: 'ip_hd_hound_litter', title: 'A Litter in the Furnace Room', kind: 'beast', decks: ['hammerdeep'],
    text: 'One of Ulfar\'s ash hounds has whelped behind the great furnace. The pups have coal-red eyes and are already biting everything.',
    choices: [
      { text: 'Ask to raise one', cost: [gold(-40)], enable: { beastCount: { max: 5 } }, outcomes: [{ text: 'Ulfar picks the runt for you. "Fiercest of them. Feed it well."', effects: [{ op: 'beast', id: 'ash_hound', bond: 1 }, rel('ip_ulfar_beastwarden', 3)] }] },
      { text: 'Help Ulfar with the whelping', cost: [time(1)], outcomes: [{ text: 'Messy, warm, and oddly peaceful. Ulfar opens up about his hounds.', effects: [meet('ip_ulfar_beastwarden'), rel('ip_ulfar_beastwarden', 8)] }] },
      { text: 'Bond with the mother', badge: 'Tamer', show: CLASS.tamer, check: { dc: 13, using: [TAMER] }, outcomes: {
        success: [{ text: 'She lets you hold a pup. That is trust.', effects: [{ op: 'tame', beast: 'ash_hound', dcMod: 2 }, rel('ip_ulfar_beastwarden', 5)] }],
        fail: [{ text: 'She snaps. You have scars to prove you tried.', effects: [hp(-5)] }],
      } },
    ],
  },
  {
    id: 'ip_hd_forge_fire', title: 'Fire in the Street of Bellows', kind: 'trap', decks: ['hammerdeep'],
    text: 'A bellows-house has caught; flame races along the oil-soaked beams of the Street of Bellows. Apprentices are trapped on an upper floor.',
    choices: [
      { text: 'Run in', cost: [stam(-10)], check: { dc: 15, using: [MIGHT, AGI] }, outcomes: {
        success: [{ text: 'Three apprentices, singed and sobbing, carried out alive.', effects: [fame(3), honor(3), rep(4)] }],
        fail: [{ text: 'You get them out. The fire gets you.', effects: [hp(-14), injury('burn_scars'), fame(2), rep(3)] }],
      } },
      { text: 'Smother it with frost or water', badge: 'Water/Ice', show: { any: [{ school: { id: 'water', rank: 1 } }, { school: { id: 'ice', rank: 1 } }] }, outcomes: [{ text: 'Steam blasts down the street. The fire dies hissing. The bellows-masters shout your praises.', effects: [fame(3), rep(4), schoolXp('*', 15)] }] },
      { text: 'Organize a bucket chain', check: { dc: 13, using: [CHA] }, outcomes: {
        success: [{ text: 'The chain forms in moments. Order is its own kind of magic.', effects: [rep(3), influence(2)] }],
        fail: [{ text: 'Chaos. The building burns down; the apprentices jump to safety.', effects: [san(-3)] }],
      } },
      { text: 'Stay clear', outcomes: [{ text: 'Others go in. You watch.', effects: [moral(-2)] }] },
    ],
  },
  {
    id: 'ip_hd_crippled_miner', title: 'The Man With One Hand', kind: 'npc', decks: ['hammerdeep'],
    text: 'A dwarf with one hand sits by the forge-gate, begging. He was a master once, he says, until a blast took his hand and the guild struck his name.',
    choices: [
      { text: 'Give him coin', cost: [gold(-10)], outcomes: [{ text: 'He thanks you with dignity and tells you which smiths cut their iron with slag.', effects: [moral(2), smithXp(5)] }] },
      { text: 'Forge him a hook-hand', show: { smithRank: { min: 2 } }, cost: [mat('iron', -1), time(1)], outcomes: [{ text: 'He tries it, laughs, then weeps. "I can hold tongs again."', effects: [moral(4), rep(3), smithXp(15), fame(1)] }] },
      { text: 'Take him on as an apprentice', enable: { smithRank: { min: 4 } }, hint: 'Needs Expert smithing', outcomes: [{ text: 'He knows more than you expected. Your lineage begins with a broken master.', effects: [{ op: 'apprentice' }, honor(2)] }] },
      { text: 'Walk past', outcomes: [{ text: 'He does not ask twice.', effects: [] }] },
    ],
  },
  {
    id: 'ip_hd_mushroom_caverns', title: 'The Deepcap Caverns', kind: 'ingredient', decks: ['hammerdeep'],
    text: 'Below the brewery lie the mushroom caverns: warm, dripping, lit by glowing caps. Kelda\'s pickers work in silence, because noise makes the spore-sacs burst.',
    choices: [
      { text: 'Pick quietly alongside them', cost: [time(1)], check: { dc: 12, using: [AGI, ALC] }, outcomes: {
        success: [{ text: 'A basket of lichen and a sack of bloodmoss from the damp walls.', effects: [ingr('ip_ash_lichen', 2), ingr('bloodmoss', 2)] }],
        fail: [{ text: 'A spore-sac bursts in your face. You see colors for a day.', effects: [tox(6), san(-4)] }],
      } },
      { text: 'Buy from the pickers', cost: [gold(-15)], outcomes: [{ text: 'Fair price, fresh stock.', effects: [ingr('ip_ash_lichen', 2), item('ip_deepcap_ale', 2)] }] },
      { text: 'Study the glowing caps', badge: 'Alchemist', show: { alchemyRank: { min: 2 } }, outcomes: [{ text: 'Their light is a reaction you have never seen. Your notes fill a page.', effects: [alcXp(25), rel('ip_kelda_brewmother', 2)] }] },
    ],
  },
]);
