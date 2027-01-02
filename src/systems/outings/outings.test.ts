import { beforeAll, describe, expect, it } from 'vitest';
import { actionMenu, doAction } from '../../core/actions';
import { WILD } from '../../data/outings/wild.table';
import { all, allItems, applyEffects, canSellItem } from '../../core';
import { boot } from '../../core/boot';
import { current } from './after';
import { REG } from '../../core/registry';
import { ageYears } from '../../core';
import { calendar, advanceMinutes, HOUR } from '../../core/clock';
import { choiceViews, choose, closeEvent } from '../../core/events';
import { newRun } from '../../core/run';
import { deserialize, serialize } from '../../core/save';
import type { RunState } from '../../core/state';
import { metaFor } from '../../sim/sim';
import { newOpeningRun } from '../awakening/opening';
import { awakeningState } from '../awakening';
import { sceneFor } from '../morning';
import { ENDINGS, STORIES } from './stories';
import { CHAPTERS, FINDS, npcOf, WORK, WORK_PAY } from './grown';
import { DIRS, ensureSpatial, interact, mapById, npcsOnMap, planTap, spatial, step, type Facing } from '../spatial';
import { opportunities } from './index';
import { holds } from './regard';
import { sleepFacilityAhead } from '../spatial/sleep';
import { modded } from '../../core';
import { canTake, WHEEL_KEEPSAKE } from './wheel';
import { TOWN_JOBS, townJob } from './town';
import { potionQty } from '../alchemy/state';
import { classmate } from './den';
import { asks, ODO, WREN, BRAMBLE, HOLLIS, ROUND_PAY, KEPT_SILVER, lookScene } from './rules';
import { read } from './state';
import { apply } from './rules';
import { FIELD_SEASON_CAP, PRACTICE } from './practice';
import { tracks } from '../../core/progress';
import { newCtx } from '../../core/effects';

beforeAll(() => { expect(boot()).toEqual([]); });
type S = RunState;
const finish = (s: S) => { while (s.pending) { if (s.pending.result) closeEvent(s); else choose(s, choiceViews(s).find(c => c.enabled)!.index); } };
const pick = (s: S, text: string) => { const c = choiceViews(s).find(v => v.text.startsWith(text)); expect(c, `${text} in ${s.pending?.id}: ${choiceViews(s).map(v => v.text)}`).toBeTruthy(); choose(s, c!.index); closeEvent(s); };
const until = (s: S, hour: number) => advanceMinutes(s, ((hour - calendar(s).hour + 24) % 24 || 24) * HOUR - s.clock.minute % 60);

