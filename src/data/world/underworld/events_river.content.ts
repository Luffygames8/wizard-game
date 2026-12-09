import { content } from '../../schemas';
import {
  UNDEAD, LIVING, gold, pay, hp, sta, san, cor, fame, honor, infamy, moral, piety, rep, court, flag, item,
  time, age, loot, injury, doom, rel, encounter, schoolXp, martialXp, alchemyXp, bond, fight, log,
  MIGHT, SNEAK, NERVE, BEASTLY,
} from './uw';

/** The River of Ash (deck "river_of_ash", T4 wild): 15 events. */
export default content('event', [
  {
    id: 'uw_ra_ferry_crossing', title: 'The Ash Ferry',
    text: 'A black barge looms out of the drifting ash. Oboll the Ferryman leans on his pole. "Far bank\'s where the good salvage is. Coin, or a memory. Living folk can pay in years."',
    decks: ['river_of_ash'], kind: 'npc', npc: { id: 'uw_ferryman_oboll' },
    choices: [
      { text: 'Pay in coin (20 gold)', cost: [gold(-20)], outcomes: [{ text: 'He poles you across to a bank of bone-white sand and half-buried grave goods.', effects: [loot('loot_t4')] }] },
      { text: 'Ride as his friend', show: { flag: 'uw_oboll_ferry' }, outcomes: [{ text: '"For you, free. This once." He even points out where to dig.', effects: [loot('loot_t4'), rel('$npc', 2)] }] },
      { text: 'Pay with a year of your life', badge: 'Living', show: LIVING, outcomes: [{ text: 'You feel the year leave you like heat from a cooling stone. The far bank glitters.', effects: [age(4), loot('loot_t4'), loot('loot_undead')] }] },
      { text: 'Pay with a memory', badge: 'Undead', show: UNDEAD, outcomes: [{ text: 'He takes the memory of your last sunrise. You will not miss it, you tell yourself.', effects: [san(-10), loot('loot_t4'), loot('loot_undead')] }] },
      { text: 'Wave him on', outcomes: [{ text: 'He drifts back into the ash, humming.', effects: [] }] },
    ],
  },
  {
    id: 'uw_ra_ash_salamander', title: 'Embers in the Ash',
    text: 'The ash shifts and glows. An ash salamander the size of a barge rises, its back a field of embers.',
    decks: ['river_of_ash'], kind: 'combat',
    choices: [
      { text: 'Fight it', outcomes: [{ text: 'Heat in a land without heat.', effects: [fight('ash_salamander', [loot('loot_beast'), fame(3)], [hp(-10), injury('burn_scars')])] }] },
      { text: 'Douse it with water magic', show: { school: { id: 'water', rank: 2 } }, badge: 'Water', outcomes: [{ text: 'It hisses into a sulking heap of cinders and slinks away.', effects: [schoolXp('water', 20)] }] },
      { text: 'Retreat up the bank', check: { dc: 14, using: [{ attr: 'agility' }], label: 'flee' },
        outcomes: { success: [{ text: 'You scramble clear.', effects: [] }], fail: [{ text: 'Its tail catches you.', effects: [hp(-14)] }] } },
    ],
  },
  {
    id: 'uw_ra_drowning_souls', title: 'Drowning in Ash',
    text: 'Faint hands reach up out of the grey current: souls sinking into the river, unremembered, about to be lost for good.',
    decks: ['river_of_ash'], kind: 'mystery',
    choices: [
      { text: 'Pull them out', cost: [sta(-15)], outcomes: [{ text: 'You haul out three. They cling to you, then drift toward Duskhallow, whispering thanks.', effects: [moral(8), piety(8), hp(-5)] }] },
      { text: 'Bottle them for the Glass Market', outcomes: [{ text: 'Mother Quill will pay well. You try not to listen to the jars.', effects: [gold(45), moral(-12), cor(4)] }] },
      { text: 'Feed one to your necromancy', show: { school: { id: 'necromancy' } }, badge: 'Necromancy', outcomes: [{ text: 'The soul goes into you. Power, and a stranger\'s grief.', effects: [schoolXp('necromancy', 35), cor(5), san(-6)] }] },
      { text: 'Look away', outcomes: [{ text: 'The hands sink. The ash smooths over.', effects: [san(-4)] }] },
    ],
  },
  {
    id: 'uw_ra_ash_hound_den', title: 'The Hound Den',
    text: 'A den of ash hounds in a hollow of piled bones. A litter of whelps tumbles in the embers.',
    decks: ['river_of_ash'], kind: 'beast',
    choices: [
      { text: 'Approach the mother', check: { dc: 17, using: BEASTLY, label: 'approach' },
        outcomes: { success: [{ text: 'She allows it. One whelp follows you out.', effects: [encounter('ash_hound')] }], fail: [{ text: 'She defends her litter.', effects: [fight('ash_hound', [], [hp(-6)])] }] } },
      { text: 'Steal a whelp while she hunts', check: { dc: 15, using: SNEAK, label: 'steal' },
        outcomes: { success: [{ text: 'You get away clean, a squirming whelp under your arm.', effects: [encounter('ash_hound'), moral(-2)] }], fail: [{ text: 'She was not hunting.', effects: [hp(-15)] }] } },
      { text: 'Leave them', outcomes: [{ text: 'A good mother is a good reason to walk on.', effects: [] }] },
    ],
  },
  {
    id: 'uw_ra_raven_flock', title: 'Wings over the River',
    text: 'A flock of bone ravens circles a corpse-barge, quarrelling. One is smaller than the others, and losing.',
    decks: ['river_of_ash'], kind: 'beast',
    choices: [
      { text: 'Help the small one', check: { dc: 14, using: BEASTLY, label: 'help' },
        outcomes: { success: [{ text: 'It hops onto your arm and stays.', effects: [encounter('bone_raven')] }], fail: [{ text: 'The whole flock turns on you.', effects: [hp(-6)] }] } },
      { text: 'Search the corpse-barge', outcomes: [{ text: 'The ravens left the valuables. Ravens of bone do not eat; they collect.', effects: [loot('loot_undead')] }] },
      { text: 'Walk on', outcomes: [{ text: 'They quarrel behind you for an hour.', effects: [] }] },
    ],
  },
  {
    id: 'uw_ra_shadow_cat', title: 'The Cat on the Bone-Bridge',
    text: 'On a bridge of ribs across the ash, a shadow cat sits watching the current, as cats do.',
    decks: ['river_of_ash'], kind: 'beast',
    choices: [
      { text: 'Sit beside it and watch the river too', cost: [time(1)], check: { dc: 16, using: BEASTLY, label: 'patience' },
        outcomes: { success: [{ text: 'After an hour it leans against you. That is cat for "yes".', effects: [encounter('shadow_cat')] }], fail: [{ text: 'It leaves, unimpressed.', effects: [] }] } },
      { text: 'Bring your own beast to meet it', show: { beastCount: { min: 1 } }, outcomes: [{ text: 'They sniff each other with deep suspicion and then nap together.', effects: [bond(10), encounter('shadow_cat')] }] },
      { text: 'Cross quickly', outcomes: [{ text: 'It trips you on purpose.', effects: [hp(-3)] }] },
    ],
  },
  {
    id: 'uw_ra_lich_shrine', title: 'A Shrine of Black Glass',
    text: 'On an island in the ash, acolytes in black glass masks tend a shrine to the Ascendant. The air hums with stolen life.',
    decks: ['river_of_ash'], kind: 'calamity', cond: { any: [{ calamity: 'lich_ascendant' }, { flag: 'uw_lich_whisper_heard' }] },
    choices: [
      { text: 'Destroy the shrine', outcomes: [{ text: 'An acolyte steps between you and the glass.', effects: [fight('lich_acolyte', [doom(-4), fame(6), loot('loot_arcane')], [hp(-12), cor(3)])] }] },
      { text: 'Steal its focus stone', check: { dc: 18, using: SNEAK, label: 'steal' },
        outcomes: { success: [{ text: 'The shrine dims. In your pack, the stone whispers.', effects: [doom(-2), loot('loot_arcane'), cor(3)] }], fail: [{ text: 'The acolytes catch you and drain a little of your life into the glass.', effects: [hp(-15), doom(1)] }] } },
      { text: 'Pray at it', outcomes: [{ text: 'Power answers. It always does, at first.', effects: [cor(10), schoolXp('necromancy', 30, 'tome'), doom(1), moral(-8)] }] },
      { text: 'Report it to the Pale Court', outcomes: [{ text: 'The Court sends knights. Some do not come back. The shrine is gone.', effects: [court(6), doom(-1)] }] },
    ],
  },
  {
    id: 'uw_ra_sunken_barge', title: 'The Sunken Barge',
    text: 'Half buried in the ash lies a funeral barge, gilded, swollen with grave goods. Something below the deck is still breathing.',
    decks: ['river_of_ash'], kind: 'loot', cond: { any: [{ flag: 'uw_rumor_barge' }, { chance: 0.4 }] },
    choices: [
      { text: 'Dig out the hold', cost: [time(2), sta(-15)], outcomes: [{ text: 'The breathing thing wakes.', effects: [fight('grave_ghoul', [loot('loot_t4'), loot('loot_undead'), { op: 'unflag', id: 'uw_rumor_barge' }], [hp(-10)])] }] },
      { text: 'Grab what is on deck and go', outcomes: [{ text: 'Quick hands, a modest haul.', effects: [loot('loot_t3')] }] },
      { text: 'Bless the barge and leave it', outcomes: [{ text: 'The dead keep their gold. Morrowen notes your restraint.', effects: [piety(5), moral(2)] }] },
    ],
  },
  {
    id: 'uw_ra_ash_storm', title: 'Ash Storm',
    text: 'The wind rises and the river lifts into the sky. Grey ash fills your mouth, your eyes, your lungs.',
    decks: ['river_of_ash'], kind: 'trap',
    choices: [
      { text: 'Push through', check: { dc: 16, using: [{ attr: 'might' }, { attr: 'willpower' }], label: 'endure' },
        outcomes: { success: [{ text: 'You come out the other side grey as a ghost.', effects: [sta(-10)] }], fail: [{ text: 'You breathe too much of it.', effects: [hp(-12), sta(-15), { op: 'if', cond: { chance: 0.3 }, then: [injury('ruined_lungs')] }] }] } },
      { text: 'Shelter in a hollow of bones', cost: [time(2)], outcomes: [{ text: 'You wait it out, coughing.', effects: [sta(-5)] }] },
      { text: 'Part the storm with wind', show: { school: { id: 'air', rank: 2 } }, badge: 'Air', outcomes: [{ text: 'A pocket of clear air walks with you through the storm.', effects: [schoolXp('air', 20)] }] },
      { text: 'Walk on unbreathing', badge: 'Undead', show: UNDEAD, outcomes: [{ text: 'You do not need to breathe. You had almost forgotten.', effects: [] }] },
    ],
  },
  {
    id: 'uw_ra_memory_eddy', title: 'The Eddy of Memories',
    text: 'A slow whirlpool of glittering ash turns in a backwater. Every glint is a memory someone lost on the way down.',
    decks: ['river_of_ash'], kind: 'mystery',
    choices: [
      { text: 'Search it for your own lost memories', badge: 'Undead', show: UNDEAD, check: { dc: 16, using: NERVE, label: 'search' },
        outcomes: { success: [{ text: 'You find your own name as it was said by someone who loved you. You stand straighter.', effects: [san(15), { op: 'attr', id: 'willpower', amount: 1 }] }], fail: [{ text: 'You find someone else\'s worst day.', effects: [san(-10)] }] } },
      { text: 'Wade in to look', badge: 'Living', show: LIVING, outcomes: [{ text: 'The eddy takes some of yours in trade. You lose a year somewhere in there.', effects: [age(4), schoolXp('*', 20, 'study')] }] },
      { text: 'Scoop memories to sell', outcomes: [{ text: 'Collectors in Duskhallow will pay.', effects: [gold(30), moral(-3), san(-4)] }] },
      { text: 'Scry its depths', show: { any: [{ spell: 'tag:scry' }, { school: { id: 'divination', rank: 2 } }] }, badge: 'Divination', outcomes: [{ text: 'You see the Hollow Deep\'s history unfold. Knowledge, at a cost.', effects: [schoolXp('divination', 30), san(-5)] }] },
    ],
  },
  {
    id: 'uw_ra_bloodmoss_banks', title: 'Bloodmoss on the Bones',
    text: 'Along the banks, dark red moss grows thick over drowned bones, still faintly warm.',
    decks: ['river_of_ash'], kind: 'ingredient',
    choices: [
      { text: 'Harvest carefully', cost: [time(1)], check: { dc: 13, using: [{ alchemy: true }, { attr: 'intellect' }], label: 'harvest' },
        outcomes: { success: [{ text: 'A fine harvest, cut cleanly.', effects: [{ op: 'ingredient', id: 'bloodmoss', qty: 4 }, alchemyXp(15, 'gather')] }], fail: [{ text: 'You tear most of it. The rest bleeds.', effects: [{ op: 'ingredient', id: 'bloodmoss', qty: 1 }] }] } },
      { text: 'Rip up all of it', outcomes: [{ text: 'Plenty, and something under the bones does not like being uncovered.', effects: [{ op: 'ingredient', id: 'bloodmoss', qty: 3 }, fight('grave_ghoul', [], [hp(-5)])] }] },
      { text: 'Leave it', outcomes: [{ text: 'It pulses gently as you pass.', effects: [] }] },
    ],
  },
  {
    id: 'uw_ra_death_knight_ford', title: 'The Knight at the Ford',
    text: 'At the only ford for miles stands a death knight in black plate, sword grounded. "None cross. Unless they best me."',
    decks: ['river_of_ash'], kind: 'combat', rarity: 'uncommon',
    choices: [
      { text: 'Duel him with honor', show: { martialLevel: { min: 2 } }, outcomes: [{ text: 'He salutes, and attacks.', effects: [fight('death_knight', [fame(10), honor(5), martialXp(40), { op: 'feat', id: 'named_slayer' }], [hp(-10)], true)] }] },
      { text: 'Fight him with everything', outcomes: [{ text: 'He does not care how you fight.', effects: [fight('death_knight', [fame(8), loot('loot_t4')], [hp(-10)], true)] }] },
      { text: 'Ask what he guards', check: { dc: 16, using: [{ attr: 'charisma' }, { meter: 'honor', per: 0.1 }], label: 'talk' },
        outcomes: { success: [{ text: 'He guards the grave of his king, downstream. He lets you pass if you swear not to disturb it.', effects: [honor(3), flag('uw_oath_knight', true)] }], fail: [{ text: '"Words are wind. Steel or turn back."', effects: [] }] } },
      { text: 'Turn back', outcomes: [{ text: 'He watches you go, unmoving.', effects: [] }] },
    ],
  },
  {
    id: 'uw_ra_ghoul_pack', title: 'The Hungry Bank',
    text: 'A pack of feral ghouls, gone wild on the riverbank, crouch over something and turn to look at you.',
    decks: ['river_of_ash'], kind: 'combat',
    choices: [
      { text: 'Fight', outcomes: [{ text: 'They come low and fast.', effects: [fight('grave_ghoul', [loot('loot_undead')], [hp(-8)])] }] },
      { text: 'Speak to them as a ghoul', badge: 'Ghoul', show: { race: 'ghoul' }, outcomes: [{ text: 'You share the hunger. They share the kill, and tell you where the river hides its treasures.', effects: [loot('loot_t3'), moral(-3)] }] },
      { text: 'Sneak around them', check: { dc: 15, using: SNEAK, label: 'sneak' },
        outcomes: { success: [{ text: 'You slip by.', effects: [] }], fail: [{ text: 'They smell you.', effects: [fight('grave_ghoul', [], [hp(-8)])] }] } },
    ],
  },
  {
    id: 'uw_ra_ash_pearls', title: 'Ash Pearls',
    text: 'In the shallows, grey oyster-shells cling to drowned shields. Ash pearls form where grief settles, the boatmen say.',
    decks: ['river_of_ash'], kind: 'material',
    choices: [
      { text: 'Dive for pearls', cost: [sta(-15)], check: { dc: 15, using: [{ attr: 'might' }, { attr: 'luck' }], label: 'dive' },
        outcomes: { success: [{ text: 'Two pearls, grey and glowing.', effects: [item('pearl', 2)] }], fail: [{ text: 'Ash in your lungs, nothing in your hand.', effects: [hp(-6)] }] } },
      { text: 'Pry gems from the drowned shields', outcomes: [{ weight: 2, text: 'A gemstone pops free.', effects: [item('gemstone')] }, { weight: 1, text: 'The shield\'s owner is still attached.', effects: [fight('skeleton', [item('gemstone')], [hp(-4)])] }] },
      { text: 'Leave the grief where it lies', outcomes: [{ text: 'Some treasure is better unspent.', effects: [moral(1)] }] },
    ],
  },
  {
    id: 'uw_ra_warmth_drains', title: 'The River Wants Your Warmth',
    text: 'The ash clings to you like hungry snow. Your fingers whiten. The river has noticed something alive walking its banks.',
    decks: ['river_of_ash'], kind: 'curse', cond: LIVING,
    choices: [
      { text: 'Kindle a light against it', show: { any: [{ itemTag: 'light' }, { spell: 'tag:light' }] }, badge: 'Light', outcomes: [{ text: 'The ash falls away from the light like frightened birds.', effects: [] }] },
      { text: 'Pray to Morrowen for safe passage', check: { dc: 14, using: [{ meter: 'piety', key: 'morrowen', per: 0.3 }, { attr: 'willpower' }], label: 'pray' },
        outcomes: { success: [{ text: 'The ash goes still. She has let you pass.', effects: [piety(3)] }], fail: [{ text: 'The river takes its toll.', effects: [age(2), hp(-8)] }] } },
      { text: 'Run for higher ground', cost: [sta(-12)], outcomes: [{ text: 'You make it, chilled to the marrow.', effects: [san(-4)] }] },
    ],
  },
]);
