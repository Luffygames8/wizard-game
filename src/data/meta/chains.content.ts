/**
 * Discovery chains (roadmap §6.24, Phase 12). Each life completes at most one step, so a chain is always the work of
 * several lives. Later steps change the world of the lives after them (`world` tags, read by the `metaKnown`
 * condition and by systems) and open unlocks.
 */
import { content } from '../schemas';
export default content('discoveryChain', [
  { id: 'chain_star_watchers', name: 'The Star-Watchers', desc: 'Someone once read fate in the sky. Many lives may pass before you learn how.',
    steps: [
      { id: 'sw_sign', name: 'A sign in the blood', text: 'A child is born with a great mark, and dreams of falling stars.', cond: { traitTier: { min: 3 } } },
      { id: 'sw_hollow', name: 'Starfall Hollow', text: 'The hollow where the star came down is found, and its name is written down for whoever comes after.',
        cond: { flag: 'dungeon:starfall_hollow' }, world: ['star_watchers'] },
      { id: 'sw_notes', name: 'The Seer’s notes', text: 'A learned life reads the old notes from the hollow. The way of the Starborn Seer is remembered.',
        cond: { charLevel: { min: 18 } }, reveals: ['adv_starborn_seer'] },
    ] },
  { id: 'chain_deep_kin', name: 'The Deep Kin', desc: 'Stories of folk who live under the mountains, and of the dead who walk there.',
    steps: [
      { id: 'dk_rumour', name: 'Rumours from below', text: 'A delver hears of halls beneath the halls.', cond: { stat: { id: 'dungeonsCleared', min: 1 } } },
      { id: 'dk_forge', name: 'The First Forge', text: 'The First Forge is found. Later lives know where it lies.', cond: { flag: 'dungeon:first_forge_deep' }, world: ['deep_kin'] },
      { id: 'dk_open', name: 'The gate opens', text: 'An expert of any craft walks the deep roads. The dead of the Underworld will speak with later lives.',
        cond: { anySchool: { rank: 5 } }, reveals: ['race_revenant'], grants: ['bg_gravewatch'] },
    ] },
]);
