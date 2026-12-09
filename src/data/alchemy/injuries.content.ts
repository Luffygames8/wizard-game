/**
 * Alchemy injuries and toxicity traits (§7). `alchemy_burns` is rolled by experiment explosions (craft.ts BURN_INJURY).
 * Ids starting `tox_good_` / `tox_bad_` join the toxic-sickness trait pool (src/systems/alchemy/NOTES.md).
 */
import { content } from '../schemas';

export default content('injury', [
  { id: 'alchemy_burns', name: 'Alchemical Burns', desc: 'Blistered hands and singed brows from a crucible that went up. Fine work hurts until it heals.', permanent: false,
    cure: 'service:temple;gold:20', mods: [{ target: 'check:alchemy', add: -2 }, { target: 'combat:atk', mul: 0.95 }] },
  // the five built-in traits, given real mods
  { id: 'tox_good_iron_gut', name: 'Iron Gut', desc: 'Years of tasting your own work. Poisons barely trouble you now.', permanent: true,
    mods: [{ target: 'toxicity:tolerance', mul: 1.3 }] },
  { id: 'tox_good_night_sight', name: 'Night Sight', desc: 'Your pupils never quite shrank back. The dark is grey to you, and you move through it easily.', permanent: true,
    mods: [{ target: 'attr:agility', add: 1 }] },
  { id: 'tox_bad_tremors', name: 'Tremors', desc: 'A fine shake in both hands. Measuring a dram is a battle.', permanent: true,
    mods: [{ target: 'check:alchemy', add: -2 }] },
  { id: 'tox_bad_ashen_skin', name: 'Ashen Skin', desc: 'Your skin has gone the grey of cold ashes. People step back when you offer a hand.', permanent: true,
    mods: [{ target: 'attr:charisma', add: -1 }] },
  { id: 'tox_bad_weak_lungs', name: 'Weak Lungs', desc: 'Fumes have scarred your lungs. Stairs leave you gasping.', permanent: true,
    mods: [{ target: 'res:stamina:max', add: -10 }] },
  // extra traits
  { id: 'tox_good_venom_blood', name: 'Venom Blood', desc: 'Your blood has turned faintly poisonous. Things that bite you regret it.', permanent: true,
    mods: [{ target: 'combat:def', add: 1 }, { target: 'toxicity:tolerance', mul: 1.1 }] },
  { id: 'tox_good_keen_nose', name: 'Keen Nose', desc: 'You can smell a flawed batch, or a lie, across the room.', permanent: true,
    mods: [{ target: 'check:alchemy', add: 2 }] },
  { id: 'tox_bad_silver_eyes', name: 'Silvered Eyes', desc: 'Quicksilver has clouded your eyes. Distances blur.', permanent: true,
    mods: [{ target: 'combat:tag:ranged', mul: 0.85 }] },
  { id: 'tox_bad_frail_heart', name: 'Frail Heart', desc: 'Your heart skips under strain. You will not live as long as you planned.', permanent: true,
    mods: [{ target: 'res:health:max', add: -10 }] },
]);
