import { content } from '../../schemas';
import {
  UNDEAD, LIVING, gold, pay, hp, sta, san, cor, fame, honor, infamy, moral, prestige, influence, piety, rep, court, flag, item,
  time, age, loot, injury, doom, rel, meet, encounter, schoolXp, martialXp, alchemyXp, smithXp, bond, fight, mend,
  MIGHT, WITS, SILVER, NECRO, SNEAK, NERVE, BEASTLY,
} from './uw';

/** The Bonegate (deck "bonegate"): 20 events at the threshold between the living world and the Hollow Deep. */
export default content('event', [
  {
    id: 'uw_bg_gate_toll', title: 'Papers at the Gate',
    text: 'Gatewarden Sable blocks the arch with one gauntlet. "Name. Business. Papers. And whether you are coming or going, because I keep count."',
    decks: ['bonegate'], kind: 'npc', npc: { id: 'uw_warden_sable' },
    choices: [
      { text: 'Show your writ', show: { itemTag: 'underworld_passage' }, outcomes: [{ text: 'She reads every word, twice. "In order." From her, that is warmth.', effects: [rel('$npc', 3), court(1)] }] },
      { text: 'Declare yourself a citizen of the dead', badge: 'Undead', show: UNDEAD, outcomes: [{ text: '"Welcome home," she says, without irony. She counts you in.', effects: [rel('$npc', 2), rep(2)] }] },
      { text: 'Talk your way through', check: { dc: 17, using: [{ attr: 'charisma' }, { meter: 'honor', per: 0.1 }], label: 'persuade' },
        outcomes: { success: [{ text: 'She decides you are honest, if irregular. "Do not make me regret it."', effects: [rel('$npc', 4)] }], fail: [{ text: 'She fines you for "irregular presence" and writes your name in a very long book.', effects: [pay(20), infamy(1), rel('$npc', -3)] }] } },
      { text: 'Challenge her to a duel for passage', show: { martialLevel: { min: 2 } }, badge: 'Honor',
        outcomes: [{ text: 'She smiles for the first time in decades and draws.', effects: [fight('death_knight', [fame(8), honor(5), rel('$npc', 10)], [hp(-10), rel('$npc', 2)])] }] },
    ],
  },
  {
    id: 'uw_bg_undead_veil_smuggler', title: 'A Face for the Surface',
    text: 'Lisk Inkfinger opens his crate: amulets that hum with stolen warmth, vials of shimmering elixir. "Walk among the living, friend. They\'ll never know. Mostly."',
    decks: ['bonegate'], kind: 'merchant', cond: UNDEAD, npc: { id: 'uw_forger_lisk' },
    choices: [
      { text: 'Buy a veil amulet (70 gold)', cost: [gold(-70)], outcomes: [{ text: 'It is warm in your cold hand. Up there, you will have a heartbeat, or the sound of one.', effects: [item('veil_amulet'), infamy(1)] }] },
      { text: 'Buy a veil elixir (30 gold)', cost: [gold(-30)], outcomes: [{ weight: 3, text: 'One swallow, one season among the living.', effects: [{ op: 'potion', id: 'veil_elixir' }] }, { weight: 1, text: 'It is pond water and glitter. Lisk is already gone.', effects: [] }] },
      { text: 'Pay with a memory instead', outcomes: [{ text: 'He takes the memory of your first snowfall and gives you an elixir. You no longer know what snow is.', effects: [{ op: 'potion', id: 'veil_elixir' }, san(-10)] }] },
      { text: 'Rob him', check: { dc: 15, using: [...MIGHT, ...SNEAK], label: 'rob' },
        outcomes: { success: [{ text: 'You leave with the crate. He leaves with his life.', effects: [{ op: 'potion', id: 'veil_elixir', qty: 2 }, infamy(4), moral(-5), rel('$npc', -30)] }], fail: [{ text: 'He screams for Sable. You are fined and searched.', effects: [pay(30), infamy(3), rel('uw_warden_sable', -5)] }] } },
    ],
  },
  {
    id: 'uw_bg_crowd_of_the_newly_dead', title: 'The Newly Dead',
    text: 'A crowd of the newly dead shuffles through the Gate, still in nightclothes and battle-mail, asking where they are and why it is so cold.',
    decks: ['bonegate'], kind: 'social',
    choices: [
      { text: 'Help them find their way to Duskhallow', cost: [time(1)], outcomes: [{ text: 'You lead them down the long stair, answering questions you have no right to answer. Elsa Lanternhand nods to you after.', effects: [moral(5), piety(5), rel('uw_guide_elsa', 4)] }] },
      { text: 'Rob them of what they carried down', outcomes: [{ text: 'Rings, coins, a locket. They do not resist. They do not understand.', effects: [gold(25), moral(-10), infamy(2), { op: 'if', cond: { chance: 0.4 }, then: [rep(-6), flag('witnessed', true)] }] }] },
      { text: 'Look for faces you know', badge: 'Living', show: LIVING, check: { dc: 14, using: NERVE, label: 'grief' },
        outcomes: { success: [{ text: 'No one you know. This time. You stand there longer than you need to.', effects: [san(-2)] }], fail: [{ text: 'An old friend from your village walks past and does not know you.', effects: [san(-12)] }] } },
      { text: 'Recruit the soldiers among them', badge: 'Undead', show: UNDEAD, check: { dc: 16, using: SILVER, label: 'recruit' },
        outcomes: { success: [{ text: 'Three dead pikemen swear to you. They will spread your name in the barracks of the Deep.', effects: [court(3), influence(4), fame(2)] }], fail: [{ text: 'They want their mothers, not a captain.', effects: [] }] } },
    ],
  },
  {
    id: 'uw_bg_soldier_ghost', title: 'A Familiar Ghost',
    text: 'A ghost in a surface soldier\'s tabard stares at you. "You! You were there, at the bridge. You owe me." You have never seen him before. Have you?',
    decks: ['bonegate'], kind: 'mystery',
    choices: [
      { text: 'Hear him out', cost: [time(1)], outcomes: [
        { weight: 2, text: 'He confuses you with a past life, he says, and tells you where he hid a dagger in that life. It is still there.', effects: [{ op: 'weapon', id: 'dagger' }, san(-3)] },
        { weight: 1, text: 'He describes your death. Not your past one. Your next one.', effects: [san(-10), flag('uw_foreseen_death', true)] },
      ] },
      { text: 'Lay him to rest with a rite', show: { any: [{ school: { id: 'spirit', rank: 2 } }, { school: { id: 'necromancy', rank: 2 } }, { spell: 'tag:speak_dead' }] }, badge: 'Spirit',
        outcomes: [{ text: 'He sighs and goes on. Gratitude from the dead feels like warm rain.', effects: [piety(6), moral(3), schoolXp('*', 15)] }] },
      { text: 'Tell him he is mistaken', outcomes: [{ text: 'He follows you for a while, muttering about debts.', effects: [san(-3)] }] },
    ],
  },
  {
    id: 'uw_bg_skeleton_sentries', title: 'The Wall Watch',
    text: 'The skeletons on the Bonegate wall have stood so long they forget who to let in. Tonight they decide you are an intruder.',
    decks: ['bonegate'], kind: 'combat',
    choices: [
      { text: 'Fight your way to the gatehouse', outcomes: [{ text: 'Bone splinters under the lanterns.', effects: [fight('skeleton', [loot('loot_undead')], [hp(-5)])] }] },
      { text: 'Recite the old password', check: { dc: 16, using: [{ attr: 'intellect' }, { attr: 'luck' }], label: 'password' },
        outcomes: { success: [{ text: '"Morrowen keeps." They lower their spears, and one salutes.', effects: [court(2)] }], fail: [{ text: 'Wrong century. They attack.', effects: [fight('skeleton', [], [hp(-5)])] }] } },
      { text: 'Command them as their better', show: { school: { id: 'necromancy', rank: 2 } }, badge: 'Necromancy',
        outcomes: [{ text: 'They kneel. You could take one with you. You decide that would be stealing from the Gate.', effects: [schoolXp('necromancy', 20), cor(1)] }] },
    ],
  },
  {
    id: 'uw_bg_wraith_escape', title: 'Something Slips Through',
    text: 'A wraith is sliding along the arch toward the surface stair, unseen by the guards. Up there it will feed on sleeping children.',
    decks: ['bonegate'], kind: 'combat',
    choices: [
      { text: 'Stop it', outcomes: [{ text: 'It turns, and the cold hits like a wave.', effects: [fight('wraith', [honor(3), fame(4), court(3)], [san(-10)])] }] },
      { text: 'Raise the alarm', outcomes: [{ weight: 1, text: 'Sable and her knights pin it in the arch. She notes your sharp eyes.', effects: [rel('uw_warden_sable', 5)] }, { weight: 1, text: 'Too late. It is gone up the stair.', effects: [moral(-2), doom(1)] }] },
      { text: 'Let it go', outcomes: [{ text: 'Not your world. Not your children. You tell yourself that.', effects: [moral(-6), doom(1)] }] },
      { text: 'Bind it to a lantern', show: { any: [{ school: { id: 'warding', rank: 2 } }, { itemTag: 'light' }] }, badge: 'Light', check: { dc: 16, using: [{ school: 'warding' }, { school: 'light' }, { attr: 'willpower' }], label: 'bind' },
        outcomes: { success: [{ text: 'It shrieks into the lantern glass and stays there, a pale captive flame. The Athenaeum would pay for this.', effects: [gold(40), schoolXp('*', 20)] }], fail: [{ text: 'The glass cracks; the cold burns your hands.', effects: [hp(-10), san(-6)] }] } },
    ],
  },
  {
    id: 'uw_bg_last_lantern_inn', title: 'The Last Lantern',
    text: 'Dorran\'s inn is the last warm place before the dark. Mourners, smugglers, pilgrims and a few dead drink side by side under one rule: no biting.',
    decks: ['bonegate'], kind: 'npc', npc: { id: 'uw_innkeeper_dorran' },
    choices: [
      { text: 'Take a room and rest (10 gold)', cost: [gold(-10)], outcomes: [{ text: 'A real bed. Real soup. Dorran tells stories until you sleep.', effects: [mend(20), sta(20), san(5), rel('$npc', 2)] }] },
      { text: 'Trade stories for rumours', check: { dc: 13, using: [{ attr: 'charisma' }, { attr: 'intellect' }], label: 'stories' },
        outcomes: { success: [{ text: 'Dorran trades you the best rumour of the season: a sunken barge in the River of Ash.', effects: [flag('uw_rumor_barge', true), rel('$npc', 4), meet('uw_innkeeper_dorran')] }], fail: [{ text: 'Your story bores the dead. That takes effort.', effects: [] }] } },
      { text: 'Work the kitchen for your board', cost: [time(2)], outcomes: [{ text: 'You peel a mountain of grave-turnips. Free meals, and Dorran likes a worker.', effects: [gold(8), rel('$npc', 5)] }] },
      { text: 'Ask why he never went home', outcomes: [{ text: '"Every night someone comes through who needs a warm word before the dark. Who would give it, if I left?"', effects: [moral(2), rel('$npc', 3)] }] },
    ],
  },
  {
    id: 'uw_bg_writ_forger', title: 'Lisk\'s Writs',
    text: 'Behind the Gate, Lisk unrolls a sheaf of writs bearing the Pale Court seal. "Get you in, get you out, get your cousin in. Fifteen gold, special price."',
    decks: ['bonegate'], kind: 'crime', cond: LIVING, npc: { id: 'uw_forger_lisk' },
    choices: [
      { text: 'Buy a writ (15 gold)', cost: [gold(-15)], outcomes: [{ weight: 2, text: 'It passes for real, unless Sable reads it twice. She always reads twice.', effects: [item('underworld_writ'), infamy(2)] }, { weight: 1, text: 'Sable confiscates it on sight and fines you.', effects: [pay(20), infamy(3)] }] },
      { text: 'Turn him in to the Gatewarden', outcomes: [{ text: 'Sable thanks you. Lisk is out within a week, with a grudge.', effects: [rel('uw_warden_sable', 6), honor(2), rel('$npc', -20)] }] },
      { text: 'Hire him to forge a letter of introduction', cost: [gold(-25)], outcomes: [{ text: 'A letter from a Pale Court lord who will never know he wrote it.', effects: [item('letter_of_introduction'), infamy(2)] }] },
    ],
  },
  {
    id: 'uw_bg_gate_hymn', title: 'The Hymn That Holds the Gate',
    text: 'At the turning of the hour, priests of Morrowen sing the hymn that keeps the Gate shut against what lies beneath even the Underworld. One voice is missing tonight.',
    decks: ['bonegate'], kind: 'blessing',
    choices: [
      { text: 'Join the choir', cost: [time(1)], outcomes: [{ text: 'Your voice is not good. It is enough. The stones hum.', effects: [piety(8), doom(-1)] }] },
      { text: 'Lead the hymn with your magic', show: { school: { id: 'sound' } }, badge: 'Sound', outcomes: [{ text: 'The hymn rings through the arch like a struck bell.', effects: [piety(10), schoolXp('sound', 25), doom(-2)] }] },
      { text: 'Listen at the stones for what lies below', check: { dc: 17, using: NERVE, label: 'listen' },
        outcomes: { success: [{ text: 'Something enormous turns over in its sleep far below. You learn its rhythm.', effects: [schoolXp('*', 15, 'study'), san(-4)] }], fail: [{ text: 'It hears you listening.', effects: [san(-15), injury('nightmares')] }] } },
    ],
  },
  {
    id: 'uw_bg_ash_hounds', title: 'The Gate Hounds',
    text: 'A pack of ash hounds lopes along the wall, embers drifting from their coats. The alpha sniffs at you, considering.',
    decks: ['bonegate'], kind: 'beast',
    choices: [
      { text: 'Hold out your hand', check: { dc: 15, using: BEASTLY, label: 'calm' },
        outcomes: { success: [{ text: 'A young hound licks your fingers with an ash-dry tongue and follows you.', effects: [encounter('ash_hound')] }], fail: [{ text: 'The alpha bites. Ash hounds do not do half-bites.', effects: [hp(-10)] }] } },
      { text: 'Feed them', show: { item: 'rations' }, cost: [item('rations', -1)], outcomes: [{ text: 'They wolf it down. One stays to see if there is more.', effects: [encounter('ash_hound'), bond(5)] }] },
      { text: 'Back away slowly', outcomes: [{ text: 'They let you go. This time.', effects: [] }] },
    ],
  },
  {
    id: 'uw_bg_guide_lost_pilgrims', title: 'Lost Pilgrims',
    text: 'Elsa Lanternhand is short a pilgrim: a grieving widower slipped away to follow his wife down the stair. "I can\'t leave the others. Will you fetch him back?"',
    decks: ['bonegate'], kind: 'npc', npc: { id: 'uw_guide_elsa' },
    choices: [
      { text: 'Go after him', cost: [time(1)], check: { dc: 15, using: [{ attr: 'agility' }, { beastAbility: 'scout' }, { attr: 'willpower' }], label: 'search' },
        outcomes: { success: [{ text: 'You find him at the foot of the stair, and talk him home. Elsa owes you.', effects: [moral(5), rel('$npc', 10), fame(2), flag('underworld_passage', true)] }], fail: [{ text: 'You find only his lantern. The dark took him.', effects: [san(-8), rel('$npc', 2)] }] } },
      { text: 'Help guard the other pilgrims instead', outcomes: [{ text: 'Elsa goes herself. She comes back alone and silent.', effects: [rel('$npc', 3), san(-3)] }] },
      { text: 'Charge her for it', outcomes: [{ text: '"Twenty gold, then," she says, and stops liking you.', effects: [gold(20), rel('$npc', -8)] }] },
    ],
  },
  {
    id: 'uw_bg_bounty_hunter', title: 'The Corpse-Taker',
    text: 'A surface bounty hunter in silvered mail waits by the stair with a crossbow full of blessed bolts. He hunts the dead who slip up to the living world.',
    decks: ['bonegate'], kind: 'crime',
    choices: [
      { text: 'He has your description', badge: 'Undead', show: UNDEAD, outcomes: [{ text: 'He raises the crossbow. "Back in the ground, corpse."', effects: [fight('duelist', [fame(4), infamy(2)], [hp(-15), san(-5)], true)] }] },
      { text: 'Hide from him behind the crowd', show: UNDEAD, check: { dc: 15, using: SNEAK, label: 'hide' },
        outcomes: { success: [{ text: 'He looks right through you.', effects: [] }], fail: [{ text: 'A blessed bolt grazes you and burns like the sun.', effects: [hp(-18)] }] } },
      { text: 'Join his hunt for a share', badge: 'Living', show: LIVING, outcomes: [{ text: 'You help him corner a ghoul who only wanted to see the sea. The bounty is good.', effects: [gold(35), moral(-6), court(-6)] }] },
      { text: 'Tell him he is in Pale Court lands', badge: 'Living', show: LIVING, check: { dc: 14, using: SILVER, label: 'warn' },
        outcomes: { success: [{ text: 'He grumbles and climbs back to the surface. The dead nearby saw.', effects: [court(5), rep(3)] }], fail: [{ text: 'He calls you a corpse-lover and shoves past.', effects: [] }] } },
    ],
  },
  {
    id: 'uw_bg_gate_cracks', title: 'Cracks in the Gate',
    text: 'A crack has opened through the carved faces of the arch, and cold mist bleeds from it. The stonemasons of the dead are afraid to touch it.',
    decks: ['bonegate'], kind: 'calamity', rarity: 'uncommon', cond: { any: [{ calamity: 'lich_ascendant' }, { flag: 'uw_rumor_gate_cracks' }] },
    choices: [
      { text: 'Seal it with a ward', show: { any: [{ school: { id: 'warding', rank: 2 } }, { spell: 'tag:ward' }] }, badge: 'Warding', check: { dc: 18, using: [{ school: 'warding' }, { school: 'runecraft' }, { attr: 'willpower' }], label: 'seal' },
        outcomes: { success: [{ text: 'The crack closes with a sound like a held breath let go.', effects: [doom(-4), fame(5), court(5)] }], fail: [{ text: 'The ward shatters. The crack grows.', effects: [doom(2), hp(-10)] }] } },
      { text: 'Patch it with mortar and iron', show: { smithRank: { min: 1 } }, badge: 'Smith', cost: [time(2)], outcomes: [{ text: 'Iron staples and dead men\'s mortar. It will hold a while.', effects: [doom(-2), smithXp(20, 'repair')] }] },
      { text: 'Study what bleeds out of it', outcomes: [{ text: 'The mist whispers of a lich who will open every gate. You understand more than you wanted to.', effects: [cor(4), schoolXp('necromancy', 15, 'study'), flag('uw_lich_whisper_heard', true)] }] },
      { text: 'Report it and move on', outcomes: [{ text: 'Sable hears you out grimly.', effects: [rel('uw_warden_sable', 2)] }] },
    ],
  },
  {
    id: 'uw_bg_smuggled_relic', title: 'The Smuggler\'s Box',
    text: 'A smuggler drops a lead-lined box and runs as Sable\'s knights pass. It thrums with something old.',
    decks: ['bonegate'], kind: 'artifact', rarity: 'uncommon',
    choices: [
      { text: 'Open it', check: { dc: 16, using: [{ attr: 'luck' }, { school: 'warding' }, { school: 'curse' }], label: 'open' },
        outcomes: { success: [{ text: 'A relic of the old kings of the dead, and coin for the road.', effects: [loot('loot_undead'), loot('loot_t3')] }], fail: [{ text: 'A curse leaps out with the treasure.', effects: [loot('loot_undead'), injury('cursed_arm')] }] } },
      { text: 'Hand it to the Gatewarden', outcomes: [{ text: 'Sable logs it, and a small finder\'s fee.', effects: [gold(15), rel('uw_warden_sable', 4), honor(2)] }] },
      { text: 'Sell it unopened to Lisk', outcomes: [{ text: 'Lisk pays half its worth and grins.', effects: [gold(35), infamy(1)] }] },
    ],
  },
  {
    id: 'uw_bg_class_wizard_wards', title: 'The Runes of the Arch',
    text: 'The Bonegate arch is carved with runes of warding older than any school. Studying them would take days, and the Gatewarden does not like loiterers.',
    decks: ['bonegate'], kind: 'class', cond: { class: 'wizard' },
    choices: [
      { text: 'Study them openly with Sable\'s leave', check: { dc: 15, using: [{ attr: 'charisma' }, { meter: 'honor', per: 0.1 }], label: 'permission' },
        outcomes: { success: [{ text: 'Three days among the runes. Your understanding of warding deepens.', effects: [time(2), schoolXp('warding', 30, 'study'), schoolXp('*', 15, 'study')] }], fail: [{ text: 'She refuses. You copy a few runes from memory later.', effects: [schoolXp('*', 10, 'study')] }] } },
      { text: 'Trace them with mana to feel their working', cost: [{ op: 'res', id: 'mana', amount: -20 }], check: { dc: 18, using: WITS, label: 'trace' },
        outcomes: { success: [{ text: 'The runes answer. You may begin to study the warding arts.', effects: [flag('magic:access:warding', true), schoolXp('*', 25)] }], fail: [{ text: 'The arch rejects you with a crack of power.', effects: [hp(-12), san(-5)] }] } },
      { text: 'Leave them be', outcomes: [{ text: 'Some doors are best left exactly as they are.', effects: [] }] },
    ],
  },
  {
    id: 'uw_bg_class_swordsman_spar', title: 'The Gatewarden\'s Blade',
    text: 'Sable practises forms at the turning of each hour, alone on the arch. She notices you watching. "You have a sword. Show me what it knows."',
    decks: ['bonegate'], kind: 'class', cond: { class: 'swordsman' }, npc: { id: 'uw_warden_sable' },
    choices: [
      { text: 'Spar with her', cost: [sta(-12)], check: { dc: 19, using: [{ martial: true }, { style: '*' }], label: 'spar' },
        outcomes: {
          crit: [{ text: 'You touch her once. Just once. She laughs, and offers to teach you the Gatewarden\'s forms.', effects: [martialXp(45, 'master'), rel('$npc', 12), honor(3)] }],
          success: [{ text: 'You lose, well. She corrects your footwork twice.', effects: [martialXp(30, 'spar'), rel('$npc', 6)] }],
          fail: [{ text: 'She disarms you in two moves and hands your sword back politely.', effects: [martialXp(12, 'spar'), hp(-5)] }],
        } },
      { text: 'Ask her about the flowing forms', outcomes: [{ text: 'She shows you how water and patience defeat iron and haste.', effects: [{ op: 'styleXp', style: 'flowing_river', amount: 20, source: 'master' }, time(1)] }] },
      { text: 'Decline', outcomes: [{ text: '"Another time." She means it.', effects: [] }] },
    ],
  },
  {
    id: 'uw_bg_class_alchemist_embalmers', title: 'The Embalmers\' Stall',
    text: 'At the Gate, embalmers prepare the newly dead for the long stair: resins, salts and oils whose recipes are guarded like crowns.',
    decks: ['bonegate'], kind: 'class', cond: { class: 'alchemist' },
    choices: [
      { text: 'Trade recipes', check: { dc: 16, using: [{ alchemy: true }, { attr: 'intellect' }], label: 'trade' },
        outcomes: { success: [{ text: 'They swap preservation secrets for your best tonic. You learn how the dead keep.', effects: [alchemyXp(35, 'mentor'), item('grave_salts')] }], fail: [{ text: 'They take your notes and give you theirs: forgeries.', effects: [alchemyXp(5, 'experiment')] }] } },
      { text: 'Buy their resins (20 gold)', cost: [gold(-20)], outcomes: [{ text: 'Sticky, dark, faintly toxic: excellent reagents.', effects: [item('reagent_pouch'), { op: 'ingredient', id: 'bloodmoss', qty: 1 }] }] },
      { text: 'Work a shift embalming', cost: [time(2)], outcomes: [{ text: 'Grim work. Good pay. The dead do not complain.', effects: [gold(18), alchemyXp(15, 'brew'), san(-3)] }] },
    ],
  },
  {
    id: 'uw_bg_class_blacksmith_hinges', title: 'The Great Hinges',
    text: 'One of the black-iron hinges of the Bonegate has groaned for a century. Today it shrieks. The Gate cannot be closed if it fails.',
    decks: ['bonegate'], kind: 'class', cond: { class: 'blacksmith' },
    choices: [
      { text: 'Forge a new pin on the spot', cost: [time(2), sta(-15)], check: { dc: 18, using: [{ smithing: true }, { attr: 'might' }], label: 'forge' },
        outcomes: { success: [{ text: 'The Gate swings silent for the first time in living memory. Sable shakes your hand.', effects: [smithXp(45, 'commission'), gold(40), fame(4), rel('uw_warden_sable', 6)] }], fail: [{ text: 'The pin cracks in the cold. You will need better iron.', effects: [smithXp(15, 'forge'), hp(-6)] }] } },
      { text: 'Grease it and quote a price', outcomes: [{ text: 'A fair quote. Sable pays half now.', effects: [gold(15), smithXp(10, 'repair')] }] },
      { text: 'Study the old smithing marks', outcomes: [{ text: 'A maker\'s mark you do not recognise: smithed by someone who knew things about metal that are lost.', effects: [smithXp(20, 'manual'), flag('uw_old_smith_mark', true)] }] },
    ],
  },
  {
    id: 'uw_bg_class_tamer_gate_raven', title: 'The Raven Post',
    text: 'A bone raven lands on the gatehouse with a letter for the surface and a broken wing. The post cannot fly without it.',
    decks: ['bonegate'], kind: 'class', cond: { class: 'beast_tamer' },
    choices: [
      { text: 'Splint the wing and soothe it', check: { dc: 14, using: BEASTLY, label: 'tend' },
        outcomes: { success: [{ text: 'It flies again, then circles back to you. It seems to like you.', effects: [encounter('bone_raven'), bond(10)] }], fail: [{ text: 'It pecks you to the bone and flaps off lopsided.', effects: [hp(-4)] }] } },
      { text: 'Have your beast carry the letter', show: { beast: { ability: 'carry' } }, outcomes: [{ text: 'The letter gets through. Kestrel the Bonecaller sends a thank-you and a fee.', effects: [gold(20), bond(10), rel('uw_kestrel_bonecaller', 5)] }] },
      { text: 'Read the letter', outcomes: [{ text: 'A dead mother to a living son: "Eat properly." You feel worse than if it were a secret.', effects: [moral(-1), san(-2)] }] },
    ],
  },
  {
    id: 'uw_bg_living_chill', title: 'The Cold Crosses Over',
    text: 'The longer you stand at the Gate, the more your breath stops fogging. The cold of the Deep is moving into you.',
    decks: ['bonegate'], kind: 'curse', cond: LIVING,
    choices: [
      { text: 'Light a lantern and keep warm', show: { itemTag: 'light' }, outcomes: [{ text: 'The warm glow holds the cold at bay.', effects: [] }] },
      { text: 'Drink at the Last Lantern (5 gold)', cost: [gold(-5)], outcomes: [{ text: 'Dorran\'s mulled wine brings the colour back.', effects: [san(3)] }] },
      { text: 'Endure it', check: { dc: 14, using: [{ attr: 'willpower' }, { attr: 'might' }], label: 'endure' },
        outcomes: { success: [{ text: 'You shake it off.', effects: [] }], fail: [{ text: 'It settles in your joints. You feel older.', effects: [age(1), sta(-10)] }] } },
    ],
  },
]);
