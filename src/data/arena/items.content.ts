import { content } from '../schemas';

/**
 * Arena-only gear (tag `arena_prize`: 20% drop chance on Gold+ wins) and fixing poisons (tag `poison`,
 * consumed by `arena_fix` method 'poison').
 */
export default content('item', [
  {
    id: 'champions_laurel', name: 'Champion\'s Laurel', kind: 'trade', value: 90, rarity: 'rare', tags: ['arena_prize'], stack: false,
    desc: 'A wreath of gilded bronze leaves from the Grand Colosseum. Hang it in a hall and visitors lower their voices.',
    mods: [{ target: 'attr:charisma', add: 1 }],
  },
  {
    id: 'gladiators_net', name: 'Gladiator\'s Net', kind: 'tool', value: 45, rarity: 'uncommon', tags: ['arena_prize'], stack: false,
    desc: 'A weighted net of tarred cord, sized to tangle a sword-arm. Arena-made, arena-tested.',
    mods: [{ target: 'combat:spd', add: 1 }],
  },
  {
    id: 'colosseum_greaves', name: 'Colosseum Greaves', kind: 'misc', value: 70, rarity: 'rare', tags: ['arena_prize'], stack: false,
    desc: 'Embossed bronze greaves, dented by a dozen famous blades. They still turn a blow.',
    mods: [{ target: 'combat:def', add: 1 }],
  },
  {
    id: 'crowd_favor_ribbon', name: 'Crowd-Favor Ribbon', kind: 'trade', value: 35, rarity: 'uncommon', tags: ['arena_prize'],
    desc: 'A crimson ribbon thrown down from the stands by an admirer. Collectors pay well; the crowd remembers whoever wears one.',
    effects: [{ op: 'meter', id: 'fame', amount: 4 }],
  },
  {
    id: 'sand_bloodwine', name: 'Sand-Bloodwine', kind: 'consumable', value: 30, rarity: 'uncommon', tags: ['arena_prize'],
    desc: 'The thick red tonic the arena surgeons give winners. It knits cuts and dulls pain, and tastes of iron.',
    effects: [{ op: 'res', id: 'health', amount: 25 }, { op: 'res', id: 'toxicity', amount: 5 }],
  },
  {
    id: 'nightshade_vial', name: 'Vial of Nightshade', kind: 'consumable', value: 30, rarity: 'uncommon', tags: ['poison'], illegal: true,
    desc: 'A thumb-sized vial of distilled nightshade. A few drops in a fighter\'s water skin and their legs turn to wool by the second bell.',
  },
  {
    id: 'sleeper_powder', name: 'Sleeper Powder', kind: 'consumable', value: 45, rarity: 'rare', tags: ['poison'], illegal: true,
    desc: 'A pale, odorless powder from the Saltmere back-alleys. It makes a strong fighter slow, and a careless poisoner hang.',
  },
]);
