import { content } from '../../schemas';
import {
  gold, pay, hp, sta, san, time, injury, honor, fame, infamy, influence, morality, rep, clan, piety, rel, flag, item, loot, chain, fight,
  mxp, sxp, bond, enc, feat, random, log, MARTIAL, AGILE, TALK, WITS, HUNT, TAMER, SURVIVE,
} from './fx';

/**
 * Northmarch quest chains. Chain steps carry no `event`: each step's event sits in a location deck with
 * `cond: { chain: { id, step } }` and is drawn (×3 weight) when you explore there.
 */
const JARL = 'chain_northmarch_jarl_seat';
const WOLF = 'chain_northmarch_pale_wolf';
const at = (id: string, step: string) => ({ chain: { id, step } });

export default [
  content('eventChain', [
    {
      id: JARL, name: 'The Wolf Seat',
      desc: 'Someone in Skaldhold means to take Jarl Ragna\'s high seat by treachery. Find the proof, bring it to the Thing, and survive the holmgang that follows.',
      steps: [
        { id: 'whispers', desc: 'Ask around Skaldhold for who is plotting against the jarl.' },
        { id: 'evidence', desc: 'You have proof. Bring it before the Thing.' },
        { id: 'thing', desc: 'The Thing has heard you. The accused demands holmgang.' },
        { id: 'holmgang', desc: 'Fight, or find a champion, on the holmgang hide.' },
      ],
      reward: [rel('nm_jarl_ragna', 20), clan(12), influence(10), fame(8), honor(5), item('silver_ring', 1)],
    },
    {
      id: WOLF, name: 'The Pale King of the Wolfpine',
      desc: 'A wolf as white and big as a pony is leading packs against Frostford. Learn its ways from the trapper, follow its trail into the Wolfpine, and end the raids.',
      steps: [
        { id: 'vow', desc: 'You vowed to end the raids. Find someone in Frostford who knows the Pale King.' },
        { id: 'counsel', desc: 'Kol told you where it hunts. Pick up its trail in the Wolfpine.' },
        { id: 'trail', desc: 'You are on its trail. Find its den.' },
        { id: 'den', desc: 'You found the den. Face the Pale King.' },
      ],
      reward: [rep(10), gold(40), morality(2)],
    },
  ]),
  content('event', [
    // ------------------------------------------------------------- The Wolf Seat
    {
      id: 'nm_ch_jarl_whispers', title: 'A Knife Under the Seat', kind: 'chain', decks: ['skaldhold'], once: true, npc: { id: 'nm_jarl_ragna' },
      cond: { meter: { id: 'reputation', key: 'faction:clans_of_northmarch', min: 0 } },
      text: 'Jarl Ragna speaks to you alone, by the cold end of the hall. "Someone sold my raid-plans to the Greymanes. Someone wants my seat. I can trust nobody who wants anything from me. You want very little. Find them."',
      choices: [
        { text: 'Agree to hunt the traitor', outcomes: [{ text: 'She gives you a token: the wolf-ring of her house. "Show it and doors open."', effects: [chain(JARL, 'start'), rel('$npc', 5)] }] },
        { text: 'Ask for payment first', outcomes: [{ text: '"Mercenary. Good. Mercenaries are honest about it." Forty silver, now.', effects: [chain(JARL, 'start'), gold(40), rel('$npc', -2)] }] },
        { text: 'Refuse: clan politics kill outsiders', outcomes: [{ text: 'She nods. "Then forget we spoke." You do not quite manage to.', effects: [rel('$npc', -3)] }] },
      ],
    },
    {
      id: 'nm_ch_jarl_evidence', title: 'The Steward\'s Chest', kind: 'chain', decks: ['skaldhold'], cond: at(JARL, 'whispers'),
      text: 'All the whispers lead to Leif\'s uncle Orm, the jarl\'s own steward. He keeps a locked chest in the counting-house, and Hrolf Oathless has been seen leaving it at night.',
      choices: [
        {
          text: 'Break into the counting-house', cost: [time(1)], check: { dc: 16, using: [{ attr: 'agility' }, { itemTag: 'lockpicks', bonus: 4 }, { school: 'illusion' }] },
          outcomes: {
            success: [{ text: 'Letters to the Greymane chief in Orm\'s own hand. Enough to hang a steward.', effects: [chain(JARL, 'evidence')] }],
            fail: [{ text: 'A guard\'s cudgel finds you in the dark. You get away, but Orm is warned.', effects: [hp(-10), infamy(2)] }],
          },
        },
        { text: 'Buy the letters from Hrolf', cost: [pay(30)], outcomes: [{ text: 'Hrolf sells his own employer without blinking. "Business."', effects: [chain(JARL, 'evidence'), honor(-2), rel('nm_hrolf_oathless', 4)] }] },
        {
          text: 'Read the steward\'s mind at supper', badge: 'Mind', show: { school: { id: 'mind' } }, check: { dc: 15, using: [{ school: 'mind' }, { attr: 'willpower' }] },
          outcomes: {
            success: [{ text: 'You see the letters, the chest, the key on his belt. Easy to fetch after that.', effects: [chain(JARL, 'evidence'), san(-4)] }],
            fail: [{ text: 'He feels the touch, and stares at you across the table.', effects: [san(-6)] }],
          },
        },
        { text: 'Sell what you know to Orm instead', badge: 'Betrayal', outcomes: [{ text: 'Orm pays handsomely for the jarl\'s suspicions. You are now part of the plot.', effects: [chain(JARL, 'failed'), gold(60), honor(-12), morality(-6), rel('nm_jarl_ragna', -25), flag('nm_betrayed_jarl')] }] },
      ],
    },
    {
      id: 'nm_ch_jarl_thing', title: 'Before the Thing-Stone', kind: 'chain', decks: ['skaldhold'], cond: at(JARL, 'evidence'),
      text: 'The clans gather. You stand at the Thing-stone with Orm\'s letters in your hand and every eye on you. Orm smiles. He has friends in this crowd.',
      choices: [
        {
          text: 'Read the letters aloud and make the case', check: { dc: 17, using: [{ attr: 'charisma' }, { meter: 'honor', per: 0.15 }, { meter: 'prestige', per: 0.05 }] },
          outcomes: {
            success: [{ text: 'The lawspeaker declares Orm outlawed. Orm, white with rage, claims holmgang: the gods will judge.', effects: [chain(JARL, 'thing'), influence(4), clan(4)] }],
            fail: [{ text: 'Orm calls them forgeries and the crowd splits. Only holmgang will settle it now, and you look like a liar.', effects: [chain(JARL, 'thing'), clan(-3), honor(-1)] }],
          },
        },
        { text: 'Let the jarl speak; stand beside her', outcomes: [{ text: 'She is a better speaker than you. Orm claims holmgang anyway, and names you as his opponent.', effects: [chain(JARL, 'thing'), rel('nm_jarl_ragna', 5)] }] },
      ],
    },
    {
      id: 'nm_ch_jarl_holmgang', title: 'Holmgang for the Wolf Seat', kind: 'chain', decks: ['skaldhold'], cond: at(JARL, 'thing'),
      text: 'The hide is staked out below the hall. Orm will not fight himself; he names a champion, a southern duelist with a thin sword and no clan. The whole of Skaldhold watches.',
      choices: [
        {
          text: 'Fight the champion yourself', cost: [sta(-10)],
          outcomes: [{ text: 'Three shields each. Until one yields.', effects: [chain(JARL, 'holmgang'), fight('duelist', [chain(JARL, 'done'), mxp(40), sxp(25), fame(5)], [chain(JARL, 'failed'), hp(-15), honor(2)])] }],
        },
        {
          text: 'Name Astrid Redaxe as your champion', show: { relTier: { npc: 'nm_astrid_redaxe', min: 'friend' } }, cost: [pay(40)],
          outcomes: [{ text: 'Astrid grins and walks onto the hide.', effects: [chain(JARL, 'holmgang'), random([3, [chain(JARL, 'done'), rel('nm_astrid_redaxe', 8)]], [1, [chain(JARL, 'failed'), log('Astrid falls. Orm keeps his head; the jarl does not forgive the defeat easily.', 'bad')]])] }],
        },
        {
          text: 'Expose the champion as paid by Orm\'s Greymane allies', check: { dc: 18, using: WITS },
          outcomes: {
            success: [{ text: 'The champion\'s purse has Greymane silver in it. The lawspeaker ends the holmgang before it starts. Orm is drowned in the fjord.', effects: [chain(JARL, 'done'), influence(3)] }],
            fail: [{ text: 'No proof. The crowd jeers: a coward\'s trick. You must fight now, rattled.', effects: [chain(JARL, 'holmgang'), honor(-3), fight('duelist', [chain(JARL, 'done')], [chain(JARL, 'failed'), hp(-15)])] }],
          },
        },
      ],
    },
    // ------------------------------------------------------------- The Pale King
    {
      id: 'nm_ch_wolf_tracks', title: 'Pawprints the Size of Plates', kind: 'chain', decks: ['frostford'], once: true,
      text: 'Another steading raided in the night: three goats and a dog gone, a palisade bitten through. In the snow, pawprints the size of plates. "The Pale King," the herders say, and spit.',
      choices: [
        { text: 'Vow before the town to end the raids', outcomes: [{ text: 'They cheer, a little doubtfully. Osk pours you a horn.', effects: [chain(WOLF, 'start'), honor(2), rep(2)] }] },
        { text: 'Offer to do it, for the herders\' bounty', outcomes: [{ text: 'They pool twenty silver, half now.', effects: [chain(WOLF, 'start'), gold(10)] }] },
        { text: 'Not your goats', outcomes: [{ text: 'The herders turn back to their bitten fences.', effects: [] }] },
      ],
    },
    {
      id: 'nm_ch_wolf_counsel', title: 'What Kol Knows', kind: 'chain', decks: ['frostford'], cond: at(WOLF, 'vow'), npc: { id: 'nm_kol_greymantle' },
      text: 'Kol Greymantle listens to your vow and does not laugh. "I saw it, once. It was old when I was young. It hunts the frozen lake below the Greycliff, and it hates fire. It is not just a wolf."',
      choices: [
        { text: 'Pay him to show you its hunting grounds', cost: [pay(20), time(1)], outcomes: [{ text: 'He walks you to the edge of the Wolfpine and points. "From here, you follow."', effects: [chain(WOLF, 'counsel'), rel('$npc', 4)] }] },
        { text: 'Help him with his traps in exchange', cost: [time(2), sta(-15)], outcomes: [{ text: 'Two cold days. He tells you everything.', effects: [chain(WOLF, 'counsel'), rel('$npc', 8), item('torch', 2)] }] },
        { text: 'Ask about it as a tamer, not a hunter', badge: 'Tamer', show: { class: 'beast_tamer' }, outcomes: [{ text: 'He looks at you a long time. "Then you\'ll need to meet it unarmed. Gods keep you." He tells you the way.', effects: [chain(WOLF, 'counsel'), flag('nm_pale_king_parley'), rel('$npc', 3)] }] },
      ],
    },
    {
      id: 'nm_ch_wolf_trail', title: 'The Frozen Lake', kind: 'chain', decks: ['wolfpine'], cond: at(WOLF, 'counsel'),
      text: 'Below the Greycliff, a lake frozen black. Fresh blood on the ice, a dragged carcass, and the long pale prints going north into the trees.',
      choices: [
        {
          text: 'Track it across the ice', cost: [time(1)], check: { dc: 16, using: HUNT },
          outcomes: {
            success: [{ text: 'You keep the trail through two snowfalls.', effects: [chain(WOLF, 'trail')] }],
            fail: [{ text: 'The ice groans; you go through to the knee and lose the trail. You will have to try again.', effects: [hp(-8), sta(-10)] }],
          },
        },
        { text: 'Send your beast ahead to scout', show: { beast: { ability: 'scout' } }, outcomes: [{ text: 'Your beast returns bristling and leads you on.', effects: [chain(WOLF, 'trail'), bond(10)] }] },
        { text: 'Bait it with a carcass and wait', cost: [time(2)], outcomes: [{ weight: 2, text: 'At dawn, the bait is gone and the trail is fresh.', effects: [chain(WOLF, 'trail'), sta(-10)] }, { weight: 1, text: 'A frost-wolf pack takes the bait, and then notices you.', effects: [fight('frost_wolf', [loot('loot_beast')], [hp(-10)])] }] },
      ],
    },
    {
      id: 'nm_ch_wolf_den', title: 'The Bone-Strewn Hollow', kind: 'chain', decks: ['wolfpine'], cond: at(WOLF, 'trail'),
      text: 'The trail ends at a hollow under a fallen giant pine. Bones everywhere, some of them human and old. Its pack sleeps at the mouth. The Pale King is inside.',
      choices: [
        {
          text: 'Creep past the sleeping pack', check: { dc: 16, using: [{ attr: 'agility' }, { school: 'illusion' }, { style: 'moonless_edge' }] },
          outcomes: {
            success: [{ text: 'Not one wolf stirs. You are at the den\'s mouth.', effects: [chain(WOLF, 'den')] }],
            fail: [{ text: 'A wolf wakes. You fight your way to the den.', effects: [fight('frost_wolf', [chain(WOLF, 'den')], [hp(-12), injury('deep_scar')])] }],
          },
        },
        { text: 'Drive the pack off with fire', show: { any: [{ item: 'torch' }, { school: { id: 'fire' } }] }, outcomes: [{ text: 'They scatter into the trees, howling. The den is open, and the King is awake.', effects: [chain(WOLF, 'den'), sta(-8)] }] },
        { text: 'Turn back for now', outcomes: [{ text: 'You will return better prepared.', effects: [san(-3)] }] },
      ],
    },
    {
      id: 'nm_ch_wolf_king', title: 'The Pale King', kind: 'chain', decks: ['wolfpine'], cond: at(WOLF, 'den'),
      text: 'It rises from the dark: white as the glacier, big as a pony, eyes like old ice. It does not snarl. It looks at you as a chief looks at a stranger in the hall.',
      choices: [
        {
          text: 'Fight it to the death', cost: [sta(-10)],
          outcomes: [{ text: 'It moves like a blizzard.', effects: [fight('dire_wolf', [chain(WOLF, 'done'), feat('named_slayer'), fame(10), mxp(40), loot('loot_beast', 2)], [hp(-20), injury('deep_scar'), chain(WOLF, 'failed')], true)] }],
        },
        {
          text: 'Offer it a pact: the Wolfpine, not Frostford', badge: 'Tamer', show: { flag: 'nm_pale_king_parley' }, check: { dc: 18, using: TAMER },
          outcomes: {
            success: [{ text: 'It lowers its great head to yours. The raids end. Verdana\'s priests will hear of this.', effects: [chain(WOLF, 'done'), piety(10), morality(5), bond(20), fame(5)] }],
            partial: [{ text: 'It considers you, then turns away. The raids slow. It is not over.', effects: [san(-5)] }],
            fail: [{ text: 'It decides you are prey.', effects: [hp(-18), chain(WOLF, 'failed')] }],
          },
        },
        {
          text: 'Wound it and drive it north', check: { dc: 17, using: MARTIAL },
          outcomes: {
            success: [{ text: 'Bleeding, it turns north, deeper into the Wolfpine, and does not come back.', effects: [chain(WOLF, 'done'), mxp(25), honor(2)] }],
            fail: [{ text: 'It drives you off instead.', effects: [hp(-15)] }],
          },
        },
      ],
    },
  ]),
];

