import { content, type CheckDef, type Effect } from '../schemas';

/**
 * Grandmaster trials (Guild.ranks[5].trial) and academy capstones (Academy.capstone).
 * Not on any drawn deck: the institutions system starts them directly.
 * Every trial outcome sets `guild_trial:<id>` (pass) or `guild_trial_failed:<id>` (fail) — never neither.
 * Capstone success sets `capstone:<academyId>`; failure costs something and the capstone can be retried.
 */
const pass = (g: string): Effect => ({ op: 'flag', id: `guild_trial:${g}` });
const fail = (g: string): Effect => ({ op: 'flag', id: `guild_trial_failed:${g}` });
const cap = (a: string): Effect => ({ op: 'flag', id: `capstone:${a}` });

/** A tiered checked choice for a guild trial: crit/success pass (crit adds a bonus), partial/fail fail. */
function trialChoice(g: string, text: string, check: CheckDef, o: { win: string; lose: string; bonus?: Effect[]; cost?: Effect[]; hurt?: Effect[]; show?: object; badge?: string }) {
  return {
    text, check: { ...check, label: 'guild_trial' }, cost: o.cost, show: o.show, badge: o.badge,
    outcomes: {
      crit: [{ text: o.win + ' The hall will be talking about it for a generation.', effects: [pass(g), { op: 'meter', id: 'prestige', amount: 5 } as Effect, ...(o.bonus ?? [])] }],
      success: [{ text: o.win, effects: [pass(g), ...(o.bonus ?? [])] }],
      partial: [{ text: o.lose + ' It was close. Not close enough.', effects: [fail(g)] }],
      fail: [{ text: o.lose, effects: [fail(g), ...(o.hurt ?? [{ op: 'res', id: 'health', amount: -10 } as Effect])] }],
    },
  };
}
/** A capstone choice: success/crit complete the capstone; partial/fail send it back. */
function capChoice(a: string, text: string, check: CheckDef, o: { win: string; lose: string; bonus?: Effect[]; cost?: Effect[]; hurt?: Effect[]; show?: object; badge?: string }) {
  return {
    text, check: { ...check, label: 'capstone' }, cost: o.cost, show: o.show, badge: o.badge,
    outcomes: {
      crit: [{ text: o.win + ' The masters ask to keep a copy for the library.', effects: [cap(a), { op: 'meter', id: 'prestige', amount: 6 } as Effect, ...(o.bonus ?? [])] }],
      success: [{ text: o.win, effects: [cap(a), { op: 'meter', id: 'prestige', amount: 3 } as Effect, ...(o.bonus ?? [])] }],
      partial: [{ text: o.lose + ' The panel sends it back with notes. You may try again.', effects: [{ op: 'res', id: 'sanity', amount: -4 } as Effect] }],
      fail: [{ text: o.lose, effects: o.hurt ?? [{ op: 'res', id: 'sanity', amount: -10 } as Effect] }],
    },
  };
}
const withdraw = (g: string) => ({ text: 'Withdraw from the trial with your dignity intact.', hint: 'Counts as a failed trial.', outcomes: [{ text: 'You bow out. Some respect the honesty; most remember the retreat.', effects: [fail(g)] }] });
const postpone = { text: 'Ask for more time.', hint: 'No progress, no penalty.', outcomes: [{ text: 'The masters agree, with sighs. Your project waits.', effects: [{ op: 'meter', id: 'prestige', amount: -1 } as Effect] }] };

