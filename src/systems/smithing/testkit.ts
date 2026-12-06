/** Shared test world for smithing tests (not imported by the game). */
import { setup, run } from '../../core/__tests__/fixture';
import { registerContent } from '../../core/db';
import { track } from '../../core/progress';
import type { RunState } from '../../core/state';
import { install } from './index';
import { st } from './state';

export function world() {
  setup();
  install();
  registerContent('powerSystem', [{
    id: 'smithing', name: 'Smithing', desc: 'Forge.', resource: { id: 'heat', name: 'Heat', color: '#f60', regenPerSeason: 20, regenOnRest: 10 },
    scope: 'single', ranks: ['Untrained', 'Novice', 'Journeyman', 'Adept', 'Expert', 'Master', 'Grandmaster', 'Legend-Smith'],
    xpBase: 50, rankCurve: [1, 1, 1.5, 2, 3, 4, 5, 6], breakthroughAt: [3, 5, 7],
    sources: [{ id: 'forge', name: 'Forging', xp: 12, seasonCap: 40 }, { id: 'order', name: 'Orders', xp: 20, seasonCap: 30 }, { id: 'unique', name: 'Unique work', xp: 40, seasonCap: 60 }, { id: 'event', name: 'Events', xp: 20, seasonCap: 50 }],
    crossTrainCap: 2,
  }]);
  registerContent('class', [{
    id: 'blacksmith', name: 'Blacksmith', desc: 'd', powerSystem: 'smithing', attrs: { might: 8, agility: 5, intellect: 5, willpower: 6, charisma: 5, luck: 5 },
    resources: { health: 60, stamina: 50, sanity: 40, heat: 60 }, beastSlots: 1, strengths: ['forge'], weaknesses: ['slow'], winPath: 'legendary_forging',
    startEffects: [{ op: 'flag', id: 'forge', value: 1 }],
  }]);
  registerContent('winPath', [{ id: 'legendary_forging', name: 'Legendary Blade', desc: 'd', legacy: 120, class: 'blacksmith' }]);
  registerContent('location', [
    { id: 'town', name: 'Town', desc: 'd', region: 'vale', kind: 'town', tier: 1, connections: { woods: 1, ruin: 2 }, services: ['market', 'forge', 'guild:smiths', 'temple:sun'], danger: 0 },
  ]);
  registerContent('material', [
    { id: 'iron', name: 'Iron', tier: 1, desc: 'd', minRank: 1, forgeLevel: 1, value: 10 },
    { id: 'steel', name: 'Steel', tier: 2, desc: 'd', minRank: 2, forgeLevel: 1, value: 25 },
    { id: 'mithril', name: 'Mithril', tier: 4, desc: 'd', minRank: 4, forgeLevel: 4, value: 120 },
  ]);
  registerContent('weaponAbility', [
    { id: 'lifedrinker', name: 'Lifedrinker', desc: 'd', rarity: 'rare', catalysts: ['blood', 'vital'], tag: 'heal', mods: [{ target: 'res:health:max', add: 10 }] },
    { id: 'stormcaller', name: 'Stormcaller', desc: 'd', rarity: 'rare', catalysts: ['lightning', 'storm'] },
    { id: 'oathbound', name: 'Oathbound', desc: 'd', rarity: 'uncommon', catalysts: ['holy'], mods: [{ target: 'attr:might', add: 2, cond: { meter: { id: 'honor', min: 20 } } }] },
    { id: 'keen', name: 'Keen', desc: 'd', rarity: 'common', mods: [{ target: 'attr:agility', add: 2 }] },
    { id: 'heavy', name: 'Heavy', desc: 'd', rarity: 'common' },
    { id: 'kingmaker', name: 'Kingmaker', desc: 'd', rarity: 'epic', catalysts: ['crown'], mods: [{ target: 'meter:influence', mul: 1.2 }] },
    { id: 'bloodthirst', name: 'Bloodthirst', desc: 'Cursed.', rarity: 'rare', tag: 'curse' },
  ]);
  registerContent('weapon', [
    { id: 'sword', name: 'Sword', desc: 'd', type: 'sword', grade: 'common', power: 10, value: 40 },
    { id: 'mw_sword', name: 'Fine Longsword', desc: 'd', type: 'sword', grade: 'masterwork', power: 16, value: 150 },
    { id: 'staff', name: 'Staff', desc: 'd', type: 'staff', grade: 'fine', power: 8, value: 60, magical: true },
    { id: 'dawnbrand', name: 'Dawnbrand', desc: 'd', type: 'sword', grade: 'ancient', power: 30, value: 2000, abilities: ['oathbound'],
      ancient: { lore: 'Old.', dormant: true, awaken: { desc: 'Bathe it at the shrine.', cond: { flag: 'shrine_bath' } }, sentient: { morality: 60, honor: 40, agenda: 'protect the weak', loyalty: 60 } } },
    { id: 'gravetongue', name: 'Gravetongue', desc: 'd', type: 'axe', grade: 'ancient', power: 28, value: 1800, abilities: ['bloodthirst'],
      ancient: { lore: 'Dark.', dormant: false, awaken: { desc: 'Blood.' }, sentient: { morality: -70, agenda: 'feed', loyalty: 10 }, calamity: { id: 'blight', doomPerSeason: 3 } } },
    { id: 'wardstone', name: 'Wardstone Blade', desc: 'd', type: 'sword', grade: 'ancient', power: 25, value: 1500,
      ancient: { lore: 'Holds back the blight.', dormant: false, awaken: { desc: 'd' }, calamity: { id: 'blight', doomPerSeason: -2 } } },
  ]);
  registerContent('armor', [
    { id: 'mail', name: 'Mail', desc: 'd', slot: 'body', grade: 'common', defense: 6, value: 50 },
    { id: 'barding', name: 'Barding', desc: 'd', slot: 'barding', grade: 'common', defense: 5, value: 60 },
  ]);
  registerContent('item', [
    { id: 'storm_gem', name: 'Storm gem', desc: 'd', kind: 'catalyst', value: 30, tags: ['lightning', 'gem'] },
    { id: 'wyrm_blood', name: 'Wyrm blood', desc: 'd', kind: 'catalyst', value: 30, tags: ['blood', 'beast_part'] },
    { id: 'climbing_gear', name: 'Climbing gear', desc: 'd', kind: 'tool', value: 20, tags: ['climbing_gear'] },
  ]);
}

export function smith(o: { seed?: number; rank?: number; gold?: number } = {}): RunState {
  const s = run({ class: 'blacksmith', seed: o.seed ?? 42 });
  if (o.rank !== undefined) track(s, 'smithing')!.rank = o.rank;
  s.gold = o.gold ?? 1000;
  return s;
}
export function addNpc(s: RunState, id: string, o: { smith?: number; role?: string; rel?: number; location?: string; skills?: Record<string, number> } = {}) {
  s.npcs[id] = {
    id, name: id, race: 'human', role: o.role ?? 'smith', location: o.location ?? s.location, morality: 0, honor: 0,
    skills: { ...(o.smith ? { smith: o.smith } : {}), ...(o.skills ?? {}) }, values: [], personality: [], likes: [], alive: true, generated: true, seed: 1,
  };
  s.relations[id] = { value: o.rel ?? 0, loyalty: 0, lastTurn: 0, tags: [] };
}
export const S = st;
