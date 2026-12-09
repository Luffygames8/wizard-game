import { it, expect, beforeEach, describe } from 'vitest';
import { setup, run } from '../../core/__tests__/fixture';
import {
  registerContent, registerEffect, registerCapability, applyEffects, applyEffect, evalCond, doAction, newCtx, validateContent,
  endSeason, COMBAT, REG, type RunState,
} from '../../core';
import {
  install, generateFloors, roomView, chooseRoom, closeRoom, delveView, dungeonsAt, ds, delveOf, suggestedSupplies,
  SYNTHETIC, type RoomView,
} from './index';

const NO_SUP = { torches: 0, food: 0, potions: 0 };
const LOTS = { torches: 30, food: 30, potions: 3 };

function content() {
  registerContent('enemy', [
    { id: 'rat', name: 'Rat', desc: 'd', level: 1, stats: { hp: 5, atk: 1, def: 0, spd: 3 } },
    { id: 'ghoul', name: 'Ghoul', desc: 'd', level: 3, stats: { hp: 15, atk: 3, def: 1, spd: 2 } },
    { id: 'lich', name: 'Lich', desc: 'd', level: 8, named: true, stats: { hp: 60, atk: 8, def: 4, spd: 3 } },
  ]);
  registerContent('lootTable', [
    { id: 'crypt_loot', entries: [{ weight: 1, effects: [{ op: 'gold', amount: 20 }, { op: 'item', id: 'herb', qty: 1 }] }] },
    { id: 'coins', entries: [{ weight: 1, effects: [{ op: 'gold', amount: 10 }] }] },
  ]);
  registerContent('dungeonRoom', [
    { id: 'spike_trap', kind: 'trap', title: 'Spikes', text: 't', choices: [
      { text: 'Leap', check: { dc: 10, using: [{ attr: 'agility' }] }, outcomes: { success: [{ text: 'ok', effects: [] }], fail: [{ text: 'ouch', effects: [{ op: 'res', id: 'health', amount: -3 }] }] } }] },
    { id: 'chest', kind: 'treasure', title: 'Chest', text: 't', choices: [{ text: 'Open', outcomes: [{ text: 'Loot', effects: [{ op: 'loot', table: '$dungeon' }] }] }] },
    { id: 'rune_door', kind: 'puzzle', title: 'Rune door', text: 't', themes: ['crypt'],
      requirement: { id: 'runes', label: 'Read the runes', anyOf: [{ itemTag: 'scry' }, { school: 'arcane', rank: 2 }] },
      choices: [
        { text: 'Force it', check: { dc: 30, using: [{ attr: 'might' }] }, outcomes: { success: [{ text: 'opened', effects: [] }], fail: [{ text: 'no', effects: [] }] } },
        { id: 'solve', text: 'Solve', outcomes: [{ text: 'The runes glow', effects: [{ op: 'gold', amount: 7 }, { op: 'flag', id: 'runes_read' }] }] },
      ] },
    { id: 'dragon_only', kind: 'treasure', title: 'Hoard', text: 't', themes: ['dragon_lair'], choices: [{ text: 'Take', outcomes: [{ text: 'x', effects: [] }] }] },
    { id: 'deep_only', kind: 'shrine', title: 'Deep shrine', text: 't', minTier: 5, choices: [{ text: 'Pray', outcomes: [{ text: 'x', effects: [] }] }] },
    { id: 'peddler', kind: 'merchant', title: 'Peddler', text: 't', choices: [{ text: 'Chat', outcomes: [{ text: 'x', effects: [] }] }] },
    { id: 'camp', kind: 'rest', title: 'Camp', text: 't', choices: [{ text: 'Sit', outcomes: [{ text: 'x', effects: [] }] }] },
  ]);
  registerContent('dungeon', [
    { id: 'old_crypt', name: 'Old Crypt', desc: 'd', tier: 1, theme: 'crypt', floors: 3, location: 'woods', discovery: 'always', boss: 'lich', loot: 'crypt_loot', firstClearFeat: 'crypt_feat' },
    { id: 'hidden_vault', name: 'Hidden Vault', desc: 'd', tier: 2, theme: 'vault', floors: 2, location: 'woods', discovery: 'rumor', boss: 'lich', loot: 'coins' },
    { id: 'dark_pit', name: 'Dark Pit', desc: 'd', tier: 1, theme: 'cave', floors: 1, location: 'woods', discovery: 'always', boss: 'lich', loot: 'coins', modifiers: ['darkness', 'anti_magic', 'cursed'] },
  ]);
}
let fights: string[] = [];
let winFights = true;
function stubCombat() {
  fights = [];
  registerEffect('combat', (s, e, c) => { fights.push(e.enemy); applyEffects(s, winFights ? e.onWin : e.onLose, c); }, { override: true, owner: 'test' });
}
let feats: string[] = [];
function stubFeat() { feats = []; registerEffect('feat', (_s, e) => { feats.push(e.id); }, { override: true, owner: 'test' }); }