/** A hero of this age in Millbrook at ten in the morning, on the map. */
/** these are about what else is at a spot: the seasons’ finds are already had (wild.test.ts covers them) */
const noFinds = (s: S) => { s.sys.outings = { v: 1, wild: { got: Object.fromEntries(WILD.map(w => [w.id, 'keep'])) } } as never; return s; };
function hero(age: 10 | 16, seed = 7): S {
  const s = age === 10 ? newOpeningRun({ seed }, metaFor('all')) : newRun({ mode: 'custom', seed, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all'));
  s.location = 'millbrook'; until(s, 10); finish(s); ensureSpatial(s);
  return s;
}
/** walk (never teleport) to the tile beside a person or thing and face it */
function walkTo(s: S, x: number, y: number, on = 'millbrook') {
  if (spatial(s)!.map !== on) throw new Error(`not on ${on}: ${spatial(s)!.map}`);
  const p = planTap(s, x, y); expect(p, `a way to ${x},${y}`).not.toBeNull();
  p!.path.forEach((d, i) => expect(i === p!.path.length - 1 ? ['moved', 'warped'] : ['moved']).toContain(step(s, d).kind));
  if (p!.then) step(s, p!.then);
}
function goTo(s: S, npc: string) { const n = npcsOnMap(s, 'millbrook').find(v => v.id === npc)!; expect(n, `${npc} is out`).toBeTruthy(); walkTo(s, n.x, n.y); }
function ask(s: S, npc: string, what: string) { goTo(s, npc); const r = doAction(s, 'outing_ask', { npc, what }); expect(r.ok, `${npc} ${what}: ${r.msg}`).toBe(true); }
function look(s: S, spot: string) {
  const k = mapById('millbrook')!.byId.get(spot)!; walkTo(s, k.x, k.y);
  const i = interact(s);
  if (i.kind === 'look') expect(doAction(s, 'spatial_look', { spot }).ok).toBe(true);
  return i.kind;
}
const rel = (s: S, id: string) => s.relations[id]?.value ?? 0;
/** the job asks, without the person's own story, a word from the town or the grown-up mystery (all tested below) */
const jobs = (s: S, npc: string) => asks(s, npc).filter(a => a.id !== 'otter' && !a.id.startsWith('story_') && !a.id.startsWith('regard_') && a.id !== 'wheel' && a.id !== 'town');
/** move to the next season, still in Millbrook at ten in the morning */
function nextSeason(s: S) { const turn = s.clock.turn; while (s.clock.turn === turn) advanceMinutes(s, 24 * HOUR); finish(s); until(s, 10); finish(s); }

describe.each([10, 16] as const)('at age %i', age => {
  it('Odo’s rounds: carry, report, be paid once a season, to a different person next time', () => {
    const s = hero(age); const gold = s.gold, odo = rel(s, ODO);
    ask(s, ODO, 'round'); pick(s, 'Take');
    expect(jobs(s, ODO)).toEqual([]);
    ask(s, WREN, 'round_give'); pick(s, 'Hand it over');
    ask(s, ODO, 'round_report'); pick(s, 'Take the coins');
    expect(s.gold - gold).toBe(age === 10 ? ROUND_PAY.child : ROUND_PAY.grown); expect(rel(s, ODO)).toBeGreaterThan(odo);
    expect(jobs(s, ODO)).toEqual([]); expect(opportunities(s).find(o => o.id === 'round')!.state).toBe('waiting');
    nextSeason(s);
    ask(s, ODO, 'round'); expect(s.pending!.id).toBe('ou_round_hollis');
  });
  it('a parcel in hand never expires', () => {
    const s = hero(age); ask(s, ODO, 'round'); pick(s, 'Take');
    for (let i = 0; i < 5; i++) nextSeason(s);
    ask(s, WREN, 'round_give'); pick(s, 'Hand it over'); expect(read(s).round.given).toBe(true);
  });
  it('Wren’s basket: each season a different herb, found where it grows', () => {
    const s = hero(age);
    for (const [spot, name] of [['sage_clearing', 'sage'], ['yarrow_meadow', 'yarrow'], ['willow_bank', 'willow']] as const) {
      expect(look(s, spot)).toBe('sign');   // nothing to do there until asked
      ask(s, WREN, 'basket'); expect(s.pending!.id).toBe(`ou_basket_${name}`); pick(s, 'Take the knife');
      expect(look(s, spot)).toBe('look'); pick(s, s.pending!.id === 'ou_pick_sage' ? 'Cut' : s.pending!.id === 'ou_pick_yarrow' ? 'Cut' : 'Peel');
      until(s, 10); finish(s);
      ask(s, WREN, 'basket_give'); pick(s, 'Give her');
      expect(jobs(s, WREN)).toEqual([]);
      nextSeason(s);
    }
    expect(read(s).basket.n).toBe(3);
  });
  it('the lost kid: found by following her, or straight away by looking; how she comes home is remembered', () => {
    for (const how of ['Sit down', 'Coax'] as const) {
      const s = hero(age);
      expect(look(s, 'hollow_log')).toBe('sign');
      ask(s, BRAMBLE, 'wander'); pick(s, 'Say you will look');
      expect(look(s, 'tracks_green')).toBe('look'); pick(s, 'Follow');
      expect(look(s, 'tracks_bank')).toBe('look'); pick(s, 'Follow');
      expect(look(s, 'hollow_log')).toBe('look'); pick(s, how);
      until(s, 10); finish(s);
      const before = rel(s, BRAMBLE);
      ask(s, BRAMBLE, 'wander_report'); expect(s.pending!.id).toBe(how === 'Coax' ? 'ou_wander_coaxed' : 'ou_wander_waited'); pick(s, how === 'Coax' ? 'Promise' : 'Sit with');
      expect(rel(s, BRAMBLE)).toBeGreaterThan(before);
      expect(opportunities(s).find(o => o.id === 'wanderer')!.state).toBe('done');
      expect(look(s, 'hollow_log')).toBe(how === 'Coax' ? 'look' : 'sign');
    }
  });
  it('the millers’ stones: four lines in any order, then the wall gives up its box, once', () => {
    const s = noFinds(hero(age));
    expect(look(s, 'mill_wall')).toBe('sign');
    for (const spot of ['carved_tree', 'stone_west', 'stone_north', 'stone_east']) { expect(look(s, spot), spot).toBe('look'); pick(s, 'Remember'); expect(look(s, spot)).toBe('sign'); }
    expect(look(s, 'mill_wall')).toBe('look'); expect(s.pending!.id).toBe(age === 10 ? 'ou_box_child' : 'ou_box_grown');
    expect(choiceViews(s).some(c => c.text.startsWith('Keep'))).toBe(age === 16);
    const odo = rel(s, ODO); pick(s, age === 10 ? 'Fetch Odo' : 'Take it all to Odo');
    expect(rel(s, ODO)).toBeGreaterThan(odo); expect(read(s).box).toBe('odo');
    expect(look(s, 'mill_wall')).toBe('sign');
    ask(s, ODO, 'tally'); expect(s.pending!.id).toBe('ou_tally_odo');
  });
  it('sightings: a hint at the wrong hour, the creature at the right one, then someone to tell', () => {
    const s = noFinds(hero(age));
    for (const [spot, hour, say] of [['heron_reeds', 6, 'Watch'], ['bridge_shallows', 18, 'Count'], ['orchard_wall', 22, 'Sit where']] as const) {
      expect(look(s, spot)).toBe('look'); expect(s.pending!.id).toMatch(/^ou_hint_/); pick(s, 'Remember');
      expect(look(s, spot)).toBe('sign');
      until(s, hour); finish(s);
      expect(look(s, spot)).toBe('look'); pick(s, say);
      until(s, 10); finish(s);
    }
    ask(s, BRAMBLE, 'sightings'); pick(s, 'Stay'); expect(read(s).told).toBe(true);
  });
});

it('keeping the silver pays and costs the friendship: no one is told', () => {
  const s = hero(16);
  for (const spot of ['stone_north', 'stone_east', 'stone_west', 'carved_tree']) { look(s, spot); pick(s, 'Remember'); }
  const gold = s.gold, odo = rel(s, ODO), hollis = rel(s, HOLLIS);
  look(s, 'mill_wall'); pick(s, 'Keep');
  expect([s.gold - gold, rel(s, ODO), rel(s, HOLLIS)]).toEqual([KEPT_SILVER, odo, hollis]);
});

describe('audit: rewards arrive, and nobody leaving can lock a job', () => {
  it('Wren pays a grown hero in real herbs and a real draught', () => {
    const s = hero(16); ask(s, WREN, 'basket'); pick(s, 'Take the knife'); look(s, 'sage_clearing'); pick(s, 'Cut');
    until(s, 10); finish(s); ask(s, WREN, 'basket_give'); pick(s, 'Give her');
    const a = s.sys.alchemy as { ingredients: Record<string, number>; potions: Record<string, number> };
    expect([a.ingredients.silverleaf >= 1, a.potions.healing_draught >= 1]).toEqual([true, true]);
  });
  it('a parcel for someone who has died goes back to Odo and on to the next person', () => {
    const s = hero(16); ask(s, ODO, 'round'); pick(s, 'Take'); s.npcs[WREN].alive = false;
    expect(opportunities(s).find(o => o.id === 'round')?.hint ?? 'none').not.toContain('Wren');
    ask(s, ODO, 'round'); expect(s.pending!.id).toBe('ou_round_hollis'); pick(s, 'Take');
    ask(s, HOLLIS, 'round_give'); pick(s, 'Hand it over'); ask(s, ODO, 'round_report'); pick(s, 'Take the coins');
    expect(read(s).round.n).toBe(1);
  });
  it('unknown names in a damaged block do not stick', () => {
    const s = hero(16); s.sys.outings = { round: { n: 0, to: 'nobody' }, basket: { n: 0, want: 'moss' } } as never;
    expect(asks(s, ODO).map(a => a.id)).toContain('round'); expect(asks(s, WREN).map(a => a.id)).toContain('basket');
  });
  it('kept silver can be owned up to, once', () => {
    const s = hero(16);
    for (const spot of ['stone_north', 'stone_east', 'stone_west', 'carved_tree']) { look(s, spot); pick(s, 'Remember'); }
    look(s, 'mill_wall'); pick(s, 'Keep'); const gold = s.gold, odo = rel(s, ODO);
    s.gold = KEPT_SILVER - 1; ask(s, ODO, 'silver'); expect(choiceViews(s).map(c => c.text)).not.toContain('Give him the silver'); pick(s, 'Say you have not');
    s.gold = gold; ask(s, ODO, 'silver'); pick(s, 'Give him');
    expect(gold - s.gold).toBe(KEPT_SILVER); expect(rel(s, ODO)).toBeGreaterThan(odo); expect(asks(s, ODO).some(a => a.id === 'silver')).toBe(false);
  });
});

describe('outing scenes never move the random stream', () => {
  it('turning a job down, taking it, looking and reporting leave s.rng alone', () => {
    const s = hero(16); const rng = s.rng;
    ask(s, ODO, 'round'); pick(s, 'Not now'); ask(s, ODO, 'round'); pick(s, 'Take');
    ask(s, WREN, 'round_give'); pick(s, 'Hand it over'); ask(s, ODO, 'round_report'); pick(s, 'Take the coins');
    look(s, 'stone_north'); pick(s, 'Remember');
    expect(s.rng).toBe(rng);
  });
});

describe('nothing to farm, nothing to lose', () => {
  it('waiting seasons away pays nothing by itself, and a step replayed out of turn does nothing', () => {
    const s = hero(16); const gold = s.gold;
    ask(s, ODO, 'round'); pick(s, 'Take'); for (let i = 0; i < 3; i++) nextSeason(s);
    expect(s.gold).toBeLessThanOrEqual(gold);
    expect(read(s).round.n).toBe(0);
  });
  it('asking is offered only beside the person, and never to a hero with no map position', () => {
    const s = hero(16); expect(actionMenu(s).some(a => a.id === 'outing_ask')).toBe(false);
    expect(doAction(s, 'outing_ask', { npc: ODO, what: 'round' }).ok).toBe(false);
    const n = newRun({ mode: 'custom', seed: 3, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all')); n.location = 'millbrook';
    expect(doAction(n, 'outing_ask', { npc: ODO, what: 'round' }).ok).toBe(false); expect(opportunities(n)).toEqual([]); expect(n.sys.outings).toBeUndefined();
  });
  it('the list never writes, and names only what the hero has come across', () => {
    const s = hero(10); const before = serialize(s, 0); expect(opportunities(s)).toEqual([]); expect(serialize(s, 0)).toBe(before);
  });
  it('a reload in the middle of a scene gives the same result as playing on', () => {
    const s = hero(16); ask(s, WREN, 'basket'); const t = deserialize(serialize(s, 0));
    pick(s, 'Take the knife'); pick(t, 'Take the knife'); expect(serialize(t, 0)).toBe(serialize(s, 0));
  });
  it('a save keeps progress; a save without it, or with a damaged block, starts clean', () => {
    const s = hero(16); ask(s, ODO, 'round'); pick(s, 'Take');
    expect(read(deserialize(serialize(s))).round.to).toBe(WREN);
    delete s.sys.outings; expect(read(deserialize(serialize(s))).round).toEqual({ n: 0 });
    for (const bad of [5, null, 'x', { round: 3, stones: 'no', wander: { stage: 9 } }]) { s.sys.outings = bad as never; expect(() => opportunities(s)).not.toThrow(); expect(read(s).wander.stage).toBe(0); }
  });
});

describe('the new Millbrook: old saved positions never end inside a wall or shut in', () => {
  it('every tile of the old 32x22 map resolves to a walkable tile that can reach the spawn', () => {
    const s = hero(16); const m = mapById('millbrook')!;
    const spawn = m.marks.find(k => k.type === 'spawn')!;
    const seen = new Set<number>([spawn.y * m.width + spawn.x]); const q = [[spawn.x, spawn.y]];
    while (q.length) { const [x, y] = q.pop()!; for (const d of Object.values(DIRS)) { const nx = x + d.dx, ny = y + d.dy, i = ny * m.width + nx; const k = m.byPos.get(i); if (nx >= 0 && ny >= 0 && nx < m.width && ny < m.height && !m.solid[i] && !seen.has(i)) { seen.add(i); if (k?.def.type !== 'door' && k?.def.type !== 'exit') q.push([nx, ny]); } } }
    for (let y = 0; y < m.height; y++) for (let x = 0; x < m.width; x++) if (!m.solid[y * m.width + x]) expect(seen.has(y * m.width + x), `${x},${y} is cut off`).toBe(true);
    for (let y = 0; y < 22; y++) for (let x = 0; x < 32; x++) {
      Object.assign(spatial(s)!, { map: 'millbrook', x, y, facing: 's' as Facing }); const st = ensureSpatial(s);
      expect(seen.has(st.y * m.width + st.x), `old ${x},${y} -> ${st.x},${st.y}`).toBe(true);
    }
  });
});

describe.each([10, 16] as const)('the townspeople’s own stories at age %i', age => {
  const night = (s: S, hour: number) => { until(s, hour); finish(s); };
  const day = (s: S) => { until(s, 10); finish(s); };
  const unlock: Record<string, (s: S) => void> = {
    odo: s => { s.sys.outings = { v: 1, round: { n: 1 }, stones: ['north', 'east', 'west', 'beech'], box: 'odo' }; },
    wren: s => { s.sys.outings = { v: 1, basket: { n: 1 } }; },
    bramble: s => { s.sys.outings = { v: 1, wander: { stage: 3, how: 'waited' }, seen: ['heron'] }; },
    hollis: s => { s.sys.outings = { v: 1, round: { n: 1 }, basket: { n: 1 }, seen: ['fireflies'] }; },
  };
  it.each(STORIES.map(t => [t.key, t] as const))('%s: ask, go and see, tell; one keepsake, once', (key, t) => {
    const s = hero(age);
    expect(asks(s, t.npc).some(a => a.id === `story_${key}`)).toBe(false);   // not before they have reason to ask
    unlock[key](s);
    ask(s, t.npc, `story_${key}`); choose(s, 0); closeEvent(s);
    if (t.hours) { day(s); expect(look(s, t.spot)).toBe('sign'); night(s, t.hours[0]); }
    expect(look(s, t.spot)).toBe('look'); choose(s, 0); closeEvent(s);
    day(s); const before = rel(s, t.npc);
    ask(s, t.npc, `story_${key}`); choose(s, 1); closeEvent(s);
    const owned = (x: S) => JSON.stringify(x).split(`"tpl":"${t.keepsake}"`).length - 1;
    expect(owned(s)).toBe(1);
    expect(rel(s, t.npc)).toBeGreaterThan(before);
    expect(s.flags[`outing:story:${key}`]).toBe(ENDINGS[key][1]);
    expect(asks(s, t.npc).some(a => a.id === `story_${key}`)).toBe(false);
    expect(opportunities(s).find(o => o.id === `story_${key}`)!.state).toBe('done');
    // it can be worn at once, at either age
    const uid = JSON.stringify(s).match(new RegExp(`"uid":"([^"]+)","tpl":"${t.keepsake}"`))![1];
    const worn = doAction(s, 'smith_equip', { uid }); expect(worn.ok, worn.msg).toBe(true);
    // the keepsake and the ending survive a reload, and nothing offers it again
    const back = deserialize(serialize(s));
    expect(read(back).story[key]).toBe(3); expect(owned(back)).toBe(1);
  });
  it('no amount of passing time starts a story', () => {
    const s = hero(age); for (let i = 0; i < 6; i++) nextSeason(s);
    expect(read(s).story).toEqual({}); for (const t of STORIES) expect(asks(s, t.npc).some(a => a.id.startsWith('story_'))).toBe(false);
  });
});

describe('a story at a spot that also has something to see', () => {
  it.each([['bramble', 'heron_reeds', 6], ['hollis', 'orchard_wall', 21]] as const)('%s: the story comes first, the sighting the next time', (key, spot, hour) => {
    const s = hero(10); s.sys.outings = { v: 1, story: { [key]: 1 } }; until(s, hour); finish(s);
    expect(lookScene(s, spot)).toBe(`ou_${key}_2`);
    s.sys.outings = { v: 1, story: { [key]: 2 } }; expect(lookScene(s, spot)).toMatch(/^ou_see_/);
  });
});

describe('talk that used to be silent or stale', () => {
  it('on the first evening the guardian and every classmate have something to say', () => {
    const s = newOpeningRun({ seed: 7 }, metaFor('all'));
    const who = awakeningState(s)!; for (const id of [...who.household, ...who.peers.slice(0, 4)]) expect(sceneFor(s, id), id).toMatch(/^eve_/);
  });
});

describe('Millbrook at sixteen and older', () => {
  const night = (s: S, h: number) => { until(s, h); finish(s); };
  const go = (s: S, spot: string, hours?: readonly [number, number]) => { night(s, hours ? hours[0] : 10); expect(look(s, spot), spot).toBe('look'); choose(s, 0); closeEvent(s); night(s, 10); };
  const owned = (x: S, id: string) => JSON.stringify(x).split(`"tpl":"${id}"`).length - 1;
  it.each(CHAPTERS.map(c => [c.key, c] as const))('%s: the childhood story carries on, once, shaped by its ending', (key, c) => {
    const s = hero(16); const ending = ENDINGS[key][1];
    expect(asks(s, npcOf(key)).some(a => a.id === `chapter_${key}`)).toBe(false);
    s.sys.outings = { v: 1, story: { [key]: 3 } }; s.flags[`outing:story:${key}`] = ending;
    ask(s, npcOf(key), `chapter_${key}`); expect(s.pending!.id).toBe(`ou_ch_${key}_${ending}`); choose(s, 0); closeEvent(s);
    go(s, c.spot, c.hours);
    const before = rel(s, npcOf(key)); ask(s, npcOf(key), `chapter_${key}`); choose(s, 1); closeEvent(s);
    expect(rel(s, npcOf(key))).toBeGreaterThan(before); expect(s.flags[`outing:chapter:${key}`]).toBe('second');
    expect(asks(s, npcOf(key)).some(a => a.id === `chapter_${key}`)).toBe(false);
    expect(read(deserialize(serialize(s))).grown.ch[key]).toBe(3);
  });
  it.each(FINDS.map(f => [f.key, f] as const))('%s: the find for that calling, in two places, once', (_k, f) => {
    const s = hero(16); s.hero.class = f.calling;
    expect(lookScene(s, f.first) ?? '').not.toMatch(/^ou_find/);   // not before the town has been walked
    s.sys.outings = { v: 1, grown: { work: { n: 1 } } };
    go(s, f.first); night(s, f.hours ? f.hours[0] : 10); expect(look(s, f.second)).toBe('look'); choose(s, 0); closeEvent(s);
    expect(owned(s, f.keepsake)).toBe(1); expect(opportunities(s).find(o => o.id === 'find')!.state).toBe('done');
    night(s, f.hours ? f.hours[0] : 10); expect(lookScene(s, f.second) ?? '').not.toMatch(/^ou_find/);
    expect(owned(deserialize(serialize(s)), f.keepsake)).toBe(1);
  });
  it('a find begun under one calling stays that one', () => {
    const s = hero(16); s.hero.class = ''; s.sys.outings = { v: 1, stones: ['north', 'east', 'west', 'beech'], box: 'odo', grown: { work: { n: 1 } } }; go(s, 'carved_tree'); s.hero.class = 'blacksmith';
    expect(lookScene(s, 'mill_wall') ?? '').not.toMatch(/^ou_find/); night(s, 10); expect(lookScene(s, 'stone_north')).toBe('ou_find_none_2');
  });
  it('town work: a different errand each season, paid once a season, never lost', () => {
    const s = hero(16); const seen: string[] = [];
    for (const w of WORK) {
      ask(s, HOLLIS, 'work'); seen.push(s.pending!.id); choose(s, 0); closeEvent(s);
      if (seen.length === 1) { nextSeason(s); nextSeason(s); }   // left a while: still there
      go(s, w.spot, w.hours);
      const gold = s.gold; ask(s, HOLLIS, 'work_report'); choose(s, 0); closeEvent(s); expect(s.gold - gold).toBe(WORK_PAY);
      expect(asks(s, HOLLIS).some(a => a.id === 'work')).toBe(false);
      nextSeason(s);
    }
    expect(new Set(seen).size).toBe(WORK.length);
  });
  it('the Opportunities list points to town work and later chapters before either is accepted', () => {
    const s = hero(16); s.sys.outings = { v: 1, story: { odo: 3 } };
    const list = opportunities(s);
    expect(list.find(o => o.id === 'work')!.state).toBe('open'); expect(list.find(o => o.id === 'chapter_odo')!.state).toBe('open');
  });
  it('the townspeople are out when a grown day starts at six', () => {
    const s = hero(16); until(s, 6); finish(s);
    const who = npcsOnMap(s, 'millbrook').map(n => n.id); for (const id of [ODO, HOLLIS, WREN, BRAMBLE]) expect(who).toContain(id);
  });
  it('with no Reeve to give work, the find still opens', () => {
    const s = hero(16); s.npcs[HOLLIS].alive = false;
    expect(lookScene(s, FINDS.find(f => f.key === 'wizard')!.first)).toBe('ou_find_wizard_1');
  });
  it('a child is offered none of it', () => {
    const s = hero(10); s.sys.outings = { v: 1, story: { odo: 3, wren: 3, bramble: 3, hollis: 3 }, grown: { work: { n: 1 } } };
    for (const c of CHAPTERS) expect(asks(s, npcOf(c.key)).some(a => /^chapter_|^work/.test(a.id))).toBe(false);
    for (const f of FINDS) expect(lookScene(s, f.first) ?? '').not.toMatch(/^ou_(find|work|ch)_/);
    expect(opportunities(s).some(o => o.id === 'work' || o.id === 'find')).toBe(false);
  });
});

describe('doing things in town teaches a grown hero', () => {
  const xpOf = (s: S, key: string) => { const t = tracks(s)[key]; return t ? t.xp + t.rank * 10000 + (t.ready ? 1 : 0) : 0; };
  const step = (s: S, what: string) => apply(s, what, newCtx({ source: 'test' }));
  const grownHero = () => { const s = hero(16); s.flags['opening:life'] = true; return s; };
  const work = (s: S, n: number) => { s.sys.outings = { v: 1, grown: { work: { n, stage: 2 } } }; step(s, 'work.report'); };
  it.each(WORK.map((w, i) => [w.id, i] as const))('town work %s trains its own discipline', (id, i) => {
    const s = grownHero(); const [system] = PRACTICE.work[id as keyof typeof PRACTICE.work]; const key = system === 'bond' ? 'tamer' : system;
    const before = xpOf(s, key); work(s, i); expect(xpOf(s, key)).toBeGreaterThan(before);
  });
  it('the season limit holds however often a job is repeated, and study keeps its own', () => {
    const s = grownHero(); for (let i = 0; i < 20; i++) work(s, 4);   // twenty sage errands in one season
    expect(xpOf(s, 'alchemy')).toBeLessThanOrEqual(FIELD_SEASON_CAP * 2);
    const studied = xpOf(s, 'alchemy'); expect(doAction(s, 'study', { key: 'alchemy', span: 'week' }).ok).toBe(true); expect(xpOf(s, 'alchemy')).toBeGreaterThan(studied);
  });
  it('a calling find trains that calling; a child is taught by the childhood system, not here', () => {
    const s = grownHero(); s.hero.class = 'blacksmith'; s.sys.outings = { v: 1, grown: { work: { n: 1 }, find: { key: 'blacksmith' } } };
    const before = xpOf(s, 'smithing'); step(s, 'find.blacksmith.2'); expect(xpOf(s, 'smithing')).toBeGreaterThan(before);
    const c = hero(10); c.sys.outings = { v: 1, basket: { n: 0, want: 'sage', got: true } }; step(c, 'basket.give'); expect(tracks(c)).toEqual({});
  });
  it('practice survives a reload and is the same on a replay', () => {
    const run = () => { const s = grownHero(); work(s, 2); return deserialize(serialize(s)); };
    expect(tracks(run())).toEqual(tracks(run()));
  });
  it('an ordinary older life gains no practice from town', () => {
    const s = hero(16); const before = JSON.stringify(tracks(s)); work(s, 4); expect(JSON.stringify(tracks(s))).toBe(before);
  });
  it('a once-a-life lesson is not cut by the season’s routine work, and is kept when a rank is waiting on proof', () => {
    const s = grownHero(); work(s, 4); work(s, 4); work(s, 4); const before = xpOf(s, 'alchemy');
    s.sys.outings = { v: 1, story: { wren: 2 } }; step(s, 'story.wren.walk'); expect(xpOf(s, 'alchemy') - before).toBeGreaterThanOrEqual(30);
    const t = tracks(s).alchemy; t.ready = true; t.gate = 'trial';
    s.sys.outings = { v: 1, box: undefined, stones: [], seen: [], grown: { work: { n: 4, stage: 2 } }, owed: { alchemy: 30 } };
    step(s, 'work.report'); expect(read(s).owed).toEqual({ alchemy: 30 });
    t.ready = false; const held = xpOf(s, 'alchemy'); s.sys.outings = { v: 1, grown: { work: { n: 0, stage: 2 } }, owed: { alchemy: 30 } };
    step(s, 'work.report'); expect(xpOf(s, 'alchemy')).toBeGreaterThan(held); expect(read(s).owed?.alchemy).toBeUndefined();
  });
});

describe.each([10, 16] as const)('the east road at age %i', age => {
  const step = (s: S, spot: string) => { const k = mapById('millbrook_road')!.byId.get(spot)!; walkTo(s, k.x, k.y, 'millbrook_road'); const i = interact(s); if (i.kind === 'look') { expect(doAction(s, 'spatial_look', { spot }).ok).toBe(true); choose(s, 0); closeEvent(s); } return i.kind; };
  const onRoad = () => { const s = hero(age); walkTo(s, mapById('millbrook')!.byId.get('east_road')!.x, mapById('millbrook')!.byId.get('east_road')!.y); expect(spatial(s)!.map).toBe('millbrook_road'); return s; };
  it('is walked, not jumped: the town gate leads onto it and no time passes', () => {
    const s = hero(age); const t = s.clock.minute; const g = mapById('millbrook')!.byId.get('east_road')!; walkTo(s, g.x, g.y);
    expect(spatial(s)!.map).toBe('millbrook_road'); expect(s.location).toBe('millbrook'); expect(s.clock.minute).toBe(t);
    expect(mapById('millbrook_road')!.byId.get('to_aldermere')!.def).toMatchObject({ type: 'exit', travel: 'aldermere' });
  });
  it('every find is reachable; the milestones give up the cache once, and it can be worn', () => {
    const s = onRoad(); expect(step(s, 'waystation')).toBe('sign');
    for (const m of ['mile_one', 'mile_two', 'mile_three']) expect(step(s, m)).toBe('look');
    const gold = s.gold; expect(step(s, 'waystation')).toBe('look'); expect(s.gold).toBeGreaterThan(gold);
    expect(JSON.stringify(s)).toContain('keepsake_road_boots'); expect(step(s, 'waystation')).toBe('sign');
    expect(step(s, 'road_lookout')).toBe('look'); expect(step(s, 'road_lookout')).toBe('sign');
  });
  it('mending the cart leaves something each season, once', () => {
    const s = onRoad(); expect(step(s, 'stream_ford')).toBe('sign');
    step(s, 'broken_cart'); expect(read(s).road.cart).toBe(1); step(s, 'stream_ford'); step(s, 'broken_cart'); expect(read(s).road.cart).toBe(3);
    const gold = s.gold; expect(step(s, 'waystation')).toBe('look'); expect(s.gold).toBeGreaterThan(gold); expect(step(s, 'waystation')).toBe('sign');
    const back = deserialize(serialize(s)); expect(read(back).road).toEqual(read(s).road);
    const turn = s.clock.turn; while (s.clock.turn === turn) advanceMinutes(s, 24 * HOUR); finish(s); expect(step(s, 'waystation')).toBe('look');
  });
});

describe('the den under the willow', () => {
  const den = (s: S) => read(s).den;
  /** look at a spot and choose, if a chapter opens there */
  const at = (s: S, spot: string, say?: string) => { const got = look(s, spot); if (say) { expect(got, `${spot}: ${say}`).toBe('look'); pick(s, say); } return got; };
  const older = (s: S, age: number) => { while (ageYears(s) < age) nextSeason(s); finish(s); };
  it('opens one chapter a year, only by going there, and ends in the thing you saved', () => {
    const s = hero(10); const friend = classmate(s)!; const before = rel(s, friend);
    at(s, 'den', '"For keeping'); expect(den(s)).toMatchObject({ step: 1, kind: 'keep' }); expect(rel(s, friend)).toBeGreaterThan(before);
    expect(at(s, 'den')).toBe('sign'); expect(asks(s, ODO).map(a => a.id)).not.toContain('den_sack');   // not before eleven
    expect(opportunities(s).find(o => o.id === 'den')).toMatchObject({ state: 'locked', where: 'Under the willow, over the bridge' });
    expect(den(s).friend).toBe(friend);
    older(s, 11); at(s, 'den', '"He does'); ask(s, ODO, 'den_sack'); pick(s, 'Take it'); at(s, 'den', 'Peg it'); expect(den(s).step).toBe(2);
    older(s, 12); at(s, 'den', '"They can come'); older(s, 13); at(s, 'den', 'The awl'); expect(den(s)).toMatchObject({ step: 4, let: true, took: 'make' });
    older(s, 14); at(s, 'carved_tree', 'Cut them'); older(s, 16); const then = rel(s, friend); at(s, 'den', 'Give it'); expect(rel(s, friend)).toBeGreaterThan(then);
    expect(den(s).step).toBe(6); expect(den(s).friend).toBe(friend); expect(JSON.stringify(s)).toContain('keepsake_den_awl'); expect(s.flags['outing:den']).toBe('give');
    const back = deserialize(serialize(s)); expect(read(back).den).toEqual(den(s));
    nextSeason(s); finish(s); const gold = s.gold; at(s, 'den', 'Take the coin'); expect(s.gold).toBe(gold + 1); expect(at(s, 'den')).toBe('sign');
  });
  it('nothing is lost by coming late: every chapter is still there, and each can be done at once', () => {
    const s = hero(10); older(s, 14);
    at(s, 'den', '"For watching'); at(s, 'den', '"He does'); ask(s, ODO, 'den_sack'); pick(s, 'Take it'); at(s, 'den', 'Peg it');
    at(s, 'den', '"It is ours'); at(s, 'den', 'The watching'); at(s, 'carved_tree', 'Cut them'); expect(at(s, 'den')).toBe('sign');
    expect(den(s)).toMatchObject({ step: 5, let: false });
  });
  it('found late is still the whole story, not a chore of clearing up', () => {
    const s = hero(10); older(s, 16); at(s, 'den', '"For watching'); expect(den(s)).toMatchObject({ step: 1, kind: 'watch' });
    at(s, 'den', '"He does'); ask(s, ODO, 'den_sack'); pick(s, 'Take it'); at(s, 'den', 'Peg it'); at(s, 'den', '"They can come'); expect(den(s).step).toBe(3);
  });
  it('a damaged block reads as not found', () => {
    const s = hero(10); s.sys.outings = { den: { step: 99, kind: 'x', took: 4 } } as never; expect(den(s)).toEqual({ step: 6 });
  });
});

describe('grown-up pursuits have places in town', () => {
  const at = (s: S, id: string) => { const k = mapById('millbrook')!.byId.get(id)!; walkTo(s, k.x, k.y); const i = interact(s); return i.kind === 'facility' ? i.entries.map(e => e.id) : i.kind; };
  it('drill, herbs, tales and smithing are offered where a grown hero stands, and a child only reads the sign', () => {
    const s = hero(16);
    expect(at(s, 'practice_post')).toContain('martial_drill'); expect(at(s, 'herb_table')).toEqual(expect.arrayContaining(['alchemy_gather', 'alchemy_brew']));
    expect(at(s, 'telling_log')).toEqual(['hear_folktales']); expect([at(s, 'ward_stones'), at(s, 'beast_pen')].every(x => x !== 'none')).toBe(true); expect(at(s, 'millwright_bench')).toContain('smith_buy_material');
    // the stall's screen is buy and sell only, and the long list of goods is apart from the table's work
    expect(at(s, 'stall')).toEqual(expect.not.arrayContaining(['smith_buy_material'])); expect(at(s, 'wren_stores')).toContain('alchemy_buy'); expect(at(s, 'herb_table')).not.toContain('alchemy_buy');
    const c = hero(10);
    expect([at(c, 'practice_post'), at(c, 'herb_table'), at(c, 'telling_log')]).toEqual(['sign', 'sign', 'sign']);
    expect([at(c, 'millwright_bench'), at(c, 'wren_stores'), at(c, 'ward_stones'), at(c, 'beast_pen')]).toEqual(['sign', 'sign', 'sign', 'sign']);
  });
});

it('a keepsake can be worn but never sold or given away', () => {
  const s = hero(16); const gold = s.gold;
  applyEffects(s, [{ op: 'weapon', id: 'keepsake_den_tin' }] as never, newCtx({ source: 'test' }));
  const item = allItems(s).find(v => v.name === 'The Den Tin')!; expect(item.uses).toEqual(['equip']);
  expect(canSellItem(s, item.ref)).not.toBe(true);
  for (const [id, params] of [['smith_sell', { uid: item.id }], ['sell_item', { ref: item.ref }], ['donate_item', { ref: item.ref }]] as const) expect(doAction(s, id, params).ok, id).toBe(false);
  expect(actionMenu(s).filter(a => ['smith_sell', 'sell_to_merchant', 'donate_item'].includes(a.id)).flatMap(a => a.options ?? []).map(o => o.label).join()).not.toContain('Den Tin');
  expect([s.gold, allItems(s).some(v => v.ref === item.ref)]).toEqual([gold, true]);
});

describe.each([10, 16] as const)('Millbrook remembers, at age %i', age => {
  const done = (s: S) => { s.sys.outings = { round: { n: 3 }, basket: { n: 3 }, wander: { stage: 3 }, told: true, road: { miles: [], cart: 3 }, grown: { ch: {}, work: { n: 2 } } } as never; };
  const hear = (s: S, npc: string, what: string) => { ask(s, npc, what); choose(s, 0); closeEvent(s); };
  it('nothing is offered until it has been done, and a favour is only held once said', () => {
    const s = hero(age); expect(asks(s, ODO).map(a => a.id)).not.toContain('regard_odo'); expect(opportunities(s).find(o => o.id === 'regard')).toBeUndefined();
    done(s); expect(holds(s, 'odo')).toBe(false); expect(opportunities(s).find(o => o.id === 'regard')!.hint).toContain('wants a word');
  });
  it('each word changes something, and four of them make the hero one of the town’s own, once', () => {
    const s = hero(age); done(s);
    const buy = () => modded(s, 'price:buy', 100), sell = () => modded(s, 'price:sell', 100);
    const [b, v] = [buy(), sell()];
    const away = () => { const where = s.location; s.location = 'aldermere'; const got = [buy(), sell()]; s.location = where; return got; };
    const elsewhere = away();
    hear(s, ODO, 'regard_odo'); hear(s, ODO, 'regard_henna');
    expect(buy()).toBeCloseTo(b * 0.9); expect(sell()).toBeCloseTo(v * 1.1);
    expect(away()).toEqual(elsewhere);
    expect(asks(s, HOLLIS).map(a => a.id)).not.toContain('regard_own');
    hear(s, HOLLIS, 'regard_hollis'); hear(s, WREN, 'regard_wren'); hear(s, HOLLIS, 'regard_own');
    expect(JSON.stringify(s)).toContain('keepsake_town_token'); expect(asks(s, HOLLIS).map(a => a.id)).not.toContain('regard_own');
    hear(s, WREN, 'draught'); expect(asks(s, WREN).map(a => a.id)).not.toContain('draught');
    hear(s, BRAMBLE, 'regard_bramble'); hear(s, BRAMBLE, 'goats'); expect(asks(s, BRAMBLE).map(a => a.id)).not.toContain('goats');
    const back = deserialize(serialize(s)); expect(holds(back, 'own')).toBe(true); expect(read(back).regard).toEqual(read(s).regard);
    nextSeason(s); expect(asks(s, WREN).map(a => a.id)).toContain('draught'); expect(asks(s, BRAMBLE).map(a => a.id)).toContain('goats');
  });
  it('silver kept from the millers costs Odo’s price until it is owned up to', () => {
    const s = hero(age); done(s); (s.sys.outings as { box?: string }).box = 'kept';
    expect(asks(s, ODO).map(a => a.id)).not.toContain('regard_odo');
  });
});

it('the Reeve’s word makes the inn bed free', () => {
  const s = hero(16); const inn = mapById('millbrook_inn')!.byId.get('bed')!;
  const st = s.sys.spatial as { map: string; x: number; y: number; facing: Facing };
  const [facing, d] = Object.entries(DIRS).find(([, v]) => mapById('millbrook_inn')!.solid[(inn.y - v.dy) * mapById('millbrook_inn')!.width + inn.x - v.dx] === 0)!;
  Object.assign(st, { map: 'millbrook_inn', x: inn.x - d.dx, y: inn.y - d.dy, facing });
  expect(sleepFacilityAhead(s)!.fee).toBeGreaterThan(0); s.flags['town:hollis'] = true; expect(sleepFacilityAhead(s)!.fee).toBe(0);
});

it('no town spot offers anything that gives something up for good', () => {
  const offered = all('facility').flatMap(f => [...f.actions, ...f.grownActions]);
  for (const id of ['release_beast', 'beast_refuse', 'alchemy_close_shop', 'smith_abandon_unique', 'donate_item']) expect(offered.some(p => (p.endsWith('*') ? id.startsWith(p.slice(0, -1)) : p === id)), id).toBe(false);
});

describe('the night the wheel ran backwards', () => {
  const ways = { arcane: ['Trace', 'Copy', 'Walk'], arms: ['Stand watch', 'Hold', 'Take the scale'], beast: ['Read it', 'Leave', 'Stay until'], town: ['Ask what', 'Note', 'Mark'] } as const;
  const ends = { arcane: ['Renew', 'Cut the ward'], arms: ['Drive', 'Break'], beast: ['Settle', 'Open the way'], town: ['Shut the', 'Clear the'] } as const;
  const spots = { arcane: ['stone_west', 'orchard_wall'], arms: ['bridge_shallows', 'stone_north'], beast: ['heron_reeds', 'bridge_shallows'], town: ['stone_east', 'willow_bank'] } as const;
  const calling = { arcane: 'wizard', arms: 'swordsman', beast: 'beast_tamer', town: undefined } as const;
  const hourFor = (spot: string) => (spot === 'heron_reeds' ? 6 : 19);
  const go = (s: S, spot: string, say: string) => { until(s, hourFor(spot)); finish(s); expect(look(s, spot), spot).toBe('look'); pick(s, say); until(s, 10); finish(s); };
  /** a New Life grown to sixteen, as a player would have it */
  const grown = () => { const s = hero(10); while (ageYears(s) < 16) nextSeason(s); finish(s); return s; };
  it.each(['arcane', 'arms', 'beast', 'town'] as const)('can be followed the %s way to either end', way => {
    for (const end of [0, 1]) {
      const s = grown(); s.hero.class = calling[way] ?? '';
      ask(s, ODO, 'wheel'); pick(s, 'Say you will');
      go(s, 'mill_wall', ways[way][0]); go(s, spots[way][0], ways[way][1]); go(s, spots[way][1], ways[way][2]); go(s, 'mill_wall', ends[way][end]);
      expect(read(s).wheel).toMatchObject({ step: 5, path: way, end: end ? 'freed' : 'bound' });
      ask(s, ODO, 'wheel'); pick(s, end ? 'Stand with him' : 'Shake his hand');
      expect(read(s).wheel.step).toBe(6); expect(JSON.stringify(s)).toContain(WHEEL_KEEPSAKE[way]); expect(s.flags['outing:wheel']).toBe(end ? 'freed' : 'bound');
      expect(read(deserialize(serialize(s))).wheel).toEqual(read(s).wheel);
      if (end) { const gold = s.gold; expect(look(s, 'bridge_shallows')).toBe('look'); pick(s, 'Pick it up'); expect(s.gold).toBe(gold + 6); }
      expect(asks(s, ODO).map(a => a.id)).not.toContain('wheel');
    }
  });
  it('offers only the ways this hero has, and nothing at all to a child', () => {
    const c = hero(10); expect(asks(c, ODO).map(a => a.id)).not.toContain('wheel');
    const s = grown(); s.hero.class = ''; expect(canTake(s, 'town')).toBe(true); expect(canTake(s, 'arcane')).toBe(false); expect(canTake(s, 'arms')).toBe(false); expect(canTake(s, 'beast')).toBe(false);
  });
  it('a damaged block does not strand it', () => {
    const s = hero(16); s.sys.outings = { wheel: { step: 3 } } as never; expect(read(s).wheel.step).toBe(1);
    s.sys.outings = { wheel: { step: 6, path: 'town' } } as never; expect(read(s).wheel.step).toBe(4);
  });
});

describe.each([10, 16] as const)('the season’s job, at age %i', age => {
  /** take this season's job from its giver and see to it */
  const run = (s: S, choice: 0 | 1) => {
    const j = townJob(s, read(s)); ask(s, j.giver, 'town'); choose(s, 0); closeEvent(s);
    expect(read(s).town.cur).toBe(j.id); expect(look(s, j.spot), j.id).toBe('look'); expect(s.pending!.id).toBe(`ou_town_${j.id}_do`); choose(s, choice); closeEvent(s); until(s, 10); finish(s);
    return j;
  };
  it('is offered once the town knows you, once a season, and differs from season to season', () => {
    const s = hero(age); expect(asks(s, townJob(s, read(s)).giver).map(a => a.id)).not.toContain('town');
    s.sys.outings = { round: { n: 1 } } as never;
    const gold = s.gold; const first = run(s, 0); expect(s.gold).toBeGreaterThan(gold);
    for (const npc of [ODO, HOLLIS, WREN, BRAMBLE]) expect(asks(s, npc).map(a => a.id)).not.toContain('town');
    nextSeason(s); const g2 = s.gold, rels = () => [ODO, HOLLIS, WREN, BRAMBLE].reduce((n, id) => n + rel(s, id), 0), was = rels();
    const second = run(s, 1); expect(second.id).not.toBe(first.id); expect(s.gold).toBeLessThanOrEqual(g2); expect(rels()).toBeGreaterThanOrEqual(was);
  });
  it('one taken on waits, and eight different ones make the almanac, once', () => {
    const s = hero(age); s.sys.outings = { round: { n: 1 } } as never;
    const j = townJob(s, read(s)); ask(s, j.giver, 'town'); choose(s, 0); closeEvent(s);
    nextSeason(s); expect(townJob(s, read(s)).id).toBe(j.id);
    expect(look(s, j.spot)).toBe('look'); choose(s, 0); closeEvent(s);
    for (let i = 0; i < 9; i++) { nextSeason(s); run(s, 0); }
    expect(read(s).town.seen.length).toBeGreaterThanOrEqual(8); expect(JSON.stringify(s).match(/keepsake_almanac/g)).toHaveLength(1);
    expect(read(deserialize(serialize(s))).town).toEqual(read(s).town);
  });
});

describe('a grown New Life character who planned a childhood', () => {
  it('is shown who has work before ever taking any; a child and an old ordinary life are not', () => {
    const s = newOpeningRun({ seed: 7 }, metaFor('all')); s.location = 'millbrook';
    expect(opportunities(s).map(r => r.id)).not.toContain('round');
    advanceMinutes(s, 7 * 365 * 24 * HOUR); finish(s); expect(ageYears(s)).toBeGreaterThanOrEqual(16); delete s.sys.outings;
    const ids = opportunities(s).map(r => r.id);
    for (const id of ['round', 'basket', 'wanderer']) expect(ids).toContain(id);
    expect(opportunities(hero(16)).map(r => r.id)).not.toContain('round');
  });
});

describe('old ties: a childhood about town is remembered after sixteen', () => {
  const step = (s: S, name: string) => apply(s, name, newCtx({ source: 'test' }));
  const friendOf = (s: S) => classmate(s)!;
  /** a New Life child with every deed done, then grown */
  function grownWithPast(seed = 7) {
    const s = newOpeningRun({ seed }, metaFor('all')); s.location = 'millbrook';
    s.sys.outings = { v: 1, story: { odo: 3, wren: 3, hollis: 3 }, wander: { stage: 3 }, box: 'odo', den: { step: 6, kind: 'keep', took: 'keep', friend: friendOf(s), let: false } };
    step(s, 'road.view');   // any step taken as a child notes what has been done
    advanceMinutes(s, 9 * 365 * 24 * HOUR); finish(s); expect(ageYears(s)).toBeGreaterThanOrEqual(18);
    return s;
  }
  it('opens each tie once, lists it, pays it once, and survives a save', () => {
    let s = grownWithPast();
    expect([...read(s).young!].sort()).toEqual(['box', 'den', 'hollis', 'kid', 'odo', 'wren']);
    const ids = opportunities(s).map(r => r.id);
    for (const k of ['odo', 'wren', 'hollis', 'kid', 'box']) { expect(ids).toContain(`tie_${k}`); expect(asks(s, k === 'odo' ? ODO : k === 'wren' ? WREN : k === 'kid' ? BRAMBLE : HOLLIS).map(a => a.id)).toContain(`tie_${k}`); }
    const gold = s.gold; step(s, 'tie.odo.a'); expect(s.gold).toBe(gold + 45); step(s, 'tie.odo.a'); step(s, 'tie.odo.b'); expect(s.gold).toBe(gold + 45);
    for (const k of ['wren', 'hollis', 'kid', 'box']) step(s, `tie.${k}.b`);
    s = deserialize(serialize(s, 0));
    expect(read(s).tie!.done).toEqual(['odo', 'wren', 'hollis', 'kid', 'box']);
    expect(opportunities(s).map(r => r.id).filter(i => i.startsWith('tie_') && i !== 'tie_den')).toEqual([]);
  });
  it('the venture pays its half once a season from the den', () => {
    const s = grownWithPast(); expect(lookScene(s, 'den')).toBe('ou_tie_den');
    step(s, 'tie.den.a'); const gold = s.gold; expect(lookScene(s, 'den')).not.toBe('ou_tie_share'); step(s, 'tie.share'); expect(s.gold).toBe(gold);
    advanceMinutes(s, 91 * 24 * HOUR); finish(s); expect(lookScene(s, 'den')).toBe('ou_tie_share');
    const before = s.gold; step(s, 'tie.share'); step(s, 'tie.share'); expect(s.gold).toBe(before + 8);
  });
  it('a childhood that was planned, or deeds done only when grown, open none', () => {
    const s = newOpeningRun({ seed: 7 }, metaFor('all')); s.location = 'millbrook'; advanceMinutes(s, 7 * 365 * 24 * HOUR); finish(s);
    s.sys.outings = { v: 1, story: { odo: 3 }, box: 'odo' }; step(s, 'road.view');
    expect(read(s).young).toBeUndefined(); expect(opportunities(s).some(r => r.id.startsWith('tie_'))).toBe(false);
  });
});

describe('this season in Millbrook comes round again', () => {
  it('counts no further than the almanac, sends something home for kindness, and speaks differently the second time', () => {
    const s = hero(16); s.sys.outings = { v: 1, town: { seen: TOWN_JOBS.slice(0, 9).map(j => j.id) } } as never;
    expect(opportunities(s).find(r => r.id === 'town_job')!.reward).toBe('Coin or goodwill; almanac complete');
    const j = townJob(s, read(s)); s.sys.outings = { v: 1, town: { seen: [j.id] } } as never;
    expect(asks(s, j.giver).find(a => a.id === 'town')!.scene).toBe(`ou_town_${j.id}_again`);
    apply(s, `town.take.${j.id}`, newCtx({ source: 'test' })); const had = potionQty(s, 'healing_draught'); apply(s, 'town.give', newCtx({ source: 'test' }));
    expect(potionQty(s, 'healing_draught')).toBe(had + 1);
  });
});

describe('the third choices in the seasonal jobs', () => {
  const run = (job: string, what: string, s = hero(16)) => { s.sys.outings = { v: 1, ...(s.sys.outings as object), town: { ...read(s).town, seen: read(s).town.seen, cur: job, done: undefined } } as never; apply(s, `town.${what}`, newCtx({ source: 'test' })); return s; };
  it('dig it out once and be paid double ever after; it survives a save', () => {
    let s = run('drywell', 'third'); const gold = s.gold; expect(read(s).town.mended).toEqual(['drywell']);
    run('drywell', 'third', s); expect(read(s).town.cur).toBe('drywell');   // nothing left to mend
    s = deserialize(serialize(s, 0)); run('drywell', 'pay', s); expect(s.gold).toBe(gold + 14); expect(read(s).town.mended).toEqual(['drywell']);
  });
  it('some pay more and cost goodwill; a job without a third choice ignores it', () => {
    const s = hero(16); const before = rel(s, HOLLIS), gold = s.gold; run('woodpile', 'third', s);
    expect(s.gold).toBe(gold + 24); expect(rel(s, HOLLIS)).toBeLessThan(before + 1);
    const t = run('lambing', 'third'); expect(read(t).town.cur).toBe('lambing');
  });
});

describe('a finished season names nobody', () => {
  it('across all twelve rollovers: neutral row, no person, one payment, and it survives a reload', () => {
    let s = hero(16);
    for (let n = 0; n < 12; n++) {
      const j = townJob(s, read(s)); s.sys.outings = { v: 1, town: { ...read(s).town, seen: read(s).town.seen, cur: j.id, done: undefined } } as never;
      nextSeason(s); finish(s);
      expect(opportunities(s).find(r => r.id === 'town_job')!.title).toBe(j.title);   // still in hand after the season turns
      const gold = s.gold; apply(s, 'town.pay', newCtx({ source: 'test' })); apply(s, 'town.pay', newCtx({ source: 'test' })); expect(s.gold - gold).toBeGreaterThan(0); expect(s.gold - gold).toBeLessThanOrEqual(21);
      s = deserialize(serialize(s, 0));
      const row = opportunities(s).find(r => r.id === 'town_job')!;
      expect(row).toMatchObject({ title: 'This season in Millbrook', state: 'waiting', where: 'Around the town' }); expect(row.person).toBeUndefined();
      nextSeason(s); finish(s); expect(opportunities(s).find(r => r.id === 'town_job')!.state).toBe('open');
    }
  });
});

describe('the mill race', () => {
  it('still has somewhere to go at midnight, when a planned week ends', () => {
    const s = hero(10); advanceMinutes(s, 6 * 24 * HOUR); finish(s); until(s, 0); finish(s);
    expect(opportunities(s).find(r => r.id === 'otter')).toMatchObject({ where: 'Behind the mill', lead: 'Something has been thumping in the mill race' });
    expect(lookScene(s, 'mill_wall')).toBe('ou_otter_find'); apply(s, 'otter.move', newCtx({ source: 'test' })); expect(read(s).otter).toMatchObject({ step: 2, pick: 'move' });
  });
  const step = (s: S, name: string) => apply(s, name, newCtx({ source: 'test' }));
  const row = (s: S) => opportunities(s).find(r => r.id === 'otter')!;
  it('asks, finds, decides, shows someone at the water at dusk, and comes up again next season, once', () => {
    for (const pick of ['holt', 'move', 'flush'] as const) {
      let s = hero(10);
      expect(opportunities(s)).toEqual([]);   // nothing on the first day
      advanceMinutes(s, 6 * 24 * HOUR); finish(s); until(s, 10); finish(s);
      expect(row(s)).toMatchObject({ state: 'open', lead: 'Something has been thumping in the mill race' });
      expect(asks(s, ODO).map(a => a.id)).toContain('otter'); step(s, 'otter.look');
      expect(lookScene(s, 'mill_wall')).toBe('ou_otter_find'); step(s, `otter.${pick}`); step(s, 'otter.holt'); expect(read(s).otter!.pick).toBe(pick);
      expect([!!s.flags['scenery:holt'], !!s.flags['scenery:slide']]).toEqual([pick === 'holt', pick === 'move']);
      expect(row(s).state).toBe('waiting'); expect(row(s).lead).toBeUndefined(); step(s, 'otter.after'); expect(read(s).otter!.step).toBe(2);
      until(s, 18); expect(npcsOnMap(s, 'millbrook').some(n => n.id === WREN)).toBe(pick !== 'flush');
      expect(asks(s, WREN).some(a => a.id === 'otter')).toBe(pick !== 'flush');
      nextSeason(s); finish(s); until(s, 10); finish(s);
      s = deserialize(serialize(s, 0));
      expect(row(s).lead).toBeTruthy();
      if (pick === 'flush') expect(asks(s, ODO).find(a => a.id === 'otter')!.scene).toBe('ou_otter_after_flush'); else expect(lookScene(s, pick === 'holt' ? 'mill_wall' : 'willow_bank')).toBe(`ou_otter_after_${pick}`);
      step(s, 'otter.after'); expect(row(s).state).toBe('done'); expect(row(s).lead).toBeUndefined();
    }
  });
});

describe('Henna and the east road', () => {
  const step = (s: S, name: string) => apply(s, name, newCtx({ source: 'test' }));
  const row = (s: S) => opportunities(s).find(r => r.id === 'road_cart')!;
  const mended = () => { const s = hero(16); s.sys.outings = { v: 1, road: { miles: [], cart: 3 } } as never; return s; };
  it('asks once, puts someone or nobody at the waystation, pays off next season, once', () => {
    for (const pick of ['stop', 'town', 'fee'] as const) {
      let s = mended(); expect(row(s)).toMatchObject({ lead: 'A carter has stopped on the east road', at: { map: 'millbrook_road', mark: 'broken_cart' } });
      expect(lookScene(s, 'broken_cart')).toBe('ou_henna_ask'); const gold = s.gold; step(s, `henna.${pick}`); step(s, 'henna.fee'); expect(read(s).carter!.pick).toBe(pick); expect(s.gold - gold).toBe(pick === 'fee' ? 15 : 0);
      expect(row(s).later).toBeTruthy(); step(s, 'henna.after'); expect(read(s).carter!.done).toBeUndefined();
      until(s, 10); expect(npcsOnMap(s, 'millbrook_road').some(n => n.name === 'Henna')).toBe(pick === 'stop');
      if (pick === 'stop') expect(sceneForTalk(s, read(s).carter!.id!)).toMatch(/^ou_talk_henna_/);
      nextSeason(s); finish(s); until(s, 10); finish(s); s = deserialize(serialize(s, 0));
      expect(row(s).lead).toBeTruthy(); expect(lookScene(s, 'waystation')).toBe(`ou_henna_${pick}`);
      step(s, pick === 'fee' ? 'henna.back' : 'henna.after'); expect(read(s).carter!.done).toBe(true); expect(row(s).lead).toBeUndefined();
      expect(npcsOnMap(s, 'millbrook_road').some(n => n.name === 'Henna')).toBe(pick !== 'town');
      const g = s.gold; step(s, 'henna.after'); expect(s.gold).toBe(g);
    }
  });
});

describe('the little one at the den', () => {
  it('can be seen once the den is handed on, and has a trouble two seasons later, once', () => {
    for (const what of ['help', 'sink'] as const) {
      let s = hero(10); const friend = classmate(s)!;
      s.sys.outings = { v: 1, den: { step: 5, kind: 'keep', took: 'keep', let: true, friend } } as never;
      while (ageYears(s) < 16) nextSeason(s); finish(s); until(s, 14); finish(s);
      apply(s, 'den.last.give', newCtx({ source: 'test' })); const id = read(s).den.littleId!; expect(s.npcs[id].young).toBe(true);
      expect(npcsOnMap(s, 'millbrook').some(n => n.id === id)).toBe(true); expect(sceneForTalk(s, id)).toMatch(/^ou_talk_little_(spring|summer|autumn|winter|watch|keep|make)$/); expect(lookScene(s, 'den')).not.toBe('ou_den_little');
      nextSeason(s); nextSeason(s); finish(s); s = deserialize(serialize(s, 0));
      expect(opportunities(s).find(r => r.id === 'den')!.lead).toBeTruthy(); expect(lookScene(s, 'den')).toBe('ou_den_little');
      apply(s, `little.${what}`, newCtx({ source: 'test' })); expect(read(s).den.little).toBe(what);
      const seen = new Set<string>(); for (let i = 0; i < 4; i++) { seen.add(sceneForTalk(s, id)!); nextSeason(s); finish(s); }
      expect(seen.has(`ou_talk_little_${what}`)).toBe(true); expect(seen.size).toBeGreaterThan(1); expect(lookScene(s, 'den')).not.toBe('ou_den_little');
    }
  });
});
function sceneForTalk(s: S, npc: string) { for (const t of REG.talkProviders) { const scene = t.fn(s, npc); if (scene) return scene; } return undefined; }

describe('what comes of things', () => {
  const step = (s: S, n: string) => apply(s, n, newCtx({ source: 'test' }));
  const all = { v: 1, otter: { step: 3, pick: 'holt', at: -1 }, carter: { pick: 'stop', at: 0, done: true }, den: { step: 6, let: true, little: 'help' }, town: { seen: ['lambing', 'fair', 'frost'] } };
  const open = (s: S) => opportunities(s).find(r => r.id === 'after');
  it('arises one a season from earlier choices, each once, to the end of the chain', () => {
    let s = hero(16); s.sys.outings = structuredClone(all) as never;
    const seen: string[] = [];
    for (let i = 0; i < 9; i++) {
      const row = open(s); if (!row) break;
      expect(row.lead).toBeTruthy(); expect(row.at).toBeTruthy();
      const at = row.at as { map: string; mark: string }; const id = lookScene(s, at.mark)!; expect(id).toMatch(/^ou_after_/); const key = id.slice(9);
      step(s, `after.${key}.${key === 'apprentice' ? 0 : 1}`); seen.push(key);
      expect(open(s), 'one new one a season').toBeUndefined();
      s = deserialize(serialize(s, 0)); nextSeason(s); finish(s);
    }
    expect(seen).toEqual(['river_holt', 'flood', 'buyer', 'apprentice', 'letter', 'quarrel']);
  });
  it('is found on the first look at the waystation, ahead of the hearth', () => {
    const s = hero(16); s.sys.outings = { v: 1, road: { miles: [], cart: 3 }, otter: { step: 3, pick: 'holt', at: -1 }, carter: { pick: 'stop', at: -1, done: true }, after: { done: { river_holt: '1', flood: '1' }, last: -1 } } as never;
    expect(lookScene(s, 'waystation')).toBe('ou_after_buyer');
  });
  it('depends on the choice made and the character: no chain without the outing, a strength choice only for those who have it', () => {
    expect(open(hero(16))).toBeUndefined();
    for (const pick of ['holt', 'move', 'flush']) { const s = hero(16); s.sys.outings = { v: 1, otter: { step: 3, pick, at: -1 } } as never; expect(open(s)).toBeTruthy(); expect(current(s, read(s))).toBe(`river_${pick}`); }
    const s = hero(16); s.sys.outings = { v: 1, otter: { step: 3, pick: 'move', at: -1 } } as never;   // a wizard with no way with beasts
    const before = JSON.stringify(read(s).after); step(s, 'after.river_move.2'); expect(JSON.stringify(read(s).after)).toBe(before);   // a beast handler's choice
    step(s, 'after.river_move.0'); expect(read(s).after!.done.river_move).toBe('0');
  });
});
