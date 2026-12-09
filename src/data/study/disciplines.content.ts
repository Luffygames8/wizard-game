/** Exploration and research as disciplines (roadmap §6.7). Every rank above the first is proven by accomplishments. */
import { content } from '../schemas';

export default content('powerSystem', [
  {
    id: 'exploration', name: 'Exploration', desc: 'Roads, wilds and ruins: finding the way, reading the land and coming back alive.',
    resource: { id: 'stamina', name: 'Stamina', color: '#7aa860', regenPerSeason: 0, regenOnRest: 0 },
    scope: 'single',
    ranks: ['Untrained', 'Novice Explorer', 'Wayfarer', 'Pathfinder', 'Seasoned Explorer', 'Master Explorer', 'Legendary Explorer'],
    xpBase: 90, rankCurve: [0.5, 1, 1.8, 3, 4.5, 6.5],
    breakthroughAt: [],
    sources: [
      { id: 'travel', name: 'Journeys', xp: 8, seasonCap: 40 },
      { id: 'explore', name: 'Exploring', xp: 12, seasonCap: 48 },
      { id: 'discovery', name: 'Discoveries', xp: 30, seasonCap: 120 },
      { id: 'delve', name: 'Dungeons cleared', xp: 40, seasonCap: 120 },
      { id: 'self_study', name: 'Study of maps and journals', xp: 6, seasonCap: 60 },
    ],
    crossTrainCap: 6,
  },
  {
    id: 'research', name: 'Research', desc: 'Libraries, experiments and treatises: knowledge that feeds every other discipline.',
    resource: { id: 'sanity', name: 'Concentration', color: '#a080d0', regenPerSeason: 0, regenOnRest: 0 },
    scope: 'single',
    ranks: ['Untrained', 'Student', 'Scholar', 'Researcher', 'Senior Researcher', 'Luminary', 'Sage'],
    xpBase: 100, rankCurve: [0.5, 1, 1.8, 3, 4.5, 6.5],
    breakthroughAt: [],
    sources: [
      { id: 'self_study', name: 'Study', xp: 8, seasonCap: 60 },
      { id: 'thesis', name: 'Treatises', xp: 40, seasonCap: 120 },
      { id: 'exam', name: 'Examinations', xp: 20, seasonCap: 60 },
      { id: 'discovery', name: 'Discoveries', xp: 30, seasonCap: 120 },
    ],
    crossTrainCap: 6,
  },
]);