function hero(o: Parameters<typeof run>[0] = {}) {
  const s = run(o); s.location = 'woods'; s.gold = 500; s.hero.attrs.agility = 30; s.res.health.max = 500; s.res.health.cur = 500;
  s.res.sanity.max = 500; s.res.sanity.cur = 500;
  return s;
}
/** Resolve the current room with a sensible default choice and close it. */
function playRoom(s: RunState) {
  const v = roomView(s) as RoomView;
  const pref = ['fight', 'leave', 'camp'];
  const c = v.choices.find(x => x.enabled && pref.includes(String(x.key))) ?? v.choices.find(x => x.enabled && x.key !== 'flee')!;
  chooseRoom(s, c.key);
  closeRoom(s);
}
/** Clear the whole dungeon (descending between floors). */
function clearAll(s: RunState) {
  for (let guard = 0; guard < 200 && delveOf(s); guard++) {
    expect(doAction(s, 'dungeon_advance').ok).toBe(true);
    if (s.pending) { s.pending = undefined; continue; }
    if (delveOf(s)?.pending) playRoom(s);
  }
}

beforeEach(() => { setup(); install(); content(); stubCombat(); stubFeat(); winFights = true; });

describe('content & schema', () => {
  it('validates ops and conditions with schemas', () => {
    registerContent('event', [{ id: 'fall_in', title: 'Pit', text: 't', decks: ['woods'], kind: 'mystery', cond: { inDungeon: false }, choices: [
      { text: 'x', outcomes: [{ text: 'y', effects: [{ op: 'enterDungeon', dungeon: 'old_crypt' }, { op: 'loot', table: 'coins', rolls: 2 }] }] }] }]);
    registerContent('event', [{ id: 'bad', title: 'B', text: 't', decks: ['woods'], kind: 'mystery', cond: { inDungeon: 'yes' as unknown as boolean }, choices: [
      { text: 'x', outcomes: [{ text: 'y', effects: [{ op: 'loot', table: 3 as unknown as string }] }] }] }]);
    const issues = validateContent().filter(i => i.type === 'event');
    expect(issues.map(i => i.id)).toEqual(['bad', 'bad']);
  });
});

describe('floor generation', () => {
  it('is deterministic per seed and visit, has a boss last, respects tier and themes', () => {
    const a = hero({ seed: 7 }), b = hero({ seed: 7 }), c = hero({ seed: 8 });
    const crypt = dungeonsAt(a).find(x => x.id === 'old_crypt')!;
    const fa = generateFloors(a, crypt, 0);
    expect(generateFloors(b, crypt, 0)).toEqual(fa);
    // floors differ across seeds or visits (check a few to avoid a fluke)
    const others = [generateFloors(c, crypt, 0), generateFloors(a, crypt, 1), generateFloors(hero({ seed: 99 }), crypt, 0)];
    expect(others.some(o => JSON.stringify(o) !== JSON.stringify(fa))).toBe(true);
    expect(fa).toHaveLength(3);
    expect(fa.every(f => f.length === 3)).toBe(true);
    expect(fa[2][2]).toBe('dg:boss');
    const flat = fa.flat();
    expect(flat).not.toContain('dragon_only');
    expect(flat).not.toContain('deep_only');
    expect(fa[0][0]).not.toBe('dg:elite');
    for (const f of fa) expect(f.filter(r => r === 'peddler').length).toBeLessThanOrEqual(1);
    // generation never touches the main RNG
    const before = a.rng; generateFloors(a, crypt, 3); expect(a.rng).toBe(before);
  });
  it('a larger sample draws a variety of kinds', () => {
    const s = hero();
    const crypt = dungeonsAt(s).find(x => x.id === 'old_crypt')!;
    const kinds = new Set<string>();
    for (let v = 0; v < 30; v++) generateFloors(s, crypt, v).flat().forEach(id => kinds.add(id));
    expect(kinds.has('rune_door')).toBe(true);
    expect(kinds.has('dg:combat')).toBe(true);
    expect(kinds.has('chest')).toBe(true);
    expect(SYNTHETIC['dg:boss'].kind).toBe('boss');
  });
});

