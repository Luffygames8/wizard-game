import { content } from '../../schemas';
import { UNDEAD, LIVING, gold, pay, hp, sta, san, cor, fame, honor, infamy, moral, prestige, influence, piety, rep, court, flag, item, time, age, loot, injury, rel, meet, encounter, schoolXp, martialXp, alchemyXp, smithXp, bond, fight, mend, log, MIGHT, WITS, SILVER, NECRO, SNEAK, NERVE, BEASTLY } from './uw';
import { legendOpen } from '../../legends/kit';

/** Duskhallow, city of the dead (deck "duskhallow"): 25 events. Living and Undead heroes see different sides of it. */
export default content('event', [
  {
    id: 'uw_dh_lantern_toll', title: 'The Lantern Toll',
    text: 'A canal-keeper in a lantern mask bars the bridge. "Every crossing burns a little light. The dead pay in memory. The warm pay in time."',
    decks: ['duskhallow'], kind: 'social',
    choices: [
      { text: 'Pay in coin instead', cost: [gold(-12)], outcomes: [{ text: 'He bites the coin, sighs, and lets you pass. Coin is a poor substitute, his eyes say.', effects: [rep(-1)] }] },
      { text: 'Give a season of your life', badge: 'Living', show: LIVING, outcomes: [{ text: 'Something warm leaves you. The lantern flares, grateful. The keeper bows low; word spreads that you paid honestly.', effects: [age(1), rep(4), court(2)] }] },
      { text: 'Give a memory', badge: 'Undead', show: UNDEAD, outcomes: [{ text: 'You surrender the smell of your mother\'s kitchen. You will not miss it. That is the worst part.', effects: [san(-6), rep(4), court(2)] }] },
      {
        text: 'Slip past in the fog', check: { dc: 15, using: SNEAK, label: 'sneak' },
        outcomes: {
          success: [{ text: 'You cross between two lanterns and are gone before the keeper turns.', effects: [] }],
          fail: [{ text: 'The lantern flares. Watchmen drag you back and fine you for theft of light.', effects: [pay(25), infamy(2), rep(-3)] }],
        },
      },
    ],
  },
  {
    id: 'uw_dh_soul_market', title: 'The Glass Market',
    text: 'Mother Quill\'s stall glitters with jars, each holding a soft grey light that presses against the glass. "Fresh from the Gate, dearie. Some still remember their names."',
    decks: ['duskhallow'], kind: 'merchant', npc: { id: 'uw_mother_quill' },
    choices: [
      { text: 'Buy a soul for your studies (40 gold)', cost: [gold(-40)], show: { school: { id: 'necromancy' } }, badge: 'Necromancy',
        outcomes: [{ text: 'You break the soul down into threads of raw death-magic. It screams quietly for an hour. You learn a great deal.', effects: [schoolXp('necromancy', 40, 'tome'), moral(-6), cor(3)] }] },
      { text: 'Buy a soul and set it free (40 gold)', cost: [gold(-40)],
        outcomes: [{ text: 'You uncork the jar on the canal steps. The light drifts toward the river, and the temple bells ring once.', effects: [moral(8), piety(6), rel('$npc', -3)] }] },
      { text: 'Sell her something of yours', badge: 'Living', show: LIVING,
        outcomes: [
          { weight: 2, text: 'She takes a sliver of your soul through a silver straw. It pays well. You feel thinner for a year.', effects: [gold(60), san(-10), { op: 'resMax', id: 'sanity', amount: -2 }] },
          { weight: 1, text: 'She takes a little too much. The world loses colour for a while.', effects: [gold(60), san(-18), injury('spirit_scar')] },
        ] },
      { text: 'Haggle over gossip instead', check: { dc: 16, using: SILVER, label: 'haggle' },
        outcomes: {
          success: [{ text: 'Over tea, Quill lets slip which Pale Court lords are buying souls in bulk, and why.', effects: [meet('uw_mother_quill'), rel('$npc', 4), flag('uw_knows_soul_buyers'), influence(2)] }],
          fail: [{ text: 'She smiles and charges you for the tea.', effects: [pay(8)] }],
        } },
    ],
  },
  {
    id: 'uw_dh_bone_throne_audience', title: 'Audience at the Bone Throne',
    text: 'Petitioners line the Hall of Ribs for days. The silent King Malcanth sits beneath a canopy of vertebrae, and Chancellor Grey reads meaning into his blinks.',
    decks: ['duskhallow'], kind: 'intrigue', cooldown: 12,
    choices: [
      { text: 'Petition for Pale Court favour', check: { dc: 18, using: [...SILVER, { meter: 'prestige', per: 0.05 }], label: 'court' },
        outcomes: {
          crit: [{ text: 'The King blinks twice. The Chancellor\'s eyebrows rise. You are named a Friend of the Throne.', effects: [court(12), influence(6), prestige(5)] }],
          success: [{ text: 'A single blink. The petition is granted, with a fee for the parchment.', effects: [court(6), influence(3), pay(15)] }],
          fail: [{ text: 'The King does not blink at all. Somehow that is worse. The courtiers turn away.', effects: [court(-4), prestige(-3)] }],
        } },
      { text: 'Present yourself as a loyal citizen of the dead', badge: 'Undead', show: UNDEAD,
        outcomes: [{ text: 'The Chancellor notes your name in the Book of the Hollow. Citizens have rights here. Guests have prices.', effects: [court(8), rep(5), time(1)] }] },
      { text: 'Watch the court and learn its factions', cost: [time(1)],
        outcomes: [{ text: 'You map who bows to whom, who blinks back, and who never looks at the throne at all.', effects: [influence(2), flag('uw_court_watched')] }] },
      { text: 'Leave before you are noticed', outcomes: [{ text: 'Wise. Courts remember faces.', effects: [] }] },
    ],
  },
  {
    id: 'uw_dh_ghost_memory', title: 'A Memory for Sale',
    text: 'A ghost in a wedding-less veil of fog offers you a vial of silver liquid. "My last memory. Drink it and see the moment of a death. Maybe it is mine. Maybe it is yours."',
    decks: ['duskhallow'], kind: 'mystery',
    choices: [
      { text: 'Drink it', check: { dc: 16, using: NERVE, label: 'memory' },
        outcomes: {
          crit: [{ text: 'You see a death you can still prevent: yours, decades away, and the mistake that leads to it.', effects: [san(-4), schoolXp('divination', 30, 'study'), flag('uw_foreseen_death'), { op: 'attr', id: 'luck', amount: 1 }] }],
          success: [{ text: 'A stranger\'s last breath, vivid as your own. You understand death a little better.', effects: [san(-6), schoolXp('*', 20, 'study')] }],
          fail: [{ text: 'The memory will not leave. You wake for weeks feeling cold hands on your throat.', effects: [san(-14), injury('nightmares')] }],
        } },
      { text: 'Help the ghost remember her own name', show: { any: [{ spell: 'tag:speak_dead' }, { school: { id: 'spirit', rank: 2 } }] }, badge: 'Spirit',
        outcomes: [{ text: '"Maren," she whispers, and fades smiling into the river mist. A priest who saw it marks you kindly.', effects: [moral(6), piety(5), schoolXp('spirit', 20)] }] },
      { text: 'Buy it to resell (10 gold)', cost: [gold(-10)],
        outcomes: [{ weight: 2, text: 'A collector in the Glass Market pays well for a fresh death.', effects: [gold(25), moral(-2)] }, { weight: 1, text: 'The vial is fog and tap water. The ghost is gone.', effects: [] }] },
      { text: 'Walk on', outcomes: [{ text: 'She fades behind you, offering it to the next passer-by.', effects: [] }] },
    ],
  },
  {
    id: 'uw_dh_living_hunted', title: 'Warm Blood in the Alleys',
    text: 'Three ghouls catch the smell of your pulse and follow you down Marrow Lane, sniffing, grinning, closing in.',
    decks: ['duskhallow'], kind: 'combat', cond: LIVING,
    choices: [
      { text: 'Fight them', outcomes: [{ text: 'Teeth and claws in the lantern-dark.', effects: [fight('grave_ghoul', [rep(1), log('The Lantern Watch drags the ghouls off. Nobody thanks you.')], [hp(-6)])] }] },
      { text: 'Throw them meat', show: { item: 'rations' }, cost: [item('rations', -1)], outcomes: [{ text: 'They fight each other over the rations while you walk briskly away.', effects: [] }] },
      { text: 'Call for the Lantern Watch', check: { dc: 14, using: [{ attr: 'charisma' }, { meter: 'reputation', key: 'faction:pale_court', per: 0.2 }], label: 'call watch' },
        outcomes: {
          success: [{ text: 'Captain Rusk himself answers, and the ghouls scatter. He eyes you: "Guests should stay in the lit streets."', effects: [meet('uw_captain_rusk'), rel('uw_captain_rusk', 2)] }],
          fail: [{ text: 'No one comes. You run, and they take a bite of your calf for the effort.', effects: [hp(-10), sta(-8)] }],
        } },
      { text: 'Cloak your warmth in illusion', show: { any: [{ spell: 'tag:veil' }, { itemTag: 'veil' }] }, badge: 'Veil',
        outcomes: [{ text: 'You go cold and grey. The ghouls sniff the air, confused, and lose interest.', effects: [] }] },
    ],
  },
  {
    id: 'uw_dh_undead_mending', title: 'Cracks in the Bone',
    text: 'Your body is wearing thin: a split along the jaw, fingers that will not close. The dead do not heal. They are mended.',
    decks: ['duskhallow'], kind: 'blessing', cond: { all: [UNDEAD, { res: { id: 'health', max: 70, pct: true } }] },
    choices: [
      { text: 'Old Haggard\'s bonewright work (30 gold)', cost: [gold(-30)], outcomes: [{ text: 'Cold rivets, black wire and a surprisingly gentle touch. You walk out whole.', effects: [hp(30), meet('uw_bonewright_haggard'), rel('uw_bonewright_haggard', 3)] }] },
      { text: 'Rub in grave salts', show: { itemTag: 'undead_heal' }, cost: [item('grave_salts', -1)], outcomes: [{ text: 'The salts hiss into the cracks and set like stone.', effects: [hp(25), san(5)] }] },
      { text: 'Perform the rite of knitting yourself', show: { school: { id: 'necromancy', rank: 2 } }, badge: 'Necromancy', check: { dc: 15, using: NECRO, label: 'rite' },
        outcomes: {
          success: [{ text: 'Death answers death. Your bones draw together.', effects: [hp(25), schoolXp('necromancy', 15)] }],
          fail: [{ text: 'The rite takes from your mind what it gives to your body.', effects: [hp(15), san(-12), cor(3)] }],
        } },
      { text: 'Ignore it', outcomes: [{ text: 'You will crack further. The dead are patient, but bodies are not.', effects: [hp(-5)] }] },
    ],
  },
  {
    id: 'uw_dh_wizard_ossuary_lecture', title: 'A Lecture Among Skulls',
    text: 'Magister Orvane is lecturing on the grammar of death to a hall of skulls. He spots your living — or recently living — mana and waves you to the front.',
    decks: ['duskhallow'], kind: 'class', cond: { class: 'wizard' }, npc: { id: 'uw_magister_orvane' },
    choices: [
      { text: 'Take notes and ask sharp questions', check: { dc: 16, using: WITS, label: 'lecture' },
        outcomes: {
          crit: [{ text: 'Orvane opens the Necromancy stacks to you personally. "A mind like yours should not waste itself on fire."', effects: [flag('magic:access:necromancy', true), schoolXp('*', 30, 'study'), rel('$npc', 8)] }],
          success: [{ text: 'The lecture reframes everything you know about mana as a debt life owes to death.', effects: [schoolXp('*', 25, 'study'), rel('$npc', 4)] }],
          fail: [{ text: 'You argue a point and lose it badly in front of three hundred skulls.', effects: [schoolXp('*', 8, 'study'), prestige(-2)] }],
        } },
      { text: 'Volunteer for his demonstration', badge: 'Living', show: LIVING,
        outcomes: [{ text: 'He stops your heart for nine seconds to show the class what leaves. You come back knowing things you cannot unknow.', effects: [hp(-15), san(-10), flag('magic:access:necromancy', true), schoolXp('*', 20, 'study')] }] },
      { text: 'Debate him on the ethics of the dead', badge: 'Undead', show: UNDEAD, check: { dc: 18, using: [{ attr: 'intellect' }, { school: 'necromancy' }], label: 'debate' },
        outcomes: {
          success: [{ text: 'The skulls rattle approvingly. Orvane offers a reduced tuition if you ever enrol.', effects: [flag('sponsor:ossuary_athenaeum', true), prestige(4)] }],
          fail: [{ text: 'He dismantles your argument with footnotes older than your death.', effects: [san(-4)] }],
        } },
      { text: 'Slip out early', outcomes: [{ text: 'Mana theory can wait. Dinner cannot.', effects: [] }] },
    ],
  },
  {
    id: 'uw_dh_alchemist_grave_salts', title: 'The Recipe for Grave Salts',
    text: 'Gravekeeper Mott stirs a cauldron of grey brine in the catacombs. "The dead can\'t drink potions, you see. So I made them a salt. Want the trick of it?"',
    decks: ['duskhallow'], kind: 'class', cond: { class: 'alchemist' }, npc: { id: 'uw_gravekeeper_mott' },
    choices: [
      { text: 'Work a shift at his cauldron', cost: [time(2), sta(-10)],
        outcomes: [{ text: 'You learn to render bone ash, bloodmoss and tears into salts that knit dead flesh. He pays in product.', effects: [alchemyXp(35, 'mentor'), item('grave_salts', 2), rel('$npc', 5)] }] },
      { text: 'Taste-test his new batch', check: { dc: 15, using: [{ alchemy: true }, { attr: 'might' }], label: 'tolerance' },
        outcomes: {
          success: [{ text: 'You name the three wrong ingredients by taste. Mott weeps with professional joy.', effects: [alchemyXp(25, 'experiment'), rel('$npc', 8), { op: 'res', id: 'toxicity', amount: 8 }] }],
          fail: [{ text: 'It is not meant for the living. Or the dead. Possibly for nobody.', effects: [{ op: 'res', id: 'toxicity', amount: 20 }, hp(-10)] }],
        } },
      { text: 'Buy bloodmoss from his stock (15 gold)', cost: [gold(-15)], outcomes: [{ text: 'Thick, dark and still faintly warm.', effects: [{ op: 'ingredient', id: 'bloodmoss', qty: 3 }] }] },
      { text: 'Decline politely', outcomes: [{ text: 'He shrugs and drinks the batch himself.', effects: [] }] },
    ],
  },
  {
    id: 'uw_dh_tamer_bone_ravens', title: 'The Raven Roost',
    text: 'Atop the Spire of Letters, Kestrel the Bonecaller feeds soot to a flock of bone ravens. One of them hops toward you and cocks a skull.',
    decks: ['duskhallow'], kind: 'class', cond: { class: 'beast_tamer' }, npc: { id: 'uw_kestrel_bonecaller' },
    choices: [
      { text: 'Earn the flock\'s trust', check: { dc: 16, using: BEASTLY, label: 'tame' },
        outcomes: {
          success: [{ text: 'The raven settles on your shoulder. Kestrel nods: it has chosen. Win it properly and it is yours.', effects: [encounter('bone_raven'), rel('$npc', 4)] }],
          fail: [{ text: 'The flock mobs you with beaks of bone. Kestrel laughs until she has to sit down.', effects: [hp(-6), rel('$npc', 2)] }],
        } },
      { text: 'Help Kestrel with the letters (a day\'s work)', cost: [time(1)],
        outcomes: [{ text: 'You learn how the dead train birds that do not eat. Your own beasts watch, learning too.', effects: [bond(15), gold(10), rel('$npc', 5)] }] },
      { text: 'Let your beast meet the ravens', show: { beastCount: { min: 1 } },
        outcomes: [{ weight: 2, text: 'An odd friendship forms between your beast and a raven with one wing of bone.', effects: [bond(20)] }, { weight: 1, text: 'Your beast panics at the smell of dry bone. It takes a day to calm.', effects: [bond(-5), time(1)] }] },
    ],
  },
  {
    id: 'uw_dh_swordsman_revenant_duel', title: 'The Duelist Who Cannot Die',
    text: 'In the Ossuary yard, a revenant duelist has fought every comer for ninety years. He cannot die, so he fights to learn. "Show me something new, and I will show you something old."',
    decks: ['duskhallow'], kind: 'class', cond: { class: 'swordsman' },
    choices: [
      { text: 'Fight him clean', check: { dc: 18, using: [{ martial: true }, { style: '*' }], label: 'duel' },
        outcomes: {
          crit: [{ text: 'You land a cut he has never seen. He bows his head off his neck in salute — then puts it back. He teaches you three forms in thanks.', effects: [martialXp(50, 'master'), honor(5), fame(4)] }],
          success: [{ text: 'A long exchange, honest steel. You learn more in an hour than in a season of drills.', effects: [martialXp(35, 'spar'), honor(3)] }],
          fail: [{ text: 'He takes you apart patiently and explains each mistake as you bleed.', effects: [martialXp(15, 'spar'), hp(-15)] }],
        } },
      { text: 'Fight him as one dead soldier to another', badge: 'Undead', show: UNDEAD,
        outcomes: [{ text: 'Neither of you holds back; neither of you can die. It goes on until dawn that never comes. You wake stronger.', effects: [martialXp(40, 'spar'), hp(-20), sta(-20)] }] },
      { text: 'Trick him with a dishonourable feint', check: { dc: 14, using: [{ attr: 'agility' }, { style: 'moonless_edge' }], label: 'feint' },
        outcomes: {
          success: [{ text: 'You win. He looks disappointed rather than beaten. Word gets around the yard.', effects: [martialXp(20, 'spar'), honor(-6), infamy(1)] }],
          fail: [{ text: 'He has seen that feint four thousand times.', effects: [hp(-10), honor(-3)] }],
        } },
      { text: 'Watch from the rail', cost: [time(1)], outcomes: [{ text: 'You study him for an afternoon. Better than nothing.', effects: [martialXp(10, 'drill')] }] },
    ],
  },
  {
    id: 'uw_dh_blacksmith_bone_forge', title: 'The Cold Forge',
    text: 'Old Haggard\'s forge burns with a blue fire that gives no heat. "Steel forged cold remembers death," he says. "Cuts ghosts. Bites wights. Want to learn?"',
    decks: ['duskhallow'], kind: 'class', cond: { class: 'blacksmith' }, npc: { id: 'uw_bonewright_haggard' },
    choices: [
      { text: 'Apprentice at the cold forge for a season', cost: [time(4)], show: { smithRank: { min: 1 } },
        outcomes: [{ text: 'You learn to quench in grave-water and temper with a dead man\'s breath. Your hands will never quite warm again.', effects: [smithXp(80, 'mentor'), rel('$npc', 10), flag('uw_cold_forge_secret')] }] },
      { text: 'Forge a blade at his anvil (iron, 20 gold)', cost: [gold(-20)], check: { dc: 17, using: [{ smithing: true }, { attr: 'might' }], label: 'forge' },
        outcomes: {
          crit: [{ text: 'The blade comes out singing in a cold voice. Haggard whistles.', effects: [{ op: 'weapon', id: 'steel_sword' }, smithXp(40, 'forge'), prestige(3)] }],
          success: [{ text: 'A sound piece of work. The dead buy such things.', effects: [{ op: 'weapon', id: 'iron_sword' }, smithXp(25, 'forge')] }],
          fail: [{ text: 'The blue fire bites your hand instead of the iron.', effects: [hp(-8), injury('frostbitten_fingers')] }],
        } },
      { text: 'Help him mend a revenant soldier', outcomes: [{ text: 'You rivet a jaw back on a man who thanks you through it. Haggard pays fair.', effects: [smithXp(15, 'repair'), gold(15), rel('$npc', 3)] }] },
    ],
  },
  {
    id: 'uw_dh_necromancers_court_recruit', title: 'An Invitation in Black Wax',
    text: 'A letter sealed with black wax finds you at the inn. "The Necromancers\' Court notes your interest in the deeper arts. Present yourself at the Hall of Hands."',
    decks: ['duskhallow'], kind: 'recruitment', once: true,
    cond: { all: [{ not: { guild: { id: 'necromancers_court' } } }, { any: [{ school: { id: 'necromancy' } }, UNDEAD, { meter: { id: 'infamy', min: 20 } }] }] },
    choices: [
      { text: 'Accept and swear the Oath of Hands', outcomes: [{ text: 'You press your palm to a wall of handprints older than kingdoms. One of them squeezes back. You are a member.', effects: [{ op: 'joinGuild', guild: 'necromancers_court' }, cor(2), court(4)] }] },
      { text: 'Bargain for better terms first', check: { dc: 17, using: SILVER, label: 'bargain' },
        outcomes: {
          success: [{ text: 'They waive your first dues and throw in a codex. They like a bargainer.', effects: [{ op: 'joinGuild', guild: 'necromancers_court' }, item('forbidden_codex'), cor(2)] }],
          fail: [{ text: 'The invitation burns in your hand. Black wax does not bargain.', effects: [hp(-4)] }],
        } },
      { text: 'Burn the letter', outcomes: [{ text: 'The smoke smells of graveyards. Somewhere, a name is crossed off a list.', effects: [honor(2), court(-2)] }] },
    ],
  },
  {
    id: 'uw_dh_court_poison', title: 'A Gift for Lord Vescher',
    text: 'Chancellor Grey presses a sealed flask into your hands. "Holy water from the surface. Lord Vescher has been disloyal. Deliver it to his table; he will not see it coming." She does not say please.',
    decks: ['duskhallow'], kind: 'intrigue', npc: { id: 'uw_chancellor_isolde' }, cond: { meter: { id: 'reputation', key: 'faction:pale_court', min: 5 } },
    choices: [
      { text: 'Deliver it', check: { dc: 16, using: SNEAK, label: 'poison' },
        outcomes: {
          success: [{ text: 'Lord Vescher drinks, smokes, and is gone. The Chancellor\'s favour is warm, for a corpse.', effects: [court(10), influence(5), moral(-12), infamy(4), rel('$npc', 8), gold(50)] }],
          fail: [{ text: 'Vescher\'s guards catch you with the flask. The Chancellor has never heard of you.', effects: [court(-8), infamy(8), hp(-12), rel('$npc', -5)] }],
        } },
      { text: 'Warn Lord Vescher instead', outcomes: [{ text: 'Vescher is grateful and dangerous. The Chancellor will find out. She always does.', effects: [moral(5), honor(3), rel('$npc', -15), influence(3), flag('uw_vescher_ally')] }] },
      { text: 'Pour it out and claim it was done', check: { dc: 18, using: [{ attr: 'charisma' }, { school: 'illusion' }], label: 'lie' },
        outcomes: {
          success: [{ text: 'Vescher falls ill of something else that very week. Luck is a courtier too.', effects: [court(5), rel('$npc', 4)] }],
          fail: [{ text: 'Vescher is seen at the opera the next night. The Chancellor\'s smile cools by several degrees.', effects: [rel('$npc', -10), court(-5)] }],
        } },
      { text: 'Refuse to her face', outcomes: [{ text: '"Of course," she says, and makes a note.', effects: [honor(2), rel('$npc', -6)] }] },
    ],
  },
  {
    id: 'uw_dh_arena_of_the_dead', title: 'The Ossuary Pit',
    text: 'Under the city lies a pit where the dead fight for sport, since no one stays dead long. The living are a delicacy for the crowd: a rare chance to see real blood.',
    decks: ['duskhallow'], kind: 'arena',
    choices: [
      { text: 'Fight a skeleton champion for the purse', outcomes: [{ text: 'Bone dust rises under the lanterns.', effects: [fight('skeleton', [gold(30), fame(3)], [hp(-5)])] }] },
      { text: 'Face a wraith in the dark round', badge: 'Hard', show: { any: [{ martialLevel: { min: 3 } }, { anySchool: { rank: 3 } }] },
        outcomes: [{ text: 'The lanterns go out one by one.', effects: [fight('wraith', [gold(70), fame(6), prestige(2)], [san(-10)])] }] },
      { text: 'Bleed for the crowd (living only)', badge: 'Living', show: LIVING,
        outcomes: [{ text: 'You cut your palm and let it drip onto the sand. The dead roar as if at a miracle. They throw coins.', effects: [hp(-12), gold(35), fame(2)] }] },
      { text: 'Bet on the bouts', cost: [gold(-15)], check: { dc: 16, using: [{ attr: 'luck' }, { school: 'divination' }], label: 'bet' },
        outcomes: { success: [{ text: 'Your skeleton keeps its head. You double your money.', effects: [gold(30)] }], fail: [{ text: 'Your wraith is exorcised in round one.', effects: [] }] } },
      { text: 'Watch and leave', outcomes: [{ text: 'Even the dead get bored of it eventually. Not tonight.', effects: [] }] },
    ],
  },
  {
    id: 'uw_dh_morrowen_vigil', title: 'The Vigil of Morrowen',
    text: 'In the Temple of the Quiet Hour, Sister Ashveil sings the newly dead their names. She asks if you will keep the vigil with her through the long night.',
    decks: ['duskhallow'], kind: 'blessing', npc: { id: 'uw_sister_ashveil' },
    choices: [
      { text: 'Keep the vigil all night', cost: [time(2)],
        outcomes: [{ text: 'You sing until your throat is raw. At dawn — or what passes for it — the temple is full of the quietly remembered.', effects: [piety(10), moral(4), mend(15), rel('$npc', 6)] }] },
      { text: 'Ask the dead a question through her', badge: 'Living', show: LIVING, cost: [gold(-10)],
        outcomes: [{ weight: 2, text: 'A dead voice tells you where it buried its savings, up on the surface. It no longer needs them.', effects: [flag('uw_buried_coin'), { op: 'schedule', event: 'uw_rg_buried_coin', inSeasons: 1 }] }, { weight: 1, text: 'The dead voice only weeps.', effects: [san(-4)] }] },
      { text: 'Lend your voice to the hymn', show: { school: { id: 'sound' } }, badge: 'Sound',
        outcomes: [{ text: 'Your magic carries the hymn to the river. Souls rise from the ash to listen.', effects: [schoolXp('sound', 25), piety(8), rel('$npc', 4)] }] },
      { text: 'Make an offering and leave', cost: [gold(-5)], outcomes: [{ text: 'A small coin in a small bowl. Morrowen notices small things.', effects: [piety(3)] }] },
    ],
  },
  {
    id: 'uw_dh_debt_of_the_dead', title: 'An Unpaid Debt',
    text: 'A revenant baker stops you: "I died owing a man in Aldermere twenty gold. It sits on me like a stone. Take him this, and tell him I was honest, in the end."',
    decks: ['duskhallow'], kind: 'npc', cond: { not: { flag: 'uw_bakers_debt' } },
    choices: [
      { text: 'Promise to deliver it', outcomes: [{ text: 'He presses twenty gold and a burnt sugar-loaf into your hands. Both weigh more than they should.', effects: [gold(20), flag('uw_bakers_debt', true), honor(2)] }] },
      { text: 'Take the gold and keep it', outcomes: [{ text: 'He will never know. Unless the dead talk to each other. They do, constantly.', effects: [gold(20), flag('uw_bakers_debt', 'kept'), honor(-6), moral(-5), rep(-2)] }] },
      { text: 'Pay the debt from your own purse and let him rest', cost: [gold(-20)],
        outcomes: [{ text: 'He sighs, the stone lifts, and his body simply... stops. The street goes quiet with respect.', effects: [moral(8), piety(8), rep(5), flag('uw_bakers_debt', 'paid')] }] },
      { text: 'Decline', outcomes: [{ text: 'He nods. The dead are used to waiting.', effects: [] }] },
    ],
  },
  {
    id: 'uw_dh_lich_whispers', title: 'The Gospel of the Undying',
    text: 'Robed figures preach on the canal steps: "The Ascendant rises! The surface will die, and all will be equal in the dark!" The crowd of dead listens far too intently.',
    decks: ['duskhallow'], kind: 'calamity', cond: legendOpen('lich_ascendant'),
    choices: [
      { text: 'Break up the sermon', outcomes: [{ text: 'An acolyte draws a dagger of black glass.', effects: [fight('lich_acolyte', [court(4), fame(3)], [hp(-8)])] }] },
      { text: 'Turn the crowd with a counter-sermon', check: { dc: 18, using: [{ attr: 'charisma' }, { meter: 'piety', key: 'morrowen', per: 0.2 }], label: 'sermon' },
        outcomes: {
          success: [{ text: 'Morrowen\'s dead do not need a new master, you remind them. The crowd jeers the preachers away.', effects: [piety(5), rep(4)] }],
          fail: [{ text: 'They jeer you instead. One of them takes your name.', effects: [flag('uw_lich_marked')] }],
        } },
      { text: 'Listen, and take a pamphlet', outcomes: [{ text: 'The Ascendant promises an end to hunger, to rot, to the living. Some of it is persuasive. That is the horror.', effects: [cor(3), flag('uw_lich_pamphlet'), schoolXp('necromancy', 10, 'tome')] }] },
      { text: 'Report them to the Pale Court', outcomes: [{ text: 'The Court thanks you for the names. The preachers are gone by morning. So, oddly, is one of the Court\'s own lords.', effects: [court(6)] }] },
    ],
  },
  {
    id: 'uw_dh_canal_reliquary', title: 'Something in the Canal',
    text: 'At low ash, a gilded corner pokes out of the canal silt: a reliquary, chained shut, sunk deliberately.',
    decks: ['duskhallow'], kind: 'artifact', rarity: 'uncommon',
    choices: [
      { text: 'Haul it out and break the chains', check: { dc: 16, using: MIGHT, label: 'haul' },
        outcomes: {
          success: [{ text: 'Inside, wrapped in a shroud: grave goods older than the city.', effects: [loot('loot_undead'), loot('loot_t3')] }],
          fail: [{ text: 'The chains were a ward. Something cold bites before the lid shuts again.', effects: [hp(-10), cor(4), loot('loot_undead')] }],
        } },
      { text: 'Read the wards before you touch it', show: { any: [{ school: { id: 'warding' } }, { school: { id: 'runecraft' } }, { school: { id: 'necromancy' } }] }, badge: 'Arcana',
        outcomes: [{ text: 'The wards keep something IN. You unpick them carefully, take the gold and leave the bones sealed.', effects: [loot('loot_t3'), schoolXp('*', 15)] }] },
      { text: 'Tell the Lantern Watch', outcomes: [{ text: 'Captain Rusk thanks you, and the reliquary vanishes into the Court\'s vaults. A small reward follows.', effects: [gold(15), court(3), rel('uw_captain_rusk', 3)] }] },
    ],
  },
  {
    id: 'uw_dh_beggar_shade', title: 'The Nameless Shade',
    text: 'A shade with no face tugs your sleeve. "Please. I have forgotten my name. Lend me one. Any one. Yours, perhaps?"',
    decks: ['duskhallow'], kind: 'social',
    choices: [
      { text: 'Give it a name you make up', outcomes: [{ text: '"Tobin." It tries the name on, delighted. A face slowly forms.', effects: [moral(4), piety(3)] }] },
      { text: 'Lend it your own name for a while', outcomes: [{ text: 'It leaves wearing your name. For a season, people call you "you there".', effects: [moral(6), fame(-3), san(-3), flag('uw_name_lent')] }] },
      { text: 'Take it to Sister Ashveil', cost: [time(1)], outcomes: [{ text: 'She sings it back its true name: Ilsabet, a weaver. It weeps without eyes. The Sister remembers your kindness.', effects: [moral(5), piety(6), rel('uw_sister_ashveil', 5)] }] },
      { text: 'Shake it off', outcomes: [{ text: 'It drifts to the next sleeve.', effects: [] }] },
    ],
  },
  {
    id: 'uw_dh_bone_rot', title: 'Bone Rot',
    text: 'A grey mould is spreading through the tenements of the Lower Ossuary. The dead it touches crumble to powder. The living are spared — and suspected.',
    decks: ['duskhallow'], kind: 'curse', rarity: 'uncommon',
    choices: [
      { text: 'Brew a cure with Mott', show: { alchemyRank: { min: 2 } }, badge: 'Alchemy', check: { dc: 17, using: [{ alchemy: true }, { attr: 'intellect' }], label: 'cure' },
        outcomes: {
          success: [{ text: 'A wash of salt and bloodmoss stops the rot. The Lower Ossuary chants your name.', effects: [alchemyXp(40, 'experiment'), rep(8), fame(4), rel('uw_gravekeeper_mott', 6)] }],
          fail: [{ text: 'The wash slows the rot but costs you a season of reagents.', effects: [alchemyXp(15, 'experiment'), pay(20)] }],
        } },
      { text: 'Burn out the mould with purifying magic', show: { spell: 'tag:purify' }, badge: 'Purify',
        outcomes: [{ text: 'The mould smokes away. So does a little of every dead thing nearby, who forgive you, mostly.', effects: [rep(4), schoolXp('*', 15)] }] },
      { text: 'Stay away from the tenements', badge: 'Undead', show: UNDEAD, outcomes: [{ text: 'Prudent. A neighbour of yours is not so lucky.', effects: [san(-4)] }] },
      { text: 'Help carry out the crumbling', outcomes: [
        { cond: UNDEAD, text: 'You carry the powdering dead to the river. A spot of grey appears on your wrist.', effects: [moral(4), hp(-12), rep(3)] },
        { cond: LIVING, text: 'Your warm hands are welcome, though the dead mutter that the living brought the rot.', effects: [moral(4), sta(-10), rep(2)] },
      ] },
    ],
  },
  {
    id: 'uw_dh_warm_hand_tavern', title: 'The Warm Hand',
    text: 'The only tavern in Duskhallow that serves the living. The beer is warm, the fire is real, and the gossip is the best in the Deep.',
    decks: ['duskhallow'], kind: 'rumor',
    choices: [
      { text: 'Buy a round and listen (10 gold)', cost: [gold(-10)],
        outcomes: [
          { weight: 2, text: 'A drunk embalmer swears there is a sunken barge full of grave gold in the River of Ash.', effects: [flag('uw_rumor_barge', true), rep(1)] },
          { weight: 2, text: 'A clerk lets slip that the Pale Court is quietly short of soldiers, and hiring.', effects: [{ op: 'offerContract', contract: 'uw_c_lantern_patrol' }] },
          { weight: 1, text: 'A pilgrim whispers that the Bonegate stones are cracking.', effects: [flag('uw_rumor_gate_cracks', true)] },
        ] },
      { text: 'Arm-wrestle the revenant regulars', check: { dc: 17, using: MIGHT, label: 'wrestle' },
        outcomes: { success: [{ text: 'You win, and the arm comes off. Everyone agrees it counts.', effects: [gold(20), fame(2)] }], fail: [{ text: 'He does not tire. He does not feel pain. He wins.', effects: [sta(-10)] }] } },
      { text: 'Warm yourself by the real fire', badge: 'Living', show: LIVING, outcomes: [{ text: 'An hour of honest warmth in the land of the cold. You feel more alive than you have in weeks.', effects: [san(8), sta(8)] }] },
    ],
  },
  {
    id: 'uw_dh_counterfeit_writs', title: 'Papers, Cheap',
    text: 'Oboll the Ferryman leans from his barge. "Writs of passage. Pale Court seals. Look real as bone. Twenty gold, and I never saw you."',
    decks: ['duskhallow'], kind: 'crime', npc: { id: 'uw_ferryman_oboll' },
    choices: [
      { text: 'Buy a writ (20 gold)', cost: [gold(-20)],
        outcomes: [{ weight: 3, text: 'The seal is perfect. You do not ask whose hand made it.', effects: [item('underworld_writ'), infamy(2)] }, { weight: 1, text: 'The ink runs the moment it is damp. You have bought wet paper.', effects: [] }] },
      { text: 'Buy a veil for the surface (45 gold)', badge: 'Undead', show: UNDEAD, cost: [gold(-45)],
        outcomes: [{ text: 'A veil amulet, warm to the touch, stolen from who knows whom. Up there, it will make you look alive.', effects: [item('veil_amulet'), infamy(3)] }] },
      { text: 'Report him to the Lantern Watch', outcomes: [{ text: 'Oboll is fined, not hanged. He will remember you on every canal in the city.', effects: [court(4), honor(2), rel('$npc', -20)] }] },
      { text: 'Ask what else he carries', check: { dc: 15, using: SILVER, label: 'charm' },
        outcomes: { success: [{ text: 'Oboll warms to you. "Need a ride down the River sometime, you ask for me."', effects: [rel('$npc', 8), meet('uw_ferryman_oboll'), flag('uw_oboll_ferry', true)] }], fail: [{ text: '"Questions cost double," he reminds you, and poles away.', effects: [] }] } },
    ],
  },
  {
    id: 'uw_dh_census', title: 'The Census of Bones',
    text: 'Pale Court clerks are going door to door with ledgers of bone-paper, recording every resident: citizen, guest, or contraband.',
    decks: ['duskhallow'], kind: 'social', cooldown: 16,
    choices: [
      { text: 'Register as a citizen of the dead', badge: 'Undead', show: UNDEAD, cost: [gold(-5)], outcomes: [{ text: 'Your name goes in the Book of the Hollow. Citizens pay less, and are owed more.', effects: [court(5), rep(5), flag('uw_citizen', true)] }] },
      { text: 'Register as a living guest (15 gold)', badge: 'Living', show: LIVING, cost: [gold(-15)], outcomes: [{ text: 'A guest token, a stern warning about biting, and the Watch now knows your face kindly.', effects: [rep(4), court(2)] }] },
      { text: 'Hide from the clerks', check: { dc: 14, using: SNEAK, label: 'hide' },
        outcomes: { success: [{ text: 'You stay off the books. Freedom has a price: nobody owes you anything either.', effects: [] }], fail: [{ text: 'Caught behind a wardrobe. Fined for evasion, recorded as contraband.', effects: [pay(20), infamy(3), rep(-4)] }] } },
      { text: 'Bribe a clerk to register a false name (25 gold)', cost: [gold(-25)], outcomes: [{ text: 'On the books you are now "Meriwyn Ashe, deceased, potter". Useful, someday.', effects: [infamy(2), flag('uw_false_name', true)] }] },
    ],
  },
  {
    id: 'uw_dh_ossuary_exam_cheat', title: 'Answers from the Grave',
    text: 'A student of the Ossuary Athenaeum offers you the answers to the next exam, whispered to him by the ghost of the professor who wrote it.',
    decks: ['duskhallow', 'academy:ossuary_athenaeum'], kind: 'class', cond: { enrolled: 'ossuary_athenaeum' },
    choices: [
      { text: 'Buy the answers (20 gold)', cost: [gold(-20)],
        outcomes: [{ weight: 2, text: 'The answers are right. Your conscience is wrong.', effects: [{ op: 'credits', amount: 3 }, honor(-4)] }, { weight: 1, text: 'The professor\'s ghost was listening. Misconduct is recorded.', effects: [flag('misconduct:cheating', true)] }] },
      { text: 'Report him', outcomes: [{ text: 'Magister Orvane thanks you coolly. Students will not.', effects: [prestige(3), rel('uw_magister_orvane', 4), flag('uw_snitch', true)] }] },
      { text: 'Ask the ghost yourself to tutor you honestly', show: { spell: 'tag:speak_dead' }, badge: 'Speak Dead',
        outcomes: [{ text: 'The dead professor is delighted anyone asked. He teaches all night, for free.', effects: [{ op: 'credits', amount: 2 }, schoolXp('*', 25, 'study')] }] },
      { text: 'Study instead', cost: [time(1)], outcomes: [{ text: 'Old-fashioned. Effective.', effects: [schoolXp('*', 12, 'study')] }] },
    ],
  },
  {
    id: 'uw_dh_shadow_cat_alley', title: 'Eyes in the Ossuary Alleys',
    text: 'A cat made of shadow and two green coals follows you through the bone alleys, vanishing every time you turn around.',
    decks: ['duskhallow'], kind: 'beast',
    choices: [
      { text: 'Leave out a saucer and wait', cost: [time(1)], check: { dc: 15, using: BEASTLY, label: 'coax' },
        outcomes: { success: [{ text: 'It drinks, and does not leave. It is watching you, deciding.', effects: [encounter('shadow_cat')] }], fail: [{ text: 'It takes the saucer. The saucer. Not the milk.', effects: [] }] } },
      { text: 'Follow it', check: { dc: 16, using: SNEAK, label: 'follow' },
        outcomes: {
          success: [{ text: 'It leads you to a forgotten crypt and sits on a loose stone, looking smug.', effects: [loot('loot_t3'), encounter('shadow_cat')] }],
          fail: [{ text: 'You follow it into a Lantern Watch barracks. Awkward.', effects: [pay(10), rep(-1)] }],
        } },
      { text: 'Ignore it', outcomes: [{ text: 'It is offended. You find your boots full of soot in the morning.', effects: [] }] },
    ],
  },
]);
