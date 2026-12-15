/** Phase 8 done-when: folklore to technique, hidden dungeons, dungeon reset models, reload-proof delves, save resume. */
import { it, expect, describe } from 'vitest';
import { boot } from '../../core/boot';
import { all, find } from '../../core/db';
import { newRun } from '../../core/run';
import { applyEffects } from '../../core/effects';
import { doAction } from '../../core/actions';
import { rint } from '../../core/rng';
import { COMBAT } from '../../core/combat';
import { serialize, deserialize } from '../../core/save';
import { delveOf, dungeonAvailable } from '../dungeons';
import { schoolTrack } from '../magic/lib';
import { simulate, fighter, type SimOption } from '../combat/engine';
import { lore, currentStep, hiddenChance, combinable } from './index';
import { SAVE_VERSION } from '../../core/save';

boot();
const life = (cls = 'wizard', seed = 21) => newRun({ startAge: 16, mode: 'custom', seed, class: cls, race: 'human' });
type S = ReturnType<typeof life>;
/** Follow a tale to its end: walk to each step's place and investigate until it gives up its clue. */
function follow(s: S, tale: string) {
  lore(s).heard.push(tale);
  s.hero.attrs.intellect = 30; s.hero.attrs.charisma = 30; s.hero.attrs.willpower = 30; s.hero.attrs.agility = 30; s.hero.attrs.luck = 30; s.hero.attrs.might = 30;
  for (let i = 0; i < 40 && currentStep(s, tale); i++) {
    s.pending = undefined;
    s.location = currentStep(s, tale)!.location;
    expect(doAction(s, 'investigate_folktale', { tale }).ok).toBe(true);
  }
}

describe('folklore and ancient knowledge', () => {
  it('a folktale leads, through investigation, to a hidden site, lost knowledge and a technique that did not exist', () => {
    const s = life();
    applyEffects(s, [{ op: 'learnSchool', school: 'water' }]);
    const site = find('dungeon', 'drowned_lyceum')!;
    expect(dungeonAvailable(s, site)).toBe(false);
    follow(s, 'the_drowned_scholars');
    expect(dungeonAvailable(s, site)).toBe(true);
    expect(lore(s).knowledge).toContain('tidal_glyphcraft');
    expect(combinable(s).map(c => c.id)).toContain('glyph_tide_bolt');
    for (let i = 0; i < 10 && !lore(s).combos.includes('glyph_tide_bolt'); i++) { s.pending = undefined; doAction(s, 'combine_ancient', { combo: 'glyph_tide_bolt' }); }
    expect(lore(s).combos).toContain('glyph_tide_bolt');
    const opt = COMBAT.find(p => p.id === 'lore')!.options!(s, { enemy: 'bandit', chosen: [] }).find(o => o.id === 'combo:glyph_tide_bolt')!;
    expect(opt.tags).toContain('mech:drain');
  });

  it('a combination has a mechanic neither parent has: no ordinary combat option carries one', () => {
    const s = life();
    applyEffects(s, [{ op: 'learnSchool', school: 'water' }]);
    schoolTrack(s, 'water')!.rank = 3;
    const others = COMBAT.filter(p => p.id !== 'lore').flatMap(p => p.options?.(s, { enemy: 'bandit', chosen: [] }) ?? []);
    expect(others.length).toBeGreaterThan(0);
    expect(others.some(o => o.tags?.some(t => t.startsWith('mech:')))).toBe(false);
    // and the mechanic works: the same blow, with drain, gives health back
    const fight = (tags: string[]) => {
      const o: SimOption = { id: 'x', name: 'Bolt', system: 'lore', kind: 'attack', power: 12, tags, eff: 12, left: 5 };
      return simulate({ rng: 99 }, {
        hero: { ...fighter({ id: 'hero', name: 'H', side: 'hero', hp: 60, atk: 10, def: 4, spd: 20 }), maxHp: 100, crit: 0 },
        allies: [], enemy: { ...fighter({ id: 'e', name: 'E', side: 'enemy', hp: 400, atk: 1, def: 4, spd: 1 }), level: 5, weak: [], resist: [] },
        options: [o], deadly: false, autoFlee: false, takenMult: () => 1,
      }, { tryUse: () => true }).log.join('\n');
    };
    expect(fight(['mech:drain'])).toMatch(/drink/);
    expect(fight([])).not.toMatch(/drink/);
  });

  it('false tales lead nowhere; exaggerated ones still lead somewhere', () => {
    const s = life('swordsman');
    follow(s, 'the_golden_king');
    expect(lore(s).done).toContain('the_golden_king');
    expect(lore(s).knowledge.length).toBe(0);
    follow(s, 'the_saint_of_the_road');
    expect(lore(s).knowledge).toContain('river_saint_forms');
    expect(dungeonAvailable(s, find('dungeon', 'greywood_warren')!)).toBe(true);
  });

  it('tales are heard in towns, only once each', () => {
    const s = life(); s.location = 'saltmere';
    const before = all('folktale').filter(t => t.region === 'tidelands').length;
    for (let i = 0; i < 12; i++) { s.pending = undefined; doAction(s, 'hear_folktales'); }
    expect(new Set(lore(s).heard).size).toBe(lore(s).heard.length);
    expect(lore(s).heard.length).toBeLessThanOrEqual(before);
  });
});