describe('availability', () => {
  it('rumor dungeons need a flag; collapsed dungeons vanish; you must be at the location', () => {
    const s = hero();
    expect(dungeonsAt(s).map(d => d.id).sort()).toEqual(['dark_pit', 'old_crypt']);
    s.flags['dungeon:hidden_vault'] = true;
    expect(dungeonsAt(s).map(d => d.id)).toContain('hidden_vault');
    s.flags['collapsed:old_crypt'] = true;
    expect(dungeonsAt(s).map(d => d.id)).not.toContain('old_crypt');
    expect(doAction(s, 'dungeon_enter', { dungeon: 'old_crypt', supplies: NO_SUP }).msg).toMatch(/collapsed/);
    s.location = 'town';
    expect(doAction(s, 'dungeon_enter', { dungeon: 'hidden_vault', supplies: NO_SUP }).msg).toMatch(/Not here/);
    expect(doAction(s, 'dungeon_enter').msg).toBe('hidden');
  });
});

describe('delving', () => {
  it('enter buys supplies, sets inDungeon and modifier flags, costs a slot; extract clears them', () => {
    const s = hero();
    const slot = s.clock.slot;
    expect(doAction(s, 'dungeon_enter', { dungeon: 'dark_pit', supplies: { torches: 5, food: 2, potions: 1 } }).ok).toBe(true);
    expect(s.gold).toBe(500 - (5 * 2 + 2 * 3 + 12));
    expect(s.clock.slot).toBe(slot + 1);
    expect(evalCond(s, { inDungeon: true })).toBe(true);
    expect(s.flags.anti_magic).toBe(true);
    expect(s.flags['dungeon_mod:darkness']).toBe(true);
    expect(delveView(s)!.canExtract).toBe(true);
    expect(doAction(s, 'dungeon_extract').ok).toBe(true);
    expect(evalCond(s, { inDungeon: false })).toBe(true);
    expect(s.flags.anti_magic).toBeUndefined();
    expect(ds(s).report?.outcome).toBe('extracted');
  });
  it('cannot extract mid-floor; actions wait for the room', () => {
    const s = hero();
    doAction(s, 'dungeon_enter', { dungeon: 'old_crypt', supplies: LOTS });
    doAction(s, 'dungeon_advance');
    expect(doAction(s, 'dungeon_advance').msg).toMatch(/Resolve the room/);
    playRoom(s);
    expect(doAction(s, 'dungeon_extract').msg).toMatch(/between floors/);
  });
  it('loot outside a dungeon is applied at once; inside it is carried, and extraction banks it', () => {
    const s = hero(); s.gold = 0;
    applyEffect(s, { op: 'loot', table: 'crypt_loot' }, newCtx());
    expect(s.gold).toBe(20);
    expect(s.inventory.find(i => i.id === 'herb')?.qty).toBe(1);
    s.gold = 100;
    doAction(s, 'dungeon_enter', { dungeon: 'old_crypt', supplies: NO_SUP });
    const g = s.gold;
    applyEffect(s, { op: 'loot', table: 'crypt_loot' }, newCtx());
    expect(s.gold).toBe(g);
    expect(delveView(s)!.carried.gold).toBe(20);
    expect(delveView(s)!.carried.items).toEqual(['Herb']);
    doAction(s, 'dungeon_extract');
    expect(s.gold).toBe(g + 20);
    expect(s.inventory.find(i => i.id === 'herb')?.qty).toBe(2);
  });
  it('retreat and panicked flight lose part of the carried loot', () => {
    const s = hero();
    doAction(s, 'dungeon_enter', { dungeon: 'old_crypt', supplies: LOTS });
    delveOf(s)!.carriedGold = 100;
    doAction(s, 'dungeon_advance'); playRoom(s); // now mid-floor
    const carried = delveOf(s)!.carriedGold;
    const g = s.gold;
    expect(doAction(s, 'dungeon_retreat').ok).toBe(true);
    const r = ds(s).report!;
    expect(r.outcome).toBe('fled');
    expect(r.lost.gold).toBeGreaterThan(0);
    expect(r.banked.gold + r.lost.gold).toBe(carried);
    expect(s.gold).toBe(g + r.banked.gold);
  });
  it('fleeing a fight in a panic ends the delve; travel is refused inside (dungeon mode)', () => {
    const s = hero();
    doAction(s, 'dungeon_enter', { dungeon: 'old_crypt', supplies: LOTS });
    // find a fight room
    for (let i = 0; i < 20 && delveOf(s); i++) {
      doAction(s, 'dungeon_advance');
      const v = roomView(s);
      if (v?.choices.some(c => c.key === 'flee')) { chooseRoom(s, 'flee'); break; }
      if (v) playRoom(s);
    }
    expect(delveOf(s)).toBeUndefined();
    expect(ds(s).report?.outcome).toBe('fled');
    const t = hero();
    doAction(t, 'dungeon_enter', { dungeon: 'old_crypt', supplies: LOTS });
    t.discovered.push('town');
    expect(t.gameMode).toBe('dungeon');
    const r = doAction(t, 'travel', { to: 'town' });
    expect(r.ok).toBe(false);
    expect(r.msg).toMatch(/inside a dungeon/);
    expect(delveOf(t)).toBeDefined();
    expect(doAction(t, 'dungeon_retreat').ok || doAction(t, 'dungeon_extract').ok).toBe(true);
    expect(delveOf(t)).toBeUndefined();
    expect(t.gameMode).toBe('world');
  });
});

