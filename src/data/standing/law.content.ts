import { content } from '../schemas';

/**
 * Arrest → trial → prison / execution flow (§3 loss "execution or life imprisonment", escape attempts possible).
 * The standing system queues `standing_arrest` from its season hook (Infamy, fugitive status, region reputation);
 * other systems may queue it too (`{ op: 'startEvent', event: 'standing_arrest' }`) when a crime is witnessed.
 * The deck key `standing:law` is never active, so these events are never drawn at random.
 * Flag `imprisoned` is set while sentence time passes (standing hooks skip upkeep/arrest while it is set).
 */
const TRIAL_USING = [{ attr: 'charisma' as const }, { meter: 'honor', per: 0.1 }, { meter: 'prestige', per: 0.02 }, { meter: 'influence', per: 0.1 }];
const serve = (slots: number) => [{ op: 'flag' as const, id: 'imprisoned' }, { op: 'time' as const, slots }, { op: 'unflag' as const, id: 'imprisoned' }];
const escaped = (infamy: number) => [
  { op: 'flag' as const, id: 'fugitive' }, { op: 'meter' as const, id: 'infamy', amount: infamy },
  { op: 'meter' as const, id: 'reputation', key: '$region', amount: -10 }, { op: 'feat' as const, id: 'jailbreak' },
];
const ESCAPE_USING = [{ attr: 'agility' as const }, { attr: 'might' as const }, { itemTag: 'lockpick', bonus: 4 }, { school: 'space', minRank: 3 }];