describe('hidden dungeons and dungeon models', () => {
  it('hidden dungeons are off the map and rare to find unaided; some need the right season', () => {
    const s = life();
    for (const d of all('dungeon').filter(x => x.discovery === 'hidden')) {
      expect(dungeonAvailable(s, d)).toBe(false);
      s.location = d.location;
      expect(hiddenChance(s, d.id)).toBeLessThan(0.05);
    }
    s.location = 'wolfpine';
    const winter = find('dungeon', 'wyrmbone_vault')!.hidden!.needs;
    expect(winter).toBeDefined();
  });

  it('inside a dungeon, travel, town and academy actions are refused, even by direct call', () => {
    const s = life(); s.gold = 500;
    applyEffects(s, [{ op: 'enterDungeon', dungeon: 'greywood_hollow' }]);
    expect(delveOf(s)).toBeDefined();
    for (const id of ['travel', 'hear_folktales', 'academy_lecture', 'explore', 'rest'])
      expect(doAction(s, id, id === 'travel' ? { to: 'millbrook' } : undefined).ok).toBe(false);
  });

  it('reloading inside a dungeon cannot change loot, and a cleared chest in a once-only dungeon stays empty', () => {
    const s = life(); s.gold = 500;
    s.flags['dungeon:drowned_lyceum'] = true;
    applyEffects(s, [{ op: 'enterDungeon', dungeon: 'drowned_lyceum' }]);
    const save = serialize(s);
    const a = deserialize(save); applyEffects(a, [{ op: 'loot', table: '$dungeon', rolls: 2 }]);
    const b = deserialize(save); for (let i = 0; i < 7; i++) rint(b, 1, 100); applyEffects(b, [{ op: 'loot', table: '$dungeon', rolls: 2 }]);
    expect(delveOf(b)!.carried).toEqual(delveOf(a)!.carried);
    expect(delveOf(b)!.carriedGold).toBe(delveOf(a)!.carriedGold);
    // leave and come back: in a once-only dungeon the same chest is already emptied
    expect(delveOf(a)!.carried.length + delveOf(a)!.carriedGold).toBeGreaterThan(0);
    (a.sys.dungeons as { delve?: unknown }).delve = undefined; delete a.flags.in_dungeon;
    applyEffects(a, [{ op: 'enterDungeon', dungeon: 'drowned_lyceum' }]);
    const ctx = { scale: 1, notes: [] as string[] };
    applyEffects(a, [{ op: 'loot', table: '$dungeon', rolls: 2 }], ctx);
    expect(delveOf(a)!.carried.length + delveOf(a)!.carriedGold).toBe(0);
    expect(ctx.notes.join(' ')).toMatch(/emptied/);
  });

  it('a once-only dungeon cannot be re-entered after its clear; a repeatable lair changes on each return', () => {
    const s = life(); s.gold = 2000;
    const once = find('dungeon', 'drowned_lyceum')!;
    s.flags['dungeon:drowned_lyceum'] = true; s.location = once.location;
    (s.sys.dungeons as { clears: Record<string, number> }).clears = { drowned_lyceum: 1 };
    expect(doAction(s, 'dungeon_enter', { dungeon: 'drowned_lyceum' }).ok).toBe(false);
    const lair = find('dungeon', 'greywood_hollow')!;
    applyEffects(s, [{ op: 'enterDungeon', dungeon: lair.id }]);
    const first = [...delveOf(s)!.modifiers];
    doAction(s, 'dungeon_extract');
    if (delveOf(s)) (s.sys.dungeons as { delve?: unknown }).delve = undefined;
    applyEffects(s, [{ op: 'enterDungeon', dungeon: lair.id }]);
    expect(delveOf(s)!.modifiers.length).toBe(first.length + 1);
  });

  it('an active delve survives a save and resumes in dungeon mode, from a v7 save too', () => {
    const s = life(); s.gold = 500;
    applyEffects(s, [{ op: 'enterDungeon', dungeon: 'greywood_hollow' }]);
    const f = JSON.parse(serialize(s));
    f.version = 7; f.run.version = 7; delete f.run.sys.dungeons.delve.lootN; delete f.run.sys.lore; f.run.gameMode = 'world';
    const r = deserialize(JSON.stringify(f));
    expect(r.version).toBe(SAVE_VERSION);
    expect(delveOf(r)!.lootN).toEqual({});
    expect(r.gameMode).toBe('dungeon');
    expect(doAction(r, 'travel', { to: 'millbrook' }).ok).toBe(false);
  });
});