describe('supplies', () => {
  it('starvation: no torches or food costs sanity and health every room', () => {
    const s = hero(); const t = hero();
    doAction(s, 'dungeon_enter', { dungeon: 'old_crypt', supplies: NO_SUP });
    doAction(t, 'dungeon_enter', { dungeon: 'old_crypt', supplies: LOTS });
    const [h0, s0] = [s.res.health.cur, s.res.sanity.cur];
    doAction(s, 'dungeon_advance'); doAction(t, 'dungeon_advance');
    expect(s.res.sanity.cur).toBe(s0 - 5 - 2);
    expect(s.res.health.cur).toBe(h0 - 2 - 5);
    expect(roomView(s)!.upkeep.join(' ')).toMatch(/No light/);
    expect(t.res.sanity.cur).toBe(500);
    expect(delveOf(t)!.supplies.torches).toBe(29);
    expect(delveOf(t)!.supplies.food).toBe(29);
  });
  it('darkness burns double torches unless you carry light; cursed drains sanity and checks', () => {
    const s = hero();
    doAction(s, 'dungeon_enter', { dungeon: 'dark_pit', supplies: LOTS });
    doAction(s, 'dungeon_advance');
    expect(delveOf(s)!.supplies.torches).toBe(28);
    expect(s.res.sanity.cur).toBe(498);
    registerContent('item', [{ id: 'lantern', name: 'Lantern', desc: 'd', kind: 'tool', value: 5, tags: ['light'] }]);
    const t = hero(); t.inventory.push({ id: 'lantern', qty: 1 });
    doAction(t, 'dungeon_enter', { dungeon: 'dark_pit', supplies: LOTS });
    doAction(t, 'dungeon_advance');
    expect(delveOf(t)!.supplies.torches).toBe(29);
  });
  it('potions and rations can be used; a season underground eats a ration', () => {
    const s = hero();
    doAction(s, 'dungeon_enter', { dungeon: 'old_crypt', supplies: { torches: 0, food: 2, potions: 1 } });
    s.res.health.cur = 100;
    expect(doAction(s, 'dungeon_use', { supply: 'potions' }).ok).toBe(true);
    expect(s.res.health.cur).toBe(100 + 175);
    expect(doAction(s, 'dungeon_use', { supply: 'potions' }).msg).toMatch(/No potions/);
    endSeason(s);
    expect(delveOf(s)!.supplies.food).toBe(1);
  });
  it('suggested supplies scale with dungeon size', () => {
    const s = hero();
    const [crypt, pit] = ['old_crypt', 'dark_pit'].map(id => dungeonsAt(s).find(d => d.id === id)!);
    expect(suggestedSupplies(crypt)).toEqual({ torches: 9, food: 5, potions: 1 });
    expect(suggestedSupplies(pit).torches).toBe(6);
  });
});