export default content('event', [
  {
    id: 'standing_arrest', title: 'Arrested', text: 'The watch closes in around you. "In the name of the law — come quietly."',
    decks: ['standing:law'], kind: 'crime',
    choices: [
      {
        text: 'Go quietly and stand trial', outcomes: [
          { cond: { meter: { id: 'infamy', max: 49 } }, text: 'You are led to the magistrate.', effects: [{ op: 'startEvent', event: 'standing_trial_minor' }] },
          { cond: { meter: { id: 'infamy', min: 50, max: 79 } }, text: 'You are dragged before the high court.', effects: [{ op: 'startEvent', event: 'standing_trial_major' }] },
          { cond: { meter: { id: 'infamy', min: 80 } }, text: 'The crowd bays for a hanging as you are led to the assizes.', effects: [{ op: 'startEvent', event: 'standing_trial_capital' }] },
        ],
      },
      {
        text: 'Bribe the watch', cost: [{ op: 'gold', amount: -50 }], check: { dc: 14, using: [{ attr: 'charisma' }, { attr: 'luck' }], label: 'bribe' },
        outcomes: {
          success: [{ text: 'Coins vanish; so do the guards.', effects: [{ op: 'meter', id: 'honor', amount: -2 }] }],
          fail: [{ text: 'The sergeant pockets the coin and adds bribery to the charges.', effects: [{ op: 'meter', id: 'infamy', amount: 5 }, { op: 'startEvent', event: 'standing_trial_major' }] }],
        },
      },
      {
        text: 'Call in a favor', badge: 'Influence', show: { meter: { id: 'influence', min: 1 } }, enable: { meter: { id: 'influence', min: 20 } }, hint: 'Needs 20 Influence',
        cost: [{ op: 'meter', id: 'influence', amount: -20 }],
        outcomes: [{ text: 'A letter from a friend at court. The captain apologizes for the inconvenience.', effects: [{ op: 'unflag', id: 'fugitive' }] }],
      },
      {
        text: 'Resist and flee', check: { dc: 16, using: ESCAPE_USING, label: 'escape' },
        outcomes: {
          success: [{ text: 'You break free and vanish into the alleys.', effects: [{ op: 'flag', id: 'fugitive' }, { op: 'meter', id: 'infamy', amount: 8 }, { op: 'meter', id: 'reputation', key: '$region', amount: -8 }] }],
          partial: [{ text: 'You get away bloodied.', effects: [{ op: 'res', id: 'health', amount: -10 }, { op: 'flag', id: 'fugitive' }, { op: 'meter', id: 'infamy', amount: 10 }] }],
          fail: [{ text: 'Clubbed down and chained. Resisting arrest is added to the charges.', effects: [{ op: 'res', id: 'health', amount: -15 }, { op: 'meter', id: 'infamy', amount: 10 }, { op: 'startEvent', event: 'standing_trial_major' }] }],
        },
      },
    ],
  },
  {
    id: 'standing_trial_minor', title: 'The Magistrate', text: 'A bored magistrate reads the charges: petty crimes, rumors, a broken window or three.',
    decks: ['standing:law'], kind: 'crime',
    choices: [{
      text: 'Argue your case', check: { dc: 12, using: TRIAL_USING, label: 'trial' },
      outcomes: {
        success: [{ text: 'Acquitted. The magistrate waves you out.', effects: [{ op: 'meter', id: 'infamy', amount: -5 }, { op: 'unflag', id: 'fugitive' }] }],
        partial: [{ text: 'Fined and released.', effects: [{ op: 'pay', amount: 40, allowDebt: true }, { op: 'meter', id: 'infamy', amount: -8 }, { op: 'unflag', id: 'fugitive' }] }],
        fail: [{ text: 'A season in the stocks and the cells.', effects: [{ op: 'startEvent', event: 'standing_prison_short' }] }],
      },
    }],
  },
  {
    id: 'standing_trial_major', title: 'The High Court', text: 'Robed judges, a crowded gallery, and a long list of your misdeeds.',
    decks: ['standing:law'], kind: 'crime',
    choices: [{
      text: 'Plead before the court', check: { dc: 16, using: TRIAL_USING, label: 'trial' },
      outcomes: {
        success: [{ text: 'A heavy fine, but you walk free.', effects: [{ op: 'pay', amount: 80, allowDebt: true }, { op: 'meter', id: 'infamy', amount: -10 }, { op: 'unflag', id: 'fugitive' }] }],
        partial: [{ text: 'Sentenced to a season in the cells.', effects: [{ op: 'startEvent', event: 'standing_prison_short' }] }],
        fail: [{ text: 'Sentenced to a year in the dungeons.', effects: [{ op: 'startEvent', event: 'standing_prison_long' }] }],
      },
    }],
  },
  {
    id: 'standing_trial_capital', title: 'The Assizes', text: 'Your crimes are capital. The judge has a black cap folded on the bench.',
    decks: ['standing:law'], kind: 'crime',
    choices: [{
      text: 'Plead for your life', check: { dc: 20, using: TRIAL_USING, label: 'trial' },
      outcomes: {
        success: [{ text: 'Spared the noose — a year in the dungeons instead.', effects: [{ op: 'startEvent', event: 'standing_prison_long' }] }],
        partial: [{ text: 'Imprisoned for life.', effects: [{ op: 'startEvent', event: 'standing_prison_life' }] }],
        fail: [{ text: 'Condemned to hang at dawn.', effects: [{ op: 'startEvent', event: 'standing_execution_eve' }] }],
      },
    }],
  },
  {
    id: 'standing_prison_short', title: 'The Cells', text: 'Damp straw, a slop bucket and one high window.',
    decks: ['standing:law'], kind: 'crime',
    choices: [
      { text: 'Serve your sentence (1 season)', outcomes: [{ text: 'You walk out thinner, and quieter.', effects: [...serve(4), { op: 'meter', id: 'infamy', amount: -15 }, { op: 'unflag', id: 'fugitive' }] }] },
      {
        text: 'Attempt an escape', check: { dc: 16, using: ESCAPE_USING, label: 'escape' },
        outcomes: {
          success: [{ text: 'Over the wall by moonlight.', effects: escaped(10) }],
          fail: [{ text: 'Caught, beaten, and your sentence doubled.', effects: [{ op: 'res', id: 'health', amount: -10 }, ...serve(8), { op: 'meter', id: 'infamy', amount: -10 }] }],
        },
      },
    ],
  },
  {
    id: 'standing_prison_long', title: 'The Dungeons', text: 'A year below ground. Men forget the sun down here.',
    decks: ['standing:law'], kind: 'crime',
    choices: [
      { text: 'Serve your sentence (4 seasons)', outcomes: [{ text: 'A year gone. Your name is half-forgotten.', effects: [...serve(16), { op: 'res', id: 'health', amount: -10 }, { op: 'meter', id: 'infamy', amount: -35 }, { op: 'unflag', id: 'fugitive' }] }] },
      {
        text: 'Attempt an escape', check: { dc: 20, using: ESCAPE_USING, label: 'escape' },
        outcomes: {
          success: [{ text: 'Through the sewers and out.', effects: escaped(15) }],
          fail: [{ text: 'Caught in the tunnels. The full year, and the whip.', effects: [{ op: 'res', id: 'health', amount: -15 }, ...serve(16), { op: 'meter', id: 'infamy', amount: -25 }] }],
        },
      },
    ],
  },
  {
    id: 'standing_prison_life', title: 'Life Imprisonment', text: 'They will never let you out. Not alive.',
    decks: ['standing:law'], kind: 'crime',
    choices: [
      {
        text: 'Attempt an escape', check: { dc: 20, using: ESCAPE_USING, label: 'escape' },
        outcomes: {
          success: [{ text: 'Impossible, they said. You did it anyway.', effects: escaped(20) }],
          fail: [{ text: 'Caught, beaten, thrown back in.', effects: [{ op: 'res', id: 'health', amount: -15 }, ...serve(4), { op: 'startEvent', event: 'standing_prison_life' }] }],
        },
      },
      {
        text: 'Petition for clemency', badge: 'Influence', enable: { meter: { id: 'influence', min: 60 } }, hint: 'Needs 60 Influence',
        cost: [{ op: 'meter', id: 'influence', amount: -60 }],
        outcomes: [{ text: 'Commuted. Two years, then freedom.', effects: [...serve(8), { op: 'meter', id: 'infamy', amount: -30 }, { op: 'unflag', id: 'fugitive' }] }],
      },
      { text: 'Resign yourself', outcomes: [{ text: 'The door closes for the last time.', effects: [{ op: 'lose', cause: 'imprisonment', text: 'You live out your days in a cell. The world moves on without you.' }] }] },
    ],
  },
  {
    id: 'standing_execution_eve', title: 'The Last Night', text: 'Dawn will bring the gallows. The guard outside your cell is half asleep.',
    decks: ['standing:law'], kind: 'crime',
    choices: [
      {
        text: 'Escape — now or never', check: { dc: 22, using: ESCAPE_USING, label: 'escape' },
        outcomes: {
          success: [{ text: 'You are gone before the bells ring. The realm will not forget.', effects: [...escaped(20), { op: 'meter', id: 'reputation', key: '$region', amount: -10 }] }],
          fail: [{ text: 'Dragged back from the gate. The hangman does not wait.', effects: [{ op: 'lose', cause: 'execution', text: 'You are hanged at dawn before a jeering crowd.' }] }],
        },
      },
      {
        text: 'Beg a royal pardon', badge: 'Influence', enable: { meter: { id: 'influence', min: 40 } }, hint: 'Needs 40 Influence',
        cost: [{ op: 'meter', id: 'influence', amount: -40 }],
        outcomes: [{ text: 'A rider arrives at dawn: the sentence is commuted.', effects: [{ op: 'startEvent', event: 'standing_prison_long' }] }],
      },
      { text: 'Face the gallows', outcomes: [{ text: 'You climb the steps with your head high.', effects: [{ op: 'meter', id: 'honor', amount: 5 }, { op: 'lose', cause: 'execution', text: 'You are hanged at dawn. Some say you died well.' }] }] },
    ],
  },
]);
