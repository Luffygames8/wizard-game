/**
 * LICH ASCENDANT — Ossian Vire, once Archmage of the Royal Arcanum, cheated death and now gathers the dead of the
 * Heartlands under a crown of bone. Counter chain `chain_lich`: Aldermere archives → Greywood barrows → defence of
 * Millbrook → the Bonegate threshold → his phylactery in the Hollow Deep.
 */
import { content } from '../schemas';
import {
  SHOW, USING, adv, villainChoice, canStart, checked, darkLord, doom, fame, fight, gold, hintCond, hurt, plain, rep, shaken,
  start, stepCond, time, tired, victory,
} from './kit';

const CAL = 'lich_ascendant';
const CH = 'chain_lich';
const step = (s: string) => stepCond(CAL, CH, s);

export default [
  content('calamity', [{
    id: CAL, name: 'The Lich Ascendant',
    desc: 'Ossian Vire, the archmage who would not die, has bound his soul to a phylactery in the Hollow Deep. Each season more graves empty to swell his legions. When his crown of bone is complete, the living will serve the dead.',
    doomMax: 100, perSeason: 0.53,
    stages: [
      { at: 0, name: 'Restless Graves', text: 'Gravediggers find fresh earth turned from below.', decks: ['calamity:lich'] },
      { at: 25, name: 'The Pale Tithe', text: 'Pale riders demand a tithe of the dying from every village.', effects: [{ op: 'res', id: 'sanity', amount: -3 }], decks: ['calamity:lich:tithe'] },
      { at: 50, name: 'The Dead March', text: 'Skeletal columns walk the roads at night. Greywood is lost to the barrow-dead.', effects: [{ op: 'res', id: 'sanity', amount: -5 }], decks: ['calamity:lich:march'] },
      { at: 75, name: 'Night Without Dawn', text: 'A grey pall hides the sun for weeks at a time. Crops rot; the temples of Solenne fill.', effects: [{ op: 'res', id: 'sanity', amount: -8 }, { op: 'res', id: 'stamina', amount: -10 }], decks: ['calamity:lich:night'] },
      { at: 90, name: 'The Crowning in Bone', text: 'In Duskhallow the Hollow King lifts his crown. Every grave in the realm listens.', effects: [{ op: 'res', id: 'sanity', amount: -10 }], decks: ['calamity:lich:crown'] },
    ],
    counterChain: CH,
    villainPath: 'Kneel to the Hollow King and serve as his living herald, or break into his phylactery and drink the stolen centuries yourself: the dead will march for you instead (win path dark_lord).',
  }]),

  content('eventChain', [{
    id: CH, name: 'The Hollow King',
    desc: 'Find the lich’s true name, break his grip on the Heartlands, cross into the Hollow Deep and destroy his phylactery.',
    steps: [
      { id: 'omens', desc: 'A dying gravewarden tells you what is coming.', event: 'lich_c_omens' },
      { id: 'true_name', desc: 'Learn the lich’s true name in the sealed stacks of Aldermere.' },
      { id: 'barrow', desc: 'Stop the acolyte raising the barrow-dead of Greywood.' },
      { id: 'millbrook', desc: 'Hold Millbrook against the dead march.' },
      { id: 'threshold', desc: 'Find a way through the Bonegate (from Greywood).' },
      { id: 'phylactery', desc: 'Destroy the phylactery in the Hollow Deep (Bonegate, Duskhallow or the River of Ash).' },
    ],
    reward: [{ op: 'feat', id: 'calamity_stopped' }, fame(60), rep(30, 'heartlands'), { op: 'meter', id: 'piety', key: 'solenne', amount: 10 }],
  }]),

  content('event', [
    // ------------------------------------------------------------------ chain steps
    {
      id: 'lich_c_omens', title: 'The Gravewarden’s Last Words',
      text: 'The old gravewarden of your parish catches your sleeve with fingers like ice. "Vire. Ossian Vire. He was archmage when I was a boy. He never died — he hid his death in a box. Find his name, the real one, in the Arcanum. Then find the box."',
      decks: ['chain:lich'], kind: 'chain', rarity: 'rare',
      choices: [
        plain('Swear to finish what he started', { text: 'He dies smiling. Your oath weighs more than his coins, but you feel it settle in your bones.', effects: [{ op: 'meter', id: 'honor', amount: 5 }, ...adv(CH, 'true_name', 0)] }),
        plain('Take his grave-keys and his savings: you will need both', { text: 'Forty gold and a ring of rusted keys. The dead do not need money.', effects: [gold(40), { op: 'meter', id: 'morality', amount: -3 }, ...adv(CH, 'true_name', 0)] }),
        checked({
          text: 'Read the death-mark on his skin before it fades', badge: 'Magic', show: SHOW.magic, dc: 14, using: USING.magic, label: 'arcana',
          win: { text: 'A sigil of the necromancy school, signed in a hand you can memorize. You will know Vire’s work anywhere now.', effects: [{ op: 'schoolXp', school: '*', amount: 20 }, ...adv(CH, 'true_name', -2)] },
          fail: { text: 'The mark burns your eyes as it fades. Something on the other side noticed you looking.', effects: [shaken(6), ...adv(CH, 'true_name', 0)] },
        }),
      ],
    },
    {
      id: 'lich_c_true_name', title: 'The Sealed Stacks',
      text: 'Beneath the Royal Arcanum lie the sealed stacks, where dangerous names are kept. Ossian Vire’s birth-name is in there somewhere, and a lich’s true name is the only key that opens his phylactery.',
      decks: ['aldermere'], kind: 'chain', cooldown: 2, cond: step('true_name'),
      choices: [
        checked({
          text: 'Scry the index-runes for his name', badge: 'Magic', show: SHOW.magic, cost: [{ op: 'res', id: 'mana', amount: -15 }], dc: 16, using: [{ school: 'divination' }, ...USING.magic], label: 'arcana',
          win: { text: 'The runes rearrange themselves into a name no one has spoken in two centuries. You keep it behind your teeth.', effects: adv(CH, 'barrow') },
          fail: { text: 'The wards flare. Arcanum proctors find you dazed among the shelves and escort you out.', effects: [hurt(8), { op: 'meter', id: 'prestige', amount: -5 }] },
        }),
        checked({
          text: 'Petition the Chancellor for access', badge: 'Diplomacy', dc: 16, using: USING.diplomacy, label: 'persuade',
          cost: [{ op: 'meter', id: 'influence', amount: -10 }], show: { meter: { id: 'influence', min: 10 } },
          win: { text: 'Stamped and sealed. A clerk fetches the ledger and averts her eyes while you read.', effects: adv(CH, 'barrow') },
          fail: { text: '"The stacks are sealed for good reason." The favor is spent and the door stays shut.', effects: [time(1)] },
        }),
        checked({
          text: 'Break in after the night bell', badge: 'Stealth', dc: 18, using: USING.stealth, label: 'stealth',
          win: { text: 'Through a coal chute, past a dozing proctor, and out with the name copied on your wrist.', effects: [{ op: 'meter', id: 'infamy', amount: 3 }, ...adv(CH, 'barrow')] },
          partial: { text: 'You get the name — and the guards get a good look at you.', effects: [{ op: 'meter', id: 'infamy', amount: 10 }, rep(-8), ...adv(CH, 'barrow', 0)] },
          fail: { text: 'Caught red-handed among forbidden books.', effects: [{ op: 'meter', id: 'infamy', amount: 12 }, { op: 'startEvent', event: 'standing_arrest' }] },
        }),
        plain('Pay a disgraced archivist to copy the page', { text: 'Sixty gold and a promise not to say where you got it. The ink is still wet when he hands it over.', effects: adv(CH, 'barrow', -1) }, { cost: [gold(-60)] }),
      ],
    },
    {
      id: 'lich_c_barrow', title: 'The Barrow Choir',
      text: 'In the heart of Greywood an acolyte in grey robes sings over the old barrows, and the earth answers. A dozen skeletal hands already claw at the turf.',
      decks: ['greywood'], kind: 'chain', cooldown: 2, cond: step('barrow'),
      choices: [
        plain('Charge the acolyte before the song ends', { text: 'You cross the clearing at a dead run.', effects: [fight('lich_acolyte', [fame(5), ...adv(CH, 'millbrook')], [hurt(5), doom(2)])] }),
        checked({
          text: 'Consecrate the barrows with holy light', badge: 'Light', show: { any: [{ school: { id: 'light', rank: 2 } }, { spell: 'tag:purify' }, { item: 'holy_symbol' }] }, dc: 16,
          using: [{ school: 'light' }, { school: 'healing' }, { meter: 'piety', key: 'solenne', per: 0.2 }, { attr: 'willpower' }], label: 'faith',
          win: { text: 'Light pours into the earth. The hands fall still; the acolyte flees screaming into the trees.', effects: [{ op: 'meter', id: 'piety', key: 'solenne', amount: 5 }, ...adv(CH, 'millbrook', -4)] },
          fail: { text: 'The song is stronger than your prayer. The dead rise around you.', effects: [fight('skeleton', [], [hurt(6)])] },
        }),
        checked({
          text: 'Send your beasts to drag the singer down', badge: 'Beasts', show: SHOW.beasts, dc: 16, using: USING.beasts, label: 'command',
          win: { text: 'A blur of fur and teeth. The song chokes off mid-verse and the barrows go quiet.', effects: [{ op: 'beastBond', amount: 10, beast: '*' }, ...adv(CH, 'millbrook')] },
          fail: { text: 'Your beasts balk at the stench of the grave. The acolyte laughs and keeps singing.', effects: [{ op: 'beastBond', amount: -5, beast: '*' }, doom(1)] },
        }),
        checked({
          text: 'Seal the barrow mouths with fire and salts', badge: 'Alchemy', show: SHOW.alchemy, cost: [{ op: 'potion', id: 'fire_bomb', qty: -1 }], dc: 14, using: USING.alchemy, label: 'alchemy',
          win: { text: 'The barrows burn from within. Whatever was waking does not wake again.', effects: [{ op: 'alchemyXp', amount: 25 }, ...adv(CH, 'millbrook')] },
          fail: { text: 'The fumes catch you before they catch the dead.', effects: [{ op: 'res', id: 'toxicity', amount: 10 }, hurt(6)] },
        }),
        plain('Fall back and warn the woodcutters', { text: 'You save a few families. The barrows empty behind you.', effects: [doom(3), rep(4)] }),
      ],
    },
    {
      id: 'lich_c_millbrook', title: 'The Siege of Millbrook',
      text: 'The barrow-dead march on Millbrook in a column a mile long. The mill-town has a wooden palisade, sixty militia and you.',
      decks: ['millbrook'], kind: 'chain', cooldown: 2, cond: step('millbrook'),
      choices: [
        checked({
          text: 'Hold the gate at the head of the militia', badge: 'Martial', show: SHOW.martial, dc: 18, using: USING.martial, label: 'battle',
          win: { text: 'All night at the gate, and the gate holds. At dawn the dead lie in heaps and Millbrook sings your name.', effects: [{ op: 'feat', id: 'city_saved' }, { op: 'martialXp', amount: 60, source: 'combat' }, rep(15), ...adv(CH, 'threshold', -5)] },
          partial: { text: 'The gate holds, barely. You carry the scars of it.', effects: [{ op: 'feat', id: 'city_saved' }, hurt(15), ...adv(CH, 'threshold', -3)] },
          fail: { text: 'The gate breaks. You get half the town to the river before the dead take the rest.', effects: [hurt(20), doom(4), rep(-5)] },
        }),
        checked({
          text: 'Arm every miller with iron from your forge', badge: 'Smithing', show: SHOW.smithing, cost: [{ op: 'material', id: 'iron', qty: -2 }, time(2)], dc: 16, using: USING.smithing, label: 'forge',
          win: { text: 'Sixty spears, hammered through two sleepless nights. Iron bites the dead where wood would not.', effects: [{ op: 'feat', id: 'city_saved' }, { op: 'smithXp', amount: 50 }, rep(15), ...adv(CH, 'threshold', -5)] },
          fail: { text: 'Too few blades, too late. The militia breaks at the first wall of bone.', effects: [doom(3), tired(20)] },
        }),
        checked({
          text: 'Raise a ward around the palisade', badge: 'Magic', show: SHOW.magic, cost: [{ op: 'res', id: 'mana', amount: -20 }], dc: 18, using: [{ school: 'warding' }, { school: 'light' }, ...USING.magic], label: 'ward',
          win: { text: 'A shimmering ring of force. The dead batter it until dawn and crumble in the light.', effects: [{ op: 'feat', id: 'city_saved' }, { op: 'schoolXp', school: '*', amount: 40 }, rep(15), ...adv(CH, 'threshold', -5)] },
          fail: { text: 'The ward cracks at midnight, and so does something in you.', effects: [shaken(10), doom(3)] },
        }),
        checked({
          text: 'Ride for the Order of Dawn and bring knights', badge: 'Diplomacy', dc: 16, using: USING.diplomacy, label: 'persuade', cost: [time(2)],
          win: { text: 'White cloaks crest the hill at dawn. The dead are scattered; the Order remembers who called them.', effects: [{ op: 'feat', id: 'city_saved' }, rep(10, 'faction:order_of_dawn_faction'), ...adv(CH, 'threshold', -4)] },
          fail: { text: 'The knights arrive to ashes and a weeping miller.', effects: [doom(4), rep(-8)] },
        }),
        plain('Evacuate the town and burn the bridges behind you', { text: 'Millbrook is lost but its people live. The march is slowed by the river, if not stopped.', effects: [rep(5), doom(2), ...adv(CH, 'threshold', 0)] }, { cost: [tired(25)] }),
      ],
    },
    {
      id: 'lich_c_threshold', title: 'The Threshold',
      text: 'The Bonegate stands at the edge of Greywood, an arch of fused ribs over a stair that goes down forever. The living may not pass. You must, or Vire wins.',
      decks: ['greywood', 'bonegate'], kind: 'chain', cooldown: 2, cond: step('threshold'),
      choices: [
        plain('Show the gatekeepers your writ of passage', { text: 'The bone-wardens read it, sniff at your warm blood, and stand aside.', effects: adv(CH, 'phylactery', 0) }, { show: { itemTag: 'underworld_passage' } }),
        checked({
          text: 'Walk through as one of the dead', badge: 'Necromancy', show: { any: [{ school: { id: 'necromancy', rank: 3 } }, { spell: 'tag:speak_dead' }, { race: ['revenant', 'wight', 'ghoul'] }] }, dc: 16,
          using: [{ school: 'necromancy' }, { school: 'spirit' }, { attr: 'willpower' }], label: 'deathly',
          win: { text: 'You still your heart. The wardens see a corpse and wave you down the stair.', effects: [{ op: 'flag', id: 'underworld_passage', value: true }, ...adv(CH, 'phylactery', 0)] },
          fail: { text: 'Your heart betrays you with a single beat. The wardens attack.', effects: [fight('death_knight', [{ op: 'flag', id: 'underworld_passage', value: true }, ...adv(CH, 'phylactery', 0)], [hurt(15), doom(1)])] },
        }),
        plain('Cut your way past the death knight on the stair', { text: 'It lowers a black lance and rides at you.', effects: [fight('death_knight', [{ op: 'flag', id: 'underworld_passage', value: true }, fame(10), ...adv(CH, 'phylactery')], [hurt(20), doom(2)])] }),
        checked({
          text: 'Wait for the changing of the bone-wardens and slip down the stair', badge: 'Stealth', dc: 17, using: [...USING.stealth, { beastAbility: 'scout' }, { school: 'shadow' }], label: 'stealth', cost: [time(1)],
          win: { text: 'For the space of a breath the stair is empty. You are through.', effects: [{ op: 'flag', id: 'underworld_passage', value: true }, ...adv(CH, 'phylactery', 0)] },
          fail: { text: 'A warden turns. You run back up the stair with its lance at your back.', effects: [hurt(12), shaken(5)] },
        }),
        checked({
          text: 'Bargain with a Pale Court envoy: Vire is their rival too', badge: 'Diplomacy', dc: 16, using: USING.diplomacy, label: 'persuade', cost: [gold(-50)],
          win: { text: '"The Bone Throne does not love usurpers." She gives you a guide’s token and a warning.', effects: [{ op: 'flag', id: 'underworld_passage', value: true }, rep(10, 'faction:pale_court'), ...adv(CH, 'phylactery', 0)] },
          fail: { text: 'She takes your gold and your measure, and finds both wanting.', effects: [rep(-5, 'faction:pale_court')] },
        }),
        checked({
          text: 'Let your bone raven lead you down the old ossuary drains', badge: 'Beasts', show: { beast: { id: 'bone_raven' } }, dc: 14, using: USING.beasts, label: 'guide',
          win: { text: 'The raven knows every crack in the dead city. You come out on the far side of the gate, unseen.', effects: [{ op: 'flag', id: 'underworld_passage', value: true }, { op: 'beastBond', amount: 10, beast: 'bone_raven' }, ...adv(CH, 'phylactery', 0)] },
          fail: { text: 'Lost in the drains for a day and a night before you climb out, filthy, where you started.', effects: [time(2), shaken(5)] },
        }),
      ],
    },
    {
      id: 'lich_c_phylactery', title: 'The Hollow King',
      text: 'In a vault of black glass beneath the Hollow Deep, a lead casket beats like a heart. Ossian Vire rises from his throne of femurs to meet you, crown half-made, eyes like cold stars. "I offered your world forever," he says. "It is ungrateful."',
      decks: ['bonegate', 'duskhallow', 'river_of_ash'], kind: 'chain', rarity: 'rare', cooldown: 2, cond: step('phylactery'),
      choices: [
        checked({
          text: 'Speak his true name and unmake the casket’s seals', badge: 'Magic', show: SHOW.magic, cost: [{ op: 'res', id: 'mana', amount: -30 }], dc: 21, using: USING.magic, label: 'arcana',
          win: { text: 'The name cracks the air like a bell. The casket splits; Vire screams for two hundred years in a single breath and is gone.', effects: victory(CH) },
          partial: { text: 'The seals hold, but Vire staggers. You flee with his curse burning in your blood.', effects: [shaken(15), { op: 'res', id: 'corruption', amount: 5 }, doom(-5)] },
          fail: { text: 'He catches your spell in his fist and throws it back.', effects: [hurt(25), shaken(10), doom(3)] },
        }),
        plain('Cut through his guard to the casket', {
          text: 'His death knight steps between you, as you knew it would.',
          effects: [fight('death_knight', [{ op: 'flag', id: 'lich_guard_down', value: true }, { op: 'startEvent', event: 'lich_c_last_blow' }], [hurt(20), doom(3)])],
        }, { badge: 'Martial' }),
        checked({
          text: 'Pour a grave-dissolvent of your own making into the lead', badge: 'Alchemy', show: { alchemyRank: { min: 2 } }, cost: [{ op: 'ingredient', id: '*', qty: -3 }], dc: 20, using: USING.alchemy, label: 'alchemy',
          win: { text: 'The lead hisses and runs like water. Vire claws at his own chest as his soul spills out into nothing.', effects: [{ op: 'alchemyXp', amount: 100 }, ...victory(CH)] },
          fail: { text: 'The reaction runs wild. Grey smoke fills the vault and your lungs.', effects: [{ op: 'res', id: 'toxicity', amount: 20 }, hurt(15)] },
        }),
        checked({
          text: 'Turn the Pale Court against their would-be king', badge: 'Diplomacy', show: { meter: { id: 'reputation', key: 'faction:pale_court', min: 20 } }, cost: [{ op: 'meter', id: 'influence', amount: -30 }], dc: 20, using: [...USING.diplomacy, { meter: 'reputation', key: 'faction:pale_court', per: 0.2 }], label: 'persuade',
          win: { text: 'The old lords of the dead surround his throne. "The Deep has one sovereign," they say, and they unmake him together.', effects: [rep(20, 'faction:pale_court'), ...victory(CH)] },
          fail: { text: 'They will not move against him yet. You leave the vault with nothing but enemies.', effects: [rep(-10, 'faction:pale_court'), doom(2)] },
        }),
        checked({
          text: 'Unleash your strongest beast on the casket while you hold Vire’s gaze', badge: 'Beasts', show: { beast: { rarity: 'rare' } }, dc: 20, using: USING.beasts, label: 'command',
          win: { text: 'Fangs close on lead. The casket crumples, and the Hollow King falls apart like an old robe.', effects: [{ op: 'beastBond', amount: 20, beast: '*' }, ...victory(CH)] },
          fail: { text: 'Vire’s gaze slides off you and onto your beast. It howls and flees into the dark.', effects: [{ op: 'beastBond', amount: -15, beast: '*' }, hurt(10)] },
        }),
        villainChoice({
          text: 'Open the casket and drink the centuries inside', using: [{ attr: 'willpower' }, { school: 'necromancy' }, { school: 'blood' }], champion: 'death_knight',
          win: 'Two hundred stolen years pour into you. Vire crumbles; his legions turn their empty eyes to their new master.',
          darkLord: 'The dead of the realm kneel to a new Hollow Sovereign: you.',
          partial: 'The centuries pour in faster than you can hold them. You claw your way out, older and emptier.',
          fail: 'Vire laughs and closes the lid on your hand. His death knight comes for the thief.',
        }),
      ],
    },
    {
      id: 'lich_c_last_blow', title: 'The Last Blow',
      text: 'The death knight falls with a sound like a cathedral collapsing. Only Vire stands between you and the casket now, and he is no swordsman.',
      decks: ['calamity:queued'], kind: 'chain', rarity: 'rare', cond: { flag: 'lich_guard_down' },
      choices: [
        checked({
          text: 'Strike the casket with everything you have', badge: 'Martial', dc: 18, using: [...USING.martial, { smithing: true }], label: 'strike',
          win: { text: 'Steel bites lead. Something inside screams, and the Hollow King comes apart like ash in wind.', effects: [{ op: 'unflag', id: 'lich_guard_down' }, ...victory(CH)] },
          fail: { text: 'His spell hurls you across the vault. When you rise, he has fled deeper into the dark with his heart.', effects: [{ op: 'unflag', id: 'lich_guard_down' }, hurt(20), doom(-4)] },
        }),
        plain('Seize the casket and run for daylight', {
          text: 'You make it to the stair with the dead howling behind you.',
          effects: [{ op: 'unflag', id: 'lich_guard_down' }, { op: 'random', options: [
            { weight: 2, effects: [{ op: 'log', text: 'Sunlight touches the casket and it bursts into blue flame.', tone: 'good' }, ...victory(CH)] },
            { weight: 1, effects: [hurt(25), doom(-6), { op: 'log', text: 'The dead drag the casket from your hands at the last step.', tone: 'bad' }] },
          ] }],
        }),
      ],
    },

    // ------------------------------------------------------------------ hints & escalation
    {
      id: 'lich_h_empty_graves', title: 'Turned Earth',
      text: 'The churchyard is wrong. Six fresh graves lie open — not dug up, but dug out, from below. The sexton is too frightened to fill them.',
      decks: ['any'], kind: 'calamity', cond: hintCond(CAL), cooldown: 12,
      choices: [
        plain('Follow the trail of grave-dirt into the night', { text: 'The trail leads to an old man dying in a gravewarden’s hut. He has been waiting for someone.', effects: [start(CH)] }, { show: canStart(CH) }),
        plain('Fill the graves yourself and say the old words', { text: 'Back-breaking work. The sexton blesses you; the dead stay down, for now.', effects: [tired(15), rep(3), doom(-1)] }),
        plain('Leave. Graves are none of your business.', { text: 'You hear digging behind you as you go.', effects: [doom(1)] }),
      ],
    },
    {
      id: 'lich_h_whispering_skull', title: 'The Whispering Skull',
      text: 'A rag-and-bone peddler offers you a yellowed skull. "Talks, it does. Knows things." It does: it whispers a name over and over. Vire. Vire. Vire.',
      decks: ['kind:city', 'kind:town'], kind: 'calamity', cond: hintCond(CAL), cooldown: 14,
      choices: [
        plain('Buy it and listen', { text: 'It talks of the Arcanum, of a box of lead, of a crown. You sleep badly.', effects: [shaken(6), { op: 'schoolXp', school: '*', amount: 10 }, start(CH)] }, { cost: [gold(-15)], show: canStart(CH) }),
        checked({
          text: 'Smash it and bless the shards', dc: 12, using: [{ attr: 'willpower' }, { meter: 'piety', key: 'solenne', per: 0.2 }], label: 'faith',
          win: { text: 'The whisper stops mid-word. The peddler curses your piety, and your purse is lighter for it.', effects: [gold(-10), { op: 'meter', id: 'morality', amount: 2 }, doom(-1)] },
          fail: { text: 'The shards keep whispering in your dreams for a week.', effects: [shaken(8)] },
        }),
        plain('Buy it and sell it on to a necromancer', { text: 'Thirty gold profit. Somewhere, a dead man’s voice joins the choir.', effects: [gold(30), { op: 'meter', id: 'morality', amount: -4 }, doom(1)] }, { cost: [gold(-15)] }),
      ],
    },
    {
      id: 'lich_h_pale_tithe', title: 'The Pale Tithe',
      text: 'Riders on grey horses stop at the village well. Their leader unrolls a list of the sick and the old. "These belong to the Hollow King. Bring them out."',
      decks: ['heartlands', 'kind:town'], kind: 'calamity', cond: hintCond(CAL, { calamityStage: { min: 1 } }),
      choices: [
        plain('Stand in the well-square and refuse them', { text: 'The leader draws a sword that drinks the light.', effects: [fight('wraith', [rep(10), fame(5), doom(-2)], [hurt(8), doom(2)])] }),
        checked({
          text: 'Hide the sick in the root cellars', dc: 16, using: [{ attr: 'intellect' }, { attr: 'charisma' }, { attr: 'agility' }], label: 'deceive',
          win: { text: 'The riders count empty beds and leave in silence. The village will not forget you.', effects: [rep(8), { op: 'meter', id: 'morality', amount: 4 }] },
          fail: { text: 'A child cries in the dark. The riders take double.', effects: [rep(-4), shaken(8), doom(1)] },
        }),
        plain('Help them collect, for a share of the tithe', { text: 'You know where the dying live. The riders pay in old silver.', effects: [gold(45), { op: 'meter', id: 'morality', amount: -15 }, { op: 'res', id: 'corruption', amount: 5 }, rep(-15), doom(2)] }),
      ],
    },
    {
      id: 'lich_h_preacher', title: 'The Gospel of Forever',
      text: 'In the market a gaunt acolyte preaches to a growing crowd. "Why fear death? The Hollow King offers an end to hunger, to illness, to grief. Kneel, and live forever."',
      decks: ['kind:city'], kind: 'calamity', cond: hintCond(CAL),
      choices: [
        checked({
          text: 'Out-argue him in front of the crowd', dc: 16, using: USING.diplomacy, label: 'debate',
          win: { text: 'You leave him stammering. The crowd jeers him out of the square.', effects: [fame(4), rep(5), doom(-1)] },
          fail: { text: 'He has an answer for everything. Half the crowd follows him home.', effects: [{ op: 'meter', id: 'prestige', amount: -3 }, doom(1)] },
        }),
        plain('Fetch the watch: preaching for the dead is a crime here', { text: 'He is dragged off still smiling. "I will see you again," he calls. "Everyone sees us again."', effects: [rep(3), shaken(3)] }),
        plain('Seek him out after dark', { text: 'He tells you of a gravewarden who knew Vire as a boy, and of a phylactery. "You could serve," he whispers.', effects: [{ op: 'res', id: 'corruption', amount: 3 }, start(CH)] }, { show: canStart(CH) }),
      ],
    },
    {
      id: 'lich_h_road_patrol', title: 'Bones on the Road',
      text: 'Lantern-light ahead: a patrol of skeletons in rusted mail marches the road in perfect step, dragging a cart of new recruits behind them.',
      decks: ['road', 'kind:wild'], kind: 'calamity', cond: hintCond(CAL, { calamityStage: { min: 1 } }),
      choices: [
        plain('Ambush the patrol', { text: 'You strike from the ditch.', effects: [fight('skeleton', [{ op: 'loot', table: 'loot_undead' }, doom(-1)], [hurt(5)])] }),
        checked({
          text: 'Hide in the ditch until they pass', dc: 12, using: USING.stealth, label: 'stealth',
          win: { text: 'They pass so close you could touch their shins. The road is clear by dawn.', effects: [] },
          fail: { text: 'A skull turns your way.', effects: [fight('skeleton', [], [hurt(6)])] },
        }),
        plain('Take the long way around', { text: 'A wasted day, but a whole skin.', effects: [time(1)] }),
      ],
    },
    {
      id: 'lich_h_order_muster', title: 'The Dawn Musters',
      text: 'Trumpets in the cathedral square: the Order of Dawn calls for arms, gold and prayers against the march of the dead.',
      decks: ['aldermere', 'kind:city'], kind: 'calamity', cond: hintCond(CAL),
      choices: [
        plain('Donate generously', { text: 'Your gold buys lances and lamp-oil. The knights salute you.', effects: [rep(8, 'faction:order_of_dawn_faction'), { op: 'meter', id: 'piety', key: 'solenne', amount: 5 }, doom(-2)] }, { cost: [gold(-60)] }),
        plain('Ride with them for a season', { text: 'Hard riding, harder fighting. Three barrow-fields burned.', effects: [tired(30), hurt(10), { op: 'martialXp', amount: 40, source: 'combat' }, doom(-3), fame(5)] }, { cost: [time(4)] }),
        plain('Ask what they know of the Hollow King', { text: 'A grizzled knight-captain tells you of Vire’s old tutor, a gravewarden still living.', effects: [start(CH)] }, { show: canStart(CH) }),
        plain('Wish them luck and keep walking', { text: 'Somebody else will save the world.', effects: [] }),
      ],
    },
    {
      id: 'lich_h_ghoul_pack', title: 'Feeding Season',
      text: 'The battlefields of the dead march have drawn ghouls. A pack has dug into a farmhouse cellar, and the family is on the roof.',
      decks: ['kind:wild', 'heartlands'], kind: 'calamity', cond: hintCond(CAL, { calamityStage: { min: 2 } }),
      choices: [
        plain('Go down into the cellar', { text: 'The smell hits first.', effects: [fight('grave_ghoul', [rep(6), { op: 'meter', id: 'morality', amount: 3 }], [hurt(8)])] }),
        checked({
          text: 'Burn the farmhouse with the ghouls inside', dc: 14, using: [{ school: 'fire' }, { alchemy: true }, { attr: 'agility' }], label: 'fire',
          win: { text: 'The family is safe; the farm is not. They thank you through tears.', effects: [rep(2), doom(-1)] },
          fail: { text: 'The fire spreads to the roof. You save the family, barely, and your hands are blistered.', effects: [hurt(10)] },
        }),
        plain('Lead the family away and leave the cellar to the ghouls', { text: 'They are alive. Their farm feeds the dead now.', effects: [doom(1)] }),
      ],
    },
    {
      id: 'lich_h_knock', title: 'A Knock at Midnight',
      text: 'Someone is knocking at your door. Through the shutters you see your landlady’s husband — buried last month — waiting patiently, head tilted, in his funeral coat.',
      decks: ['kind:settlement'], kind: 'calamity', cond: hintCond(CAL, { calamityStage: { min: 2 } }),
      choices: [
        plain('Open the door with your weapon ready', { text: 'He smiles with a mouth full of earth.', effects: [fight('grave_ghoul', [shaken(4)], [hurt(6), shaken(8)])] }),
        checked({
          text: 'Speak to him through the door', dc: 16, using: [{ attr: 'willpower' }, { school: 'necromancy' }, { school: 'spirit' }], label: 'speak_dead',
          win: { text: '"He calls us. All of us. From under Duskhallow." Then he walks away to lie down in his grave again.', effects: [shaken(4), doom(-1)] },
          fail: { text: 'He answers in your mother’s voice. You do not sleep again that night.', effects: [shaken(12)] },
        }),
        plain('Bar the door and wait for dawn', { text: 'The knocking stops an hour before sunrise. Somewhere down the street, a scream.', effects: [shaken(6), rep(-2)] }),
      ],
    },
    {
      id: 'lich_h_grey_pall', title: 'Night Without Dawn',
      text: 'The sun has not risen properly in nine days. Grey light, grey fields, grey faces. A crowd gathers at the temple of Solenne, praying for morning.',
      decks: ['any'], kind: 'calamity', cond: hintCond(CAL, { calamityStage: { min: 3 } }), cooldown: 6,
      choices: [
        checked({
          text: 'Call down light over the town', badge: 'Light', show: { any: [{ school: { id: 'light', rank: 3 } }, { spell: 'tag:light' }] }, dc: 18, using: [{ school: 'light' }, { attr: 'willpower' }], label: 'faith',
          win: { text: 'For an hour the town stands in true sunlight. People weep. The pall thins.', effects: [fame(10), rep(10), doom(-3)] },
          fail: { text: 'Your light gutters in the grey like a candle in a storm.', effects: [shaken(8)] },
        }),
        plain('Lead the prayers yourself', { text: 'Your voice carries. It does not bring the sun, but it brings the town together.', effects: [{ op: 'meter', id: 'piety', key: 'solenne', amount: 6 }, rep(4)] }, { cost: [time(1)] }),
        plain('Sell lamp-oil at triple price', { text: 'Profitable darkness.', effects: [gold(40), rep(-10), { op: 'meter', id: 'morality', amount: -6 }] }),
      ],
    },
    {
      id: 'lich_h_pale_court', title: 'A Quarrel Among the Dead',
      text: 'In a bone-lit tavern, two Pale Court nobles argue in hissing whispers. The Hollow King is no king of theirs, one says, and the other says he soon will be.',
      decks: ['underworld'], kind: 'calamity', cond: hintCond(CAL),
      choices: [
        plain('Offer the loyalist your help against the usurper', { text: 'She studies you a long time. "A living ally. How useful." She tells you where his heart is hidden.', effects: [rep(8, 'faction:pale_court'), { op: 'if', cond: canStart(CH), then: [start(CH)] }] }),
        plain('Sell what you hear to the usurper’s agents', { text: 'Grave-silver, cold and heavy. Somebody will be unmade by morning.', effects: [gold(50), { op: 'res', id: 'corruption', amount: 4 }, doom(2), rep(-10, 'faction:pale_court')] }),
        plain('Drink up and stay out of it', { text: 'The dead quarrel; the living drink.', effects: [] }),
      ],
    },
  ]),
];
