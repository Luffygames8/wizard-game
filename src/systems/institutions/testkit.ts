/** Shared test world for institutions tests (not imported by the game). */
import { registerContent, registerEffect, type RunState } from '../../core';
import { registerCapability } from '../../core/capabilities';
import { setup, run } from '../../core/__tests__/fixture';
import { install } from './index';

export const calls: { op: string; e: any }[] = [];
/** Fake magic/martial: hero knows schools in s.flags (school_<id> = rank), martial level in s.flags.martial_level. */
export function world() {
  setup(); install();
  calls.length = 0;
  for (const op of ['schoolXp', 'martialXp', 'styleXp', 'alchemyXp', 'smithXp', 'beastBond', 'feat'])
    registerEffect(op, (_s, e) => { calls.push({ op, e }); }, { override: true });
  registerCapability('school', (s: RunState, cap: { school: string; rank: number }) => Object.entries(s.flags)
    .filter(([k, v]) => k.startsWith('school_') && (cap.school === '*' || k === `school_${cap.school}`) && (v as number) >= cap.rank)
    .map(([k, v]) => ({ id: `school:${k.slice(7)}`, label: k, system: 'magic', bonus: (v as number) * 2 })));
  registerCapability('martialLevel', (s: RunState, cap: { martialLevel: number }) =>
    ((s.flags.martial_level as number) ?? 0) >= cap.martialLevel ? [{ id: 'martial', label: 'Martial', system: 'martial', bonus: 3 }] : []);
  registerCapability('itemTag', (s: RunState, cap: { itemTag: string }) => s.inventory.some(i => i.id === 'lens') && cap.itemTag === 'scry' ? [{ id: 'item:lens', label: 'Lens', system: 'core', bonus: 1 }] : []);
  registerContent('location', [
    { id: 'town', name: 'Town', desc: 'd', region: 'vale', kind: 'town', tier: 1, connections: { woods: 1 }, services: ['market', 'academy:arcanum', 'guild:mages', 'guild:blades'], danger: 0 },
  ]);
  registerContent('region', [{ id: 'rich', name: 'Rich', desc: 'd', realm: 'surface', wealth: 5 }]);
  registerContent('location', [{ id: 'gold_city', name: 'Gold City', desc: 'd', region: 'rich', kind: 'city', tier: 3, connections: {}, danger: 0 }]);
  registerContent('academy', [{
    id: 'arcanum', name: 'Arcanum', desc: 'd', type: 'magic', location: 'town', tier: 2, tuition: 20, examDc: 12, creditsToGraduate: 6,
    courses: [
      { id: 'theory', name: 'Theory', credits: 3, slots: 1, gains: [{ op: 'meter', id: 'fame', amount: 8, scale: true }] },
      { id: 'practicum', name: 'Practicum', credits: 3, slots: 2, gains: [], examDc: 14 },
    ],
    clubs: ['dueling', 'secret_society'],
  }]);
  const ranks = (trial?: string) => [1, 2, 3, 4, 5, 6].map(r => ({ name: `R${r}`, dues: r * 5, perks: ['p'], trial: r === 2 ? trial : undefined, mods: r === 1 ? [{ target: 'xp:arcane', mul: 1.1 }] : [] }));
  registerContent('guild', [
    { id: 'mages', name: 'Mages', desc: 'd', hostileTo: ['blades'], ranks: ranks(), services: ['trainer:school:fire', 'shop:lens', 'hall', 'trainer:martial@3'] },
    { id: 'blades', name: 'Blades', desc: 'd', ranks: ranks('blade_trial'), joinCond: { attr: { id: 'might', min: 3 } } },
  ]);
  registerContent('event', [{ id: 'blade_trial', title: 'Trial', text: 't', decks: ['guild:blades'], kind: 'guild', choices: [
    { text: 'Win', outcomes: [{ text: 'ok', effects: [{ op: 'flag', id: 'guild_trial:blades' }] }] },
    { text: 'Lose', outcomes: [{ text: 'no', effects: [{ op: 'flag', id: 'guild_trial_failed:blades' }] }] }] }]);
  registerContent('contract', [
    { id: 'mine', title: 'Flooded mine', desc: 'd', type: 'labor', locations: ['town'], dc: 12, slots: 1, pay: 50, risk: 1,
      requirements: [{ id: 'dig', label: 'Earth Adept or Martial 4', anyOf: [{ school: 'earth', rank: 2 }, { martialLevel: 4 }] }, { id: 'light', label: 'Light', anyOf: [{ itemTag: 'scry' }], optional: true }],
      outcomes: { success: [], fail: [] }, abandon: [{ op: 'meter', id: 'reputation', key: '$region', amount: -4 }] },
    { id: 'study', title: 'Research', desc: 'd', type: 'research', locations: ['vale', 'rich'], dc: 10, slots: 1, pay: 40, risk: 0,
      requirements: [{ id: 'magic', label: 'Any school', anyOf: [{ school: '*', rank: 1 }] }], outcomes: { success: [], fail: [] } },
    { id: 'smuggle', title: 'Smuggle', desc: 'd', type: 'smuggle', dc: 10, slots: 1, pay: 60, risk: 2, illegal: true, outcomes: { success: [], fail: [] } },
    { id: 'mage_job', title: 'Guild job', desc: 'd', type: 'ward', dc: 8, slots: 1, pay: 30, risk: 1, guild: 'mages', minGuildRank: 1, outcomes: { success: [], fail: [] } },
  ]);
  registerContent('feat', [{ id: 'graduate_arcanum', name: 'Grad', desc: 'd', tier: 'minor' }]);
}
export const hero = (o: Record<string, unknown> = {}) => { const s = run(o as never); s.location = 'town'; s.gold = 1000; return s; };
