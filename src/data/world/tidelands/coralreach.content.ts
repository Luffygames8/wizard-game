import { content } from '../../schemas';
import { meter, rep, consortium, gold, res, flag, time, loot, relNpc, encounter, hiddenDeed } from './helpers';

/** Coralreach (town, T1): tide-folk fishers, pearls, reef. 20 events on deck `coralreach`. */
export default content('event', [
  {
    id: 'td_cr_pearl_dive', title: 'The Pearl Beds', kind: 'loot', decks: ['coralreach'], cooldown: 4,
    text: 'At low tide the tide-folk divers row out to the pearl beds. One offers you a weighted rope and a grin. "Breathe in. Do not breathe out until you are rich."',
    choices: [
      { text: 'Dive', cost: [res('stamina', -10)], fatigue: 'td_dive', check: { dc: 15, using: [{ attr: 'might' }, { attr: 'willpower' }], label: 'swim' }, outcomes: {
        crit: [{ text: 'A black pearl the size of a thumbnail. The divers whistle.', effects: [{ op: 'item', id: 'pearl', qty: 2 }] }],
        success: [{ text: 'You surface gasping, a pearl in your fist.', effects: [{ op: 'item', id: 'pearl' }] }],
        partial: [{ text: 'Only oysters. Tasty, at least.', effects: [res('health', 3)] }],
        fail: [{ text: 'The rope tangles. They haul you up blue and retching.', effects: [res('health', -12)] }],
      } },
      { text: 'Dive with water-breath magic', badge: 'Water-breathing', show: { any: [{ spell: 'tag:water_breathing' }, { race: 'tidefolk' }] }, outcomes: [{ text: 'You stroll the reef floor like a garden path and pick the best of the beds.', effects: [{ op: 'item', id: 'pearl', qty: 2 }, rep(1)] }] },
      { text: 'Pay a diver to go for you (10 gold)', cost: [gold(-10)], outcomes: [
        { weight: 1, text: 'She comes back with a pearl and keeps the bigger one.', effects: [{ op: 'item', id: 'pearl' }] },
        { weight: 1, text: 'She comes back with an apology.', effects: [] },
      ] },
    ],
  },
  {
    id: 'td_cr_net_mending', title: 'Torn Nets', kind: 'social', decks: ['coralreach'], npc: { id: 'td_npc_netmender_pell' }, cooldown: 4,
    text: 'Pell the net-mender sits under a drying rack with a mountain of torn nets. "A storm, a shark, and a Consortium boat that cut through our lines without slowing."',
    choices: [
      { text: 'Spend a day mending with her', cost: [time(1)], fatigue: 'td_nets', outcomes: [{ text: 'Your fingers bleed and Pell tells you every scandal in town.', effects: [gold(4), relNpc(8), rep(2)] }] },
      { text: 'Buy new nets for the town (30 gold)', cost: [gold(-30)], outcomes: [{ text: 'Coralreach will remember the stranger who bought nets.', effects: [rep(7), relNpc(10), meter('morality', 3)] }] },
      { text: 'Promise to raise it with the Consortium', show: { guild: { id: 'merchants_consortium' } }, outcomes: [{ text: 'You file a complaint in green ink. The guild grumbles about rural sentimentality.', effects: [relNpc(6), { op: 'guildRep', amount: -3 }, rep(4)] }] },
      { text: 'Excuse yourself', outcomes: [{ text: 'Pell shrugs and keeps knotting.', effects: [] }] },
    ],
  },
  {
    id: 'td_cr_steel_for_pearls', title: 'Steel for Pearls', kind: 'merchant', decks: ['coralreach'],
    text: 'Tide-folk will not mine. They trade the sea\'s treasure for the land\'s iron. A matriarch with mother-of-pearl in her braids weighs your gear with her eyes.',
    choices: [
      { text: 'Trade your spare blade', show: { weaponGrade: 'common' }, outcomes: [{ text: 'She tests the edge on her thumbnail and pays in pearls.', effects: [{ op: 'item', id: 'pearl', qty: 2 }, rep(2), { op: 'gold', amount: -5 }] }] },
      { text: 'Trade iron stock', cost: [{ op: 'material', id: 'iron', qty: -2 }], hint: 'Needs 2 iron', outcomes: [{ text: 'Two pearls and a carved shell charm for your trouble.', effects: [{ op: 'item', id: 'pearl', qty: 2 }, rep(3)] }] },
      { text: 'Sell her a pearl back at a markup', cost: [{ op: 'item', id: 'pearl', qty: -1 }], check: { dc: 18, using: [{ attr: 'charisma' }], label: 'haggle' }, outcomes: {
        success: [{ text: 'She laughs at your nerve and pays.', effects: [gold(35)] }],
        fail: [{ text: 'She pays a fair price, and tells everyone you tried.', effects: [gold(18), rep(-2)] }],
      } },
    ],
  },
  {
    id: 'td_cr_wreck_on_reef', title: 'Wreck on the Teeth', kind: 'loot', decks: ['coralreach'], rarity: 'uncommon',
    text: 'A coaster has run onto the reef the locals call the Teeth. Her crew are ashore. Her cargo is not. Half the town is already rowing out.',
    choices: [
      { text: 'Race them to the hold', check: { dc: 14, using: [{ attr: 'agility' }, { attr: 'might' }], label: 'salvage' }, outcomes: {
        success: [{ text: 'You come out of the hold with a strongbox.', effects: [loot('loot_t1'), gold(10), ...hiddenDeed(-2, 0.3, { reputation: -2 })] }],
        fail: [{ text: 'The hull shifts and a beam pins your leg.', effects: [res('health', -14), { op: 'injury', id: 'deep_scar' }] }],
      } },
      { text: 'Help the stranded crew instead', cost: [time(1)], outcomes: [{ text: 'The captain is a decent man. He gives you what he can.', effects: [gold(10), meter('morality', 3), meter('honor', 2), rep(2)] }] },
      { text: 'Lift the cargo with earth or air', badge: 'Magic', show: { any: [{ school: { id: 'earth', rank: 2 } }, { school: { id: 'air', rank: 2 } }] }, cost: [res('mana', -15)], outcomes: [{ text: 'You float the crates ashore and sell them back to the captain at salvage rates.', effects: [gold(35), consortium(2)] }] },
    ],
  },
  {
    id: 'td_cr_smugglers_beach', title: 'Lights on Gull Beach', kind: 'crime', decks: ['coralreach'], cond: { time: ['dusk', 'night'] },
    text: 'Three flashes from the headland, two from a boat in the bay. Below the dunes, men are waiting with handcarts.',
    choices: [
      { text: 'Lend a hand for a share', cost: [res('stamina', -8)], outcomes: [{ text: 'Brandy and Underworld-black lace. Paid in coin with no questions.', effects: [gold(25), meter('infamy', 2), meter('morality', -3)] }] },
      { text: 'Signal the boat away with a false light', check: { dc: 16, using: [{ attr: 'intellect' }, { itemTag: 'light', bonus: 3 }], label: 'trick' }, outcomes: {
        success: [{ text: 'The boat turns tail. The smugglers never learn why.', effects: [rep(3), meter('honor', 1)] }],
        fail: [{ text: 'They spot your lantern and come looking.', effects: [{ op: 'combat', enemy: 'bandit', onWin: [rep(3), loot('loot_bandit')], onLose: [{ op: 'gold', amount: -15 }] }] }],
      } },
      { text: 'Go back to bed', outcomes: [{ text: 'You hear carts creak past your window until dawn.', effects: [] }] },
    ],
  },
  {
    id: 'td_cr_lighthouse_shrine', title: 'The Lighthouse Shrine', kind: 'blessing', decks: ['coralreach'], npc: { id: 'td_npc_keeper_odile' },
    text: 'At the top of Coralreach light, keeper Odile tends a small shrine to Solenne beside the great lamp. "She keeps the light. I just trim the wick."',
    choices: [
      { text: 'Leave an offering (5 gold)', cost: [gold(-5)], outcomes: [{ text: 'The lamp flares as you bow. Odile pretends not to notice.', effects: [{ op: 'meter', id: 'piety', key: 'solenne', amount: 5 }, res('sanity', 4)] }] },
      { text: 'Help Odile haul oil up the stairs', cost: [res('stamina', -10)], outcomes: [{ text: 'Two hundred steps, twelve times. She shares her bread and her stories.', effects: [relNpc(10), { op: 'meter', id: 'piety', key: 'solenne', amount: 2 }] }] },
      { text: 'Kindle the lamp with sunlight', badge: 'Light', show: { school: { id: 'light', rank: 1 } }, cost: [res('mana', -10)], outcomes: [{ text: 'The beam reaches farther than it has in years. A ship far out alters course to safety.', effects: [{ op: 'meter', id: 'piety', key: 'solenne', amount: 6 }, meter('morality', 3), relNpc(8), { op: 'schoolXp', school: 'light', amount: 10, source: 'practice' }] }] },
    ],
  },
  {
    id: 'td_cr_drake_basking', title: 'Drake on the Reef', kind: 'beast', decks: ['coralreach'], rarity: 'uncommon',
    text: 'A coral drake is basking on a reef-top at low tide, scales the pink and orange of living coral. Fishers keep well back. It yawns, showing a lot of teeth.',
    choices: [
      { text: 'Wade out and approach it', outcomes: [{ text: 'It watches you come. It does not leave. That is a beginning.', effects: [encounter('coral_drake'), res('stamina', -5)] }] },
      { text: 'Offer it beast feed', cost: [{ op: 'potion', id: 'beast_feed', qty: -1 }], hint: 'Needs beast feed', outcomes: [{ text: 'It eats from the shell you hold out, then nudges your hand for more.', effects: [encounter('coral_drake'), { op: 'beastBond', amount: 3 }, meter('fame', 1)] }] },
      { text: 'Chase it off for the fishers', check: { dc: 16, using: [{ attr: 'might' }, { martial: true }], label: 'intimidate' }, outcomes: {
        success: [{ text: 'It slips into the deep. The fishers cheer.', effects: [rep(3)] }],
        fail: [{ text: 'It disagrees with your plan.', effects: [res('health', -12)] }],
      } },
      { text: 'Leave it be', outcomes: [{ text: 'It sleeps. You sketch it. Neither of you is harmed.', effects: [res('sanity', 3)] }] },
    ],
  },
  {
    id: 'td_cr_storm_surge', title: 'The Surge', kind: 'calamity', decks: ['coralreach'], cond: { season: ['autumn', 'winter', 'spring'] },
    text: 'A storm tide comes in over the sea wall. Water runs knee-deep down the high street, carrying chairs, crab pots and somebody\'s goat.',
    choices: [
      { text: 'Carry the old and sick to the lighthouse', cost: [res('stamina', -14)], outcomes: [{ text: 'Back and forth through freezing water all night.', effects: [rep(6), meter('morality', 5), meter('fame', 1)] }] },
      {
        text: 'Raise the sea wall', badge: 'Earth', show: { school: { id: 'earth', rank: 2 } }, cost: [res('mana', -25)], check: { dc: 18, using: [{ school: 'earth', minRank: 2 }], label: 'spell' },
        outcomes: {
          success: [{ text: 'Stone groans upward and the sea falls back. Coralreach will carve your name on that wall.', effects: [rep(10), meter('fame', 4), { op: 'schoolXp', school: 'earth', amount: 20, source: 'practice' }] }],
          fail: [{ text: 'The wall rises crooked and cracks. It helps a little.', effects: [rep(2), res('health', -6)] }],
        },
      },
      { text: 'Save your own gear', outcomes: [{ text: 'Your pack stays dry. The town notices who helped and who didn\'t.', effects: [rep(-3)] }] },
    ],
  },
  {
    id: 'td_cr_tavern_tales', title: 'The Drowned Bell', kind: 'rumor', decks: ['coralreach', 'rumor'], cooldown: 6,
    text: 'In the Salted Hook, an old fisher tells how the tide-folk\'s bronze bell sank with its tower forty years ago. "Since then, the serpent in the Mire grows bolder every year."',
    choices: [
      { text: 'Buy the room a round (6 gold)', cost: [gold(-6)], outcomes: [{ text: 'Tongues loosen. Elder Maru, they say, would give anything to hear the bell again.', effects: [rep(2), flag('td_bell_rumor')] }] },
      { text: 'Ask about the serpent', outcomes: [{ text: '"Big as a mast. Eats skiffs. Leaves the smugglers alone, funny enough."', effects: [flag('td_serpent_rumor')] }] },
      { text: 'Tell a tale of your own', check: { dc: 14, using: [{ attr: 'charisma' }, { meter: 'fame', per: 0.05 }], label: 'perform' }, outcomes: {
        success: [{ text: 'Your story wins free drinks all night.', effects: [meter('fame', 1), res('sanity', 4)] }],
        fail: [{ text: 'Somebody tells it better. Somebody always does.', effects: [] }],
      } },
    ],
  },
  {
    id: 'td_cr_fox_on_racks', title: 'The Fish Thief', kind: 'beast', decks: ['coralreach'],
    text: 'Something has been stealing from the drying racks every night: a small fox whose fur glimmers like wet sand under moonlight. The fishers want it dead.',
    choices: [
      { text: 'Sit up and watch for it', cost: [time(1)], outcomes: [{ text: 'It comes at moonrise. It sees you. It does not run.', effects: [encounter('glimmer_fox')] }] },
      { text: 'Set a snare for the fishers', outcomes: [{ text: 'A pelt, a reward, and a strange, cold feeling.', effects: [gold(8), rep(2), meter('morality', -3)] }] },
      { text: 'Pay the fishers for their losses (8 gold)', cost: [gold(-8)], outcomes: [{ text: '"Feed the fox, then," they grumble. You do.', effects: [encounter('glimmer_fox'), meter('morality', 2)] }] },
    ],
  },
  {
    id: 'td_cr_customs_men', title: 'The Consortium\'s Tithe', kind: 'intrigue', decks: ['coralreach'], npc: { id: 'td_npc_elder_maru' },
    text: 'Consortium customs men have set up a table on the slip. Every catch is weighed and taxed a fifth, "for harbour upkeep". Coralreach has no harbour. Elder Maru watches, silent.',
    choices: [
      {
        text: 'Challenge the tithe in public', check: { dc: 16, using: [{ attr: 'charisma' }, { meter: 'influence', per: 0.3 }, { meter: 'prestige', per: 0.05 }], label: 'argue' },
        outcomes: {
          success: [{ text: 'You quote the coastal charter back at them. They pack up their scales.', effects: [rep(8), relNpc(10), consortium(-6)] }],
          fail: [{ text: 'They take your name for their ledger.', effects: [consortium(-3), relNpc(3)] }],
        },
      },
      { text: 'Pay this week\'s tithe for the poorest boats (20 gold)', cost: [gold(-20)], outcomes: [{ text: 'It is not justice, but it is supper.', effects: [rep(5), relNpc(6), meter('morality', 3)] }] },
      { text: 'Help the customs men for a fee', outcomes: [{ text: 'Weighing other people\'s fish for coin. Coralreach will not forget.', effects: [gold(15), consortium(4), rep(-6), relNpc(-10)] }] },
    ],
  },
  {
    id: 'td_cr_kelp_egg', title: 'An Egg in the Kelp', kind: 'egg', decks: ['coralreach'], rarity: 'rare',
    text: 'Storm-wrack lines the beach. In a tangle of kelp you find an egg, warm despite the cold sand, its shell patterned like a tidepool.',
    choices: [
      { text: 'Keep it', outcomes: [{ text: 'You wrap it in your cloak. Something inside shifts.', effects: [{ op: 'egg', id: '*' }] }] },
      { text: 'Sell it to a collector in town', outcomes: [{ text: 'A Consortium agent pays without haggling, which means you should have asked more.', effects: [gold(30)] }] },
      { text: 'Return it to the sea', outcomes: [{ text: 'You set it in a deep pool. The tide-folk who saw you nod with approval.', effects: [rep(3), { op: 'meter', id: 'piety', key: 'verdana', amount: 4 }] }] },
    ],
  },
  {
    id: 'td_cr_body_ashore', title: 'A Seal on a Dead Man', kind: 'mystery', decks: ['coralreach'], rarity: 'uncommon',
    text: 'A body washes up in the shallows. Bound wrists, no boots, and a Consortium courier\'s seal still tied at his throat.',
    choices: [
      { text: 'Search the body', outcomes: [{ text: 'A waterlogged letter: "Black Tide ships on the dark of the moon. Marr house pays the watch."', effects: [flag('td_black_tide_known'), gold(5), res('sanity', -3)] }] },
      { text: 'Fetch the town reeve and report it', cost: [time(1)], outcomes: [{ text: 'The reeve writes it down and looks scared.', effects: [rep(2), meter('honor', 1)] }] },
      { text: 'Ask the dead man who killed him', badge: 'Speak Dead', show: { spell: 'tag:speak_dead' }, outcomes: [{ text: '"A captain with a gold tooth. In the Mire. For the cargo." The lips stop moving.', effects: [flag('td_black_tide_known'), flag('td_mire_cache')] }] },
      { text: 'Bury him on the dune', cost: [res('stamina', -6)], outcomes: [{ text: 'Nobody else would have.', effects: [meter('morality', 3), { op: 'meter', id: 'piety', key: 'morrowen', amount: 3 }] }] },
    ],
  },
  {
    id: 'td_cr_millbrook_caravan', title: 'The Dried-Fish Caravan', kind: 'merchant', decks: ['coralreach'],
    text: 'A Millbrook caravan master is buying salt-fish by the barrel for the inland markets. He needs a partner to front the cost and share the profit.',
    choices: [
      { text: 'Invest 30 gold', cost: [gold(-30)], outcomes: [
        { weight: 3, text: 'He returns next season with your share and then some.', effects: [gold(50)] },
        { weight: 1, text: 'Bandits take the caravan on the Millbrook road. You never see him again.', effects: [] },
      ] },
      { text: 'Guard the caravan to the edge of town', cost: [time(1)], outcomes: [{ text: 'An uneventful walk and a fair wage.', effects: [gold(10)] }] },
      { text: 'Pass', outcomes: [{ text: 'He finds another fool. Or another genius.', effects: [] }] },
    ],
  },
  {
    id: 'td_cr_red_tide_fever', title: 'Red Water', kind: 'curse', decks: ['coralreach'], cond: { season: ['summer', 'autumn'] },
    text: 'The bay has turned the colour of rust. Dead fish float belly-up. Anyone who eats the shellfish gets the shakes.',
    choices: [
      { text: 'Eat what\'s served anyway', outcomes: [
        { weight: 1, text: 'Lucky. It was fine.', effects: [res('health', 4)] },
        { weight: 2, text: 'Not lucky.', effects: [res('toxicity', 12), res('health', -6)] },
      ] },
      { text: 'Help ration the clean stores', cost: [time(1)], outcomes: [{ text: 'Nobody starves this week.', effects: [rep(4), meter('morality', 2)] }] },
      { text: 'Purify the water', badge: 'Purify', show: { spell: 'tag:purify' }, cost: [res('mana', -20)], outcomes: [{ text: 'You cleanse a cove the size of a barn. The fishers move their boats to it.', effects: [rep(7), meter('fame', 2)] }] },
    ],
  },
  // ------------------------------------------------------------ class events
  {
    id: 'td_cr_wizard_fish', title: 'Call the Shoals', kind: 'class', decks: ['coralreach'], cond: { class: 'wizard' },
    text: 'The shoals have not come in for three weeks. The fishers ask, with hats in hand, if a wizard can call them.',
    choices: [
      {
        text: 'Call the shoals', check: { dc: 16, using: [{ school: 'water' }, { school: 'nature' }, { school: 'summoning' }, { school: '*' }], label: 'spell' }, cost: [res('mana', -15)],
        outcomes: {
          success: [{ text: 'At dawn the bay boils silver. The whole town eats tonight.', effects: [rep(8), gold(15), { op: 'schoolXp', school: '*', amount: 15, source: 'practice' }] }],
          fail: [{ text: 'You summon a single, very confused octopus.', effects: [rep(-1), res('sanity', -3)] }],
        },
      },
      { text: 'Fake it with an illusion', badge: 'Illusion', show: { school: { id: 'illusion', rank: 1 } }, outcomes: [{ text: 'A shimmering shoal, a good fee, and no fish. The truth will out.', effects: [gold(20), meter('morality', -4), { op: 'if', cond: { chance: 0.5 }, then: [rep(-8), meter('infamy', 3)] }] }] },
      { text: 'Read the currents instead', check: { dc: 14, using: [{ attr: 'intellect' }, { school: 'divination' }], label: 'study' }, outcomes: {
        success: [{ text: 'The shoals moved south past the Teeth. You show them where.', effects: [rep(5)] }],
        fail: [{ text: 'You stare at water for a day.', effects: [time(1)] }],
      } },
    ],
  },
  {
    id: 'td_cr_alchemist_bloom', title: 'The Poison Bloom', kind: 'class', decks: ['coralreach'], cond: { class: 'alchemist' },
    text: 'A child-sized jellyfish bloom has stung half the divers. Welts, fever, and a sickly sweetness on the breath. The village healer is out of ideas.',
    choices: [
      {
        text: 'Brew a counter-venom on the spot', cost: [{ op: 'ingredient', id: 'silverleaf', qty: -1 }], hint: 'Needs silverleaf', check: { dc: 15, using: [{ alchemy: true }], label: 'alchemy' },
        outcomes: {
          success: [{ text: 'The fevers break by morning. They call you the Sea-Healer.', effects: [rep(8), meter('fame', 2), { op: 'alchemyXp', amount: 20, source: 'experiment' }] }],
          fail: [{ text: 'Your brew makes them vomit. Then it works, a little.', effects: [rep(2), { op: 'alchemyXp', amount: 8, source: 'experiment' }] }],
        },
      },
      { text: 'Harvest the jellyfish for venom', cost: [res('toxicity', 8)], outcomes: [{ text: 'A jar of stinging tendrils, wrapped in oilskin. Valuable to the right brewer.', effects: [{ op: 'ingredient', id: '*', qty: 2 }, { op: 'alchemyXp', amount: 10, source: 'discovery' }] }] },
      { text: 'Give away your healing draughts', cost: [{ op: 'potion', id: 'healing_draught', qty: -1 }], outcomes: [{ text: 'The worst cases live.', effects: [rep(5), meter('morality', 3)] }] },
    ],
  },
  {
    id: 'td_cr_swordsman_old_harrow', title: 'The Old Pirate\'s Lesson', kind: 'class', decks: ['coralreach'], cond: { class: 'swordsman' }, npc: { id: 'td_npc_old_harrow' },
    text: 'Old Harrow, one-legged and seventy, says he once fought on the deck of a burning galleon. He offers to show you how. "Ships pitch. Stand on a pitching thing and learn something."',
    choices: [
      { text: 'Spar on the rocking jetty', cost: [res('stamina', -12)], fatigue: 'td_harrow', check: { dc: 14, using: [{ martial: true }, { attr: 'agility' }], label: 'spar' }, outcomes: {
        success: [{ text: 'You learn to fight with the deck, not against it.', effects: [{ op: 'martialXp', amount: 25, source: 'master' }, relNpc(8)] }],
        fail: [{ text: 'You go into the bay twice. Harrow laughs until he coughs.', effects: [{ op: 'martialXp', amount: 10, source: 'master' }, relNpc(5), res('health', -4)] }],
      } },
      { text: 'Ask about his old ship instead', outcomes: [{ text: 'He talks of a captain with a gold tooth who sold out his crew. "Black Tide, they call themselves now."', effects: [flag('td_black_tide_known'), relNpc(4)] }] },
      { text: 'Pay him for a real lesson (15 gold)', cost: [gold(-15)], outcomes: [{ text: 'Harrow teaches you the boarding cut: dirty, fast, effective.', effects: [{ op: 'martialXp', amount: 35, source: 'master' }, relNpc(6), meter('honor', -1)] }] },
    ],
  },
  {
    id: 'td_cr_blacksmith_harpoons', title: 'Harpoon Heads', kind: 'class', decks: ['coralreach'], cond: { class: 'blacksmith' },
    text: 'Coralreach has no forge, only a cold anvil left by a smith who died. The tide-folk lay out bronze, pearls and dried fish: "Steel harpoons. As many as you can."',
    choices: [
      {
        text: 'Fire the old anvil and forge', cost: [time(1), res('stamina', -10)], check: { dc: 14, using: [{ smithing: true }], label: 'forge' },
        outcomes: {
          success: [{ text: 'A dozen barbed heads, keen and true. They pay in pearls and in respect.', effects: [{ op: 'item', id: 'pearl', qty: 2 }, rep(6), { op: 'smithXp', amount: 20, source: 'commission' }] }],
          fail: [{ text: 'Without a proper fire, the steel won\'t hold temper. Half are usable.', effects: [{ op: 'item', id: 'pearl' }, { op: 'smithXp', amount: 8, source: 'commission' }] }],
        },
      },
      { text: 'Teach a young fisher the basics', cost: [time(1)], outcomes: [{ text: 'You leave behind someone who can mend a hook. That matters here.', effects: [rep(5), { op: 'smithXp', amount: 10, source: 'mentor' }, { op: 'meetNpc', role: 'smith' }] }] },
      { text: 'Haggle for gold, not fish', outcomes: [{ text: 'They pay in coin, but less warmly.', effects: [gold(20), { op: 'smithXp', amount: 12, source: 'commission' }, time(1)] }] },
    ],
  },
  {
    id: 'td_cr_tamer_otter', title: 'Tangled in the Net', kind: 'class', decks: ['coralreach'], cond: { class: 'beast_tamer' },
    text: 'A river otter, far from any river, is caught in a ghost net on the slipway, crying like a child. The fishers say otters steal fish.',
    choices: [
      { text: 'Cut it free and tend its wounds', cost: [time(1)], outcomes: [{ text: 'It bites you twice, then falls asleep on your boot.', effects: [encounter('river_otter'), res('health', -3), res('bond', 10)] }] },
      { text: 'Calm it with your companion', show: { beast: { element: 'water' } }, outcomes: [{ text: 'Your water-beast chirrs at it. The otter goes still and lets you work.', effects: [encounter('river_otter'), { op: 'beastBond', amount: 6 }] }] },
      { text: 'Sell it to Reza\'s menagerie', outcomes: [{ text: 'Twelve silver. It looks back at you from the cage.', effects: [gold(12), meter('morality', -4)] }] },
    ],
  },
]);
