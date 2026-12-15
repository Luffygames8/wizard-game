import { content } from '../schemas';

/**
 * Court decrees (§15). Passing one sets flag `decree:<id>` (events can check it), applies `effects` once, and its
 * `mods` stay active while the flag is set. A decree whose effects unflag itself is a one-off (e.g. a tournament).
 * Opposed decrees repeal each other by unflagging. Laws are also mirrored as `law:*` flags for other systems.
 */
export default content('decree', [
  {
    id: 'lower_taxes', name: 'Lower Taxes', desc: 'Halve the levy on your lands. The people love you; your coffers do not.',
    effects: [{ op: 'meter', id: 'reputation', key: '$region', amount: 15 }, { op: 'meter', id: 'honor', amount: 3 }],
    mods: [{ target: 'standing:tax', mul: 0.5 }, { target: 'standing:influence', add: 1 }],
  },
  {
    id: 'ban_necromancy', name: 'Ban Necromancy', desc: 'Raising the dead becomes a hanging crime.',
    effects: [{ op: 'flag', id: 'law:necromancy_banned' }, { op: 'meter', id: 'reputation', key: '$region', amount: 5 }],
    mods: [{ target: 'xp:school:death', mul: 0.8 }], cond: { notFlag: 'decree:ban_necromancy' },
  },
  {
    id: 'fund_academies', name: 'Fund the Academies', desc: 'Pour gold into scholarship. Learning flourishes.',
    effects: [{ op: 'pay', amount: 200, allowDebt: true }, { op: 'meter', id: 'prestige', amount: 30 }],
    mods: [{ target: 'xp:*', mul: 1.05 }, { target: 'standing:influence', add: 1 }],
  },
  {
    id: 'legalize_gambling', name: 'Legalize Gambling', desc: 'Dice dens pay taxes now instead of bribes.',
    effects: [{ op: 'unflag', id: 'decree:ban_gambling' }, { op: 'unflag', id: 'law:gambling_banned' }, { op: 'meter', id: 'reputation', key: '$region', amount: -5 }],
    mods: [{ target: 'standing:tax', mul: 1.2 }],
  },
  {
    id: 'ban_gambling', name: 'Ban Gambling', desc: 'Close the dens. The pious cheer; the arena grumbles.',
    effects: [{ op: 'unflag', id: 'decree:legalize_gambling' }, { op: 'flag', id: 'law:gambling_banned' }, { op: 'meter', id: 'reputation', key: '$region', amount: 5 }],
    mods: [{ target: 'standing:tax', mul: 0.9 }],
  },
  {
    id: 'royal_tournament', name: 'Host a Royal Tournament', desc: 'A season of jousts and duels in your name (one-off).',
    effects: [
      { op: 'pay', amount: 300, allowDebt: true }, { op: 'meter', id: 'fame', amount: 30 }, { op: 'meter', id: 'prestige', amount: 15 },
      { op: 'flag', id: 'royal_tournament' }, { op: 'unflag', id: 'decree:royal_tournament' },
    ],
  },
  {
    id: 'crackdown_on_crime', name: 'Crack Down on Crime', desc: 'Double the watch. Safer roads, more arrests — perhaps yours.',
    effects: [{ op: 'meter', id: 'reputation', key: '$region', amount: 10 }],
    mods: [{ target: 'standing:arrest', mul: 1.5 }, { target: 'price:buy', mul: 0.98 }],
  },
  {
    id: 'temple_endowment', name: 'Endow the Temples', desc: 'Grant lands to the churches. The gods notice.',
    effects: [{ op: 'pay', amount: 150, allowDebt: true }, { op: 'meter', id: 'prestige', amount: 10 }],
    mods: [{ target: 'meter:piety', mul: 1.25 }],
  },
  {
    id: 'conscription', name: 'Conscription (retired)', desc: 'Retired in v12: there is no Calamity to conscript against. Kept so old saves that issued it still load.',
    cond: { flag: 'retired_decree' },
    effects: [{ op: 'meter', id: 'reputation', key: '$region', amount: -10 }, { op: 'unflag', id: 'decree:conscription' }],
  },
]);
