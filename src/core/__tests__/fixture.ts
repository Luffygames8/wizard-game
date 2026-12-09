/** Minimal hand-written world used by the core tests (real content arrives in Phase 3). */
import { clearContent, registerContent } from '../db';
import { resetRegistry } from '../registry';
import { installCore, _resetInstalled } from '../builtins';
import { newRun, type NewRunOpts } from '../run';
import { newMeta, type MetaState } from '../meta';
import meters from '../../data/meters/standing.content';

export function setup() {
  resetRegistry(); _resetInstalled(); clearContent(); installCore();
  registerContent('meter', meters.items, 'standing');
  registerContent('powerSystem', [{
    id: 'arcane', name: 'Arcane', desc: 'Mana.', resource: { id: 'mana', name: 'Mana', color: '#69f', regenPerSeason: 10, regenOnRest: 5 },
    scope: 'perSchool', ranks: ['Novice', 'Adept'], xpBase: 100, rankCurve: [1, 1.5], breakthroughAt: [], sources: [{ id: 'study', name: 'Study', xp: 10, seasonCap: 30 }], crossTrainCap: 2,
  }]);
  registerContent('class', [
    { id: 'wizard', name: 'Wizard', desc: 'd', powerSystem: 'arcane', attrs: { might: 4, agility: 5, intellect: 9, willpower: 8, charisma: 5, luck: 5 }, resources: { health: 30, stamina: 30, sanity: 40, mana: 40 }, beastSlots: 1, strengths: ['magic'], weaknesses: ['frail'], winPath: 'archmage' },
    { id: 'swordsman', name: 'Swordsman', desc: 'd', powerSystem: 'arcane', attrs: { might: 9, agility: 8, intellect: 4, willpower: 6, charisma: 5, luck: 5 }, resources: { health: 50, stamina: 50, sanity: 30 }, beastSlots: 1, strengths: ['steel'], weaknesses: ['magic'], winPath: 'archmage' },
    { id: 'secret', name: 'Secret', desc: 'd', powerSystem: 'arcane', attrs: {}, resources: { health: 10 }, beastSlots: 0, strengths: ['x'], weaknesses: ['y'], winPath: 'archmage', unlock: 'class_secret' },
  ]);
  registerContent('race', [
    { id: 'human', name: 'Human', desc: 'd', lifespan: 80, attrs: { charisma: 1 }, trait: { name: 'Adaptable', desc: 'd' }, mods: [{ target: 'xp:*', mul: 1.1 }], lineages: [{ id: 'highborn', name: 'Highborn', desc: 'd', attrs: { charisma: 1 } }] },
    { id: 'dwarf', name: 'Dwarf', desc: 'd', lifespan: 250, attrs: { might: 2 }, trait: { name: 'Stout', desc: 'd' }, mods: [{ target: 'res:health:max', add: 10 }] },
  ]);
  registerContent('background', [
    { id: 'farmhand', name: 'Farmhand', desc: 'd', kind: 'upbringing', cost: 0, startEffects: [{ op: 'gold', amount: 10 }] },
    { id: 'noble_heir', name: 'Noble heir', desc: 'd', kind: 'upbringing', cost: 6, startEffects: [{ op: 'gold', amount: 100 }] },
    { id: 'hedge_mage', name: 'Hedge Mage', desc: 'Preset', kind: 'preset', race: 'human', class: 'wizard', region: 'vale', startEffects: [{ op: 'item', id: 'herb', qty: 2 }] },
  ]);
  registerContent('family', [{ id: 'poor', name: 'Poor', desc: 'd', socialClass: 1, cost: 0 }, { id: 'rich', name: 'Rich', desc: 'd', socialClass: 3, cost: 4 }]);
  registerContent('gift', [{ id: 'quick', name: 'Quick', desc: 'd', cost: 3, mods: [{ target: 'attr:agility', add: 2 }] }]);
  registerContent('flaw', [{ id: 'frail', name: 'Frail', desc: 'd', refund: 3, mods: [{ target: 'res:health:max', add: -5 }] }]);
  registerContent('region', [
    { id: 'vale', name: 'Vale', desc: 'd', realm: 'surface', wealth: 3 },
    { id: 'deep', name: 'Deep', desc: 'd', realm: 'underworld', wealth: 2 },
  ]);
  registerContent('location', [
    { id: 'town', name: 'Town', desc: 'd', region: 'vale', kind: 'town', tier: 1, connections: { woods: 1, ruin: 2 }, services: ['market', 'temple:sun'], danger: 0 },
    { id: 'woods', name: 'Woods', desc: 'd', region: 'vale', kind: 'wild', tier: 1, connections: { town: 1 }, danger: 2 },
    { id: 'ruin', name: 'Ruin', desc: 'd', region: 'vale', kind: 'special', tier: 2, connections: { town: 2 }, danger: 3, hidden: true },
  ]);
  registerContent('item', [{ id: 'herb', name: 'Herb', desc: 'd', kind: 'trade', value: 2, tags: ['healing'] }, { id: 'lens', name: 'Lens', desc: 'd', kind: 'tool', value: 20, tags: ['scry'] }]);
  registerContent('injury', [{ id: 'limp', name: 'Limp', desc: 'd', mods: [{ target: 'attr:agility', add: -2 }] }]);
  registerContent('calamity', [{
    id: 'blight', name: 'The Blight', desc: 'd', doomMax: 40, perSeason: 2, counterChain: 'cure_blight', villainPath: 'Spread it.',
    stages: [{ at: 0, name: 'Whispers', text: 'Crops wilt.' }, { at: 50, name: 'Spread', text: 'Villages empty.', effects: [{ op: 'flag', id: 'blight_spread' }], decks: ['blight'] }],
  }]);
  registerContent('winPath', [{ id: 'archmage', name: 'Archmage', desc: 'd', legacy: 80 }]);
  registerContent('metaUnlock', [
    { id: 'class_secret', name: 'Secret class', desc: 'd', cost: 30, kind: 'class', target: 'secret' },
    { id: 'asc_1', name: 'Ascension I', desc: 'd', cost: 10, kind: 'ascension', requires: ['class_secret'] },
  ]);
  registerContent('eventChain', [{ id: 'cure_blight', name: 'Cure', desc: 'd', steps: [{ id: 'rumor', desc: 'd' }, { id: 'source', desc: 'd', event: 'blight_source' }], reward: [{ op: 'flag', id: 'calamity_averted' }, { op: 'meter', id: 'fame', amount: 50 }] }]);
  registerContent('event', [
    { id: 'wolf', title: 'Wolf', text: 'A wolf.', decks: ['woods'], kind: 'combat', choices: [
      { text: 'Fight', check: { dc: 14, using: [{ attr: 'might' }, { attr: 'agility' }] }, outcomes: {
        success: [{ text: 'Won', effects: [{ op: 'meter', id: 'fame', amount: 5 }] }], fail: [{ text: 'Bitten', effects: [{ op: 'res', id: 'health', amount: -5 }] }] } },
      { text: 'Bribe', cost: [{ op: 'gold', amount: -50 }], outcomes: [{ text: 'It leaves', effects: [] }] },
      { text: 'Wizard trick', show: { class: 'wizard' }, badge: 'Wizard', outcomes: [{ text: 'Poof', effects: [{ op: 'flag', id: 'tricked' }] }] },
    ] },
    { id: 'shrine', title: 'Shrine', text: 'A shrine.', decks: ['woods'], kind: 'blessing', rarity: 'rare', once: true, choices: [{ text: 'Pray', outcomes: [{ text: 'Calm', effects: [{ op: 'meter', id: 'piety', key: 'sun', amount: 10 }] }] }] },
    { id: 'market_day', title: 'Market', text: 'Busy.', decks: ['kind:settlement'], kind: 'merchant', choices: [{ text: 'Work', fatigue: 'market_work', outcomes: [{ text: 'Paid', effects: [{ op: 'gold', amount: 20, scale: true }] }] }] },
    { id: 'blight_rumor', title: 'Rumor', text: 'Blight.', decks: ['any'], kind: 'rumor', cond: { notFlag: 'heard_rumor', calamity: 'blight' }, choices: [{ text: 'Listen', outcomes: [{ text: 'Noted', effects: [{ op: 'flag', id: 'heard_rumor' }, { op: 'chain', id: 'cure_blight', to: 'start' }] }] }] },
    { id: 'blight_source', title: 'Source', text: 'The source.', decks: ['chain'], kind: 'chain', cond: { chain: { id: 'cure_blight', step: 'source' } }, choices: [{ text: 'Purge', outcomes: [{ text: 'Done', effects: [{ op: 'chain', id: 'cure_blight', to: 'done' }] }] }] },
  ]);
}

export function run(o: Partial<NewRunOpts> = {}, meta: MetaState = newMeta()) {
  return newRun({ startAge: 16, mode: 'custom', seed: 42, name: 'Test', class: 'wizard', race: 'human', background: 'farmhand', family: 'poor', ...o }, meta);
}
