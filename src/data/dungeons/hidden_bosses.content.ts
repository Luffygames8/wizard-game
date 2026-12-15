import { content } from '../schemas';

const stats = (L: number, m: { hp?: number; atk?: number; def?: number; spd?: number } = {}) => ({
  hp: Math.round((14 + 12 * L) * (m.hp ?? 1)), atk: Math.round((5 + 3 * L) * (m.atk ?? 1)),
  def: Math.round((3 + 1.5 * L) * (m.def ?? 1)), spd: Math.round((6 + L) * (m.spd ?? 1)),
});
/** Bosses of the hidden dungeons (roadmap §6.14). */
export default content('enemy', [
  { id: 'warren_matriarch', name: 'The Warren Matriarch', level: 3, named: true, stats: stats(3, { hp: 1.2, spd: 1.1 }), weak: ['fire'], loot: 'loot_beast',
    desc: 'A badger the size of a cart that has made Saint Maren’s training ground into her nursery.' },
  { id: 'bone_wyrm', name: 'The Bone Wyrm', level: 6, named: true, element: 'death', evil: true, stats: stats(6, { hp: 1.2, def: 1.2, spd: 0.8 }), weak: ['light', 'sound'], resist: ['death', 'ice'], loot: 'loot_undead',
    desc: 'The bones of Haskar’s wyrm, standing up again because nobody sings to them any more.' },
  { id: 'lyceum_archivist', name: 'The Drowned Archivist', level: 9, named: true, element: 'water', evil: true, stats: stats(9, { hp: 1.15, atk: 1.15 }), weak: ['lightning'], resist: ['water', 'mind'], loot: 'loot_arcane',
    desc: 'The last scholar of the Lyceum, still shelving books that dissolved centuries ago, and angry at visitors.' },
  { id: 'star_warden', name: 'The Star Warden', level: 12, named: true, element: 'light', stats: stats(12, { hp: 1.2, def: 1.1 }), weak: ['shadow', 'void'], resist: ['light', 'nature'], loot: 'loot_t4',
    desc: 'A guardian of living light Oreth set over her garden. It has forgotten why, but not how.' },
  { id: 'forge_revenant', name: 'The Forge Revenant', level: 12, named: true, element: 'fire', stats: stats(12, { hp: 1.25, def: 1.25, spd: 0.75 }), weak: ['ice', 'water'], resist: ['fire', 'metal'], loot: 'loot_t4',
    desc: 'Durgrim’s last apprentice, still working the First Forge in a body of slag and runes.' },
]);
