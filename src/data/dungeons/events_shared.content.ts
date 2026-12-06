import { content, type Effect } from '../schemas';

/**
 * Dungeon event rooms shared by every dungeon (drawn while delving from `dungeon:<id>` decks),
 * plus tag decks (`dungeon:tag:undead`, `dungeon:tag:bandits`, `dungeon:tag:deep`, `dungeon:tag:water`, `dungeon:tag:ruin`).
 * Loot gained here is CARRIED until you extract.
 */
export const DUNGEON_IDS = ['greywood_hollow', 'coralreach_grotto', 'wolfpine_barrow', 'deepwood_ruins', 'mire_sunken_temple',
  'hammerdeep_sealed_halls', 'ashen_wyrm_lair', 'ashen_necropolis', 'cinderpass_void_scar'];
const ALL = DUNGEON_IDS.map(d => `dungeon:${d}`);
const LOOT: Effect = { op: 'loot', table: '$dungeon' };
const loot = (rolls: number): Effect => ({ op: 'loot', table: '$dungeon', rolls });
const hp = (amount: number): Effect => ({ op: 'res', id: 'health', amount });
const st = (amount: number): Effect => ({ op: 'res', id: 'stamina', amount });
const san = (amount: number): Effect => ({ op: 'res', id: 'sanity', amount });
const cor = (amount: number): Effect => ({ op: 'res', id: 'corruption', amount });
const mana = (amount: number): Effect => ({ op: 'res', id: 'mana', amount });
const gold = (amount: number): Effect => ({ op: 'gold', amount });
const m = (id: string, amount: number, key?: string): Effect => (key ? { op: 'meter', id, amount, key } : { op: 'meter', id, amount });

