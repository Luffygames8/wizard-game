/** One keepsake from each townsperson's own story (src/systems/outings/stories.ts). Small, unique to the life, and only ever given in person. */
import { content } from '../schemas';

export default content('armor', [
  { id: 'keepsake_millers_weight', name: 'Miller’s Brass Weight', slot: 'accessory', grade: 'fine', defense: 0, value: 6, mods: [{ target: 'res:stamina:max', add: 4 }],
    desc: 'The smallest weight from Odo’s grandmother’s scales, worn smooth. Carrying it, you somehow stand a little squarer.' },
  { id: 'keepsake_gathering_gloves', name: 'Wren’s Gathering Gloves', slot: 'hands', grade: 'fine', defense: 1, value: 8, mods: [{ target: 'xp:alchemy', mul: 1.05 }],
    desc: 'Soft green leather, patched at both thumbs. Wren wore them for twenty summers.' },
  { id: 'keepsake_goat_bell', name: 'Burdock’s Bell', slot: 'accessory', grade: 'fine', defense: 0, value: 4, mods: [{ target: 'res:health:max', add: 4 }],
    desc: 'A small dented bell on a plaited cord. It rings when you move quickly, which teaches you not to.' },
  { id: 'keepsake_reeves_cloak', name: 'Reeve’s Road Cloak', slot: 'cloak', grade: 'fine', defense: 1, value: 10, mods: [{ target: 'res:stamina:max', add: 5 }],
    desc: 'Undyed wool with the town’s mark stitched inside the collar, where only the wearer knows it is there.' },
]);
