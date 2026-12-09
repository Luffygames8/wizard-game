import { content } from '../../schemas';
import {
  gold, hp, stam, san, tox, rep, holds, fame, honor, infamy, moral, prestige, influence, piety, flag, rel, meet, time, loot, item,
  ingr, potion, mat, smithXp, alcXp, martialXp, schoolXp, bond, injury, doom, fight, encounter, chain, ifDragon,
  MIGHT, AGI, INT, WIL, CHA, LUCK, SMITH, MARTIAL, ALC, TAMER, MAGIC, school, CLASS,
} from './ip_lib';

/** Cinderpass (town, T2): 20 events on deck "cinderpass". */
export default content('event', [
  // ------------------------------------------------------------ class events
  {
    id: 'ip_cp_smith_axle', title: 'A Cracked Axle and a Long Queue', kind: 'class', decks: ['cinderpass'], cond: CLASS.smith,
    text: 'Marta Vell\'s lead wagon has cracked an axle-band on the switchbacks, and the town farrier is drunk. Twenty mules and forty drivers look at you.',
    npc: { id: 'ip_marta_caravaneer' },
    choices: [
      { text: 'Forge a new band at the roadside', cost: [mat('iron', -1), stam(-10)], check: { dc: 13, using: [SMITH, MIGHT], label: 'forge' }, outcomes: {
        success: [{ text: 'The caravan rolls by noon. Marta pays well and remembers better.', effects: [gold(30), smithXp(20), meet('ip_marta_caravaneer'), rel('ip_marta_caravaneer', 8)] }],
        fail: [{ text: 'The band splits on the first rut. You lose the iron and her patience.', effects: [smithXp(5), rel('ip_marta_caravaneer', -4)] }],
      } },
      { text: 'Bodge it with rope and charge double', outcomes: [
        { weight: 2, text: 'It holds as far as Aldermere. Barely.', effects: [gold(40), honor(-2)] },
        { weight: 1, text: 'It fails on the first slope. Marta sends word to every caravan in the pass.', effects: [gold(40), rep(-6), rel('ip_marta_caravaneer', -10)] },
      ] },
      { text: 'Sober up the farrier and supervise', cost: [time(1)], outcomes: [{ text: 'Slower, but he learns something, and so do you.', effects: [smithXp(10), rep(2)] }] },
    ],
  },
  {
    id: 'ip_cp_wizard_hedge_mage', title: 'The Blast-Mage of Cinderpass', kind: 'class', decks: ['cinderpass'], cond: CLASS.wizard,
    text: 'The mine pays a scruffy hedge-mage to crack rock with fire. Today he has overcharged a seam and it is glowing, ticking, and about to go.',
    choices: [
      { text: 'Bleed the heat out of the rock', check: { dc: 16, using: [MAGIC, WIL], label: 'spell' }, outcomes: {
        success: [{ text: 'The glow fades to red, to brown. The miners stare at you as if you parted a sea.', effects: [schoolXp('*', 35), rep(4), fame(2)] }],
        partial: [{ text: 'It cracks, not blasts. Only a few cuts and singed beards.', effects: [schoolXp('*', 20), hp(-4)] }],
        fail: [{ text: 'It goes. You are thrown across the yard.', effects: [hp(-14), san(-4)] }],
      } },
      { text: 'Turn it into a controlled blast', badge: 'Fire', show: { school: { id: 'fire', rank: 2 } }, outcomes: [{ text: 'You aim the blast into the seam. It opens a vein the mine has chased for a year. Brask pays a bonus.', effects: [schoolXp('fire', 30), gold(40), rel('ip_foreman_brask', 5)] }] },
      { text: 'Shout everyone clear', check: { dc: 12, using: [CHA, AGI] }, outcomes: {
        success: [{ text: 'Everyone is behind cover when it blows. Nobody dies.', effects: [rep(3), moral(2)] }],
        fail: [{ text: 'Not everyone hears. You help carry the wounded to Jessa.', effects: [san(-6), rel('ip_old_jessa', 3)] }],
      } },
    ],
  },
  {
    id: 'ip_cp_alchemist_black_lung', title: 'Black Lung', kind: 'class', decks: ['cinderpass'], cond: CLASS.alchemist,
    text: 'Old Jessa\'s infirmary is full of coughing miners. "Mullein, honey, prayer," she says. "If you\'ve anything better, alchemist, now\'s the time."',
    npc: { id: 'ip_old_jessa' },
    choices: [
      { text: 'Experiment with ash lichen and silverleaf', cost: [time(1), ingr('ip_ash_lichen', -1)], check: { dc: 15, using: [ALC, INT], label: 'brew' }, outcomes: {
        crit: [{ text: 'A real remedy. Jessa writes the recipe on the wall in charcoal and calls it by your name.', effects: [alcXp(45), fame(3), rel('ip_old_jessa', 12), moral(3)] }],
        success: [{ text: 'It eases them. Not a cure, but a kindness.', effects: [alcXp(30), rel('ip_old_jessa', 8)] }],
        fail: [{ text: 'It makes them cough harder. Jessa sends you out.', effects: [alcXp(10), rel('ip_old_jessa', -4)] }],
      } },
      { text: 'Donate healing draughts', show: { potion: 'healing_draught' }, cost: [potion('healing_draught', -1)], outcomes: [{ text: 'The worst of them sleeps through the night for the first time in weeks.', effects: [rel('ip_old_jessa', 8), moral(3)] }] },
      { text: 'Sell your remedies at a fair price', outcomes: [{ text: 'Coin is coin. Jessa\'s face says what she thinks of it.', effects: [gold(25), rel('ip_old_jessa', -3)] }] },
      { text: 'Tell the truth: the cure is to stop mining', check: { dc: 14, using: [CHA] }, outcomes: {
        success: [{ text: 'Jessa nods. Together you get Brask to rotate the shifts.', effects: [rel('ip_old_jessa', 6), rel('ip_foreman_brask', -5), moral(2)] }],
        fail: [{ text: 'Brask laughs you off his yard.', effects: [rel('ip_foreman_brask', -5)] }],
      } },
    ],
  },
  {
    id: 'ip_cp_tamer_loose_ram', title: 'The Ram on the Rooftops', kind: 'class', decks: ['cinderpass'], cond: CLASS.tamer,
    text: 'A thunder ram has come down from the crags and is standing on the inn\'s roof, crackling with static. Every time someone throws a stone, lightning answers.',
    choices: [
      { text: 'Climb up and calm it', cost: [stam(-10)], check: { dc: 17, using: [TAMER, AGI], label: 'tame' }, outcomes: {
        success: [{ text: 'It lowers its horns and lets you lead it down the stairs, to wild applause.', effects: [{ op: 'tame', beast: 'thunder_ram', dcMod: 3 }, fame(2)] }],
        fail: [{ text: 'A bolt throws you off the roof into a manure cart. The ram leaves, contemptuous.', effects: [hp(-10), encounter('thunder_ram')] }],
      } },
      { text: 'Bait it down with salt and feed', show: { itemTag: 'beast_feed' }, badge: 'Feed', outcomes: [{ text: 'Greed beats fear. It follows the feed straight into a pen.', effects: [encounter('thunder_ram'), rep(2)] }] },
      { text: 'Clear the crowd and let it leave', outcomes: [{ text: 'It goes back to its crags. You note which ridge.', effects: [encounter('thunder_ram'), rep(1)] }] },
    ],
  },
  {
    id: 'ip_cp_swordsman_mercenary', title: 'The Orc With the Notched Blade', kind: 'class', decks: ['cinderpass'], cond: CLASS.swordsman,
    text: 'A scarred orc mercenary blocks your way out of the inn. "They say you\'re a blade. They say a lot of things." He has forty notches cut in his sword-hilt.',
    choices: [
      { text: 'Accept the duel', cost: [stam(-12)], check: { dc: 16, using: [MARTIAL, AGI], label: 'duel' }, outcomes: {
        crit: [{ text: 'You disarm him in three moves. He picks up his sword, bows, and cuts a notch in it for you. "First I lost."', effects: [martialXp(40), fame(4), honor(3)] }],
        success: [{ text: 'A hard fight, won cleanly. The inn buys your drinks.', effects: [martialXp(30), fame(2), hp(-5)] }],
        fail: [{ text: 'He cuts your notch into his hilt instead.', effects: [martialXp(12), hp(-12), injury('deep_scar')] }],
      } },
      { text: 'Duel to first blood, with conditions', check: { dc: 13, using: [CHA, MARTIAL] }, outcomes: {
        success: [{ text: 'A clean nick on his forearm. He grins and offers to drink. A new friend in a rough town.', effects: [martialXp(20), rep(2)] }],
        fail: [{ text: 'Your blood first. He shrugs and leaves you be.', effects: [martialXp(10), hp(-4)] }],
      } },
      { text: 'Strike before he\'s set', badge: 'Dishonor', outcomes: [{ text: 'He goes down. The inn goes silent. Nobody will duel you fairly here again.', effects: [martialXp(15), honor(-6), infamy(3)] }] },
      { text: 'Walk around him', outcomes: [{ text: 'Laughter follows you down the street.', effects: [honor(-1), fame(-1)] }] },
    ],
  },
  // ------------------------------------------------------------ town life
  {
    id: 'ip_cp_caravan_bazaar', title: 'The Caravan Comes In', kind: 'merchant', decks: ['cinderpass'],
    text: 'Marta Vell\'s caravan unpacks in the square: salt, wine, Aldermere silks, and an Underworld-looking trader nobody admits to letting in.',
    choices: [
      { text: 'Buy supplies for the slopes', cost: [gold(-20)], outcomes: [{ text: 'Rope, rations and a lantern, at caravan prices.', effects: [item('rope'), item('rations', 2), item('lantern')] }] },
      { text: 'Buy a cask of fine wine to resell', cost: [gold(-25)], outcomes: [{ text: 'Hammerdeep pays well for anything not brewed from mushrooms.', effects: [item('fine_wine', 2)] }] },
      { text: 'Talk to the strange trader', check: { dc: 15, using: [CHA, LUCK] }, outcomes: {
        success: [{ text: 'She sells you grave-salts and a whisper: something cold is stirring under the Ironpeaks too.', effects: [item('grave_salts'), flag('ip_underworld_contact')] }],
        fail: [{ text: 'She smiles and you lose five minutes, and twenty gold, without understanding how.', effects: [gold(-20), san(-2)] }],
      } },
      { text: 'Help unload for a share', cost: [stam(-12)], outcomes: [{ text: 'Sore back, small purse, a friendly nod from Marta.', effects: [gold(10), rel('ip_marta_caravaneer', 3)] }] },
    ],
  },
  {
    id: 'ip_cp_tollhouse', title: 'The Tollhouse Squeeze', kind: 'intrigue', decks: ['cinderpass'],
    text: 'The tollhouse sergeant has doubled the pass toll "on the Thane\'s orders". The Thane, you happen to know, has given no such orders.',
    choices: [
      { text: 'Pay and move on', cost: [gold(-15)], outcomes: [{ text: 'He pockets it with a wink.', effects: [] }] },
      { text: 'Rally the drovers against him', check: { dc: 15, using: [CHA, { meter: 'reputation', key: 'ironpeaks', per: 0.2 }] }, outcomes: {
        success: [{ text: 'Forty drovers and a mule-train refuse to pay. The sergeant backs down and the Consortium hears of it.', effects: [rep(5), influence(2), rel('ip_marta_caravaneer', 6)] }],
        fail: [{ text: 'The sergeant names you a troublemaker and fines you instead.', effects: [gold(-25), infamy(1)] }],
      } },
      { text: 'Report him to Hammerdeep', cost: [time(1)], outcomes: [{ text: 'Captain Dorrik sends two guards and a very cold letter.', effects: [honor(2), rel('ip_captain_dorrik', 4), holds(2)] }] },
      { text: 'Offer to collect for him, for a cut', outcomes: [{ text: 'A dirty season\'s pay.', effects: [gold(30), honor(-4), infamy(3), rep(-3)] }] },
    ],
  },
  {
    id: 'ip_cp_rook_maps', title: 'Maps of the Ash', kind: 'rumor', decks: ['cinderpass'],
    text: 'Rook Ironside spreads a dozen hand-drawn maps on the inn table. "Lava fields shift. These are fresh. Mostly."',
    npc: { id: 'ip_rook_ironside' },
    choices: [
      { text: 'Buy a map', cost: [gold(-20)], outcomes: [
        { weight: 3, text: 'Accurate to the last cinder-cone. Worth every coin.', effects: [item('map_fragment'), meet('ip_rook_ironside')] },
        { weight: 1, text: 'You suspect the "dragon lair" was drawn by a child. Rook swears blind.', effects: [meet('ip_rook_ironside')] },
      ] },
      { text: 'Hire Rook to walk you through', cost: [gold(-35)], outcomes: [{ text: 'A day on the slopes with a master. You learn where not to step.', effects: [meet('ip_rook_ironside'), rel('ip_rook_ironside', 6), flag('ip_slopes_guided'), { op: 'travel', location: 'ashen_slopes' }] }] },
      { text: 'Trade stories instead of coin', check: { dc: 13, using: [CHA, { meter: 'fame', per: 0.05 }] }, outcomes: {
        success: [{ text: 'He likes your tale. You get a map and an old rumor of a sealed dwarf-door under the ash.', effects: [item('map_fragment'), flag('ip_heard_ancestor_forge'), rel('ip_rook_ironside', 4)] }],
        fail: [{ text: 'He has heard better. He buys the next round anyway.', effects: [rel('ip_rook_ironside', 1)] }],
      } },
    ],
  },
  {
    id: 'ip_cp_inn_brawl', title: 'Brawl at the Smoking Mule', kind: 'social', decks: ['cinderpass'],
    text: 'A dwarf miner and an orc drover have reached the end of a long argument, which is the start of a brawl. The furniture is already involved.',
    choices: [
      { text: 'Wade in and end it', cost: [stam(-10)], check: { dc: 14, using: [MIGHT, MARTIAL] }, outcomes: {
        success: [{ text: 'You bang two heads together. Both sides buy you a drink to apologize.', effects: [rep(3), martialXp(10)] }],
        fail: [{ text: 'You join the brawl involuntarily and lose.', effects: [hp(-8)] }],
      } },
      { text: 'Bet on the orc', cost: [gold(-10)], outcomes: [
        { weight: 1, text: 'Orc wins. Twenty-five gold.', effects: [gold(25)] },
        { weight: 1, text: 'Dwarf wins. Dwarves always win, someone says smugly.', effects: [] },
      ] },
      { text: 'Calm them with a word', check: { dc: 15, using: [CHA, { school: 'mind' }, { school: 'sound' }] }, outcomes: {
        success: [{ text: 'You find the actual grievance (a dead mule) and broker a price. Peace, and a reputation.', effects: [rep(4), influence(1)] }],
        fail: [{ text: 'A chair ends the conversation.', effects: [hp(-5)] }],
      } },
      { text: 'Slip out with someone\'s purse', outcomes: [{ text: 'Easy money in chaos.', effects: [gold(15), moral(-3), infamy(1)] }] },
    ],
  },
  {
    id: 'ip_cp_consortium_recruit', title: 'The Consortium\'s Offer', kind: 'recruitment', decks: ['cinderpass'], cond: { not: { guild: { id: 'merchants_consortium' } } },
    text: 'A Consortium factor in a fur-trimmed coat invites you to dinner. "The pass is a vein of gold, and we hold the knife. We could use clever hands."',
    choices: [
      { text: 'Join the Merchants\' Consortium', cost: [gold(-40)], outcomes: [{ text: 'You sign. Dues are steep, but doors open.', effects: [{ op: 'joinGuild', guild: 'merchants_consortium' }, influence(2)] }] },
      { text: 'Take a trial job', outcomes: [{ text: 'A ledger to audit. Let\'s see what you are worth.', effects: [{ op: 'offerContract', contract: 'ip_c_caravan_guard' }] }] },
      { text: 'Eat the dinner, sign nothing', outcomes: [{ text: 'An excellent dinner. The factor\'s smile thins.', effects: [stam(10)] }] },
    ],
  },
  {
    id: 'ip_cp_vent_smoke', title: 'The Yellow Fog', kind: 'curse', decks: ['cinderpass'],
    text: 'A sulfur vent has opened under the lower town. A yellow fog creeps up the street, and people in it are coughing blood.',
    choices: [
      { text: 'Help carry people out', cost: [stam(-12)], outcomes: [{ text: 'Eight people out of the fog. Your lungs will remember it.', effects: [rep(4), moral(3), tox(8), hp(-5)] }] },
      { text: 'Purify the air', badge: 'Purify', show: { spell: 'tag:purify' }, outcomes: [{ text: 'The fog thins and clears around you like a parted curtain.', effects: [rep(5), fame(2), schoolXp('*', 15)] }] },
      { text: 'Blow it away', badge: 'Air', show: { school: { id: 'air', rank: 1 } }, check: { dc: 14, using: [school('air'), WIL] }, outcomes: {
        success: [{ text: 'A gale up the street; the fog spills harmlessly off the cliff.', effects: [rep(4), schoolXp('air', 20)] }],
        fail: [{ text: 'You blow it into the inn. Oops.', effects: [rep(-2), tox(4)] }],
      } },
      { text: 'Harvest the sulfur crystals at the vent', check: { dc: 14, using: [AGI, ALC] }, outcomes: {
        success: [{ text: 'You gather bright crystals while holding your breath. Others call it ghoulish.', effects: [ingr('ip_sulfur_bloom', 3), rep(-1)] }],
        fail: [{ text: 'You breathe in.', effects: [tox(10), hp(-8), injury('ruined_lungs')] }],
      } },
    ],
  },
  {
    id: 'ip_cp_opal_peddler', title: 'Opals, Cheap', kind: 'merchant', decks: ['cinderpass'],
    text: 'A grinning peddler opens a velvet roll: fire opals, glowing like coals. "Fresh off the slopes, friend. Fifteen apiece."',
    choices: [
      { text: 'Buy two', cost: [gold(-30)], outcomes: [
        { weight: 1, text: 'Real! You may have robbed him.', effects: [item('ip_fire_opal', 2)] },
        { weight: 2, text: 'By nightfall they are dull glass. The peddler is long gone.', effects: [san(-2)] },
      ] },
      { text: 'Test one with a hammer tap', badge: 'Smith', show: { smithRank: { min: 1 } }, outcomes: [{ text: 'Glass. You say so loudly. The crowd turns on him, and he pays you to stop.', effects: [gold(10), rep(2)] }] },
      { text: 'Have him arrested', check: { dc: 13, using: [CHA, INT] }, outcomes: {
        success: [{ text: 'The guard finds a sack of glass in his cart. You get a reward and the real opal he kept for himself.', effects: [item('ip_fire_opal'), honor(1)] }],
        fail: [{ text: 'No proof. He curses your mother loudly as he leaves.', effects: [] }],
      } },
    ],
  },
  {
    id: 'ip_cp_refugees', title: 'Smoke From the High Farms', kind: 'calamity', decks: ['cinderpass'],
    text: 'Herders stream down from the high farms with singed sheep and wild eyes. "Fire from the sky," they say. "Wings."',
    choices: [
      { text: 'Take their testimony', cost: [time(1)], outcomes: [{ text: 'Too many describe the same shape. Something winged and huge hunts the high pastures.', effects: [flag('ip_wings_seen'), ifDragon([doom(-1), prestige(2)], [])] }] },
      { text: 'Feed them', cost: [gold(-20)], outcomes: [{ text: 'A pot of stew for forty mouths. They remember who fed them.', effects: [rep(4), moral(3)] }] },
      { text: 'Guide them on to Hammerdeep', cost: [stam(-10)], check: { dc: 12, using: [CHA, MIGHT] }, outcomes: {
        success: [{ text: 'Safe within the gates. The Thane hears your name.', effects: [rel('ip_thane_brunhild', 5), holds(3)] }],
        fail: [{ text: 'Some turn back for their herds. You do what you can.', effects: [san(-3)] }],
      } },
      { text: 'Buy their sheep cheap', outcomes: [{ text: 'Profit off panic. It works.', effects: [gold(25), moral(-3), rep(-2)] }] },
    ],
  },
  {
    id: 'ip_cp_missing_surveyor', title: 'The Surveyor Who Didn\'t Come Back', kind: 'npc', decks: ['cinderpass'],
    text: 'A Hammerdeep surveyor went up the crags three days ago. Her partner, a nervous gnome-looking clerk, offers his month\'s pay for news.',
    choices: [
      { text: 'Search the crags', cost: [time(1), stam(-10)], check: { dc: 15, using: [WIL, { beastAbility: 'scout' }, { tamer: true }] }, outcomes: {
        success: [{ text: 'You find her with a broken leg in a fumarole crack, alive and furious. She shares her survey notes.', effects: [gold(25), rep(3), item('map_fragment')] }],
        fail: [{ text: 'You find only her pick, and ash hound tracks.', effects: [san(-4), encounter('ash_hound')] }],
      } },
      { text: 'Scry for her', badge: 'Scry', show: { spell: 'tag:scry' }, outcomes: [{ text: 'You see the crack, the leg, the pick. You send Rook straight there.', effects: [gold(25), rep(3), rel('ip_rook_ironside', 3)] }] },
      { text: 'Tell him to ask Rook Ironside', outcomes: [{ text: 'Rook finds her. Rook gets paid.', effects: [] }] },
    ],
  },
  {
    id: 'ip_cp_pickpocket', title: 'Light Fingers on the Switchback', kind: 'crime', decks: ['cinderpass'],
    text: 'In the crush of mules on the switchback, a hand slides into your coat.',
    choices: [
      { text: 'Grab the wrist', check: { dc: 14, using: [AGI, LUCK] }, outcomes: {
        success: [{ text: 'A half-starved drifter. You take your purse back and his too, light as it is. He does not try again.', effects: [gold(5), flag('ip_caught_thief')] }],
        fail: [{ text: 'Gone, with your purse.', effects: [gold(-20)] }],
      } },
      { text: 'Let him take the decoy purse', badge: 'Prepared', show: { meter: { id: 'infamy', min: 10 } }, outcomes: [{ text: 'A purse of washers. You hear him swear three switchbacks down.', effects: [] }] },
      { text: 'Ignore it, guard your coin', outcomes: [{ text: 'He gets a little.', effects: [gold(-5)] }] },
    ],
  },
  {
    id: 'ip_cp_egg_seller', title: 'The Egg in the Hat', kind: 'egg', decks: ['cinderpass'], rarity: 'uncommon',
    text: 'A sooty prospector keeps a black egg warm in his hat. "Found it in the hot ash, I did. Ticks like a clock. Sixty gold, and it\'s yours."',
    choices: [
      { text: 'Buy it', cost: [gold(-60)], outcomes: [{ text: 'It is warm and heavy. Something inside knocks.', effects: [{ op: 'egg', id: 'ip_cinder_egg' }] }] },
      { text: 'Haggle hard', check: { dc: 14, using: [CHA, LUCK] }, outcomes: {
        success: [{ text: 'Thirty-five gold and his hat.', effects: [gold(-35), { op: 'egg', id: 'ip_cinder_egg' }] }],
        fail: [{ text: 'Offended, he sells it to Marta Vell.', effects: [] }],
      } },
      { text: 'Read the egg\'s inner fire', badge: 'Tamer', show: CLASS.tamer, outcomes: [{ text: 'Healthy, and close to hatching. You pay without haggling.', effects: [gold(-60), { op: 'egg', id: 'ip_cinder_egg' }] }] },
      { text: 'Ask where he found it', outcomes: [{ text: 'He points vaguely up the Ashen Slopes. There may be more.', effects: [flag('ip_cinder_nest_hint')] }] },
    ],
  },
  {
    id: 'ip_cp_mine_pit', title: 'Fights in the Mine Yard', kind: 'arena', decks: ['cinderpass'],
    text: 'On payday the miners clear the yard and fight bare-knuckle for the pot. A Colosseum scout in a clean coat watches from the wall.',
    choices: [
      { text: 'Fight for the pot', cost: [stam(-15)], check: { dc: 15, using: [MIGHT, MARTIAL] }, outcomes: {
        success: [{ text: 'Three bouts, three wins. The scout hands you a card bearing Aldermere\'s seal.', effects: [gold(30), fame(2), { op: 'arenaInvite', bracket: 'bronze' }] }],
        fail: [{ text: 'A miner with fists like hams ends your evening.', effects: [hp(-10)] }],
      } },
      { text: 'Bet on the bouts', cost: [gold(-15)], outcomes: [
        { weight: 1, text: 'You pick the quiet dwarf. Forty gold.', effects: [gold(40)] },
        { weight: 2, text: 'You pick the loud orc. He falls in the first round.', effects: [] },
      ] },
      { text: 'Talk to the scout', outcomes: [{ text: '"Come to the Grand Colosseum when you\'re ready to bleed for real."', effects: [flag('ip_arena_scout')] }] },
    ],
  },
  {
    id: 'ip_cp_roadside_shrine', title: 'Ferrum\'s Waystone', kind: 'blessing', decks: ['cinderpass'],
    text: 'At the top of the pass stands a waystone of Ferrum, hung with nails, horseshoes and broken blades left by travellers.',
    choices: [
      { text: 'Leave a nail and a prayer', outcomes: [{ text: 'A small tradition. The wind feels kinder going down.', effects: [piety(2), stam(5)] }] },
      { text: 'Leave your broken old weapon', cost: [gold(-10)], outcomes: [{ text: 'You buy a battered blade from a stall to leave at the stone. Ferrum appreciates the gesture, if not the steel.', effects: [piety(4)] }] },
      { text: 'Pocket the offerings', outcomes: [{ text: 'A handful of scrap iron. The mountain feels colder.', effects: [mat('iron', 1), piety(-6), moral(-2)] }] },
    ],
  },
  {
    id: 'ip_cp_brask_bonus', title: 'The Foreman Pays Too Well', kind: 'intrigue', decks: ['cinderpass'],
    text: 'Foreman Brask hands out bonuses to his diggers in fresh-minted Aldermere silver. The seam has not produced that much ore in a year.',
    npc: { id: 'ip_foreman_brask' },
    choices: [
      { text: 'Ask him where the silver comes from', check: { dc: 15, using: [CHA, { school: 'mind' }] }, outcomes: {
        success: [{ text: 'He says "investors" and his eyes flick to the Ashen Slopes. You file that away.', effects: [flag('ip_brask_suspect'), rel('ip_foreman_brask', -3)] }],
        fail: [{ text: 'He tells you to mind your business and gets his diggers to watch you.', effects: [rel('ip_foreman_brask', -6)] }],
      } },
      { text: 'Take a shift and listen', cost: [time(1), stam(-10)], outcomes: [{ text: 'The diggers whisper of a new tunnel going down, not along. Toward heat.', effects: [gold(8), flag('ip_brask_suspect')] }] },
      { text: 'Ask for a cut of the bonus', outcomes: [{ text: 'He likes that. Ten silver and a friendly arm round the shoulder.', effects: [gold(10), rel('ip_foreman_brask', 5), moral(-1)] }] },
    ],
  },
  {
    id: 'ip_cp_seam_cavein', title: 'The Cinder Seam Collapses', kind: 'chain', decks: ['cinderpass'], once: true, rarity: 'uncommon',
    cond: { not: { chain: { id: 'chain_ironpeaks_hollow_seam' } } },
    text: 'The ground drops a hand\'s breadth under the whole town. From the mine mouth comes a roar, then dust, then screaming. Twelve diggers are behind the fall.',
    choices: [
      { text: 'Lead the rescue', cost: [stam(-15)], check: { dc: 15, using: [MIGHT, CHA, { school: 'earth' }] }, outcomes: {
        success: [{ text: 'Ten come out alive. In the deepest gallery, you see what they were digging: not ore, but a tunnel lined with dragon sigils.', effects: [rep(5), honor(2), chain('chain_ironpeaks_hollow_seam', 'start')] }],
        fail: [{ text: 'Six come out. You will hear the others in your sleep. In the dust you notice scorched sigils on the tunnel shoring.', effects: [san(-8), rep(2), chain('chain_ironpeaks_hollow_seam', 'start')] }],
      } },
      { text: 'Open the rock with magic', badge: 'Dig', show: { spell: 'tag:dig' }, outcomes: [{ text: 'You part the fall in one breath and all twelve walk out. One of them grips your arm: "That tunnel. Brask\'s men. Not ours."', effects: [rep(8), fame(3), chain('chain_ironpeaks_hollow_seam', 'start')] }] },
      { text: 'Help Jessa with the wounded', cost: [time(1)], outcomes: [{ text: 'Long hours of splints and burns. The miners swear the collapse was no accident.', effects: [rel('ip_old_jessa', 8), moral(2), chain('chain_ironpeaks_hollow_seam', 'start')] }] },
      { text: 'Stay out of it', outcomes: [{ text: 'The town digs alone. Some notice you did not.', effects: [rep(-4)] }] },
    ],
  },
]);