export default content('event', [
  // ================================================================ guild Grandmaster trials
  {
    id: 'trial_adventurers_guild', title: 'The Guildmaster’s Hunt', kind: 'guild', decks: ['trial'],
    text: 'The council hands you a sealed bounty: a beast that has killed three B-rank adventurers. Bring back its head, or don’t come back.',
    choices: [
      trialChoice('adventurers_guild', 'Track it to its lair and fight it on your terms.', { dc: 22, using: [{ martial: true }, { school: '*' }, { attr: 'might' }] },
        { win: 'Its head hangs in the hall by nightfall.', lose: 'It gets away, and so do you, barely.', bonus: [{ op: 'meter', id: 'fame', amount: 5 }] }),
      trialChoice('adventurers_guild', 'Hire hunters and bait a trap with silver.', { dc: 18, using: [{ attr: 'charisma' }, { attr: 'intellect' }] },
        { win: 'The trap springs. The council grumbles that you paid for your badge, but it is yours.', lose: 'The hired hunters run at the first roar.', cost: [{ op: 'gold', amount: -60 }], hurt: [{ op: 'res', id: 'stamina', amount: -10 }] }),
      trialChoice('adventurers_guild', 'Set your beasts on its trail.', { dc: 19, using: [{ tamer: true }, { attr: 'charisma' }] },
        { win: 'Your pack corners it in a ravine.', lose: 'Your beasts come back limping and afraid.', show: { beastCount: { min: 1 } }, badge: 'Beasts', hurt: [{ op: 'beastBond', beast: '*', amount: -5 }] }),
      withdraw('adventurers_guild'),
    ],
  },
  {
    id: 'trial_mages_conclave', title: 'The Archmagister’s Disputation', kind: 'guild', decks: ['trial'],
    text: 'Before the whole Conclave you must defend a new theory of magic — and then survive the counter-spells of those who disagree.',
    choices: [
      trialChoice('mages_conclave', 'Present original research and take every question.', { dc: 22, using: [{ school: '*' }, { attr: 'intellect' }] },
        { win: 'By midnight even your enemies are taking notes.', lose: 'A rival finds the flaw on page nine, and the hall laughs.', hurt: [{ op: 'res', id: 'sanity', amount: -12 }] }),
      trialChoice('mages_conclave', 'Win the vote in the corridors before the debate begins.', { dc: 20, using: [{ attr: 'charisma' }, { meter: 'influence', per: 10 }] },
        { win: 'The theory is weak; the votes are not.', lose: 'Your allies smell weakness and abstain.', cost: [{ op: 'meter', id: 'influence', amount: -5 }], hurt: [{ op: 'meter', id: 'prestige', amount: -5 }] }),
      trialChoice('mages_conclave', 'Prophesy the Conclave’s next century, and be right about tomorrow.', { dc: 18, using: [{ school: 'divination', minRank: 3 }, { attr: 'luck' }] },
        { win: 'Your prediction comes true at dawn. They elevate you in stunned silence.', lose: 'Tomorrow comes and nothing you foretold happens.', show: { school: { id: 'divination', rank: 2 } }, badge: 'Divination' }),
      withdraw('mages_conclave'),
    ],
  },
  {
    id: 'trial_blademasters_hall', title: 'The Hundred Blades', kind: 'guild', decks: ['trial'],
    text: 'One hundred members of the Hall stand in a ring. You must cross it. Each will strike once. You may not kill.',
    choices: [
      trialChoice('blademasters_hall', 'Walk the ring and turn every blade.', { dc: 23, using: [{ martial: true }, { attr: 'agility' }] },
        { win: 'You reach the far side unbloodied. The hundred raise their swords to you.', lose: 'The forty-third blade opens your arm.', bonus: [{ op: 'meter', id: 'honor', amount: 5 }], hurt: [{ op: 'res', id: 'health', amount: -18 }] }),
      trialChoice('blademasters_hall', 'Take the blows on purpose and keep walking.', { dc: 19, using: [{ attr: 'might' }, { attr: 'willpower' }] },
        { win: 'You arrive bleeding from a dozen cuts and grinning. The old masters approve.', lose: 'You fall to one knee before the end.', cost: [{ op: 'res', id: 'health', amount: -15 }] }),
      trialChoice('blademasters_hall', 'Break a blade with a single open-hand strike, then cross.', { dc: 20, using: [{ style: 'open_palm' }, { martial: true }] },
        { win: 'Steel shatters on bare skin. The ring parts for you.', lose: 'The steel holds. Your hand does not.', show: { style: { id: 'open_palm', rank: 2 } }, badge: 'Open Palm', hurt: [{ op: 'injury', id: 'shattered_hand' }] }),
      withdraw('blademasters_hall'),
    ],
  },
  {
    id: 'trial_beastmasters_lodge', title: 'Night in the Deepwood', kind: 'guild', decks: ['trial'],
    text: 'The Elders send you into the Deepwood unarmed, for one night, with only what beasts will follow you.',
    choices: [
      trialChoice('beastmasters_lodge', 'Call the wild to you and sleep among wolves.', { dc: 21, using: [{ tamer: true }, { attr: 'charisma' }] },
        { win: 'At dawn the Elders find you asleep in a ring of wolves. That is the whole trial.', lose: 'The wolves circle all night without coming close. You do not sleep.', bonus: [{ op: 'beastBond', beast: '*', amount: 10 }], hurt: [{ op: 'res', id: 'sanity', amount: -10 }] }),
      trialChoice('beastmasters_lodge', 'Trust your bonded beasts to keep the dark at bay.', { dc: 18, using: [{ tamer: true }, { attr: 'willpower' }] },
        { win: 'Your beasts stand watch till sunrise.', lose: 'One of them bolts at the first howl.', show: { beastCount: { min: 2 } }, badge: 'Bonded pack', hurt: [{ op: 'beastBond', beast: '*', amount: -8 }] }),
      trialChoice('beastmasters_lodge', 'Survive alone, by wits and silence.', { dc: 22, using: [{ attr: 'agility' }, { attr: 'intellect' }] },
        { win: 'You return with a story the Elders have not heard before.', lose: 'You are found at dawn up a tree, shivering.' }),
      withdraw('beastmasters_lodge'),
    ],
  },
  {
    id: 'trial_alchemists_circle', title: 'The Grand Alembic', kind: 'guild', decks: ['trial'],
    text: 'The Circle sets a cauldron before you and a dying man beside it. Brew what will save him. You have until moonrise.',
    choices: [
      trialChoice('alchemists_circle', 'Brew from first principles.', { dc: 22, using: [{ alchemy: true }, { attr: 'intellect' }] },
        { win: 'He sits up and asks for soup.', lose: 'The draught curdles. He dies quietly while you watch.', bonus: [{ op: 'meter', id: 'morality', amount: 3 }], hurt: [{ op: 'res', id: 'sanity', amount: -12 }] }),
      trialChoice('alchemists_circle', 'Test each step on yourself first.', { dc: 18, using: [{ alchemy: true }, { attr: 'willpower' }] },
        { win: 'Your own blood tells you which draught is right.', lose: 'You poison yourself before you find it.', cost: [{ op: 'res', id: 'toxicity', amount: 15 }], hurt: [{ op: 'res', id: 'health', amount: -15 }] }),
      trialChoice('alchemists_circle', 'Heal him with a spell and claim it was the brew.', { dc: 20, using: [{ school: 'healing' }, { attr: 'charisma' }] },
        { win: 'Nobody can prove a thing. You are Grand Alchemist, and a liar.', lose: 'An Elder smells the magic on him.', show: { school: { id: 'healing', rank: 2 } }, badge: 'Healing', bonus: [{ op: 'meter', id: 'honor', amount: -8 }], hurt: [{ op: 'meter', id: 'honor', amount: -10 }] }),
      withdraw('alchemists_circle'),
    ],
  },
  {
    id: 'trial_smiths_forge', title: 'Before the Undying Fire', kind: 'guild', decks: ['trial'],
    text: 'Forge a blade in the Undying Fire in a single night. The Forge-Fathers will strike it against Ferrum’s anvil. If it breaks, so do you.',
    choices: [
      trialChoice('smiths_forge', 'Work through the night without rest.', { dc: 22, using: [{ smithing: true }, { attr: 'might' }] },
        { win: 'The blade rings against the anvil like a bell.', lose: 'The blade snaps at the tang.', cost: [{ op: 'res', id: 'stamina', amount: -20 }] }),
      trialChoice('smiths_forge', 'Quench it with a rare catalyst.', { dc: 18, using: [{ smithing: true }, { itemTag: 'gem', bonus: 3 }] },
        { win: 'The steel takes a shimmer no one in the hall has seen.', lose: 'The catalyst cracks the steel instead.', show: { itemTag: 'gem' }, badge: 'Catalyst', bonus: [{ op: 'meter', id: 'fame', amount: 3 }] }),
      trialChoice('smiths_forge', 'Carve runes into the blade as you fold it.', { dc: 19, using: [{ school: 'runecraft' }, { smithing: true }] },
        { win: 'The runes flare as the hammer falls. The blade holds.', lose: 'A mis-cut rune shatters the edge.', show: { school: { id: 'runecraft', rank: 2 } }, badge: 'Runecraft' }),
      withdraw('smiths_forge'),
    ],
  },
  {
    id: 'trial_merchants_consortium', title: 'The Chair’s Wager', kind: 'guild', decks: ['trial'],
    text: 'The board will elevate you if you can turn a hundred gold into five hundred in a single season. They will be watching your ledgers.',
    choices: [
      trialChoice('merchants_consortium', 'Invest in a spice fleet bound for the southern isles.', { dc: 20, using: [{ attr: 'luck' }, { attr: 'intellect' }] },
        { win: 'The fleet returns heavy. The board applauds your nerve.', lose: 'Two ships founder. The board applauds your sincerity, coldly.', cost: [{ op: 'gold', amount: -100 }], bonus: [{ op: 'gold', amount: 200 }] }),
      trialChoice('merchants_consortium', 'Corner the grain market before the harvest.', { dc: 18, using: [{ attr: 'intellect' }, { meter: 'influence', per: 10 }] },
        { win: 'You profit enormously. Millbrook goes hungry for a month.', lose: 'The Crown intervenes and seizes your stock.', cost: [{ op: 'gold', amount: -100 }], bonus: [{ op: 'gold', amount: 150 }, { op: 'meter', id: 'morality', amount: -4 }, { op: 'meter', id: 'reputation', key: 'heartlands', amount: -5 }] }),
      trialChoice('merchants_consortium', 'Charm a rival house into a merger.', { dc: 21, using: [{ attr: 'charisma' }] },
        { win: 'Their ledgers become your ledgers.', lose: 'They take your proposal to the board, with annotations.', hurt: [{ op: 'meter', id: 'prestige', amount: -6 }] }),
      withdraw('merchants_consortium'),
    ],
  },
  {
    id: 'trial_shadowhand', title: 'The Unseen Theft', kind: 'guild', decks: ['trial'],
    text: 'Steal the Consortium Chair’s signet from her finger while she sleeps, and return it before she wakes. Proof of skill, not greed.',
    choices: [
      trialChoice('shadowhand', 'Climb in through the tower window.', { dc: 21, using: [{ attr: 'agility' }, { itemTag: 'climbing_gear', bonus: 3 }] },
        { win: 'The ring leaves and returns in a single breath.', lose: 'A guard dog wakes the house.', hurt: [{ op: 'meter', id: 'infamy', amount: 5 }, { op: 'res', id: 'health', amount: -8 }] }),
      trialChoice('shadowhand', 'Pick every lock between the cellar and her bedroom.', { dc: 19, using: [{ itemTag: 'lockpicks', bonus: 4 }, { attr: 'agility' }] },
        { win: 'Eleven locks. Not one scratch.', lose: 'The ninth lock is trapped.', show: { itemTag: 'lockpicks' }, badge: 'Lockpicks', hurt: [{ op: 'res', id: 'health', amount: -10 }] }),
      trialChoice('shadowhand', 'Walk in wearing her steward’s face.', { dc: 18, using: [{ school: 'illusion' }, { attr: 'charisma' }] },
        { win: 'She thanks you for tucking her in.', lose: 'The real steward is in the hallway.', show: { school: { id: 'illusion', rank: 2 } }, badge: 'Illusion', hurt: [{ op: 'meter', id: 'infamy', amount: 6 }] }),
      withdraw('shadowhand'),
    ],
  },
  {
    id: 'trial_order_of_dawn', title: 'Vigil of the Dawn', kind: 'guild', decks: ['trial'],
    text: 'Kneel before Solenne’s altar from dusk to dawn while the Order’s confessors recite every sin you have committed. Do not look away.',
    choices: [
      trialChoice('order_of_dawn', 'Kneel and listen without excuse.', { dc: 20, using: [{ attr: 'willpower' }, { meter: 'honor', per: 10 }] },
        { win: 'At sunrise light falls across your face and the confessors fall silent.', lose: 'Halfway through, you stand and walk out.', bonus: [{ op: 'meter', id: 'piety', key: 'solenne', amount: 10 }], hurt: [{ op: 'res', id: 'sanity', amount: -12 }] }),
      trialChoice('order_of_dawn', 'Confess first, before they can.', { dc: 18, using: [{ attr: 'charisma' }, { attr: 'willpower' }] },
        { win: 'Your honesty disarms them. The vigil ends early in prayer.', lose: 'Your confession shocks even the confessors.', hurt: [{ op: 'meter', id: 'honor', amount: -5 }] }),
      trialChoice('order_of_dawn', 'Call down the light yourself.', { dc: 21, using: [{ school: 'light' }, { attr: 'willpower' }] },
        { win: 'The altar blazes. The Order kneels to you.', lose: 'The light gutters and dies. A sign, they whisper.', show: { school: { id: 'light', rank: 3 } }, badge: 'Light' }),
      withdraw('order_of_dawn'),
    ],
  },
  {
    id: 'trial_necromancers_court', title: 'The Pale Audience', kind: 'guild', decks: ['trial'],
    text: 'The Pale Court’s eldest member has not spoken in a century. Make her speak, and she will name you Sovereign.',
    choices: [
      trialChoice('necromancers_court', 'Bind her spirit and compel an answer.', { dc: 22, using: [{ school: 'necromancy' }, { attr: 'willpower' }] },
        { win: 'Her jaw creaks open. She says your name.', lose: 'Her spirit turns on you.', bonus: [{ op: 'res', id: 'corruption', amount: 5 }], hurt: [{ op: 'res', id: 'sanity', amount: -15 }] }),
      trialChoice('necromancers_court', 'Sit with her in silence until she speaks first.', { dc: 20, using: [{ attr: 'willpower' }] },
        { win: 'After nine days she sighs: "Patient. Good."', lose: 'You break first. She does not even look up.', cost: [{ op: 'time', slots: 1 }], hurt: [{ op: 'res', id: 'stamina', amount: -15 }] }),
      trialChoice('necromancers_court', 'Bring her an offering from the world above.', { dc: 17, using: [{ attr: 'charisma' }, { attr: 'luck' }] },
        { win: 'She turns the fine wine in her bony hand and laughs, dry as dust.', lose: 'She lets the bottle fall and shatter.', show: { item: 'fine_wine' }, cost: [{ op: 'item', id: 'fine_wine', qty: -1 }], badge: 'Gift' }),
      withdraw('necromancers_court'),
    ],
  },

  // ================================================================ academy capstones
  {
    id: 'capstone_royal_arcanum', title: 'Thesis Before the Crown', kind: 'class', decks: ['trial'],
    text: 'Your capstone: a working spell of your own design, demonstrated before the Arcanum’s masters and a bored royal cousin.',
    choices: [
      capChoice('royal_arcanum', 'Demonstrate something safe and elegant.', { dc: 17, using: [{ school: '*' }, { attr: 'intellect' }] },
        { win: 'Polite applause, an approving nod, and your seal.', lose: 'Elegance becomes a fizzle.' }),
      capChoice('royal_arcanum', 'Demonstrate something dangerous and spectacular.', { dc: 21, using: [{ school: '*' }, { attr: 'willpower' }] },
        { win: 'The royal cousin is no longer bored. Your name is spoken at court.', lose: 'The spell gets away from you and scorches the gallery.', bonus: [{ op: 'meter', id: 'fame', amount: 5 }, { op: 'meter', id: 'influence', amount: 2 }], hurt: [{ op: 'res', id: 'health', amount: -12 }, { op: 'meter', id: 'prestige', amount: -4 }] }),
      capChoice('royal_arcanum', 'Buy a finished thesis from a desperate senior student.', { dc: 15, using: [{ attr: 'charisma' }, { attr: 'luck' }] },
        { win: 'Nobody notices. You know.', lose: 'The examiner recognises the handwriting.', cost: [{ op: 'gold', amount: -80 }], bonus: [{ op: 'meter', id: 'honor', amount: -5 }], hurt: [{ op: 'flag', id: 'misconduct:cheating' }] }),
      postpone,
    ],
  },
  {
    id: 'capstone_skald_dojo', title: 'The Winter Bout', kind: 'class', decks: ['trial'],
    text: 'Your capstone: fight a senior master barefoot on the frozen lake while the skalds compose a saga about it, good or bad.',
    choices: [
      capChoice('skald_dojo', 'Fight with honor and patience.', { dc: 17, using: [{ martial: true }, { attr: 'agility' }] },
        { win: 'You do not win, but the master bows. The saga is a kind one.', lose: 'The ice cracks under your footwork.', bonus: [{ op: 'meter', id: 'honor', amount: 3 }], hurt: [{ op: 'res', id: 'health', amount: -10 }] }),
      capChoice('skald_dojo', 'Go for the win, whatever it costs.', { dc: 20, using: [{ martial: true }, { attr: 'might' }] },
        { win: 'The master goes down. The saga calls you the Thaw.', lose: 'He breaks your ribs gently, as a lesson.', bonus: [{ op: 'meter', id: 'fame', amount: 4 }], hurt: [{ op: 'injury', id: 'cracked_ribs' }] }),
      postpone,
    ],
  },
  {
    id: 'capstone_starlight_conservatory', title: 'The Moonlit Bond', kind: 'class', decks: ['trial'],
    text: 'Your capstone: lead a wild beast through the Conservatory’s glass maze under the full moon without a leash, a word or a treat.',
    choices: [
      capChoice('starlight_conservatory', 'Guide a beast of your own.', { dc: 16, using: [{ tamer: true }, { attr: 'charisma' }] },
        { win: 'It walks beside you the whole way, as if the maze were a meadow.', lose: 'It panics at its own reflection.', show: { beastCount: { min: 1 } }, badge: 'Beast', bonus: [{ op: 'beastBond', beast: '*', amount: 6 }] }),
      capChoice('starlight_conservatory', 'Guide a stranger: a wild fox brought in that morning.', { dc: 20, using: [{ tamer: true }, { attr: 'willpower' }] },
        { win: 'The fox trusts you. The masters glance at one another.', lose: 'The fox bites and is gone.', hurt: [{ op: 'res', id: 'health', amount: -6 }] }),
      postpone,
    ],
  },
  {
    id: 'capstone_anvil_college', title: 'The Masterpiece Test', kind: 'class', decks: ['trial'],
    text: 'Your capstone: a single piece of your own design, judged by three dwarven masters who have never once agreed.',
    choices: [
      capChoice('anvil_college', 'Forge a classic blade, flawless and plain.', { dc: 16, using: [{ smithing: true }, { attr: 'might' }] },
        { win: 'All three masters agree. It has never happened before.', lose: 'One master finds a hairline crack.', cost: [{ op: 'material', id: 'iron', qty: -1 }] }),
      capChoice('anvil_college', 'Forge something new and strange.', { dc: 20, using: [{ smithing: true }, { attr: 'intellect' }] },
        { win: 'They argue about it for hours. That is the highest praise.', lose: 'It falls apart on the judging table.', bonus: [{ op: 'meter', id: 'fame', amount: 3 }], hurt: [{ op: 'res', id: 'stamina', amount: -15 }] }),
      postpone,
    ],
  },
  {
    id: 'capstone_tidewright_college', title: 'Brew for the Harbour', kind: 'class', decks: ['trial'],
    text: 'Your capstone: brew something Saltmere actually needs — a cure for the fishermen’s cough — and dose the harbour.',
    choices: [
      capChoice('tidewright_college', 'Brew carefully and test on volunteers.', { dc: 16, using: [{ alchemy: true }, { attr: 'intellect' }] },
        { win: 'The cough clears. The fishermen send you a barrel of herring.', lose: 'The volunteers turn green and the College pays them off.', bonus: [{ op: 'meter', id: 'reputation', key: 'tidelands', amount: 4 }] }),
      capChoice('tidewright_college', 'Brew a bold new compound and skip the trials.', { dc: 20, using: [{ alchemy: true }, { attr: 'luck' }] },
        { win: 'It works faster than anything on record.', lose: 'Half the harbour sleeps for two days. Fines follow.', bonus: [{ op: 'meter', id: 'fame', amount: 3 }], hurt: [{ op: 'gold', amount: -30 }, { op: 'meter', id: 'reputation', key: 'tidelands', amount: -5 }] }),
      postpone,
    ],
  },
  {
    id: 'capstone_ossuary_athenaeum', title: 'Speak With the First Dead', kind: 'class', decks: ['trial'],
    text: 'Your capstone: wake the Athenaeum’s founder from his ossuary and ask him a question he has not been asked before.',
    choices: [
      capChoice('ossuary_athenaeum', 'Ask about the nature of death.', { dc: 18, using: [{ school: '*' }, { attr: 'willpower' }] },
        { win: 'He answers at length. You will never quite forget it.', lose: 'He answers with a scream that echoes in your dreams.', bonus: [{ op: 'res', id: 'sanity', amount: -5 }], hurt: [{ op: 'res', id: 'sanity', amount: -15 }] }),
      capChoice('ossuary_athenaeum', 'Ask what he regrets.', { dc: 20, using: [{ attr: 'charisma' }, { school: 'necromancy' }] },
        { win: 'He weeps dust. The masters mark it the finest capstone in a century.', lose: 'He does not understand the question.', bonus: [{ op: 'meter', id: 'morality', amount: 2 }] }),
      postpone,
    ],
  },
]);
