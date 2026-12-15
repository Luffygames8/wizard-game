/** Win paths (§3). General paths have no class; class paths name the class they are easiest for. */
import { content } from '../schemas';

export default content('winPath', [
  // general
  { id: 'stop_calamity', name: 'Stop the Calamity', desc: 'End the threat that would have ended the world.', legacy: 150 },
  { id: 'founder_lineage', name: 'Founder of a Lineage', desc: 'Found an academy or order whose lineage of students reaches three generations.', legacy: 140 },
  { id: 'throne', name: 'Take a Throne', desc: 'Rule a kingdom of the surface world, by right, by favor or by force.', legacy: 160 },
  { id: 'bone_throne', name: 'The Bone Throne', desc: 'Seize the throne of the Underworld and rule the dead.', legacy: 160 },
  { id: 'dark_lord', name: 'Dark Lord', desc: 'Conquer instead of save: bend the Calamity, or the world, to your will.', legacy: 140 },
  { id: 'grand_champion', name: 'Grand Champion', desc: 'Become Grand Champion of the Colosseum and retire undefeated.', legacy: 120 },
  // class
  { id: 'archmage', name: 'Archmage', desc: 'Reach Archmage in a Tier 4 or Tier 5 school.', legacy: 130, class: 'wizard' },
  { id: 'sword_saint', name: 'Sword Saint', desc: 'Reach Martial Level 10.', legacy: 130, class: 'swordsman' },
  { id: 'philosophers_stone', name: "The Philosopher's Stone", desc: "Complete the Great Work: create the Philosopher's Stone.", legacy: 130, class: 'alchemist' },
  { id: 'elixir_of_life', name: 'The Elixir of Life', desc: 'Complete the Great Work: brew the Elixir of Life.', legacy: 130, class: 'alchemist' },
  { id: 'legendary_forging', name: 'Legendary Forging', desc: 'Forge a Legendary weapon that is wielded to stop the Calamity or to win a throne.', legacy: 140, class: 'blacksmith' },
  { id: 'primordial_bond', name: 'Primordial Bond', desc: 'Tame a Primordial beast.', legacy: 130, class: 'beast_tamer' },
]);
