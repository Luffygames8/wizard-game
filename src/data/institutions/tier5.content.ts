/**
 * Tier 5 academies and their cities (roadmap §6.9, Phase 4): Aetherfall, the floating scholar-city above the
 * Heartlands, home of the Concordium Arcanum; and Anvilspire, the forge-city atop the Ironpeaks, home of the Grand
 * Forge Collegium. Both are reached from the nearest great city and take the best students from age 10 to 16.
 */
import { content } from '../schemas';

export default [
  content('location', [
    { id: 'aetherfall', name: 'Aetherfall', region: 'heartlands', kind: 'city', tier: 5, danger: 1,
      desc: 'A city of white stone held in the sky by old wards, its towers linked by bridges of light. Every second citizen is a scholar.',
      connections: { aldermere: 2 },
      services: ['market', 'inn', 'library', 'temple:solenne', 'academy:concordium_arcanum', 'guild:mages_conclave', 'guild:royal_mage_association', 'guild:imperial_sword_order'] },
    { id: 'anvilspire', name: 'Anvilspire', region: 'ironpeaks', kind: 'city', tier: 5, danger: 1,
      desc: 'A forge-city built up the inside of a dead volcano. The smoke never clears and the hammers never stop.',
      connections: { hammerdeep: 2 },
      services: ['market', 'inn', 'forge', 'library', 'academy:grand_forge_collegium'] },
  ]),
  content('academy', [
    { id: 'concordium_arcanum', name: 'The Concordium Arcanum', type: 'magic', location: 'aetherfall', tier: 5,
      desc: 'The greatest school of magic in the world. Its faculty have written half the books in every other academy\'s library.',
      tuition: 300, examDc: 20, creditsToGraduate: 40,
      courses: [
        { id: 'concordant_theory', name: 'Concordant Theory', credits: 6, slots: 1, examDc: 16,
          gains: [{ op: 'schoolXp', school: '*', amount: 25, source: 'study' }, { op: 'res', id: 'sanity', amount: -4 }] },
        { id: 'ward_architecture', name: 'Ward Architecture', credits: 8, slots: 2, examDc: 19,
          gains: [{ op: 'learnSchool', school: 'warding', rank: 1 }, { op: 'schoolXp', school: 'warding', amount: 30, source: 'study' }, { op: 'res', id: 'stamina', amount: -5 }] },
        { id: 'sky_bridge_practicum', name: 'Sky-Bridge Practicum', credits: 8, slots: 2, examDc: 20,
          gains: [{ op: 'schoolXp', school: '*', amount: 40, source: 'study' }, { op: 'res', id: 'stamina', amount: -6 }] },
        { id: 'the_lost_schools', name: 'The Lost Schools', credits: 6, slots: 1, examDc: 21,
          gains: [{ op: 'schoolXp', school: '*', amount: 30, source: 'study' }, { op: 'res', id: 'sanity', amount: -8 }] },
        { id: 'grand_synthesis', name: 'Grand Synthesis', credits: 10, slots: 2, examDc: 23,
          gains: [{ op: 'schoolXp', school: '*', amount: 55, source: 'study' }, { op: 'res', id: 'sanity', amount: -10 }] },
        { id: 'concordium_ethics', name: 'Ethics of Power', credits: 4, slots: 1,
          gains: [{ op: 'meter', id: 'prestige', amount: 2 }, { op: 'meter', id: 'morality', amount: 2 }] },
      ],
      clubs: ['skybridge_runners', 'concordium_debate_hall'] },
    { id: 'grand_forge_collegium', name: 'The Grand Forge Collegium', type: 'smithing', location: 'anvilspire', tier: 5,
      desc: 'Where masterworks are taught and legends are reforged. Every graduate leaves with a maker\'s mark known across the realms.',
      tuition: 260, examDc: 19, creditsToGraduate: 40,
      courses: [
        { id: 'deep_metallurgy', name: 'Deep Metallurgy', credits: 6, slots: 1, examDc: 16,
          gains: [{ op: 'smithXp', amount: 25, source: 'mentor' }, { op: 'res', id: 'stamina', amount: -4 }] },
        { id: 'caldera_practicum', name: 'Caldera Practicum', credits: 8, slots: 2, examDc: 19,
          gains: [{ op: 'smithXp', amount: 40, source: 'mentor' }, { op: 'res', id: 'stamina', amount: -9 }, { op: 'res', id: 'health', amount: -4 }] },
        { id: 'runic_inlay', name: 'Runic Inlay', credits: 8, slots: 2, examDc: 20,
          gains: [{ op: 'smithXp', amount: 35, source: 'mentor' }, { op: 'res', id: 'sanity', amount: -5 }] },
        { id: 'ancient_alloys', name: 'Ancient Alloys', credits: 6, slots: 1, examDc: 21,
          gains: [{ op: 'smithXp', amount: 30, source: 'mentor' }, { op: 'res', id: 'stamina', amount: -6 }] },
        { id: 'masterwork_thesis', name: 'Masterwork Thesis', credits: 10, slots: 2, examDc: 23,
          gains: [{ op: 'smithXp', amount: 55, source: 'mentor' }, { op: 'res', id: 'stamina', amount: -12 }] },
        { id: 'makers_law', name: 'Makers\' Law and Marks', credits: 4, slots: 1,
          gains: [{ op: 'meter', id: 'prestige', amount: 2 }] },
      ],
      clubs: ['caldera_hammers', 'rune_cutters'] },
  ]),
];
