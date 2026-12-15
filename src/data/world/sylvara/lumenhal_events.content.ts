import { content } from '../../schemas';
import { hiddenDeed } from '../../standing/witness';
import { rep, court, fame, honor, morality, prestige, infamy, influence, piety, gold, pay, hp, sta, san, corrupt, tox, time, flag, item, ing, potion, loot, rel, meet, encounter, bond, egg, fight, schoolXp, martialXp, styleXp, alchemyXp, smithXp, CHA, WIT, AGI, WIL, LUCK, COURTLY, BEASTLY, FIGHT, CLIMB, HERBAL, ELFKIN } from './fx';
import { anyLegendReached } from '../../legends/kit';

/** Lumenhal (city, T2): elven court, Starlight Conservatory, Beastmasters' Lodge, temple of Verdana. Deck = "lumenhal". */
export default content('event', [
  // ------------------------------------------------------------ class events (one per core class)
  {
    id: 'sy_lum_star_archive', title: 'The Star Archive', kind: 'class', decks: ['lumenhal'], cond: { class: 'wizard' },
    text: 'The elves keep their astromancy in a hollow tree a hundred feet tall, shelves spiralling up into the dark. An archivist eyes your robes. "Outsiders may read. Outsiders may not copy."',
    choices: [
      { text: 'Read quietly for a season\'s worth of evenings', cost: [time(1)], outcomes: [
        { text: 'Elven star-charts rearrange how you think about mana. Slowly, it clicks.', effects: [schoolXp(30, '*', 'study'), san(-3)] }] },
      { text: 'Copy a chart anyway, under your sleeve', check: { dc: 16, using: [{ attr: 'agility' }, { school: 'illusion' }], label: 'stealth' }, outcomes: {
        success: [{ text: 'The copy is yours, and the archivist none the wiser.', effects: [schoolXp(45, '*', 'tome'), ...hiddenDeed(-4, 0.2, { reputation: -6 })] }],
        fail: [{ text: 'The archivist\'s hand closes on your wrist. You are banned and the court hears of it.', effects: [court(-10), rep(-5), infamy(3)] }] } },
      { text: 'Ask the exiled astromancer upstairs for a lesson', badge: 'Divination', show: { school: { id: 'divination' } },
        cost: [gold(-15)], outcomes: [
          { text: 'Vaelith reads your stars, then teaches you to read them yourself. It is not comforting.', effects: [schoolXp(40, 'divination', 'mentor'), meet('sy_vaelith'), rel('sy_vaelith', 6), san(-5)] }] },
      { text: 'Leave the archive to the elves', outcomes: [{ text: 'You walk out into the lantern-light, a little less learned.', effects: [] }] },
    ],
  },
  {
    id: 'sy_lum_poisoned_courtier', title: 'Suspected of Poisoning', kind: 'class', decks: ['lumenhal'], cond: { class: 'alchemist' },
    text: 'A courtier of House Thessaly collapses at a feast, lips blue. Someone remembers the human alchemist who sold tonics at the gate that morning. Wardens are coming for you.',
    choices: [
      { text: 'Diagnose the poison yourself, in front of everyone', check: { dc: 16, using: [{ alchemy: true }, { attr: 'intellect' }, { school: 'healing' }], label: 'diagnose' }, outcomes: {
        crit: [{ text: 'Nightshade in elven wine, not your tonic. You save the courtier and name the culprit\'s vintage.', effects: [court(10), prestige(8), alchemyXp(35, 'discovery'), fame(3)] }],
        success: [{ text: 'You prove your tonic clean and stabilise the courtier. The court grudgingly thanks you.', effects: [court(6), alchemyXp(25, 'discovery')] }],
        fail: [{ text: 'Your diagnosis is wrong. The courtier lives, but your name is mud and your stall is closed.', effects: [court(-8), rep(-6), infamy(4)] }] } },
      { text: 'Give them your antidote and hope', show: { potion: 'antidote' }, cost: [potion('antidote', -1)], outcomes: [
        { weight: 3, text: 'Colour returns to the courtier\'s face. Suspicion lingers, but so does gratitude.', effects: [court(4), morality(3)] },
        { weight: 1, text: 'The antidote does nothing. It was never a common poison.', effects: [court(-3)] }] },
      { text: 'Slip out of the city before the wardens arrive', check: { dc: 14, using: AGI, label: 'flee' }, outcomes: {
        success: [{ text: 'You are gone by dusk. Flight looks like guilt.', effects: [rep(-8), infamy(5), time(1)] }],
        fail: [{ text: 'Caught at the root-gate with a pack full of vials.', effects: [infamy(8), pay(40), rep(-10)] }] } },
    ],
  },
  {
    id: 'sy_lum_bladedancer', title: 'The Bladedancer on the Root-Bridge', kind: 'class', decks: ['lumenhal'], cond: { class: 'swordsman' },
    text: 'An elf in silver silks blocks the narrow root-bridge, a slender blade resting on her shoulder. "Humans swing swords like axes. Show me I am wrong." The drop below is very long.',
    choices: [
      { text: 'Accept the duel', check: { dc: 17, using: [{ martial: true }, { attr: 'agility' }, { style: 'gale_step' }, { style: 'flowing_river' }], label: 'duel' }, outcomes: {
        crit: [{ text: 'Your last cut stops a hair from her throat. She bows deeply, and teaches you a step her people never share.', effects: [martialXp(45, 'spar'), styleXp('gale_step', 20), fame(4), court(5)] }],
        success: [{ text: 'A clean win. She laughs, sheathes and buys you wine.', effects: [martialXp(35, 'spar'), fame(2)] }],
        partial: [{ text: 'You trade cuts until both of you are bleeding. A draw, and a grudging nod.', effects: [martialXp(20, 'spar'), hp(-8)] }],
        fail: [{ text: 'She disarms you and your sword spins down into the dark. You find it hours later in a moss pool.', effects: [martialXp(10, 'spar'), hp(-6), time(1), fame(-1)] }] } },
      { text: 'Fight her style with yours: patient, rooted, immovable', badge: 'Iron Mountain', show: { style: { id: 'iron_mountain' } }, check: { dc: 15, using: [{ style: 'iron_mountain' }, { attr: 'might' }], label: 'duel' }, outcomes: {
        success: [{ text: 'She dances; you do not move. She tires first.', effects: [styleXp('iron_mountain', 30), honor(2)] }],
        fail: [{ text: 'A bridge is a bad place to be immovable. You nearly go over.', effects: [hp(-10), san(-3)] }] } },
      { text: 'Decline politely and go around', outcomes: [{ text: 'The long way takes the afternoon. Watching elves smirk.', effects: [time(1), honor(-1)] }] },
    ],
  },
  {
    id: 'sy_lum_iron_in_the_boughs', title: 'Iron in the Boughs', kind: 'class', decks: ['lumenhal'], cond: { class: 'blacksmith' },
    text: 'A warden\'s moonsteel glaive has cracked, and no elf in Lumenhal will touch a hammer. Captain Myrren needs it mended by the night patrol, but cold iron may not touch the living trees.',
    npc: { id: 'sy_myrren' },
    choices: [
      { text: 'Work cold, by hand, on a stone outside the city', cost: [time(1), sta(-10)], check: { dc: 16, using: [{ smithing: true }, { attr: 'might' }], label: 'repair' }, outcomes: {
        success: [{ text: 'The seam closes clean. Myrren tests the edge on a falling leaf and says nothing, which from her is praise.', effects: [smithXp(35, 'repair'), rel('$npc', 10), court(4), gold(25)] }],
        partial: [{ text: 'It holds, for now. She pays half.', effects: [smithXp(20, 'repair'), gold(12)] }],
        fail: [{ text: 'The crack runs further. Myrren takes the pieces back without a word.', effects: [smithXp(8, 'repair'), rel('$npc', -8)] }] } },
      { text: 'Offer to reforge it into something better', badge: 'Smith', show: { smithRank: { min: 3 } }, cost: [time(2)], outcomes: [
        { text: 'You rebuild the glaive around a moonsteel core. Every warden on the boughs hears of it.', effects: [smithXp(50, 'masterpiece'), rel('$npc', 15), court(8), prestige(6)] }] },
      { text: 'Refuse: an elf can learn to hold a hammer', outcomes: [{ text: 'Myrren\'s eyes narrow. The wardens will remember this.', effects: [rel('$npc', -6), honor(1)] }] },
    ],
  },
  {
    id: 'sy_lum_netted_moth', title: 'The Netted Moth', kind: 'class', decks: ['lumenhal'], cond: { class: 'beast_tamer' }, cooldown: 16,
    text: 'In a lamplighter\'s net hangs a moon moth the size of a shield, one wing torn, dusting the street with silver. The lamplighter wants to sell its wing-scales to a perfumer.',
    choices: [
      { text: 'Buy the moth and tend its wing', cost: [gold(-30)], outcomes: [
        { text: 'You splint the wing with reed and patience. It does not leave. It watches you, and waits.', effects: [encounter('moon_moth'), morality(3), { op: 'tame', beast: 'moon_moth', dcMod: -4 }] }] },
      { text: 'Calm it and cut it free before the lamplighter can object', check: { dc: 15, using: BEASTLY, label: 'calm' }, outcomes: {
        success: [{ text: 'It drifts up into the boughs, then circles back. It will find you again.', effects: [encounter('moon_moth'), rep(-2), morality(4)] }],
        fail: [{ text: 'It panics and the lamplighter shouts for the wardens.', effects: [pay(15), rep(-4)] }] } },
      { text: 'Let your beasts\' scent soothe it', badge: 'Bond', show: { beast: { element: 'spirit' } }, outcomes: [
        { text: 'Your companion hums to it. The moth stills, and the lamplighter lets it go for a song.', effects: [encounter('moon_moth'), bond(10)] }] },
      { text: 'Walk on. Not every beast is yours to save.', outcomes: [{ text: 'You hear the wing tear as you turn the corner.', effects: [morality(-2)] }] },
    ],
  },
  // ------------------------------------------------------------ court & politics
  {
    id: 'sy_lum_court_audience', title: 'An Audience at Court', kind: 'intrigue', decks: ['lumenhal'], npc: { id: 'sy_aelindra' },
    text: 'The Sylvan Court sits in a ring of living thrones grown from one great oak. High Speaker Aelindra will hear a petition from an outsider today: one, briefly.',
    choices: [
      { text: 'Petition for the right to trade and travel freely', check: { dc: 16, using: COURTLY, label: 'persuade' }, outcomes: {
        success: [{ text: 'A seal of green wax. Doors in Sylvara open a little wider.', effects: [court(8), rep(5), meet('sy_aelindra'), rel('$npc', 5)] }],
        partial: [{ text: 'The Speaker listens, says "We shall consider it," and does not.', effects: [meet('sy_aelindra')] }],
        fail: [{ text: 'You trip over a form of address older than your kingdom. The court titters.', effects: [court(-5), prestige(-2)] }] } },
      { text: 'Present your letter of introduction', show: { item: 'letter_of_introduction' }, cost: [item('letter_of_introduction', -1)], outcomes: [
        { text: 'The letter is read aloud. The Speaker inclines her head a full inch.', effects: [court(12), meet('sy_aelindra'), rel('$npc', 10), influence(3)] }] },
      { text: 'Greet her in the old tongue, as kin', badge: 'Elf', show: ELFKIN, outcomes: [
        { text: '"A child of the trees, at last." The court relaxes.', effects: [court(8), rel('$npc', 8), meet('sy_aelindra')] }] },
      { text: 'Bring a gift worthy of the court', show: { item: 'fine_wine' }, cost: [item('fine_wine', -1)], outcomes: [
        { text: 'Fine vintage, poured into crystal. Even elves have weaknesses.', effects: [court(6), rel('$npc', 6), meet('sy_aelindra')] }] },
      { text: 'Watch from the gallery instead', outcomes: [{ text: 'You learn who sits near whom, and who does not look at whom.', effects: [time(1), influence(1)] }] },
    ],
  },
  {
    id: 'sy_lum_house_feud', title: 'Ilvaren and Thessaly', kind: 'intrigue', decks: ['lumenhal'], npc: { id: 'sy_ilvaren' },
    text: 'House Ilvaren keeps the star-lanterns; House Thessaly keeps the roots. They have quarrelled for two hundred years. Lord Cassiel Ilvaren invites you to a private garden and asks which side you are on.',
    choices: [
      { text: 'Side with Ilvaren: they pay well', outcomes: [
        { text: 'A purse, a smile, and a promise of more. Thessaly will know by morning.', effects: [gold(40), rel('$npc', 10), meet('sy_ilvaren'), court(-4), flag('sy_ilvaren_ally')] }] },
      { text: 'Carry his words to Thessaly instead', check: { dc: 15, using: [{ attr: 'charisma' }, { attr: 'luck' }], label: 'intrigue' }, outcomes: {
        success: [{ text: 'Thessaly rewards your honesty, and Cassiel never learns who talked.', effects: [court(6), influence(4), honor(-2)] }],
        fail: [{ text: 'Cassiel learns exactly who talked.', effects: [rel('sy_ilvaren', -20), court(2), flag('sy_ilvaren_enemy')] }] } },
      { text: 'See through his glamour to what he really wants', badge: 'Mind', show: { any: [{ school: { id: 'mind' } }, { beast: { ability: 'detect_lies' } }] }, outcomes: [
        { text: 'He does not want Thessaly\'s ruin. He wants the High Speaker\'s seat. Useful to know.', effects: [influence(5), flag('sy_ilvaren_secret')] }] },
      { text: 'Refuse to take sides', outcomes: [{ text: '"How very... human of you." You are not invited back.', effects: [honor(2), rel('sy_ilvaren', -4)] }] },
    ],
  },
  {
    id: 'sy_lum_dwarf_envoy', title: 'The Envoy by the Door', kind: 'social', decks: ['lumenhal'], npc: { id: 'sy_orrin' },
    text: 'Orrin Deeprow, envoy of the Deep Holds, has been seated by the door at court for three seasons. He catches your sleeve. "You walk between peoples. Help me make them listen."',
    choices: [
      { text: 'Argue his case at court', check: { dc: 17, using: COURTLY, label: 'diplomacy' }, outcomes: {
        success: [{ text: 'The timber treaty is signed. The dwarves are grateful; the elves, less so.', effects: [meter_rep('faction:deep_holds', 12), court(-3), influence(5), rel('$npc', 12), meet('sy_orrin')] }],
        fail: [{ text: 'Your speech offends both parties at once. A rare talent.', effects: [court(-5), rel('$npc', -3)] }] } },
      { text: 'Teach him elven etiquette over a long dinner', cost: [gold(-15), time(1)], outcomes: [
        { text: 'He learns to bow the right way. Next season he is seated three thrones closer.', effects: [rel('$npc', 15), meet('sy_orrin'), meter_rep('faction:deep_holds', 6)] }] },
      { text: 'Tell him the elves will never treat with dwarves', outcomes: [{ text: 'He grunts. "Then the axes will treat with the trees."', effects: [court(2), rel('$npc', -8)] }] },
    ],
  },
  {
    id: 'sy_lum_outsider_watched', title: 'Watched', kind: 'npc', decks: ['lumenhal'], cond: { not: ELFKIN },
    text: 'For two days the same green-cloaked warden has been three steps behind you. Today she is waiting at your inn door.',
    npc: { id: 'sy_myrren' },
    choices: [
      { text: 'Invite her in and answer every question', cost: [time(1)], outcomes: [
        { text: 'An hour of questions. When she leaves, she nods. The shadow does not return.', effects: [rel('$npc', 8), meet('sy_myrren'), rep(3)] }] },
      { text: 'Give her the slip', check: { dc: 18, using: [{ attr: 'agility' }, { school: 'illusion' }, { itemTag: 'veil', bonus: 4 }], label: 'stealth' }, outcomes: {
        success: [{ text: 'You vanish into the root-markets. She will be furious, and impressed.', effects: [rel('$npc', -4), fame(1)] }],
        fail: [{ text: 'She is waiting at the end of the alley. "Interesting choice."', effects: [rel('$npc', -10), infamy(2)] }] } },
      { text: 'Show her you have nothing to hide by asking to patrol with her', badge: 'Honor', show: { meter: { id: 'honor', min: 25 } }, outcomes: [
        { text: 'A night on the boughs together. By dawn she calls you by name.', effects: [rel('$npc', 15), meet('sy_myrren'), court(4), sta(-8)] }] },
    ],
  },
  {
    id: 'sy_lum_poet_duel', title: 'A Duel of Verses', kind: 'social', decks: ['lumenhal'], npc: { id: 'sy_lyssa' },
    text: 'At a moonlit salon, the poet Lyssa Thornwhistle points her goblet at you. "The outsider will answer my verse, or admit humans have no poetry." The room turns.',
    choices: [
      { text: 'Answer her verse', check: { dc: 15, using: [{ attr: 'charisma' }, { attr: 'intellect' }, { school: 'sound' }], label: 'perform' }, outcomes: {
        crit: [{ text: 'Your couplet is quoted in the court by morning.', effects: [fame(5), prestige(6), rel('$npc', 10), meet('sy_lyssa')] }],
        success: [{ text: 'Applause, and a wink from Lyssa.', effects: [fame(2), prestige(3), rel('$npc', 6), meet('sy_lyssa')] }],
        fail: [{ text: 'You rhyme "tree" with "tree". The room will remember.', effects: [prestige(-4), fame(1)] }] } },
      { text: 'Let your beast perform instead', badge: 'Beast', show: { beastCount: { min: 1 } }, outcomes: [
        { weight: 2, text: 'It is undignified, delightful, and wins the room.', effects: [fame(2), bond(6)] },
        { weight: 1, text: 'Your beast eats the salon\'s centrepiece. You are asked to leave.', effects: [prestige(-2), pay(10)] }] },
      { text: 'Admit it gracefully and buy her a drink', cost: [gold(-8)], outcomes: [{ text: 'She is disarmed. "You may be the first honest human I have met."', effects: [rel('$npc', 8), meet('sy_lyssa'), honor(1)] }] },
    ],
  },
  {
    id: 'sy_lum_feast_long_memory', title: 'The Feast of Long Memory', kind: 'social', decks: ['lumenhal'], rarity: 'uncommon', cond: { season: 'autumn' },
    text: 'Once a year, the elves recite the deeds of every outsider who mattered to the forest. Tonight, the Remembrancer reaches the letter of your name.',
    choices: [
      { text: 'Stand and hear your deeds', show: { meter: { id: 'fame', min: 50 } }, outcomes: [
        { cond: { meter: { id: 'morality', min: 0 } }, text: 'Your deeds are recited with warmth. Elves you have never met raise their cups.', effects: [court(8), rep(6), prestige(5)] },
        { cond: { meter: { id: 'morality', max: -1 } }, text: 'The Remembrancer recites your deeds flatly. Every one of them. Some faces turn cold.', effects: [court(-6), infamy(2)] }] },
      { text: 'Ask for a deed to be added: a forest debt you paid', badge: 'Verdana', show: { meter: { id: 'piety', key: 'verdana', min: 25 } }, outcomes: [
        { text: 'The priestess confirms it. Your name enters the long memory.', effects: [court(10), piety(5), fame(3)] }] },
      { text: 'Eat, drink, and stay out of it', cost: [gold(-5)], outcomes: [{ text: 'Elven wine is very strong.', effects: [san(5), sta(-5)] }] },
    ],
  },
  // ------------------------------------------------------------ fae, faith, mystery
  {
    id: 'sy_lum_fae_masquerade', once: true, title: 'The Masked Guest', kind: 'mystery', decks: ['lumenhal'], rarity: 'uncommon', cond: { time: ['dusk', 'night'] },
    text: 'At a masquerade in the high boughs, a guest whose mask has no face behind it offers you a bargain: "A year of good fortune, for one memory. You may even choose which."',
    choices: [
      { text: 'Give up a happy memory', outcomes: [
        { text: 'Something warm is gone, and you will never know what. Luck settles on you like dew.', effects: [{ op: 'attr', id: 'luck', amount: 2 }, san(-10), flag('sy_fae_debt')] }] },
      { text: 'Give up a painful memory', outcomes: [
        { weight: 2, text: 'A weight lifts. You feel lighter, and a little less yourself.', effects: [{ op: 'attr', id: 'luck', amount: 1 }, san(10), { op: 'attr', id: 'willpower', amount: -1 }] },
        { weight: 1, text: 'The fae laughs. "That one was holding you together." You wake shaking.', effects: [san(-15)] }] },
      { text: 'Bargain back: name its true name', badge: 'Fae', show: { any: [{ race: 'fae_touched' }, { school: { id: 'enchantment' } }, { school: { id: 'fate' } }] }, check: { dc: 18, using: [{ attr: 'willpower' }, { school: 'enchantment' }, { school: 'fate' }], label: 'bargain' }, outcomes: {
        success: [{ text: 'It flinches. You walk away with its favour and your memories intact.', effects: [flag('sy_fae_favor'), { op: 'attr', id: 'luck', amount: 1 }, fame(2)] }],
        fail: [{ text: 'It takes a memory anyway, as a fee for your rudeness.', effects: [san(-12), flag('sy_fae_debt')] }] } },
      { text: 'Refuse and leave the party', outcomes: [{ text: 'Behind you, laughter like wind chimes.', effects: [] }] },
    ],
  },
  {
    id: 'sy_lum_verdana_rite', title: 'The Greening Rite', kind: 'blessing', decks: ['lumenhal'], cond: { season: 'spring' }, npc: { id: 'sy_seren' },
    text: 'Priestess Seren leads the Greening Rite under the city\'s oldest tree. Beasts are blessed first, then people. All are welcome who bring something living.',
    choices: [
      { text: 'Bring your beasts to be blessed', show: { beastCount: { min: 1 } }, cost: [time(1)], outcomes: [
        { text: 'Seren lays green hands on each of them. They are calmer for a season.', effects: [bond(15), piety(6), rel('$npc', 5)] }] },
      { text: 'Plant a seedling and kneel', cost: [gold(-5)], outcomes: [
        { text: 'Moss grows over your knuckles while you pray. It feels like being forgiven.', effects: [piety(8), san(8), corrupt(-5)] }] },
      { text: 'Offer a nature working to the tree', badge: 'Nature', show: { school: { id: 'nature' } }, outcomes: [
        { text: 'The oak answers. Leaves turn to face you, all at once.', effects: [schoolXp(30, 'nature', 'practice'), piety(10)] }] },
      { text: 'Watch, but do not join', outcomes: [{ text: 'Beautiful, and not yours.', effects: [] }] },
    ],
  },
  {
    id: 'sy_lum_root_shrine', title: 'Beneath the Roots', kind: 'mystery', decks: ['lumenhal'], rarity: 'uncommon',
    text: 'A root-market stall sinks during a storm, revealing steps down into a chamber the city grew over: an elven shrine older than Lumenhal, sealed with a ward of silver thorns.',
    choices: [
      { text: 'Unpick the ward', check: { dc: 18, using: [{ school: 'warding' }, { school: 'runecraft' }, { attr: 'intellect' }], label: 'ward' }, outcomes: {
        success: [{ text: 'The thorns uncurl. Inside: offerings no one has touched in a thousand years.', effects: [loot('loot_arcane'), schoolXp(20, '*', 'practice')] }],
        fail: [{ text: 'The thorns bite. Silver poison runs up your arm.', effects: [hp(-12), tox(8)] }] } },
      { text: 'Force the seal', check: { dc: 16, using: [{ attr: 'might' }, { martial: true }], label: 'force' }, outcomes: {
        success: [{ text: 'It breaks. So does something old; you feel it go.', effects: [loot('loot_t2'), court(-6), corrupt(4)] }],
        fail: [{ text: 'The ward hurls you up the steps.', effects: [hp(-10)] }] } },
      { text: 'Report it to the priestess', outcomes: [{ text: 'Seren thanks you. The shrine is sealed again, properly this time.', effects: [piety(5), court(4), rel('sy_seren', 6)] }] },
    ],
  },
  {
    id: 'sy_lum_dimming_lanterns', title: 'The Lanterns Dim', kind: 'calamity', decks: ['lumenhal'], cond: anyLegendReached(1), cooldown: 14,
    text: 'All across Lumenhal the captive stars gutter at once, as if something far away inhaled. Elves stand in the streets in silence. Vaelith the astromancer says it is a sign.',
    choices: [
      { text: 'Help Vaelith read the sky', check: { dc: 18, using: [{ school: 'divination' }, { school: 'light' }, { attr: 'intellect' }], label: 'scry' }, outcomes: {
        success: [{ text: 'You trace the shudder back to its source. Knowing where the doom is coming from slows it.', effects: [schoolXp(25, '*', 'practice'), rel('sy_vaelith', 8)] }],
        fail: [{ text: 'The stars show you something you cannot unsee.', effects: [san(-12)] }] } },
      { text: 'Calm the crowds in the market', check: { dc: 15, using: CHA, label: 'persuade' }, outcomes: {
        success: [{ text: 'No riot tonight. The court notes who kept the peace.', effects: [court(6), rep(4)] }],
        fail: [{ text: 'Panic runs ahead of you.', effects: [rep(-2)] }] } },
      { text: 'Buy up lanterns cheap while everyone panics', outcomes: [
        { text: 'A tidy profit, and a reputation for vulture work.', effects: [gold(35), rep(-6), ...hiddenDeed(-5, 0.5, { reputation: -4 })] }] },
    ],
  },
  // ------------------------------------------------------------ merchants, eggs, beasts, ingredients
  {
    id: 'sy_lum_starlight_lanterns', title: 'Captive Starlight', kind: 'merchant', decks: ['lumenhal'], npc: { id: 'sy_quill' },
    text: 'Quill the halfling sells lanterns that hold real starlight, netted from the sky by House Ilvaren. "Never needs oil. Never goes out. Mostly."',
    choices: [
      { text: 'Buy a lantern (30 gold)', cost: [gold(-30)], outcomes: [{ text: 'It glows a soft silver. Something inside it is very small and very patient.', effects: [item('lantern'), meet('sy_quill')] }] },
      { text: 'Haggle hard', check: { dc: 14, using: [{ attr: 'charisma' }, { attr: 'luck' }], label: 'haggle' }, outcomes: {
        success: [{ text: 'He sighs theatrically and gives you the "friend price".', effects: [pay(15), item('lantern'), rel('$npc', 4), meet('sy_quill')] }],
        fail: [{ text: 'Your haggling amuses him so much he raises the price.', effects: [rel('$npc', 2)] }] } },
      { text: 'Open a lantern and let the star go', badge: 'Light', show: { any: [{ school: { id: 'light' } }, { meter: { id: 'morality', min: 40 } }] }, cost: [gold(-30)], outcomes: [
        { text: 'The light rises, brightens, and is gone. Somewhere, House Ilvaren loses a little profit.', effects: [morality(5), piety(3), rel('sy_ilvaren', -5), schoolXp(10, 'light', 'practice')] }] },
      { text: 'Ask what else he sells "under the counter"', outcomes: [{ text: 'A wink, a cloth unrolled: a map fragment, very old, very pricey.', effects: [pay(25), item('map_fragment'), meet('sy_quill')] }] },
    ],
  },
  {
    id: 'sy_lum_cocoon_auction', title: 'The Cocoon Auction', kind: 'egg', decks: ['lumenhal'], rarity: 'uncommon',
    text: 'The Conservatory auctions surplus starlit cocoons each year. Tamers, perfumers and a few nobles with more coin than sense crowd the bidding hall.',
    choices: [
      { text: 'Bid sensibly (45 gold)', cost: [gold(-45)], check: { dc: 13, using: LUCK, label: 'auction' }, outcomes: {
        success: [{ text: 'Sold, to the outsider in the back.', effects: [egg('sy_starlit_cocoon')] }],
        fail: [{ text: 'Outbid at the last moment. Your deposit is returned, minus a fee.', effects: [gold(35)] }] } },
      { text: 'Bid whatever it takes (80 gold)', cost: [gold(-80)], outcomes: [{ text: 'You win, loudly. A noble glares at you.', effects: [egg('sy_starlit_cocoon'), fame(1)] }] },
      { text: 'Pick out the healthiest cocoon by feel', badge: 'Tamer', show: { class: 'beast_tamer' }, cost: [gold(-45)], outcomes: [
        { weight: 3, text: 'You choose the plain one everyone ignored. It hums under your palm.', effects: [egg('sy_starlit_cocoon')] },
        { weight: 1, text: 'A Conservatory teacher notices your eye and slips you a second, rarer egg.', effects: [egg('sy_starlit_cocoon'), egg('sy_glimmer_egg')] }] },
      { text: 'Just watch', outcomes: [{ text: 'You learn what the elves value, and how much.', effects: [] }] },
    ],
  },
  {
    id: 'sy_lum_fox_escape', title: 'A Fox in the Lanterns', kind: 'beast', decks: ['lumenhal'],
    text: 'A glimmer fox has escaped the Conservatory parade and is leaping from lantern to lantern, setting awnings smouldering. Students chase it, uselessly.',
    choices: [
      { text: 'Catch it', check: { dc: 16, using: [{ tamer: true }, { attr: 'agility' }, { beastAbility: 'fly' }], label: 'catch' }, outcomes: {
        success: [{ text: 'You catch it mid-leap. It bites, then licks. The Starkeeper thanks you warmly.', effects: [rel('sy_thalor', 10), meet('sy_thalor'), encounter('glimmer_fox'), rep(3)] }],
        fail: [{ text: 'You catch an awning instead. It is on fire.', effects: [hp(-6), pay(10)] }] } },
      { text: 'Lure it with food', show: { any: [{ item: 'rations' }, { itemTag: 'beast_feed' }] }, outcomes: [
        { text: 'It comes down for the food, and stays for the scratching.', effects: [encounter('glimmer_fox'), rel('sy_thalor', 6), meet('sy_thalor')] }] },
      { text: 'Douse the fires instead', badge: 'Water', show: { school: { id: 'water' } }, outcomes: [
        { text: 'The fox is someone else\'s problem; the market is saved.', effects: [rep(5), schoolXp(15, 'water', 'practice')] }] },
      { text: 'Stay out of it', outcomes: [{ text: 'Eventually a teacher whistles and it comes home.', effects: [] }] },
    ],
  },
  {
    id: 'sy_lum_starbloom_boughs', title: 'Starbloom on the High Boughs', kind: 'ingredient', decks: ['lumenhal'], cond: { all: [{ time: 'night' }, { season: ['spring', 'summer'] }] },
    text: 'At the very top of the city, where the boughs thin to twigs, starbloom has opened in the dark. Picking it is forbidden only in the sense that no one has fallen and lived to be fined.',
    choices: [
      { text: 'Climb for it', check: { dc: 17, using: CLIMB, label: 'climb' }, outcomes: {
        crit: [{ text: 'A whole cluster, and the view of a lifetime.', effects: [ing('sy_starbloom', 3)] }],
        success: [{ text: 'You come down with a handful of starbloom and shaking knees.', effects: [ing('sy_starbloom', 2)] }],
        fail: [{ text: 'A twig snaps. You catch a lower branch with your ribs.', effects: [hp(-15), sta(-10)] }] } },
      { text: 'Send your flier up', badge: 'Fly', show: { beast: { ability: 'fly' } }, outcomes: [{ text: 'It returns with petals in its beak and a smug look.', effects: [ing('sy_starbloom', 2), bond(5)] }] },
      { text: 'Buy it from a warden who climbs for a living', cost: [gold(-25)], outcomes: [{ text: 'Overpriced. Still cheaper than a fall.', effects: [ing('sy_starbloom', 1)] }] },
    ],
  },
  // ------------------------------------------------------------ guild, academy, crime, artifact, recruitment
  {
    id: 'sy_lum_lodge_recruiter', title: 'The Lodge Takes Notice', kind: 'guild', decks: ['lumenhal'],
    text: 'A grizzled half-elf in a coat of feathers and scale watches you handle a skittish mount at the stables. "Beastmasters\' Lodge. We could use hands like yours."',
    choices: [
      { text: 'Join the Lodge', show: { not: { guild: {} } }, enable: { any: [{ beastCount: { min: 1 } }, { class: 'beast_tamer' }] }, hint: 'Needs a beast or a Tamer\'s hand',
        outcomes: [{ text: 'You are given a feathered token and a list of chores longer than your arm.', effects: [{ op: 'joinGuild', guild: 'beastmasters_lodge' }, item('guild_token')] }] },
      { text: 'Do them a favour first and see what it\'s worth', cost: [time(1)], check: { dc: 14, using: BEASTLY, label: 'handle' }, outcomes: {
        success: [{ text: 'You calm a dire wolf that has bitten three handlers. They will remember you.', effects: [meter_rep('guild:beastmasters_lodge', 8), gold(15)] }],
        fail: [{ text: 'The wolf adds you to its list.', effects: [hp(-10)] }] } },
      { text: 'Decline', outcomes: [{ text: '"Offer stands. The beasts don\'t forget, and neither do we."', effects: [] }] },
    ],
  },
  {
    id: 'sy_lum_conservatory_trial', title: 'The Open Courtyard', kind: 'recruitment', decks: ['lumenhal'], cond: { not: { enrolled: true } },
    text: 'Once a season the Starlight Conservatory opens its courtyard: anyone who can coax a shy beast to their hand earns a teacher\'s word with the admissions council.',
    npc: { id: 'sy_thalor' },
    choices: [
      { text: 'Try the trial', check: { dc: 15, using: BEASTLY, label: 'tame' }, outcomes: {
        crit: [{ text: 'Three beasts come to you at once. Thalor writes your name down himself.', effects: [flag('sponsor:starlight_conservatory'), rel('$npc', 10), meet('sy_thalor'), prestige(4)] }],
        success: [{ text: 'A moth settles on your knuckle. Thalor nods: you may apply with his blessing.', effects: [flag('sponsor:starlight_conservatory'), meet('sy_thalor')] }],
        fail: [{ text: 'Everything in the courtyard hides from you.', effects: [san(-3)] }] } },
      { text: 'Just watch the students', outcomes: [{ text: 'You learn more by watching than you expected.', effects: [time(1), rel('$npc', 2)] }] },
    ],
  },
  {
    id: 'sy_lum_root_pickpocket', title: 'Light Fingers', kind: 'crime', decks: ['lumenhal'], npc: { id: 'sy_kestrel' },
    text: 'In the crush of the root-market you feel a tug at your belt. A human girl in a too-big elven cloak is already three stalls away, your purse in hand.',
    choices: [
      { text: 'Chase her down', check: { dc: 15, using: [{ attr: 'agility' }, { beastAbility: 'scout' }], label: 'chase' }, outcomes: {
        success: [{ text: 'You corner her. She returns the purse and, grinning, introduces herself as Kestrel.', effects: [meet('sy_kestrel'), rel('$npc', 4)] }],
        fail: [{ text: 'Gone. The roots swallow her whole.', effects: [pay(20)] }] } },
      { text: 'Call the wardens', outcomes: [
        { text: 'They catch her. You get your purse; she gets the cells. She will remember your face.', effects: [rel('$npc', -15), honor(1)] }] },
      { text: 'Let her go, and leave a coin where she can find it', cost: [gold(-20)], outcomes: [
        { text: 'Next week someone leaves a pressed flower on your pillow, and a rumour about House Ilvaren.', effects: [rel('$npc', 12), meet('sy_kestrel'), morality(3), influence(2)] }] },
    ],
  },
  {
    id: 'sy_lum_tome_dealer', title: 'A Book Bound in Bark', kind: 'artifact', decks: ['lumenhal'], rarity: 'rare',
    text: 'An elf in mourning grey sells her late teacher\'s library. Among the herbals is a book bound in living bark that flinches from your touch.',
    choices: [
      { text: 'Buy the bark book (60 gold)', cost: [gold(-60)], outcomes: [
        { weight: 2, text: 'It is a grimoire of the old forest magic. It grudgingly lets you read.', effects: [item('old_tome'), schoolXp(25, '*', 'tome')] },
        { weight: 1, text: 'Its pages are full of forbidden things. You should not keep it. You will.', effects: [item('forbidden_codex'), corrupt(5)] }] },
      { text: 'Buy the herbals instead (20 gold)', cost: [gold(-20)], outcomes: [{ text: 'Practical, well-annotated, and safe.', effects: [alchemyXp(20, 'tome'), { op: 'learnRecipe', recipe: 'antidote' }] }] },
      { text: 'Offer comfort, not coin', outcomes: [{ text: 'She tells you stories of her teacher for an hour, and gives you a pressed silverleaf.', effects: [ing('silverleaf', 2), morality(2), time(1)] }] },
    ],
  },
  {
    id: 'sy_lum_young_student', title: 'A Student at the Door', kind: 'npc', decks: ['lumenhal'], rarity: 'uncommon',
    cond: { any: [{ anySchool: { rank: 4 } }, { martialLevel: { min: 5 } }, { alchemyRank: { min: 4 } }, { smithRank: { min: 4 } }] },
    text: 'A young elf waits at your door, fierce and nervous. "My family wants me in the Conservatory. I want to learn from you." Elven apprentices are patient; they also outlive their teachers.',
    choices: [
      { text: 'Take them as your apprentice', outcomes: [{ text: 'They bow, very low. You have a student.', effects: [{ op: 'apprentice' }, court(-2)] }] },
      { text: 'Send them to the Conservatory with a letter', outcomes: [{ text: 'Their family is relieved. The court remembers the courtesy.', effects: [court(5)] }] },
      { text: 'Turn them away', outcomes: [{ text: 'They will find another teacher. Perhaps a worse one.', effects: [] }] },
    ],
  },
  {
    id: 'sy_lum_deepwood_storyteller', title: 'The Paths That Move', kind: 'rumor', decks: ['lumenhal'],
    text: 'An old storyteller by the root-gate swears the Deepwood\'s paths rearrange themselves, and that one of them leads to a spring that holds the moon even at noon.',
    choices: [
      { text: 'Pay for the whole story', cost: [gold(-5), time(1)], outcomes: [
        { weight: 1, text: 'She draws the path in the dirt: left at the weeping oak, then follow the moths. You think you could find it.', effects: [{ op: 'discover', location: 'sy_moonwell' }] },
        { weight: 1, text: 'A rambling tale with no map in it. Still, you learn which paths to avoid.', effects: [flag('sy_deepwood_paths')] }] },
      { text: 'Read the truth of it in her eyes', badge: 'Divination', show: { any: [{ school: { id: 'divination' } }, { spell: 'tag:scry' }] }, outcomes: [
        { text: 'She is telling the truth. She was there once, as a girl.', effects: [{ op: 'discover', location: 'sy_moonwell' }, schoolXp(10, 'divination', 'practice')] }] },
      { text: 'Laugh it off', outcomes: [{ text: 'She shrugs. "The forest doesn\'t care if you believe."', effects: [] }] },
    ],
  },
]);

function meter_rep(key: string, amount: number) {
  return { op: 'meter' as const, id: 'reputation', key, amount };
}
