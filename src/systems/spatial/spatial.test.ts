/** The spatial technical prototype: movement, collision, doors, interaction, schedules, save compatibility, renderer separation. */
import { describe, it, expect } from 'vitest';
import { boot } from '../../core/boot';
import { newRun } from '../../core/run';
import { deserialize, serialize, SAVE_VERSION } from '../../core/save';
import { doAction, actionMenu, actionView } from '../../core/actions';
import { advanceMinutes, totalMinutes } from '../../core/clock';
import { choiceViews, choose, closeEvent } from '../../core/events';
import { metaFor } from '../../sim/sim';
import type { RunState } from '../../core/state';
import { ensureSpatial, spatial, reconcile, worldView, step, interact, planTap, explainTap, npcPlace, validateSpatial, mapById } from './index';
import type { Facing } from './types';
import { livePanel } from '../../ui/world/panelState';

const bootIssues = boot();
const RAW = import.meta.glob('../../core/__tests__/saves/v11_*.json', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const SRC = import.meta.glob('./*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

/** A hero standing in Millbrook at `hour` o'clock. */
function hero(hour = 12, seed = 7): RunState {
  const s = newRun({ mode: 'custom', seed, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all'));
  s.location = 'millbrook';
  advanceMinutes(s, hour * 60);
  ensureSpatial(s);
  return s;
}
const at = (s: RunState, x: number, y: number, facing: Facing = 's', map = 'millbrook') => { const st = spatial(s)!; st.map = map; st.x = x; st.y = y; st.facing = facing; };
const pos = (s: RunState) => { const st = spatial(s)!; return { map: st.map, x: st.x, y: st.y, facing: st.facing }; };

describe('content', () => {
  it('the shipped spatial content has no validation problems', () => {
    expect(bootIssues).toEqual([]);
    expect(validateSpatial()).toEqual([]);
  });
});

describe('placement and movement', () => {
  it('a hero in Millbrook starts at the entry spawn', () => {
    const s = hero();
    expect(pos(s)).toEqual({ map: 'millbrook', x: 20, y: 22, facing: 's' });
    const v = worldView(s)!;
    expect(v.map.id).toBe('millbrook'); expect(v.placeName).toBe('Millbrook'); expect(v.player.x).toBe(20);
  });
  it('walks on open ground and faces the way it moves', () => {
    const s = hero();
    expect(step(s, 'e').kind).toBe('moved'); expect(pos(s)).toMatchObject({ x: 21, y: 22, facing: 'e' });
    expect(step(s, 'w').kind).toBe('moved'); expect(pos(s)).toMatchObject({ x: 20, y: 22, facing: 'w' });
  });
  it('is blocked by terrain and still turns to face it', () => {
    const s = hero(); at(s, 2, 7, 'n');
    expect(step(s, 'w')).toEqual({ kind: 'blocked', by: 'wall' });       // the tree at (1,7)
    expect(pos(s)).toMatchObject({ x: 2, y: 7, facing: 'w' });
    at(s, 3, 9, 'n');
    expect(step(s, 'e')).toEqual({ kind: 'blocked', by: 'wall' });       // the inn wall at (4,9)
  });
  it('is blocked by objects (the market stall) and signs', () => {
    const s = hero(); at(s, 3, 16, 'n');
    expect(step(s, 'n')).toEqual({ kind: 'blocked', by: 'object' });     // stall at (3,15)
  });
  it('is blocked by an NPC standing on a tile', () => {
    const s = hero(12); expect(npcPlace(s, 'hl_miller_odo')).toMatchObject({ map: 'millbrook', x: 5, y: 17 });
    at(s, 5, 18, 's');
    expect(step(s, 'n')).toEqual({ kind: 'blocked', by: 'npc' });
    expect(pos(s)).toMatchObject({ x: 5, y: 18 });
  });
  it('walking costs no game time and consumes no random numbers', () => {
    const s = hero(); const t0 = totalMinutes(s); const r0 = s.rng;
    for (let i = 0; i < 30; i++) { step(s, (['e', 'e', 'n', 's', 'w', 'w'] as Facing[])[i % 6]); worldView(s); interact(s); }
    expect(totalMinutes(s)).toBe(t0); expect(s.rng).toBe(r0);
  });
});

describe('doors and gates', () => {
  it('a door warps inside and the exit warps back, both arriving on the right tile', () => {
    const s = hero(); at(s, 7, 11, 'n');
    const r = step(s, 'n');                                               // onto the inn door (7,10)
    expect(r).toEqual({ kind: 'warped', map: 'millbrook_inn' });
    expect(pos(s)).toEqual({ map: 'millbrook_inn', x: 6, y: 6, facing: 'n' });
    const back = step(s, 's');                                            // onto the exit door (6,7)
    expect(back).toEqual({ kind: 'warped', map: 'millbrook' });
    expect(pos(s)).toEqual({ map: 'millbrook', x: 7, y: 11, facing: 's' });
    expect(s.location).toBe('millbrook');                                 // interiors are the same place: no travel, no time
  });
  it('a route gate offers the existing travel action, and does not travel by itself', () => {
    const s = hero(); at(s, 38, 9, 'e', 'millbrook_road');
    const r = step(s, 'e');
    expect(r).toEqual({ kind: 'gate', to: 'aldermere' });
    expect(s.location).toBe('millbrook');
    const i = interact(s);
    expect(i.kind).toBe('gate'); if (i.kind === 'gate') expect(i.view.id).toBe('travel');
  });
  it('travelling through the engine hands the hero to the destination, and back again to the gate they left by', () => {
    const s = hero(); at(s, 39, 9, 'e', 'millbrook_road');
    expect(doAction(s, 'travel', { to: 'aldermere' }).ok).toBe(true);
    expect(s.location).toBe('aldermere');
    expect(worldView(s)).toBeNull();                                      // Aldermere has no map yet: the menu is the fallback
    expect(doAction(s, 'travel', { to: 'millbrook' }).ok).toBe(true);
    expect(pos(s)).toEqual({ map: 'millbrook_road', x: 38, y: 9, facing: 'w' }); // the far end of the east road
    expect(worldView(s)!.map.id).toBe('millbrook_road');
  });
});

describe('interaction calls the existing engine', () => {
  it('the inn bed offers sleep (replacing the 22.5-day rest), and sleeping takes hours', () => {
    const s = hero(20); at(s, 7, 11, 'n'); step(s, 'n');                   // into the inn, in the evening
    at(s, 10, 2, 'n', 'millbrook_inn');
    const i = interact(s);
    expect(i.kind).toBe('facility'); if (i.kind !== 'facility') return;
    expect(i.facility.id).toBe('inn');
    expect(i.entries.map(e => e.id)).toEqual(['sleep']);
    s.res.health.cur = 1;
    const t0 = totalMinutes(s);
    expect(doAction(s, 'sleep', { tier: 'room' }).ok).toBe(true);
    expect(s.res.health.cur).toBeGreaterThan(1);
    expect(totalMinutes(s) - t0).toBe(10 * 60);                           // 20:00 -> 06:00, never 22.5 days
  });
  it('the market stall offers the existing merchant actions, with their option pickers', () => {
    const s = hero(12); at(s, 2, 15, 'e');
    const i = interact(s);
    expect(i.kind).toBe('facility'); if (i.kind !== 'facility') return;
    expect(i.facility.id).toBe('market');
    const ids = i.entries.map(e => e.id);
    expect(ids).toContain('merchant_buy');
    const buy = i.entries.find(e => e.id === 'merchant_buy')!;
    expect((buy.options ?? []).length).toBeGreaterThan(0);
  });
  it('a facility only narrows the menu: every entry it shows is one the engine already offers', () => {
    const s = hero(12); at(s, 2, 15, 'e');
    const i = interact(s); if (i.kind !== 'facility') throw new Error('no facility');
    const menu = new Set(actionMenu(s).map(e => e.id));
    for (const e of i.entries) expect(menu.has(e.id)).toBe(true);
  });
  it('the notice board is only words to a child, and work as well to somebody grown', () => {
    const s = hero(); at(s, 13, 14, 'n');
    const i = interact(s); if (i.kind !== 'facility') throw new Error(i.kind);
    expect(i.facility.note).toMatch(/MILLBROOK/); expect(i.entries.map(e => e.id)).toContain('contract_board');
    s.hero.ageSeasons = 10 * 4;
    const c = interact(s); expect(c.kind).toBe('sign'); if (c.kind === 'sign') expect(c.text).toMatch(/MILLBROOK/);
  });
  it('talking starts an event through the existing event engine, and repeating it yields nothing new', () => {
    const s = hero(12); at(s, 5, 18, 'n');
    const i = interact(s); expect(i.kind).toBe('talk'); if (i.kind === 'talk') expect(i.npc.id).toBe('hl_miller_odo');
    const rel0 = s.relations['hl_miller_odo']?.value ?? 0;
    expect(doAction(s, 'spatial_talk', { npc: 'hl_miller_odo' }).ok).toBe(true);
    expect(s.pending?.id).toBe('sp_talk_miller_odo'); expect(s.pending?.npc).toBe('hl_miller_odo');
    const v = choiceViews(s); choose(s, v[0].index); closeEvent(s);
    expect(s.relations['hl_miller_odo'].value).toBe(rel0 + 1);
    const again = doAction(s, 'spatial_talk', { npc: 'hl_miller_odo' });
    expect(again.ok).toBe(true); expect(s.pending).toBeUndefined();     // on cooldown: nothing new, nothing gained
    expect(s.relations['hl_miller_odo'].value).toBe(rel0 + 1);
  });
  it('the wait action moves the clock deliberately, and exists only once a spatial view does', () => {
    const fresh = newRun({ mode: 'custom', seed: 3, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all'));
    expect(actionView(fresh, 'spatial_wait').why).toBe('hidden');
    const s = hero(12); const t0 = totalMinutes(s);
    expect(doAction(s, 'spatial_wait', { hours: 1 }).ok).toBe(true); expect(totalMinutes(s) - t0).toBe(60);
    expect(doAction(s, 'spatial_wait', { until: 18 }).ok).toBe(true);
    expect(worldView(s)!.hour).toBeCloseTo(18, 1);
  });
  it('the menu never shows the spatial actions to a player or bot who has no view', () => {
    const fresh = newRun({ mode: 'custom', seed: 3, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all'));
    expect(actionMenu(fresh).map(e => e.id).filter(id => id.startsWith('spatial_'))).toEqual([]);
  });
});

describe('NPC schedules are a pure function of the clock', () => {
  it('follow a daily routine: market by day, the inn in the evening, indoors at night', () => {
    const day = hero(12), eve = hero(19), night = hero(2);
    expect(npcPlace(day, 'hl_miller_odo')).toMatchObject({ map: 'millbrook', x: 5, y: 17 });
    expect(npcPlace(eve, 'hl_miller_odo')).toMatchObject({ map: 'millbrook_inn' });
    expect(npcPlace(night, 'hl_miller_odo')).toBeNull();
    expect(npcPlace(day, 'hl_herbalist_wren')).toMatchObject({ map: 'millbrook', x: 20, y: 38 });
    expect(npcPlace(eve, 'hl_herbalist_wren')).toBeNull();
  });
  it('are identical on every call, across save and load, and independent of the run seed', () => {
    const a = hero(12, 1), b = hero(12, 999);
    const names = ['hl_miller_odo', 'hl_reeve_hollis', 'hl_herbalist_wren', 'hl_tamer_bramble'];
    const snap = (s: RunState) => names.map(n => npcPlace(s, n));
    expect(snap(a)).toEqual(snap(a)); expect(snap(a)).toEqual(snap(b));
    expect(snap(deserialize(serialize(a)))).toEqual(snap(a));
  });
  it('a view lists exactly the NPCs on the map the hero is in', () => {
    const s = hero(19); at(s, 7, 11, 'n'); step(s, 'n');
    const v = worldView(s)!; expect(v.map.id).toBe('millbrook_inn');
    expect(v.npcs.map(n => n.id).sort()).toEqual(['hl_miller_odo', 'hl_reeve_hollis', 'hl_tamer_bramble']);   // 19:00: three regulars at the inn
    expect(worldView(hero(19))!.npcs).toEqual([]);                                                              // and nobody in the street
    expect(worldView(hero(12))!.npcs.map(n => n.id).sort()).toEqual(['hl_herbalist_wren', 'hl_miller_odo', 'hl_reeve_hollis', 'hl_tamer_bramble']);
  });
});

describe('tap-to-move planning', () => {
  const walk = (s: RunState, p: { path: Facing[] }) => { for (const d of p.path) expect(step(s, d).kind).toBe('moved'); };
  it('plans a path to open ground that really leads there', () => {
    const s = hero(); const p = planTap(s, 20, 25)!; expect(p).not.toBeNull();
    walk(s, p); expect(pos(s)).toMatchObject({ x: 20, y: 25 });
  });
  it('plans to the tile beside an NPC or object and turns to face it', () => {
    const s = hero(12); const p = planTap(s, 3, 15)!;                    // the market stall
    expect(p.then).toBeTruthy(); walk(s, p); step(s, p.then!);
    const i = interact(s); expect(i.kind).toBe('facility');
    const s2 = hero(12); const q = planTap(s2, 5, 17)!;                  // Odo
    walk(s2, q); step(s2, q.then!); expect(interact(s2).kind).toBe('talk');
  });
  it('explainTap says why a tap cannot be planned, and agrees with planTap everywhere (same plan when there is one, none when there is a reason)', () => {
    const s = hero(); const roof = explainTap(s, 5, 6); expect(roof).toEqual({ fail: 'inert' });          // a roof: a solid tile that is not a person or a thing
    expect(explainTap(s, -1, 4)).toEqual({ fail: 'invalid' }); expect(explainTap(s, 999, 4)).toEqual({ fail: 'invalid' });
    const ok = explainTap(s, 20, 25); expect('plan' in ok && ok.plan.path.length > 0).toBe(true);
    const m = mapById('millbrook')!; let checked = 0;
    for (let y = 0; y < m.height; y++) for (let x = 0; x < m.width; x++) { const e = explainTap(s, x, y), p = planTap(s, x, y); expect('plan' in e ? e.plan : null, `${x},${y}`).toEqual(p); checked++; }
    expect(checked).toBe(m.width * m.height);
  });
  it('refuses walls, and reaches a door without crossing others on the way', () => {
    const s = hero(); expect(planTap(s, 5, 6)).toBeNull();               // a roof
    const p = planTap(s, 7, 10)!;                                         // the inn door
    expect(p).not.toBeNull(); for (let i = 0; i < p.path.length - 1; i++) expect(step(s, p.path[i]).kind).toBe('moved');
    expect(step(s, p.path[p.path.length - 1]).kind).toBe('warped');
  });
});

describe('save and load', () => {
  it('restores the spatial position exactly, with no save version bump', () => {
    expect(SAVE_VERSION).toBe(13);
    const s = hero(); at(s, 7, 11, 'n'); step(s, 'n'); step(s, 'e');
    const before = pos(s);
    const t = deserialize(serialize(s));
    expect(spatial(t)).toEqual(spatial(s)); expect(pos(t)).toEqual(before);
    expect(worldView(t)!.map.id).toBe('millbrook_inn');
  });
  it('an older save with no spatial state loads, initialises deterministically, saves and reloads', () => {
    const f = Object.keys(RAW).find(k => k.includes('guild_adult_swordsman'))!;
    const s = deserialize(RAW[f]);
    expect(s.sys.spatial).toBeUndefined();                               // nothing was added to an old save
    s.location = 'millbrook';
    const st = ensureSpatial(s);
    expect(st).toEqual({ v: 1, map: 'millbrook', x: 20, y: 22, facing: 's', loc: 'millbrook' });
    const again = deserialize(serialize(s));
    expect(spatial(again)).toEqual(st);
    // and a place that has no map yet is fine: no view, no crash, state stays consistent
    const other = deserialize(RAW[f]); other.location = 'aldermere';
    expect(worldView(other)).toBeNull();
    expect(spatial(other)!.loc).toBe('aldermere');
  });
  it('every captured v11 save still loads and plays on, and gets the same state however it is initialised', () => {
    for (const [name, raw] of Object.entries(RAW)) {
      const s = deserialize(raw);
      const before = serialize(s, 0);
      expect(serialize(deserialize(before), 0), name).toBe(before);       // loading and re-saving an old save changes nothing
      if (s.status === 'active') { s.location = 'millbrook'; ensureSpatial(s); expect(worldView(s), name).not.toBeNull(); }
    }
  });
});

describe('the map position never disagrees with the location', () => {
  it('holds under a mixed sequence of steps, travel, waiting and talking', () => {
    const s = hero(12); let seed = 12345;
    const rnd = (n: number) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
    const dirs: Facing[] = ['n', 's', 'e', 'w'];
    for (let i = 0; i < 400 && s.status === 'active'; i++) {
      const k = rnd(10);
      if (s.pending) { if (s.pending.result) closeEvent(s); else choose(s, choiceViews(s).find(c => c.enabled)!.index); }
      else if (k < 6) step(s, dirs[rnd(4)]);
      else if (k === 6) interact(s);
      else if (k === 7) doAction(s, 'spatial_wait', { hours: 1 });
      else if (k === 8) doAction(s, 'spatial_talk', { npc: ['hl_miller_odo', 'hl_reeve_hollis'][rnd(2)] });
      else { const to = s.location === 'millbrook' ? 'aldermere' : 'millbrook'; doAction(s, 'travel', { to }); }
      const v = worldView(s);
      if (v) expect(v.map.location).toBe(s.location);
      const st = spatial(s)!;
      expect(st.loc).toBe(s.location);
      const m = mapById(st.map);
      if (m && m.location === s.location) expect(m.solid[st.y * m.width + st.x]).toBe(0);
    }
  });
});

describe('renderer separation', () => {
  it('the spatial system knows nothing about the DOM, canvas, React or the UI', () => {
    for (const [file, src] of Object.entries(SRC)) {
      if (file.includes('.test.')) continue;
      const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
      for (const bad of ['document.', 'window.', 'canvas', 'Canvas', "from 'react'", "'../../ui", 'requestAnimationFrame', 'localStorage']) expect(code.includes(bad), `${file} mentions ${bad}`).toBe(false);
    }
  });
});

describe('damaged or stale spatial blocks are repaired, never trusted (audit)', () => {
  const walkable = (s: RunState) => { const st = spatial(s)!; const m = mapById(st.map)!; return st.x >= 0 && st.y >= 0 && st.x < m.width && st.y < m.height && m.solid[st.y * m.width + st.x] === 0; };
  it('a position off the map or inside a wall is moved to a walkable tile, and the hero can move again', () => {
    for (const [x, y] of [[99, 99], [-3, 4], [5, 6], [1, 7]]) {      // off the map, off the map, a roof, a tree
      const s = hero(); at(s, x, y);
      reconcile(s);
      expect(walkable(s), `${x},${y}`).toBe(true);
      expect(['moved', 'blocked', 'warped', 'gate']).toContain(step(s, 'e').kind);
    }
  });
  it('a damaged block (bad facing, missing fields, wrong types, a map that no longer exists) is rebuilt and the view does not throw', () => {
    const bad: unknown[] = [
      { v: 1, map: 'millbrook', x: 15, y: 10, facing: 'x', loc: 'millbrook' }, { v: 1, map: 'millbrook', loc: 'millbrook' },
      { v: 1, map: 'millbrook', x: '15', y: 10, facing: 's', loc: 'millbrook' }, { v: 1, map: 'gone', x: 1, y: 1, facing: 's', loc: 'millbrook' }, 5, null,
    ];
    for (const b of bad) {
      const s = hero(); s.sys.spatial = b as never;
      const t = deserialize(serialize(s));
      expect(() => { worldView(t); interact(t); step(t, 'e'); planTap(t, 20, 12); }, JSON.stringify(b)).not.toThrow();
      const v = worldView(t)!; expect(v.map.id).toBe('millbrook'); expect(['n', 's', 'e', 'w']).toContain(v.player.facing);
    }
  });
  it('the wait action is not offered in a place with no map, even when a spatial block exists, and its length is bounded', () => {
    const s = hero(); doAction(s, 'travel', { to: 'aldermere' });
    expect(spatial(s)).toBeTruthy(); expect(s.location).toBe('aldermere');
    expect(actionMenu(s).map(e => e.id)).not.toContain('spatial_wait');
    const m = hero(12); expect(actionView(m, 'spatial_wait', { hours: 1e6 }).ok).toBe(false); expect(actionView(m, 'spatial_wait', { hours: 0 }).ok).toBe(false);
    expect(actionView(m, 'spatial_wait', { until: 30 }).ok).toBe(false); expect(actionView(m, 'spatial_wait', { hours: 24 }).ok).toBe(true);
  });
});

describe('regression: iPhone report - two NPC conversations, then darkness and no input', () => {
  const talkOnce = (s: RunState, npc: string) => {
    expect(doAction(s, 'spatial_talk', { npc }).ok).toBe(true);
    let n = 0; while (s.pending && n++ < 8) { const v = choiceViews(s); if (v.length) choose(s, v[0].index); closeEvent(s); }
    expect(s.pending).toBeUndefined();
  };
  it('a conversation costs no game time, however many in a row', () => {
    const s = hero(10); const t0 = totalMinutes(s);
    for (const npc of ['hl_miller_odo', 'hl_reeve_hollis', 'hl_miller_odo', 'hl_herbalist_wren', 'hl_tamer_bramble']) { at(s, 5, 18); s.npcs[npc].location = 'millbrook'; talkOnce(s, npc); }
    expect(totalMinutes(s)).toBe(t0);
    expect(worldView(s)!.locked).toBe(false);
    expect(step(s, 'e').kind).toBe('moved');
  });
  it('the talk panel never offers a long engagement inline (a season of visiting is one stray tap)', () => {
    const s = hero(12); at(s, 5, 18, 'n');
    const i = interact(s); expect(i.kind).toBe('talk');
    if (i.kind !== 'talk') return;
    const ids = i.entries.map(e => e.id);
    expect(ids).not.toContain('social_visit'); expect(ids).not.toContain('appr_take');
    for (const e of i.entries) for (const o of e.options ?? []) expect(actionView(s, e.id, o.params).minutes).toBeLessThanOrEqual(15);
    // and doing what it does offer leaves the clock where a short errand puts it
    const t0 = totalMinutes(s); const first = i.entries[0]; if (first?.options?.[0]) doAction(s, first.id, first.options[0].params);
    expect(totalMinutes(s) - t0).toBeLessThanOrEqual(15);
  });
  it('the day turns to night with nobody about: the view stays usable, the hero can still walk, wait and reach doors', () => {
    const s = hero(10); at(s, 5, 18, 'n');
    expect(interact(s).kind).toBe('talk');
    doAction(s, 'spatial_wait', { until: 23 });
    const v = worldView(s)!;
    expect(v.hour).toBeCloseTo(23, 1); expect(v.npcs.length).toBe(0); expect(v.locked).toBe(false);
    expect(interact(s).kind).not.toBe('talk');
    expect(step(s, 'e').kind).toBe('moved'); expect(step(s, 'w').kind).toBe('moved');
    expect(doAction(s, 'spatial_wait', { until: 6 }).ok).toBe(true);
    expect(worldView(s)!.locked).toBe(false);
    doAction(s, 'spatial_wait', { until: 10 });
    expect(worldView(s)!.npcs.length).toBeGreaterThan(0);                // the village is back by morning
  });
  it('a whole planning block (day/night flips by 12 hours) never strands input or the hero', () => {
    const s = hero(10);
    doAction(s, 'social_visit', { npc: 'hl_miller_odo' });
    for (let n = 0; n < 8 && s.pending; n++) { const v = choiceViews(s); if (v.length) choose(s, v[0].index); closeEvent(s); }
    const v = worldView(s)!; expect(v.locked).toBe(false);
    expect(step(s, 'e').kind === 'moved' || step(s, 'w').kind === 'moved' || step(s, 's').kind === 'moved').toBe(true);
  });
  it('the lock-up itself: an interact panel whose NPC has gone does not block input, a live one does', () => {
    const s = hero(10); at(s, 5, 18, 'n');
    expect(livePanel({ kind: 'interact' }, s)).toEqual({ kind: 'interact' });
    doAction(s, 'spatial_wait', { until: 23 });                            // the NPC walks indoors; the panel's subject is gone
    expect(livePanel({ kind: 'interact' }, s)).toBeNull();
    expect(livePanel({ kind: 'gate', to: 'x' }, s)).toEqual({ kind: 'gate', to: 'x' });   // other panels are unaffected
  });
  it('sleeping at the inn bed lands on a usable morning', () => {
    const s = hero(21); at(s, 10, 2, 'n', 'millbrook_inn');
    expect(doAction(s, 'sleep', { tier: 'room' }).ok).toBe(true);
    const v = worldView(s)!; expect(v.locked).toBe(false);
    expect(['moved', 'blocked']).toContain(step(s, 's').kind);
  });
});