describe('rooms', () => {
  function toRoom(s: RunState, id: string) {
    const d = delveOf(s)!;
    d.floors[0] = [id, ...d.floors[0].slice(1)];
    doAction(s, 'dungeon_advance');
    return roomView(s)!;
  }
  it('puzzle requirement: assignment offered only with a capability, then solves with the "solve" choice', () => {
    const s = hero();
    doAction(s, 'dungeon_enter', { dungeon: 'old_crypt', supplies: LOTS });
    let v = toRoom(s, 'rune_door');
    expect(v.requirement!.options).toEqual([]);
    expect(v.choices.some(c => String(c.key).startsWith('assign:'))).toBe(false);
    expect(v.choices.find(c => c.key === 1)).toBeUndefined(); // the hidden "solve" choice
    chooseRoom(s, 'leave'); closeRoom(s);
    registerCapability('itemTag', (st, c) => (c.itemTag === 'scry' && st.inventory.some(i => i.id === 'lens') ? [{ id: 'item:lens', label: 'Lens', system: 'core', bonus: 1 }] : []));
    s.inventory.push({ id: 'lens', qty: 1 });
    const d = delveOf(s)!; d.floors[0][1] = 'rune_door';
    doAction(s, 'dungeon_advance');
    v = roomView(s)!;
    expect(v.choices.find(c => c.key === 'assign:item:lens')?.enabled).toBe(true);
    const g = s.gold;
    chooseRoom(s, 'assign:item:lens');
    expect(s.flags.runes_read).toBe(true);
    expect(s.gold).toBe(g + 7);
    expect(s.stats.puzzlesSolved).toBe(1);
  });
  it('combat rooms call the combat op with dungeon context and carry the win loot; boss uses the dungeon boss', () => {
    const s = hero();
    doAction(s, 'dungeon_enter', { dungeon: 'old_crypt', supplies: LOTS });
    const v = toRoom(s, 'dg:combat');
    expect(['rat', 'ghoul']).toContain(v.enemy!.id);
    chooseRoom(s, 'fight');
    expect(fights).toEqual([v.enemy!.id]);
    expect(delveView(s)!.carried.gold).toBe(20);
  });
  it('losing a fight while alive drags you out (panic); dying ends the run and the delve', () => {
    winFights = false;
    const s = hero();
    doAction(s, 'dungeon_enter', { dungeon: 'old_crypt', supplies: LOTS });
    toRoom(s, 'dg:combat');
    chooseRoom(s, 'fight');
    expect(delveOf(s)).toBeUndefined();
    expect(ds(s).report!.outcome).toBe('fled');
    registerEffect('combat', (st) => { st.res.health.cur = 0; }, { override: true });
    const t = hero();
    doAction(t, 'dungeon_enter', { dungeon: 'old_crypt', supplies: LOTS });
    delveOf(t)!.carriedGold = 50;
    toRoom(t, 'dg:combat');
    chooseRoom(t, 'fight');
    expect(t.status).toBe('ended');
    expect(delveOf(t)).toBeUndefined();
    expect(ds(t).report!.outcome).toBe('died');
    expect(ds(t).report!.lost.gold).toBe(50);
  });
  it('without a combat system a fallback check decides the fight', () => {
    REG.effects.delete('combat');
    const s = hero(); s.hero.attrs.might = 30;
    doAction(s, 'dungeon_enter', { dungeon: 'old_crypt', supplies: LOTS });
    toRoom(s, 'dg:combat');
    expect(chooseRoom(s, 'fight').tone).toBe('good');
  });
  it('merchant rooms sell supplies; rest rooms let you camp', () => {
    const s = hero();
    doAction(s, 'dungeon_enter', { dungeon: 'old_crypt', supplies: { torches: 5, food: 1, potions: 0 } });
    toRoom(s, 'peddler');
    const g = s.gold;
    chooseRoom(s, 'buy:potions');
    expect(s.gold).toBe(g - 18);
    expect(delveOf(s)!.supplies.potions).toBe(1);
    expect(roomView(s)!.result).toBeUndefined();
    chooseRoom(s, 'leave'); closeRoom(s);
    delveOf(s)!.floors[0][1] = 'camp';
    doAction(s, 'dungeon_advance');
    s.res.sanity.cur = 10;
    expect(roomView(s)!.choices.find(c => c.key === 'camp')!.enabled).toBe(false); // the ration went on upkeep
    delveOf(s)!.supplies.food = 1;
    chooseRoom(s, 'camp');
    expect(s.res.sanity.cur).toBe(18);
  });
  it('content choices resolve with checks like events', () => {
    const s = hero();
    doAction(s, 'dungeon_enter', { dungeon: 'old_crypt', supplies: LOTS });
    const v = toRoom(s, 'spike_trap');
    expect(v.choices[0].odds?.band).toBeDefined();
    const r = chooseRoom(s, 0);
    expect(r.tier).toBeDefined();
  });
  it('event rooms draw from the dungeon event deck via the core engine', () => {
    registerContent('event', [{ id: 'crypt_whisper', title: 'W', text: 't', decks: ['dungeon:old_crypt'], kind: 'mystery', choices: [{ text: 'x', outcomes: [{ text: 'y', effects: [] }] }] }]);
    registerContent('dungeonRoom', [{ id: 'ev_room', kind: 'event', title: 'E', text: 't', choices: [{ text: 'fallback', outcomes: [{ text: 'y', effects: [] }] }] }]);
    const s = hero();
    doAction(s, 'dungeon_enter', { dungeon: 'old_crypt', supplies: LOTS });
    delveOf(s)!.floors[0][0] = 'ev_room';
    doAction(s, 'dungeon_advance');
    expect(s.pending?.id).toBe('crypt_whisper');
    expect(delveOf(s)!.pending).toBeUndefined();
  });
});

