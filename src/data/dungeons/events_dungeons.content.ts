import { content, type Effect } from '../schemas';

/** Dungeon-specific event rooms (deck `dungeon:<id>`). Shared ones live in events_shared.content.ts. */
const LOOT: Effect = { op: 'loot', table: '$dungeon' };
const loot = (rolls: number): Effect => ({ op: 'loot', table: '$dungeon', rolls });
const hp = (amount: number): Effect => ({ op: 'res', id: 'health', amount });
const st = (amount: number): Effect => ({ op: 'res', id: 'stamina', amount });
const san = (amount: number): Effect => ({ op: 'res', id: 'sanity', amount });
const cor = (amount: number): Effect => ({ op: 'res', id: 'corruption', amount });
const mana = (amount: number): Effect => ({ op: 'res', id: 'mana', amount });
const gold = (amount: number): Effect => ({ op: 'gold', amount });
const m = (id: string, amount: number, key?: string): Effect => (key ? { op: 'meter', id, amount, key } : { op: 'meter', id, amount });
const fight = (enemy: string, win: Effect[] = [], lose: Effect[] = []): Effect => ({ op: 'combat', enemy, context: 'dungeon:event', onWin: win, onLose: lose });

export default content('event', [
  // ================================================================ greywood_hollow (T1, bandit den)
  {
    id: 'dg_gw_dice_game', title: 'Bones and Dice', kind: 'crime', decks: ['dungeon:greywood_hollow'],
    text: 'Three bandits crouch over a dice game by a lantern, too drunk to notice you — until one does. “Join us, stranger. Stakes are whatever’s in your pocket.”',
    choices: [
      { text: 'Play a few rounds', cost: [gold(-10)], check: { dc: 14, using: [{ attr: 'luck' }, { attr: 'charisma' }], label: 'dice' }, outcomes: { crit: [{ text: 'You clean them out and they laugh about it.', effects: [gold(40), LOOT] }], success: [{ text: 'You win back your stake and then some.', effects: [gold(25)] }], fail: [{ text: 'Loaded dice. You leave poorer and wiser.', effects: [san(-2)] }] } },
      { text: 'Cheat', check: { dc: 16, using: [{ attr: 'agility' }, { school: 'illusion' }], label: 'cheat' }, outcomes: { success: [{ text: 'Your dice are better loaded than theirs.', effects: [gold(30), m('honor', -2)] }], fail: [{ text: 'Caught. They draw knives.', effects: [fight('bandit')] }] } },
      { text: 'Pretend you were never here', outcomes: [{ text: 'You back into the shadows.', effects: [] }] },
    ],
  },
  {
    id: 'dg_gw_ransom_cell', title: 'The Merchant’s Son', kind: 'npc', decks: ['dungeon:greywood_hollow'],
    text: 'A plump young merchant in a cage, his fine clothes filthy. “My father in Millbrook will pay anything! Well — a reasonable amount!”',
    choices: [
      { text: 'Break him out', cost: [st(-6)], outcomes: [{ text: 'He keeps his word: his father pays at the edge of the wood.', effects: [gold(30), m('reputation', 3, 'heartlands'), m('morality', 2)] }] },
      { text: 'Pick the cage lock quietly', show: { itemTag: 'lockpicks' }, check: { dc: 12, using: [{ itemTag: 'lockpicks', bonus: 4 }, { attr: 'agility' }], label: 'lockpick' }, outcomes: { success: [{ text: 'Out without a sound. He presses his signet on you in thanks.', effects: [gold(30), { op: 'item', id: 'silver_ring' }, m('morality', 2)] }], fail: [{ text: 'The lock jams with a clang. Guards come running.', effects: [fight('bandit_captain', [gold(30)])] }] } },
      { text: 'Tell the bandits to raise his ransom and take a cut', outcomes: [{ text: 'They like you. You like yourself a bit less.', effects: [gold(25), m('morality', -4), m('infamy', 2)] }] },
    ],
  },
  {
    id: 'dg_gw_harrows_ledger', title: 'Harrow’s Ledger', kind: 'intrigue', decks: ['dungeon:greywood_hollow'],
    text: 'In a side office: the Greywood King’s accounts. Bribes paid — to a captain of the Aldermere watch, and to someone with a noble seal.',
    choices: [
      { text: 'Take it to the Crown', outcomes: [{ text: 'You will have to survive long enough to deliver it. When you do, the Crown remembers.', effects: [m('reputation', 4, 'heartlands'), m('honor', 2), m('influence', 3)] }] },
      { text: 'Keep it for leverage', outcomes: [{ text: 'Paper is power. Dangerous power.', effects: [m('influence', 6), m('infamy', 2)] }] },
      { text: 'Burn it', outcomes: [{ text: 'Not your fight.', effects: [] }] },
    ],
  },
  {
    id: 'dg_gw_wolf_kennel', title: 'The Kennels', kind: 'beast', decks: ['dungeon:greywood_hollow'],
    text: 'The bandits keep wolves here, half-starved and chained. One watches you with clever, desperate eyes.',
    choices: [
      { text: 'Unchain them all', outcomes: [{ weight: 2, text: 'They flee into the forest. One stops and looks back.', effects: [m('morality', 2), { op: 'flag', id: 'encounter:ash_hound' }] }, { weight: 1, text: 'Hungry wolves are hungry wolves.', effects: [fight('wolf')] }] },
      { text: 'Feed the clever one', badge: 'Beast', show: { item: 'rations' }, cost: [{ op: 'item', id: 'rations', qty: -1 }], outcomes: [{ text: 'It eats from your hand.', effects: [{ op: 'tame', beast: 'ash_hound', dcMod: -3 }] }] },
      { text: 'Leave them', outcomes: [{ text: 'Their howls follow you.', effects: [san(-2)] }] },
    ],
  },
  {
    id: 'dg_gw_password', title: 'The Password', kind: 'crime', decks: ['dungeon:greywood_hollow'],
    text: 'A sentry steps out of an alcove, crossbow raised. “Password.”',
    choices: [
      { text: '“Harrow’s eye.” (a guess)', check: { dc: 15, using: [{ attr: 'luck' }, { attr: 'charisma' }], label: 'bluff' }, outcomes: { success: [{ text: 'He lowers the crossbow. “Took you long enough.”', effects: [] }], fail: [{ text: 'Wrong.', effects: [fight('bandit')] }] } },
      { text: 'Bribe him', cost: [gold(-12)], outcomes: [{ text: 'Gold is the real password.', effects: [] }] },
      { text: 'Read the answer from his mind', badge: 'Mind', show: { school: { id: 'mind' } }, outcomes: [{ text: 'It is “turnip”. You say it with a straight face.', effects: [{ op: 'schoolXp', school: 'mind', amount: 5, source: 'dungeon' }] }] },
    ],
  },
  // ================================================================ coralreach_grotto (T1, sea cave)
  {
    id: 'dg_cr_drowned_shrine', title: 'The Drowned Lantern', kind: 'blessing', decks: ['dungeon:coralreach_grotto'],
    text: 'A sailors’ shrine, half underwater: a lantern bolted to the rock, and a bowl of offerings from smugglers who still fear the sea.',
    choices: [
      { text: 'Light the lantern', cost: [st(-2)], outcomes: [{ text: 'A sailor’s blessing. The tide seems gentler after.', effects: [san(6), hp(6)] }] },
      { text: 'Empty the offering bowl', outcomes: [{ text: 'Coins and a pearl. The sea will remember.', effects: [gold(12), { op: 'item', id: 'pearl' }, m('morality', -1), san(-4)] }] },
    ],
  },
  {
    id: 'dg_cr_otter_tangle', title: 'Caught in the Nets', kind: 'beast', decks: ['dungeon:coralreach_grotto'],
    text: 'An otter is snarled in a smuggler’s net, chittering in panic as the water rises.',
    choices: [
      { text: 'Cut it free', cost: [st(-3)], outcomes: [{ text: 'It bolts — then comes back, curious, and follows you.', effects: [{ op: 'flag', id: 'encounter:river_otter' }, { op: 'tame', beast: 'river_otter', dcMod: -4 }] }] },
      { text: 'Check the net for cargo instead', outcomes: [{ text: 'A waterproof packet of contraband. The otter drowns.', effects: [LOOT, m('morality', -2), san(-3)] }] },
    ],
  },
  {
    id: 'dg_cr_tide_clock', title: 'The Tide Clock', kind: 'mystery', decks: ['dungeon:coralreach_grotto'],
    text: 'Chalk marks on the wall show when the tide fills this passage. By your reckoning, it is due — now.',
    choices: [
      { text: 'Race the tide', check: { dc: 14, using: [{ attr: 'agility' }, { attr: 'might' }], label: 'race' }, outcomes: { success: [{ text: 'You reach high ground as the sea roars in behind.', effects: [st(-4)] }], fail: [{ text: 'The water takes you and slams you against the rocks.', effects: [hp(-12), gold(-8)] }] } },
      { text: 'Wait in a high crevice', cost: [st(-6), san(-3)], outcomes: [{ text: 'Cold hours. The tide goes out and leaves a drowned smuggler’s purse at your feet.', effects: [LOOT] }] },
    ],
  },
  {
    id: 'dg_cr_consortium_agent', title: 'The Consortium Agent', kind: 'intrigue', decks: ['dungeon:coralreach_grotto'],
    text: 'A woman in a fine, wet coat steps from behind a barrel. “Tide Consortium. Saltjaw owes us. Find his manifest and I’ll make it worth your while.”',
    choices: [
      { text: 'Agree and search his cabin', check: { dc: 14, using: [{ attr: 'intellect' }, { attr: 'agility' }], label: 'search' }, outcomes: { success: [{ text: 'The manifest, and a nice fee.', effects: [gold(35), m('reputation', 3, 'tidelands')] }], fail: [{ text: 'A smuggler finds you in the captain’s cabin.', effects: [fight('cutpurse')] }] } },
      { text: 'Sell her out to the smugglers', outcomes: [{ text: 'They pay well and drag her off. You will not be welcome in Saltmere.', effects: [gold(30), m('morality', -4), m('reputation', -5, 'tidelands')] }] },
      { text: 'Refuse', outcomes: [{ text: '“Your loss.” She melts back into the dark.', effects: [] }] },
    ],
  },
  {
    id: 'dg_cr_serpent_wake', title: 'Something in the Water', kind: 'combat', decks: ['dungeon:coralreach_grotto'], rarity: 'uncommon',
    text: 'The pool beside the walkway bulges. A scaled head rises, larger than a rowboat, and regards you with ancient boredom.',
    choices: [
      { text: 'Stand very still', check: { dc: 15, using: [{ attr: 'willpower' }, { tamer: true }], label: 'nerve' }, outcomes: { success: [{ text: 'It sinks again. On the ledge where it rested: a glitter of swallowed treasure, coughed up.', effects: [LOOT] }], fail: [{ text: 'You flinch. It strikes.', effects: [fight('sea_serpent', [loot(2)])] }] } },
      { text: 'Run', cost: [st(-8)], outcomes: [{ text: 'You run until the walls stop echoing.', effects: [] }] },
    ],
  },
  // ================================================================ wolfpine_barrow (T2, crypt)
  {
    id: 'dg_wb_skald_ghost', title: 'The Skald’s Last Verse', kind: 'mystery', decks: ['dungeon:wolfpine_barrow'],
    text: 'A ghostly skald sits on a burial chest, plucking a harp with no strings. “I never finished the saga of my king. Will you hear it?”',
    choices: [
      { text: 'Listen to the end', cost: [st(-4)], outcomes: [{ text: 'The saga tells of the king’s weakness: fire and the sun. You remember every word.', effects: [san(4), m('reputation', 2, 'northmarch'), { op: 'flag', id: 'barrow_king_secret' }] }] },
      { text: 'Finish the verse yourself', check: { dc: 15, using: [{ attr: 'charisma' }, { school: 'sound' }], label: 'verse' }, outcomes: { success: [{ text: 'He weeps and gives you the chest he guards.', effects: [loot(2), m('fame', 2)] }], fail: [{ text: 'Your verse is terrible. He wails until your ears bleed.', effects: [san(-8)] }] } },
      { text: 'Take the chest while he plays', outcomes: [{ text: 'The music stops. The barrow turns colder.', effects: [LOOT, san(-8), m('honor', -2)] }] },
    ],
  },
  {
    id: 'dg_wb_ice_bound', title: 'Bound in Ice', kind: 'npc', decks: ['dungeon:wolfpine_barrow'],
    text: 'A clanswoman is frozen to her waist in a wall of ice, alive and furious. “Grave robbers left me here. Get me out and I’ll owe you a blood debt.”',
    choices: [
      { text: 'Chip her free', cost: [st(-10)], outcomes: [{ text: 'She kisses her axe and swears you a debt.', effects: [{ op: 'meetNpc', role: 'adventurer' }, m('reputation', 4, 'northmarch'), m('honor', 2)] }] },
      { text: 'Melt the ice', badge: 'Fire', show: { school: { id: 'fire' } }, cost: [mana(-6)], outcomes: [{ text: 'Steam and laughter. She calls you a hearth-friend.', effects: [{ op: 'meetNpc', role: 'adventurer' }, m('reputation', 5, 'northmarch')] }] },
      { text: 'Leave her for the dead', outcomes: [{ text: 'Her curses follow you for three corridors.', effects: [san(-4), m('reputation', -3, 'northmarch'), m('morality', -3)] }] },
    ],
  },
  {
    id: 'dg_wb_bone_raven', title: 'The Raven of the Mound', kind: 'beast', decks: ['dungeon:wolfpine_barrow'],
    text: 'A raven made of polished bones perches on a burial urn, head tilted, watching you with ember eyes.',
    choices: [
      { text: 'Offer it something shiny', show: { item: 'silver_ring' }, cost: [{ op: 'item', id: 'silver_ring', qty: -1 }], outcomes: [{ text: 'It takes the ring, then hops onto your shoulder.', effects: [{ op: 'flag', id: 'encounter:bone_raven' }, { op: 'tame', beast: 'bone_raven', dcMod: -3 }] }] },
      { text: 'Approach slowly', outcomes: [{ text: 'It lets you come close. Then closer.', effects: [{ op: 'flag', id: 'encounter:bone_raven' }] }] },
      { text: 'Shoo it away', outcomes: [{ text: 'It croaks something that sounds like your name, and leaves.', effects: [san(-2)] }] },
    ],
  },
  {
    id: 'dg_wb_cold_sleep', title: 'The Cold Sleep', kind: 'curse', decks: ['dungeon:wolfpine_barrow'],
    text: 'A deep chill seeps into your bones. The urge to lie down and sleep on the frozen floor is almost overwhelming.',
    choices: [
      { text: 'Keep moving no matter what', cost: [st(-10)], outcomes: [{ text: 'You stamp and shiver and survive.', effects: [] }] },
      { text: 'Sleep, just for a moment', outcomes: [{ weight: 1, text: 'You wake stiff but rested.', effects: [st(10)] }, { weight: 1, text: 'You wake with frost in your lungs and dreams of a king who wants you to stay.', effects: [hp(-14), san(-8)] }] },
      { text: 'Burn a little magic for warmth', badge: 'Fire', show: { school: { id: 'fire' } }, cost: [mana(-5)], outcomes: [{ text: 'Warmth floods through you.', effects: [st(5)] }] },
    ],
  },
  {
    id: 'dg_wb_grave_goods', title: 'The Thane’s Grave Goods', kind: 'loot', decks: ['dungeon:wolfpine_barrow'],
    text: 'A thane lies on a stone bier with his axe and torcs. Clan law says grave goods belong to the dead.',
    choices: [
      { text: 'Take the torcs', outcomes: [{ text: 'Heavy gold. The thane’s eyes snap open.', effects: [loot(2), fight('skeleton')] }] },
      { text: 'Honor him with a clan rite', outcomes: [{ text: 'You say the old words. The barrow seems to let you pass more easily.', effects: [san(5), m('honor', 2), m('reputation', 2, 'northmarch')] }] },
    ],
  },
  // ================================================================ deepwood_ruins (T2, elven ruin)
  {
    id: 'dg_dr_singing_tree', title: 'The Singing Tree', kind: 'blessing', decks: ['dungeon:deepwood_ruins'],
    text: 'An enormous silver tree grows through a collapsed palace roof, humming a melody that makes your wounds ache less.',
    choices: [
      { text: 'Sit beneath it and rest', cost: [st(-2)], outcomes: [{ text: 'You wake healed, with leaves in your hair.', effects: [hp(15), san(8)] }] },
      { text: 'Take a cutting', check: { dc: 15, using: [{ school: 'nature' }, { alchemy: true }, { attr: 'intellect' }], label: 'graft' }, outcomes: { success: [{ text: 'A living cutting of elven silverwood. Precious.', effects: [{ op: 'ingredient', id: 'silverleaf', qty: 4 }, { op: 'item', id: 'reagent_pouch' }] }], fail: [{ text: 'The song turns sour. Thorns lash out.', effects: [hp(-10), m('reputation', -2, 'sylvara')] }] } },
    ],
  },
  {
    id: 'dg_dr_elven_ghost', title: 'The Gardener', kind: 'npc', decks: ['dungeon:deepwood_ruins'],
    text: 'A translucent elf prunes a hedge that no longer exists. “The Mother grows wild,” she says without turning. “Will you end her, or join her?”',
    choices: [
      { text: 'Ask how to end her', outcomes: [{ text: '“Fire she fears, and iron. But she was beautiful once.”', effects: [san(2), { op: 'flag', id: 'thornmother_secret' }] }] },
      { text: 'Ask what it means to join her', check: { dc: 16, using: [{ attr: 'willpower' }, { school: 'nature' }], label: 'commune' }, outcomes: { success: [{ text: 'You glimpse the garden’s dream. Nature magic comes easier after.', effects: [{ op: 'schoolXp', school: 'nature', amount: 12, source: 'dungeon' }] }], fail: [{ text: 'Roots try to grow into your feet. You tear free, shaken.', effects: [hp(-8), san(-6)] }] } },
    ],
  },
  {
    id: 'dg_dr_moth_swarm', title: 'Moonwings', kind: 'beast', decks: ['dungeon:deepwood_ruins'],
    text: 'A swarm of pale moths fills a moonlit hall. One, larger than your hand, glows like a lamp.',
    choices: [
      { text: 'Hold out your light and wait', outcomes: [{ text: 'The great moth settles on your wrist.', effects: [{ op: 'flag', id: 'encounter:moon_moth' }, { op: 'tame', beast: 'moon_moth' }] }] },
      { text: 'Collect their dust', badge: 'Alchemy', show: { alchemyRank: { min: 1 } }, outcomes: [{ text: 'Shimmering dust, perfect for glow draughts.', effects: [{ op: 'alchemyXp', amount: 8, source: 'dungeon' }, { op: 'ingredient', id: 'silverleaf', qty: 2 }] }] },
      { text: 'Walk through quickly', outcomes: [{ text: 'They part around you like snow.', effects: [] }] },
    ],
  },
  {
    id: 'dg_dr_vine_snare', title: 'The Strangling Vines', kind: 'trap', decks: ['dungeon:deepwood_ruins'],
    text: 'The vines on the walls tighten around your ankles and wrists. Slowly. Lovingly.',
    choices: [
      { text: 'Hack free', check: { dc: 14, using: [{ attr: 'might' }, { martial: true }], label: 'cut' }, outcomes: { success: [{ text: 'Sap spatters. You are free.', effects: [st(-4)] }], fail: [{ text: 'They squeeze until you black out, then let go, uninterested.', effects: [hp(-12), st(-6)] }] } },
      { text: 'Burn them', badge: 'Fire', show: { any: [{ school: { id: 'fire' } }, { item: 'torch' }] }, outcomes: [{ text: 'They shriek and recoil. Somewhere deeper, something notices.', effects: [m('reputation', -1, 'sylvara')] }] },
      { text: 'Relax and let them pass you along', outcomes: [{ weight: 1, text: 'The vines carry you gently to a seed vault.', effects: [loot(2)] }, { weight: 1, text: 'The vines carry you to a pit of bones.', effects: [hp(-10), san(-6)] }] },
    ],
  },
  {
    id: 'dg_dr_court_seal', title: 'The Sylvan Seal', kind: 'artifact', decks: ['dungeon:deepwood_ruins'],
    text: 'In a sealed reliquary: the old seal of the Sylvan Court, lost when Ilvessa fell. The Court in Lumenhal would give much for it.',
    choices: [
      { text: 'Return it to Lumenhal', outcomes: [{ text: 'The Court will hear of this.', effects: [m('reputation', 6, 'sylvara'), m('prestige', 3), m('fame', 2)] }] },
      { text: 'Sell it on the quiet', outcomes: [{ text: 'A collector in Saltmere pays very well, and asks no questions.', effects: [gold(60), m('reputation', -4, 'sylvara')] }] },
    ],
  },
  // ================================================================ mire_sunken_temple (T3, sunken temple)
  {
    id: 'dg_st_bell_ringer', title: 'The Bell Rope', kind: 'mystery', decks: ['dungeon:mire_sunken_temple'],
    text: 'A rope hangs from the flooded belfry. Pull it, and the temple’s drowned bell will ring for the first time in centuries.',
    choices: [
      { text: 'Ring the bell', outcomes: [{ weight: 1, text: 'The tone shakes the temple. Doors grind open below, revealing a flooded treasury.', effects: [loot(3), san(-4)] }, { weight: 1, text: 'Every drowned thing in the temple wakes and turns toward the sound.', effects: [fight('drowned_thrall')] }] },
      { text: 'Cut the rope', outcomes: [{ text: 'Silence. Somewhere, a congregation sighs in disappointment.', effects: [san(2)] }] },
    ],
  },
  {
    id: 'dg_st_coral_drake', title: 'The Reef Hatchling', kind: 'beast', decks: ['dungeon:mire_sunken_temple'],
    text: 'A small drake of living coral basks in a shaft of green light, its scales the color of shallow seas.',
    choices: [
      { text: 'Approach it', outcomes: [{ text: 'It hisses, then sniffs your hand.', effects: [{ op: 'flag', id: 'encounter:coral_drake' }, { op: 'tame', beast: 'coral_drake' }] }] },
      { text: 'Leave it in peace', outcomes: [{ text: 'It watches you go.', effects: [] }] },
    ],
  },
  {
    id: 'dg_st_sermon', title: 'The Endless Sermon', kind: 'curse', decks: ['dungeon:mire_sunken_temple'],
    text: 'The Hierophant’s voice echoes through the water itself, preaching of a god who waits at the bottom of every sea. The words make a terrible sense.',
    choices: [
      { text: 'Close your mind', check: { dc: 17, using: [{ attr: 'willpower' }, { school: 'mind' }, { school: 'warding' }], label: 'resist' }, outcomes: { success: [{ text: 'The voice slides off you like rain.', effects: [] }], fail: [{ text: 'You catch yourself nodding along.', effects: [san(-12), cor(3)] }] } },
      { text: 'Listen for secrets', outcomes: [{ text: 'Buried in the sermon: where the temple’s tithes are kept. The price is a piece of your peace.', effects: [loot(2), san(-10)] }] },
    ],
  },
  {
    id: 'dg_st_pilgrim_bones', title: 'The Pilgrims’ Rest', kind: 'loot', decks: ['dungeon:mire_sunken_temple'],
    text: 'A dry chapel where pilgrims sheltered before the flood. Their bones lie peacefully under moldering blankets, offerings still clutched.',
    choices: [
      { text: 'Take the offerings', outcomes: [{ text: 'Pearls and old coins.', effects: [{ op: 'item', id: 'pearl', qty: 2 }, gold(20), m('morality', -2)] }] },
      { text: 'Camp here among them', outcomes: [{ text: 'They do not mind. You sleep well, for once.', effects: [hp(10), st(10), san(6)] }] },
    ],
  },
  {
    id: 'dg_st_mire_gas', title: 'Swamp Lights', kind: 'trap', decks: ['dungeon:mire_sunken_temple'],
    text: 'Blue lights dance over the black water, beckoning toward a submerged doorway.',
    choices: [
      { text: 'Follow the lights', outcomes: [{ weight: 1, text: 'They lead to a sunken reliquary.', effects: [loot(2)] }, { weight: 2, text: 'They lead into deep mud and deeper gas.', effects: [hp(-12), { op: 'res', id: 'toxicity', amount: 8 }] }] },
      { text: 'Catch one in a jar', badge: 'Alchemy', show: { alchemyRank: { min: 2 } }, outcomes: [{ text: 'Marsh-fire in a bottle. Volatile and valuable.', effects: [{ op: 'potion', id: 'fire_bomb' }, { op: 'alchemyXp', amount: 10, source: 'dungeon' }] }] },
      { text: 'Ignore them', outcomes: [{ text: 'They follow you for a while, sulking.', effects: [] }] },
    ],
  },
  // ================================================================ hammerdeep_sealed_halls (T4, flooded mine, anti-magic)
  {
    id: 'dg_hd_ancestor_hall', title: 'Hall of Ancestors', kind: 'blessing', decks: ['dungeon:hammerdeep_sealed_halls'],
    text: 'Stone faces of dwarven ancestors line the hall, each with a hollow for an offering of iron.',
    choices: [
      { text: 'Leave a coin at each face', cost: [gold(-20)], outcomes: [{ text: 'The ancestors approve. Your arms feel steadier.', effects: [hp(10), st(10), m('reputation', 3, 'ironpeaks')] }] },
      { text: 'Study their craft-marks', badge: 'Smith', show: { smithRank: { min: 2 } }, cost: [st(-6)], outcomes: [{ text: 'Ancient smithing secrets in stone.', effects: [{ op: 'smithXp', amount: 20, source: 'dungeon' }] }] },
      { text: 'Pry out their gemstone eyes', cost: [st(-8)], outcomes: [{ text: 'A fortune in gems. Every dwarf in the Ironpeaks would spit at your name.', effects: [{ op: 'item', id: 'gemstone', qty: 3 }, m('reputation', -8, 'ironpeaks'), m('honor', -3)] }] },
    ],
  },
  {
    id: 'dg_hd_dead_magic', title: 'Dead Air', kind: 'curse', decks: ['dungeon:hammerdeep_sealed_halls'],
    text: 'The runes are strongest here. Your magic feels like a word you cannot quite remember. Your companions look uneasy.',
    choices: [
      { text: 'Push through on steel and nerve', cost: [st(-8)], outcomes: [{ text: 'You make it through the rune-field. It felt like walking through cold syrup.', effects: [] }] },
      { text: 'Force a spell through the runes', badge: 'Magic', show: { anySchool: {} }, check: { dc: 20, using: [{ school: '*' }], label: 'force' }, outcomes: { success: [{ text: 'A spark of magic, born in the dead zone. You will never forget how that felt.', effects: [{ op: 'schoolXp', school: '*', amount: 25, source: 'dungeon' }] }], fail: [{ text: 'The spell backfires inside your skull.', effects: [hp(-14), san(-8)] }] } },
    ],
  },
  {
    id: 'dg_hd_ghost_miners', title: 'The Last Shift', kind: 'mystery', decks: ['dungeon:hammerdeep_sealed_halls'],
    text: 'Ghostly dwarves hammer at a seam that was mined out centuries ago. The foreman turns to you. “You’re late. Grab a pick.”',
    choices: [
      { text: 'Work the shift', cost: [st(-12)], outcomes: [{ text: 'At the end of the shift, they pay you in ghost-silver that turns real at the touch.', effects: [gold(60), { op: 'material', id: 'iron', qty: 3 }] }] },
      { text: 'Tell them the mine is closed', check: { dc: 16, using: [{ attr: 'charisma' }, { school: 'spirit' }], label: 'persuade' }, outcomes: { success: [{ text: 'They lower their picks and fade with a sigh of relief.', effects: [san(6), m('reputation', 4, 'ironpeaks')] }], fail: [{ text: 'The foreman is furious about the delay.', effects: [san(-10), hp(-6)] }] } },
    ],
  },
  {
    id: 'dg_hd_what_was_sealed', title: 'What Was Sealed', kind: 'calamity', decks: ['dungeon:hammerdeep_sealed_halls'], rarity: 'rare',
    text: 'Deep in the halls, a vault door bears a warning in every tongue the dwarves knew: “It sleeps. It dreams of the surface.”',
    choices: [
      { text: 'Strengthen the seal', cost: [st(-10)], outcomes: [{ text: 'Your seal holds. Whatever sleeps sleeps deeper.', effects: [{ op: 'doom', amount: -2 }, m('reputation', 4, 'ironpeaks')] }] },
      { text: 'Peek inside', check: { dc: 20, using: [{ attr: 'willpower' }], label: 'nerve' }, outcomes: { success: [{ text: 'You see it, and it does not see you. You leave with its hoard’s edge.', effects: [loot(3), san(-10)] }], fail: [{ text: 'It sees you.', effects: [san(-20), { op: 'doom', amount: 2 }] }] } },
      { text: 'Back away', outcomes: [{ text: 'Wise.', effects: [] }] },
    ],
  },
  {
    id: 'dg_hd_steam_valve', title: 'The Great Valve', kind: 'trap', decks: ['dungeon:hammerdeep_sealed_halls'],
    text: 'A dwarven pump-house, still running on geothermal pressure. A valve is about to blow.',
    choices: [
      { text: 'Close the valve', check: { dc: 17, using: [{ attr: 'might' }, { smithing: true }], label: 'valve' }, outcomes: { success: [{ text: 'It shrieks and seals. The lower halls drain, revealing a lost storeroom.', effects: [loot(2)] }], fail: [{ text: 'Scalding steam.', effects: [hp(-20)] }] } },
      { text: 'Run', cost: [st(-6)], outcomes: [{ text: 'It blows behind you, flooding the level below with steam.', effects: [] }] },
    ],
  },
  // ================================================================ ashen_wyrm_lair (T5, dragon lair)
  {
    id: 'dg_aw_dragon_dream', title: 'The Dragon Dreams', kind: 'mystery', decks: ['dungeon:ashen_wyrm_lair'],
    text: 'The air shimmers. You are suddenly seeing through Cinderwing’s dreams: burning kingdoms, a stolen crown, and a weakness in its left wing from a hero’s spear long ago.',
    choices: [
      { text: 'Stay in the dream and learn more', check: { dc: 18, using: [{ attr: 'willpower' }, { school: 'mind' }, { school: 'dragon' }], label: 'dream' }, outcomes: { success: [{ text: 'You wake knowing where it hides its hoard’s best pieces.', effects: [loot(3), { op: 'flag', id: 'cinderwing_secret' }] }], fail: [{ text: 'The dragon notices the dreamer.', effects: [san(-15), hp(-10)] }] } },
      { text: 'Break free', outcomes: [{ text: 'You wake with the smell of burning cities in your nose.', effects: [san(-4), { op: 'flag', id: 'cinderwing_secret' }] }] },
    ],
  },
  {
    id: 'dg_aw_salamander_pool', title: 'The Ember Pool', kind: 'beast', decks: ['dungeon:ashen_wyrm_lair'],
    text: 'Salamanders swim lazily in a pool of lava, and one, brighter than the rest, climbs out to warm itself on your boots.',
    choices: [
      { text: 'Let it climb on you', outcomes: [{ text: 'It burns a little. It also seems to like you.', effects: [hp(-4), { op: 'flag', id: 'encounter:ember_salamander' }, { op: 'tame', beast: 'ember_salamander' }] }] },
      { text: 'Harvest emberroot from the pool’s edge', outcomes: [{ text: 'Roots that grow in fire.', effects: [{ op: 'ingredient', id: 'emberroot', qty: 4 }, hp(-3)] }] },
    ],
  },
  {
    id: 'dg_aw_cultist_pilgrims', title: 'The Pilgrims of the Wing', kind: 'npc', decks: ['dungeon:ashen_wyrm_lair'],
    text: 'Dragon cultists kneel on a ledge, singing to the depths. They see you. “Have you come to offer yourself?”',
    choices: [
      { text: 'Say yes, and walk among them', check: { dc: 17, using: [{ attr: 'charisma' }, { school: 'illusion' }], label: 'deceive' }, outcomes: { success: [{ text: 'They lead you to the inner caves and their offering-hoard.', effects: [loot(2), m('honor', -1)] }], fail: [{ text: 'They see through you.', effects: [fight('dragon_cultist')] }] } },
      { text: 'Attack them', outcomes: [{ text: 'Steel against fervor.', effects: [fight('dragon_cultist', [LOOT, m('fame', 2)])] }] },
      { text: 'Avoid them', cost: [st(-6)], outcomes: [{ text: 'A long, hot detour.', effects: [] }] },
    ],
  },
  {
    id: 'dg_aw_melted_crown', title: 'The Melted Crown', kind: 'artifact', decks: ['dungeon:ashen_wyrm_lair'], rarity: 'uncommon',
    text: 'Half-sunk in slag: a royal crown, melted and reformed. The crest is the old seal of Aldermere, stolen two centuries ago.',
    choices: [
      { text: 'Take it to return to the Crown', outcomes: [{ text: 'If you make it home, Aldermere will remember this.', effects: [m('reputation', 6, 'heartlands'), m('prestige', 4), m('influence', 4)] }] },
      { text: 'Melt it down further for the gold', outcomes: [{ text: 'A lot of gold, and an absence in history.', effects: [gold(150), m('honor', -2)] }] },
    ],
  },
  {
    id: 'dg_aw_scale_shed', title: 'Shed Scales', kind: 'material', decks: ['dungeon:ashen_wyrm_lair'],
    text: 'A cavern full of scales the dragon has shed, each one harder than steel.',
    choices: [
      { text: 'Gather what you can carry', cost: [st(-8)], outcomes: [{ text: 'Smiths will pay well for these.', effects: [gold(80)] }] },
      { text: 'Work a scale into your gear', badge: 'Smith', show: { smithRank: { min: 3 } }, cost: [st(-10)], outcomes: [{ text: 'Rough work by forge-light. Your craft deepens.', effects: [{ op: 'smithXp', amount: 25, source: 'dungeon' }] }] },
    ],
  },
  // ================================================================ ashen_necropolis (T6, underworld)
  {
    id: 'dg_an_morrowen_envoy', title: 'Morrowen’s Envoy', kind: 'npc', decks: ['dungeon:ashen_necropolis'],
    text: 'A figure in grey with a lantern of pale fire. “The Lord of Death would see the Hollow King stay down. Swear to it, and walk under His protection.”',
    choices: [
      { text: 'Swear to Morrowen', outcomes: [{ text: 'A chill blessing settles on you. The dead here hesitate before they strike.', effects: [{ op: 'meter', id: 'piety', key: 'morrowen', amount: 6 }, san(8), { op: 'flag', id: 'morrowen_sworn' }] }] },
      { text: 'Refuse — you serve no god', outcomes: [{ text: '“Then walk alone.” The lantern goes out.', effects: [m('honor', 1)] }] },
      { text: 'Ask what the Hollow King offers', outcomes: [{ text: 'The envoy is silent a long time. “A crown. And your soul as its jewel.”', effects: [san(-4), cor(2)] }] },
    ],
  },
  {
    id: 'dg_an_ash_river', title: 'The River of Ash', kind: 'trap', decks: ['dungeon:ashen_necropolis'],
    text: 'An underground arm of the River of Ash crosses the necropolis. To touch it is to forget.',
    choices: [
      { text: 'Leap the narrows', check: { dc: 19, using: [{ attr: 'agility' }, { style: 'gale_step' }], label: 'leap' }, outcomes: { success: [{ text: 'You clear the river by a hand’s breadth.', effects: [] }], fail: [{ text: 'Your foot touches the ash. Some memory of home is gone forever.', effects: [san(-18), { op: 'attr', id: 'intellect', amount: -1 }] }] } },
      { text: 'Pay the ferryman’s coin', cost: [gold(-60)], outcomes: [{ text: 'A boat appears. The ferryman does not speak.', effects: [] }] },
      { text: 'Show your underworld writ', show: { itemTag: 'underworld_passage' }, outcomes: [{ text: 'The ash parts like a curtain.', effects: [] }] },
    ],
  },
  {
    id: 'dg_an_crown_whispers', title: 'The Crown Whispers', kind: 'curse', decks: ['dungeon:ashen_necropolis'], rarity: 'uncommon',
    text: 'The Hollow King speaks inside your skull: “Kneel, and the dead will kneel to you. A throne for a throne.”',
    choices: [
      { text: 'Resist', check: { dc: 20, using: [{ attr: 'willpower' }, { meter: 'piety', key: 'morrowen', per: 0.2 }, { school: 'warding' }], label: 'resist' }, outcomes: { success: [{ text: 'You shut him out. He laughs, delighted at the challenge.', effects: [san(2)] }], fail: [{ text: 'You resist, but it costs you.', effects: [san(-18)] }] } },
      { text: 'Listen', outcomes: [{ text: 'Dark power fills you. It is wonderful. It is not yours.', effects: [cor(10), { op: 'attr', id: 'willpower', amount: 1 }, m('morality', -4)] }] },
    ],
  },
  {
    id: 'dg_an_ghoul_market', title: 'The Ghoul Market', kind: 'merchant', decks: ['dungeon:ashen_necropolis'],
    text: 'Even here, trade continues. Ghouls haggle over bones and relics at a market lit by grave-candles.',
    choices: [
      { text: 'Buy grave salts', cost: [gold(-40)], outcomes: [{ text: 'They accept your coin, and do not ask your pulse.', effects: [{ op: 'item', id: 'grave_salts', qty: 2 }] }] },
      { text: 'Sell a gemstone for relics', show: { item: 'gemstone' }, cost: [{ op: 'item', id: 'gemstone', qty: -1 }], outcomes: [{ text: 'A fair trade, by ghoul standards.', effects: [loot(2)] }] },
      { text: 'Rob a stall', check: { dc: 18, using: [{ attr: 'agility' }, { style: 'moonless_edge' }], label: 'steal' }, outcomes: { success: [{ text: 'Relics in your pack, ghouls none the wiser.', effects: [loot(2), m('morality', -1)] }], fail: [{ text: 'The whole market turns on you.', effects: [fight('grave_ghoul'), hp(-10)] }] } },
    ],
  },
  {
    id: 'dg_an_old_heroes', title: 'Ossuary of Heroes', kind: 'mystery', decks: ['dungeon:ashen_necropolis'],
    text: 'A gallery of skulls with names carved above: heroes who came to stop the Hollow King before you. The newest skull has your face.',
    choices: [
      { text: 'Smash it', outcomes: [{ text: 'It shatters. You feel lighter, defiant.', effects: [san(5), m('fame', 2)] }] },
      { text: 'Read their names and honor them', cost: [st(-4)], outcomes: [{ text: 'Some names you know from old songs. You carry their courage with you.', effects: [m('honor', 3), san(4), { op: 'martialXp', amount: 10, source: 'dungeon' }] }] },
      { text: 'Turn back while you still can', outcomes: [{ text: 'You do not. But you consider it, long and hard.', effects: [san(-6)] }] },
    ],
  },
  // ================================================================ cinderpass_void_scar (T6, void tear; Void Rift runs only)
  {
    id: 'dg_vs_wrong_room', title: 'The Room That Is Wrong', kind: 'mystery', decks: ['dungeon:cinderpass_void_scar'],
    text: 'This room has five corners. You count them twice. Then six.',
    choices: [
      { text: 'Map it anyway', check: { dc: 18, using: [{ attr: 'intellect' }, { school: 'space' }], label: 'map' }, outcomes: { success: [{ text: 'You find the extra corner, and the treasure folded into it.', effects: [loot(3)] }], fail: [{ text: 'The room maps you instead.', effects: [san(-15)] }] } },
      { text: 'Close your eyes and walk straight', outcomes: [{ text: 'It works. You do not want to know why.', effects: [san(-4)] }] },
    ],
  },
  {
    id: 'dg_vs_rift_anchor', title: 'The Rift Anchor', kind: 'calamity', decks: ['dungeon:cinderpass_void_scar'],
    text: 'A spike of black crystal hums at the center of the room, pinning the tear open. Breaking it might slow the Rift — or flood the room with nothing.',
    choices: [
      { text: 'Shatter it', cost: [hp(-15)], outcomes: [{ text: 'The Rift shudders and shrinks.', effects: [{ op: 'doom', amount: -4 }, m('fame', 3)] }] },
      { text: 'Study it', badge: 'Void', show: { school: { id: 'void' } }, outcomes: [{ text: 'You learn how the Rift breathes. The knowledge is not clean.', effects: [{ op: 'schoolXp', school: 'void', amount: 25, source: 'dungeon' }, cor(4)] }] },
      { text: 'Leave it', outcomes: [{ text: 'Not your fight. Not yet.', effects: [] }] },
    ],
  },
  {
    id: 'dg_vs_other_you', title: 'The Other Delver', kind: 'npc', decks: ['dungeon:cinderpass_void_scar'],
    text: 'You meet yourself coming the other way, battered and wild-eyed. “Don’t go to the bottom,” the other you says. “I did.”',
    choices: [
      { text: 'Ask what is down there', outcomes: [{ text: '“A polite man. A very polite man.” Then they are gone.', effects: [san(-6), { op: 'flag', id: 'void_herald_warned' }] }] },
      { text: 'Trade supplies with yourself', outcomes: [{ text: 'You give them food; they give you something they found deeper down.', effects: [st(-6), loot(2)] }] },
    ],
  },
  {
    id: 'dg_vs_hunger_void', title: 'The Hungry Silence', kind: 'curse', decks: ['dungeon:cinderpass_void_scar'],
    text: 'Sound stops. Your heartbeat stops being audible. Something in the silence is very close.',
    choices: [
      { text: 'Hold still until it passes', check: { dc: 18, using: [{ attr: 'willpower' }], label: 'stillness' }, outcomes: { success: [{ text: 'It passes.', effects: [] }], fail: [{ text: 'It takes a bite out of your memories.', effects: [san(-16)] }] } },
      { text: 'Fight it', outcomes: [{ text: 'You strike at nothing, and something strikes back.', effects: [fight('void_spawn', [LOOT])] }] },
    ],
  },
]);
