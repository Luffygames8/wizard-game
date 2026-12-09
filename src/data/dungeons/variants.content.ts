import { content } from '../schemas';

const stats = (L: number, m = 1.3) => ({ hp: Math.round((14 + 12 * L) * m), atk: Math.round((5 + 3 * L) * m), def: Math.round((3 + 1.5 * L) * m), spd: Math.round((6 + L) * 1.1) });
/** Rare variants (roadmap §6.20): stronger, stranger cousins of common foes, with richer loot. */
export default content('enemy', [
  { id: 'white_dire_wolf', variantOf: 'dire_wolf', rarity: 0.06, name: 'White Dire Wolf', level: 4, stats: stats(4), habitats: ['beast_nest', 'wild', 'frozen', 'northmarch'], behaviour: 'pack', weak: ['fire'], loot: 'loot_t2',
    desc: 'A dire wolf with a coat like old snow. Packs follow it without question, and hunters talk about it for years.' },
  { id: 'elder_ghoul', variantOf: 'grave_ghoul', rarity: 0.06, name: 'Elder Ghoul', level: 4, element: 'death', evil: true, stats: stats(4), habitats: ['undead', 'crypt', 'necropolis'], behaviour: 'ambush', weak: ['light', 'fire'], resist: ['death'], loot: 'loot_t2',
    desc: 'A ghoul old enough to have learned patience. It waits under the bones for the living to come close.' },
  { id: 'gilded_skeleton', variantOf: 'skeleton', rarity: 0.05, name: 'Gilded Skeleton', level: 3, element: 'death', evil: true, stats: stats(3), habitats: ['undead', 'crypt', 'ruin'], behaviour: 'solitary', weak: ['light', 'heavy'], resist: ['shadow', 'ranged'], loot: 'loot_t3',
    desc: 'Some old lord, buried in his gold and still wearing it. The gold is real.' },
  { id: 'bandit_warlord', variantOf: 'bandit_captain', rarity: 0.05, name: 'Bandit Warlord', level: 5, stats: stats(5), habitats: ['bandits', 'bandit_den', 'road'], behaviour: 'pack', loot: 'loot_t2',
    desc: 'A captain who stopped answering to anyone. Three crews fly her colours.' },
]);