describe('clears & anti-grind', () => {
  it('first clear grants feat, fame and depth legacy; a repeat clear pays less and grants nothing', () => {
    const s = hero();
    s.gold = 1000;
    doAction(s, 'dungeon_enter', { dungeon: 'old_crypt', supplies: LOTS });
    clearAll(s);
    const r1 = ds(s).report!;
    expect(r1.outcome).toBe('cleared');
    expect(r1.firstClear).toBe(true);
    expect(fights[fights.length - 1]).toBe('lich');
    expect(feats).toEqual(['crypt_feat']);
    expect(s.stats.depth_legacy).toBe(5);
    expect(ds(s).clears.old_crypt).toBe(1);
    expect(ds(s).deepest.old_crypt).toBe(3);
    // a few seasons later (no fatigue difference), clear again
    doAction(s, 'rest');
    doAction(s, 'dungeon_enter', { dungeon: 'old_crypt', supplies: LOTS });
    const d2 = delveOf(s)!;
    s.rng = 12345;
    applyEffect(s, { op: 'loot', table: 'crypt_loot' }, newCtx()); // floor 1: no extra roll possible
    expect(d2.carriedGold).toBe(Math.round(20 * 0.6 * d2.scale));
    clearAll(s);
    const r2 = ds(s).report!;
    expect(r2.firstClear).toBeUndefined();
    expect(feats).toEqual(['crypt_feat']);
    expect(s.stats.depth_legacy).toBe(5);
    expect(ds(s).clears.old_crypt).toBe(2);
  });
  it('carried gold scales with depth and drops for repeat clears', () => {
    const s = hero();
    doAction(s, 'dungeon_enter', { dungeon: 'old_crypt', supplies: LOTS });
    const d = delveOf(s)!;
    applyEffect(s, { op: 'loot', table: 'coins' }, newCtx()); // floor 1: 10
    d.floor = 2;
    s.rng = 1; // make the extra-roll chance deterministic enough: inspect per-roll gold instead
    const before = d.carriedGold;
    applyEffect(s, { op: 'loot', table: 'coins' }, newCtx());
    expect([15, 30]).toContain(d.carriedGold - before);
    expect(before).toBe(10);
    ds(s).clears.old_crypt = 1;
    d.floor = 0; d.carriedGold = 0;
    applyEffect(s, { op: 'loot', table: 'coins' }, newCtx());
    expect(d.carriedGold).toBe(6);
  });
  it('entering the same dungeon back-to-back applies diminishing returns to its loot', () => {
    const s = hero();
    doAction(s, 'dungeon_enter', { dungeon: 'old_crypt', supplies: NO_SUP });
    doAction(s, 'dungeon_extract');
    doAction(s, 'dungeon_enter', { dungeon: 'old_crypt', supplies: NO_SUP });
    expect(delveOf(s)!.scale).toBeLessThan(1);
  });
});