export default content('event', [
  {
    id: 'dg_rival_party', title: 'Another Party', kind: 'npc', decks: ALL,
    text: 'Torchlight ahead: four delvers from a rival company, loaded with loot and bleeding from a dozen cuts. They freeze when they see you.',
    choices: [
      { text: 'Share a fire and trade news', cost: [st(-2)], outcomes: [{ weight: 3, text: 'They warn you about a trap ahead and mark a cache on your map.', effects: [LOOT, san(4)] }, { weight: 1, text: 'Pleasant company. In the morning, your purse is lighter.', effects: [gold(-12)] }] },
      { text: 'Demand a toll for “your” dungeon', check: { dc: 16, using: [{ attr: 'charisma' }, { meter: 'infamy', per: 0.15 }, { martial: true }], label: 'intimidate' }, outcomes: { success: [{ text: 'They pay rather than fight a fresh opponent.', effects: [loot(2), m('infamy', 3), m('morality', -2)] }], fail: [{ text: 'They are tired, not weak. Steel answers you.', effects: [hp(-14), m('infamy', 1)] }] } },
      { text: 'Offer to escort the wounded out', badge: 'Honor', cost: [st(-8)], outcomes: [{ text: 'You lose time but gain friends. They press a share of their haul on you at the entrance.', effects: [gold(20), m('honor', 3), m('fame', 2), { op: 'meetNpc', role: 'adventurer' }] }] },
      { text: 'Nod and pass', outcomes: [{ text: 'Delvers’ courtesy: no questions.', effects: [] }] },
    ],
  },
  {
    id: 'dg_cave_in', title: 'Cave-In', kind: 'trap', decks: ALL,
    text: 'A rumble, a crack, and the tunnel behind you vanishes in dust. The way forward is still open. The way out is not.',
    choices: [
      { text: 'Dig back toward the entrance', cost: [st(-12)], outcomes: [{ text: 'Hours of hauling stone. Your hands bleed, but there is air from the surface again.', effects: [hp(-4)] }] },
      { text: 'Press on and trust there’s another way', outcomes: [{ weight: 2, text: 'There is, eventually. The fear never quite leaves you.', effects: [san(-8)] }, { weight: 1, text: 'A side passage — and an old stash someone else hid when they were trapped here.', effects: [LOOT, san(-4)] }] },
      { text: 'Shift the rubble with earth magic', badge: 'Earth', show: { any: [{ school: { id: 'earth' } }, { school: { id: 'gravity' } }] }, cost: [mana(-8)], outcomes: [{ text: 'The stones flow aside like water.', effects: [{ op: 'schoolXp', school: '*', amount: 6, source: 'dungeon' }] }] },
      { text: 'Have your beast dig', badge: 'Beast', show: { beast: { ability: 'dig' } }, outcomes: [{ text: 'Claws and dirt. You are clear within the hour.', effects: [{ op: 'beastBond', amount: 1, beast: '*' }] }] },
    ],
  },
  {
    id: 'dg_whispering_idol', title: 'The Whispering Idol', kind: 'curse', decks: ALL,
    text: 'A small idol of green stone sits in a niche, warm to the touch. It whispers your name, and the names of people who wronged you.',
    choices: [
      { text: 'Pocket it', outcomes: [{ weight: 2, text: 'It is worth a fortune. It also never stops whispering.', effects: [{ op: 'item', id: 'gemstone', qty: 2 }, san(-10), cor(4)] }, { weight: 1, text: 'You pocket it, and when you look again it is a lump of plain stone. The whispering remains.', effects: [san(-12)] }] },
      { text: 'Listen to what it says', check: { dc: 16, using: [{ attr: 'willpower' }, { school: 'mind' }, { school: 'divination' }], label: 'listen' }, outcomes: { success: [{ text: 'Among the venom, a useful secret: where the builders hid their coin.', effects: [loot(2), san(-3)] }], fail: [{ text: 'You listen too long. Its grudges become yours.', effects: [san(-12), cor(3)] }] } },
      { text: 'Smash it', cost: [st(-4)], outcomes: [{ text: 'It screams as it breaks, and then the dungeon is very quiet.', effects: [san(2), m('morality', 1)] }] },
    ],
  },
  {
    id: 'dg_spoiled_supplies', title: 'Something Got into the Packs', kind: 'trap', decks: ALL,
    text: 'You wake from a short rest to the sound of chewing. Rats — big ones — are in your packs.',
    choices: [
      { text: 'Fight them off', cost: [st(-6)], outcomes: [{ weight: 3, text: 'You drive them off with a few bites to show for it.', effects: [hp(-5)] }, { weight: 1, text: 'They scatter, leaving behind the shiny things they had hoarded.', effects: [hp(-3), LOOT] }] },
      { text: 'Let them have the food; save your strength', outcomes: [{ text: 'They take the bread and leave you hungry and resentful.', effects: [st(-10), san(-3)] }] },
      { text: 'Let your beast hunt them', badge: 'Beast', show: { beastCount: { min: 1 } }, outcomes: [{ text: 'Your beast enjoys the best meal of its week.', effects: [{ op: 'beastBond', amount: 1, beast: '*' }] }] },
    ],
  },
  {
    id: 'dg_lost_map', title: 'Scratched on the Wall', kind: 'mystery', decks: ALL,
    text: 'Someone carved a map into the wall with a knife: corridors, a cross marked “HERE”, and under it, “DON’T”.',
    choices: [
      { text: 'Follow the map to the cross', check: { dc: 15, using: [{ attr: 'intellect' }, { attr: 'luck' }, { itemTag: 'map', bonus: 3 }], label: 'navigate' }, outcomes: { crit: [{ text: 'You find the cache and the reason for the warning — and avoid it.', effects: [loot(3)] }], success: [{ text: 'A cache! The warning was about the gas around it; you hold your breath.', effects: [loot(2), hp(-4)] }], fail: [{ text: 'You find what “DON’T” meant. It nearly kills you.', effects: [hp(-16), san(-6)] }] } },
      { text: 'Copy the map for later', outcomes: [{ text: 'A careful copy. Someone at the guild might pay for it.', effects: [{ op: 'item', id: 'map_fragment' }] }] },
      { text: 'Respect the warning', outcomes: [{ text: 'Whoever wrote it probably knew.', effects: [san(2)] }] },
    ],
  },
  {
    id: 'dg_echo_of_the_fallen', title: 'Echo of a Delver', kind: 'mystery', decks: ALL,
    text: 'A pale figure walks the corridor ahead, reliving its last steps. It turns into a side tunnel, again and again, and dies again and again.',
    choices: [
      { text: 'Follow its path', check: { dc: 14, using: [{ attr: 'willpower' }, { school: 'spirit' }, { school: 'necromancy' }], label: 'nerve' }, outcomes: { success: [{ text: 'It leads you to where it fell, and the pack it never got to carry out.', effects: [loot(2)] }], fail: [{ text: 'You feel its death as your own for a terrible second.', effects: [san(-10), hp(-4)] }] } },
      { text: 'Lay it to rest', badge: 'Spirit', show: { any: [{ spell: 'tag:speak_dead' }, { school: { id: 'spirit' } }, { school: { id: 'light' } }] }, outcomes: [{ text: 'It sighs and fades. Its gratitude lingers like warmth.', effects: [san(8), m('morality', 2), { op: 'meter', id: 'piety', key: 'morrowen', amount: 2 }] }] },
      { text: 'Avoid it', outcomes: [{ text: 'You take the long way round.', effects: [st(-4)] }] },
    ],
  },
  {
    id: 'dg_glowing_fungus', title: 'Lantern Fungus', kind: 'ingredient', decks: ALL,
    text: 'A cavern carpeted in pale blue mushrooms that glow softly. Some are prized by alchemists. Some kill.',
    choices: [
      { text: 'Harvest carefully', check: { dc: 14, using: [{ alchemy: true }, { attr: 'intellect' }, { school: 'nature' }], label: 'forage' }, outcomes: { success: [{ text: 'A good haul, carefully wrapped.', effects: [{ op: 'ingredient', id: 'bloodmoss', qty: 2 }, { op: 'ingredient', id: 'silverleaf', qty: 2 }, { op: 'alchemyXp', amount: 6, source: 'dungeon' }] }], fail: [{ text: 'A puff of spores. You see colors that do not exist for an hour.', effects: [san(-8), { op: 'res', id: 'toxicity', amount: 6 }] }] } },
      { text: 'Eat a few for the glow', outcomes: [{ weight: 1, text: 'Your eyes see further in the dark for a while. Your stomach disagrees.', effects: [st(-4), san(3)] }, { weight: 1, text: 'Wrong mushroom.', effects: [hp(-10), { op: 'res', id: 'toxicity', amount: 10 }] }] },
      { text: 'Move on', outcomes: [{ text: 'You leave the glowing field behind.', effects: [] }] },
    ],
  },
  {
    id: 'dg_bound_spirit_offer', title: 'A Voice in the Wall', kind: 'mystery', decks: ALL, rarity: 'uncommon',
    text: '“Free me,” says the wall, “and I will tell you where the real treasure lies.” Iron spikes pin a faint shape to the stone.',
    choices: [
      { text: 'Pull the spikes', cost: [st(-6)], outcomes: [{ weight: 2, text: 'It keeps its word, and flies off laughing.', effects: [loot(3)] }, { weight: 1, text: 'It does not keep its word. It flies straight through you.', effects: [san(-14), cor(4)] }] },
      { text: 'Bargain: the location first', check: { dc: 17, using: [{ attr: 'charisma' }, { school: 'enchantment' }, { school: 'spirit' }], label: 'bargain' }, outcomes: { success: [{ text: 'It tells you. You leave the spikes where they are.', effects: [loot(2), m('morality', -1)] }], fail: [{ text: 'It laughs and goes quiet forever.', effects: [san(-3)] }] } },
      { text: 'Bind it to your service', badge: 'Necromancy', show: { school: { id: 'necromancy' } }, outcomes: [{ text: 'It wails, then obeys. Power has a cost.', effects: [{ op: 'schoolXp', school: 'necromancy', amount: 18, source: 'dungeon' }, cor(5), m('morality', -3)] }] },
      { text: 'Leave it pinned', outcomes: [{ text: 'It curses you in a language older than the stones.', effects: [san(-2)] }] },
    ],
  },
  {
    id: 'dg_companion_wounded', title: 'A Bad Fall', kind: 'trap', decks: ALL,
    text: 'A rotten step gives way under you. You land hard on a ledge, and something in your ankle makes a sound it should not.',
    choices: [
      { text: 'Bind it and keep going', cost: [st(-8)], outcomes: [{ text: 'It holds, painfully.', effects: [hp(-6)] }] },
      { text: 'Heal it with magic', badge: 'Healing', show: { school: { id: 'healing' } }, cost: [mana(-6)], outcomes: [{ text: 'Bone knits; you walk on as if nothing happened.', effects: [{ op: 'schoolXp', school: 'healing', amount: 5, source: 'dungeon' }] }] },
      { text: 'Rest here a while', outcomes: [{ text: 'The swelling goes down. The dark presses in while you wait.', effects: [san(-6), hp(4)] }] },
    ],
  },
  {
    id: 'dg_old_armory', title: 'The Old Armory', kind: 'loot', decks: ALL,
    text: 'Racks of rusted weapons, most useless. A few still have an edge, and the smithy behind them has tools.',
    choices: [
      { text: 'Pick through the racks', outcomes: [{ weight: 3, text: 'Mostly scrap — but good scrap.', effects: [{ op: 'material', id: 'iron', qty: 2 }] }, { weight: 1, text: 'A blade that has outlived its owners.', effects: [{ op: 'weapon', id: 'iron_sword' }] }] },
      { text: 'Reforge what you can', badge: 'Smith', show: { smithRank: { min: 1 } }, cost: [st(-8)], outcomes: [{ text: 'You salvage and sharpen and leave with your craft improved.', effects: [{ op: 'smithXp', amount: 12, source: 'dungeon' }, { op: 'material', id: 'iron', qty: 3 }] }] },
      { text: 'Drill in the old practice yard', badge: 'Martial', show: { martialLevel: { min: 1 } }, cost: [st(-8)], outcomes: [{ text: 'Old dummies, old forms. You learn something from both.', effects: [{ op: 'martialXp', amount: 10, source: 'dungeon' }] }] },
    ],
  },
  {
    id: 'dg_library_alcove', title: 'A Drowned Library', kind: 'artifact', decks: ALL,
    text: 'Shelves of swollen, mouldering books. Most are ruined. A few, sealed in wax, might not be.',
    choices: [
      { text: 'Search for sealed volumes', cost: [st(-4)], outcomes: [{ weight: 2, text: 'A tome, intact. Its margins are dense with notes.', effects: [{ op: 'item', id: 'old_tome' }] }, { weight: 1, text: 'A book bound in something that is not leather. You take it anyway.', effects: [{ op: 'item', id: 'forbidden_codex' }, cor(2)] }] },
      { text: 'Read here and now', badge: 'Magic', show: { anySchool: {} }, check: { dc: 15, using: [{ school: '*' }, { attr: 'intellect' }], label: 'study' }, outcomes: { success: [{ text: 'Hours vanish. Your magic is the better for it.', effects: [{ op: 'schoolXp', school: '*', amount: 15, source: 'dungeon' }, st(-4)] }], fail: [{ text: 'A ward in the pages bites back.', effects: [san(-6), hp(-4)] }] } },
      { text: 'Leave them to rot', outcomes: [{ text: 'Knowledge dies quietly down here.', effects: [] }] },
    ],
  },
  {
    id: 'dg_fork_in_dark', title: 'The Fork', kind: 'mystery', decks: ALL,
    text: 'The passage splits. Left: a cold draft and the sound of water. Right: warmth, and a faint smell of coins and blood.',
    choices: [
      { text: 'Go left', outcomes: [{ weight: 2, text: 'Fresh water and a safe place to breathe.', effects: [st(8), san(4)] }, { weight: 1, text: 'A slick slope and a long, cold slide.', effects: [hp(-6)] }] },
      { text: 'Go right', outcomes: [{ weight: 2, text: 'Coins, and the blood belongs to someone else.', effects: [LOOT] }, { weight: 1, text: 'The blood was fresh. Whatever spilled it is still here.', effects: [hp(-12), LOOT] }] },
      { text: 'Send your beast to scout', badge: 'Beast', show: { beast: { ability: 'scout' } }, outcomes: [{ text: 'It comes back from the right with a coin in its mouth and nothing chasing it.', effects: [LOOT, { op: 'beastBond', amount: 1, beast: '*' }] }] },
      { text: 'Scry ahead', badge: 'Spell', show: { spell: 'tag:scry' }, cost: [mana(-5)], outcomes: [{ text: 'You see both paths, and take the best of each.', effects: [LOOT, st(4)] }] },
    ],
  },
  {
    id: 'dg_cursed_coins', title: 'Coins on the Floor', kind: 'curse', decks: ALL,
    text: 'A trail of old gold coins leads down a side corridor, one every few steps, as if someone dropped them running.',
    choices: [
      { text: 'Pick them up as you go', outcomes: [{ weight: 2, text: 'A nice little sum. Each coin is colder than the last.', effects: [gold(25), san(-6)] }, { weight: 1, text: 'At the end of the trail, the thing that was chasing the runner.', effects: [gold(15), hp(-14)] }] },
      { text: 'Leave them', outcomes: [{ text: 'Free gold is never free.', effects: [] }] },
      { text: 'Test them for curses', badge: 'Warding', show: { any: [{ school: { id: 'warding' } }, { school: { id: 'curse' } }] }, outcomes: [{ text: 'Cursed indeed. You strip the curse and keep the gold.', effects: [gold(25), { op: 'schoolXp', school: '*', amount: 6, source: 'dungeon' }] }] },
    ],
  },
  {
    id: 'dg_hungry_dark', title: 'The Dark Grows Hungry', kind: 'curse', decks: ALL, rarity: 'uncommon',
    text: 'Your light gutters. The darkness beyond it seems thicker, closer, patient. Something in it wants your fire.',
    choices: [
      { text: 'Burn extra light to drive it back', cost: [st(-4)], outcomes: [{ text: 'You flare your light until your eyes ache. The darkness retreats, sulking.', effects: [san(-2)] }] },
      { text: 'Douse your light and wait for it to pass', check: { dc: 16, using: [{ attr: 'willpower' }, { school: 'shadow' }], label: 'stillness' }, outcomes: { success: [{ text: 'It brushes past you like a great cat and moves on. In its wake, a glint.', effects: [LOOT] }], fail: [{ text: 'It finds you anyway, and takes a little of you with it.', effects: [san(-14)] }] } },
      { text: 'Call the light of Solenne', badge: 'Light', show: { any: [{ school: { id: 'light' } }, { spell: 'tag:light' }] }, outcomes: [{ text: 'Sunlight underground. The darkness flees screaming.', effects: [san(4)] }] },
    ],
  },
  {
    id: 'dg_tempting_shortcut', title: 'A Shortcut Down', kind: 'trap', decks: ALL,
    text: 'A shaft drops straight to the next level. An old chain hangs down into it. The stairs are a long way round.',
    choices: [
      { text: 'Climb down the chain', check: { dc: 15, using: [{ attr: 'might' }, { attr: 'agility' }, { itemTag: 'climbing_gear', bonus: 5 }], label: 'climb' }, outcomes: { success: [{ text: 'Down in minutes, with time and strength to spare.', effects: [st(6)] }], fail: [{ text: 'The chain snaps halfway.', effects: [hp(-16)] }] } },
      { text: 'Lower yourself on your own rope', badge: 'Rope', show: { item: 'rope' }, outcomes: [{ text: 'Safe and quick. You leave the rope behind.', effects: [{ op: 'item', id: 'rope', qty: -1 }, st(6)] }] },
      { text: 'Take the stairs', cost: [st(-6)], outcomes: [{ text: 'Long, tiring, and safe.', effects: [] }] },
    ],
  },
  // ---------------------------------------------------------------- tag decks
  {
    id: 'dg_tag_undead_vigil', title: 'The Vigil Candle', kind: 'blessing', decks: ['dungeon:tag:undead'],
    text: 'A single candle burns before a tomb, kept alight by no one. As long as it burns, the dead around it sleep.',
    choices: [
      { text: 'Take the candle to light your way', outcomes: [{ text: 'It burns steadily in your hand. Behind you, tombs begin to creak.', effects: [san(4), hp(-6)] }] },
      { text: 'Pray beside it', outcomes: [{ text: 'A moment of peace among the dead.', effects: [san(10), { op: 'meter', id: 'piety', key: 'morrowen', amount: 1 }] }] },
      { text: 'Rub grave salts into your wounds by its light', badge: 'Undead', show: { itemTag: 'undead_heal' }, cost: [{ op: 'item', id: 'grave_salts', qty: -1 }], outcomes: [{ text: 'Your dead flesh tightens and mends.', effects: [hp(25)] }] },
    ],
  },
  {
    id: 'dg_tag_bandits_deserter', title: 'The Deserter', kind: 'npc', decks: ['dungeon:tag:bandits'],
    text: 'A young outlaw hides in a storeroom, shaking. “I want out. I’ll tell you everything. Just get me past the guards.”',
    choices: [
      { text: 'Get them out', cost: [st(-6)], outcomes: [{ text: 'They show you a hidden stash on the way, and kiss the ground at the exit.', effects: [loot(2), m('morality', 2), m('reputation', 2, '$region')] }] },
      { text: 'Turn them over for the bounty later', outcomes: [{ text: 'They talk, then you tie them up. The bounty is real; so is their hatred.', effects: [{ op: 'item', id: 'bounty_notice' }, gold(15), m('morality', -3), m('honor', -2)] }] },
      { text: 'Ignore them', outcomes: [{ text: 'Not your problem.', effects: [] }] },
    ],
  },
  {
    id: 'dg_tag_deep_tremor', title: 'Deep Tremor', kind: 'trap', decks: ['dungeon:tag:deep'],
    text: 'The whole level shudders. Far below, something enormous turns over in its sleep, and the walls weep dust.',
    choices: [
      { text: 'Freeze and wait', check: { dc: 14, using: [{ attr: 'willpower' }, { attr: 'luck' }], label: 'nerve' }, outcomes: { success: [{ text: 'It passes. Loosened stones have uncovered a hidden seam of ore.', effects: [{ op: 'material', id: 'iron', qty: 3 }] }], fail: [{ text: 'A slab falls where you stand.', effects: [hp(-14)] }] } },
      { text: 'Run for the stairs', cost: [st(-8)], outcomes: [{ text: 'You make it, heart pounding.', effects: [san(-3)] }] },
    ],
  },
]);