describe('party', () => {
  function npc(s: RunState, id: string, rel: number, mentor?: string) {
    s.npcs[id] = { id, name: id, race: 'human', role: 'fighter', location: 'woods', morality: 0, honor: 0, skills: { martial: 4 }, values: [], personality: [], likes: [], alive: true, generated: true, seed: 1, mentor };
    s.relations[id] = { value: rel, loyalty: 0, lastTurn: 0, tags: [] };
  }
  it('only Close Friends+ and apprentices may join, at most 3', () => {
    const s = hero();
    npc(s, 'ally', 50); npc(s, 'stranger', 10); npc(s, 'pupil', 0, 'hero'); npc(s, 'ally2', 70); npc(s, 'ally3', 90);
    expect(doAction(s, 'dungeon_enter', { dungeon: 'old_crypt', supplies: NO_SUP, companions: ['stranger'] }).msg).toMatch(/Close Friends/);
    expect(doAction(s, 'dungeon_enter', { dungeon: 'old_crypt', supplies: NO_SUP, companions: ['ally', 'pupil', 'ally2', 'ally3'] }).msg).toMatch(/At most 3/);
    expect(doAction(s, 'dungeon_enter', { dungeon: 'old_crypt', supplies: NO_SUP, companions: ['ally', 'pupil'] }).ok).toBe(true);
    expect(delveView(s)!.party.map(p => p.id)).toEqual(['ally', 'pupil']);
  });
  it('companions fight as allies in dungeon fights and can die', () => {
    const s = hero();
    npc(s, 'ally', 50);
    doAction(s, 'dungeon_enter', { dungeon: 'old_crypt', supplies: NO_SUP, companions: ['ally'] });
    const prov = COMBAT.find(p => p.id === 'dungeons:party')!;
    const allies = prov.allies!(s, { enemy: 'rat', context: 'dungeon:old_crypt:combat', chosen: [] });
    expect(allies.map(a => a.id)).toEqual(['companion:ally']);
    expect(prov.allies!(s, { enemy: 'rat', context: 'arena', chosen: [] })).toEqual([]);
    for (let i = 0; i < 40 && s.npcs.ally.alive; i++)
      prov.after!(s, { won: true, fled: false, rounds: 3, enemy: 'lich', context: 'dungeon:old_crypt:boss', usedOptions: [], alliesDown: ['companion:ally'], damageTaken: 5 }, newCtx());
    expect(s.npcs.ally.alive).toBe(false);
    expect(delveOf(s)!.party.companions).toEqual([]);
  });
});

describe('enterDungeon op', () => {
  it('drops you into a dungeon without supplies', () => {
    const s = hero(); s.location = 'town';
    applyEffect(s, { op: 'enterDungeon', dungeon: 'hidden_vault' }, newCtx());
    expect(delveOf(s)?.dungeon).toBe('hidden_vault');
    expect(s.location).toBe('woods');
    expect(s.flags['dungeon:hidden_vault']).toBe(true);
    expect(delveOf(s)!.supplies).toEqual(NO_SUP);
  });
});
