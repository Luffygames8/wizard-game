import { beforeAll, describe, expect, it } from 'vitest';
import { advanceMinutes, all, calendar, choiceViews, choose, closeEvent, HOUR, newCtx, newRun, seasonName } from '../../core';
import { boot } from '../../core/boot';
import { deserialize, serialize } from '../../core/save';
import { metaFor } from '../../sim/sim';
import { CUSTOMS } from '../../data/outings/custom.table';
import { THREADS } from '../../data/outings/sit.table';
import { mapById } from '../spatial';
import { AFTERWARDS } from '../../data/outings/custom.after';
import { customSaid, customScene, yearOf } from './custom';
import { opportunities } from './list';
import { apply, lookScene } from './rules';
import { read } from './state';

beforeAll(() => { expect(boot()).toEqual([]); });
type S = ReturnType<typeof newRun>;
const season = (s: S) => { const t = s.clock.turn; while (s.clock.turn === t) advanceMinutes(s, 24 * HOUR); advanceMinutes(s, ((10 - calendar(s).hour + 24) % 24) * HOUR); while (s.pending) { if (s.pending.result) closeEvent(s); else choose(s, choiceViews(s).find(c => c.enabled)!.index); } s.location = 'millbrook'; s.status = 'active'; };

describe('yearly customs', () => {
  it('every ending and every choice has somewhere to go, and pays no gold or goods', () => {
    for (const u of CUSTOMS) {
      expect(mapById(u.map ?? 'millbrook')!.byId.has(u.mark), u.key).toBe(true);
      const t = THREADS.find(x => x.key === u.key)!;
      expect(Object.keys(u.years[0].openings).sort()).toEqual(t.beats[2].choices.map(c => c.id).sort());
      for (let n = 0; n < 12; n++) for (const c of u.years[yearOf(n)].choices) expect(Object.keys(u.years[yearOf(n + 1)].openings), `${u.key} after ${n} ${c.id}`).toContain(c.id);
      for (const y of u.years) for (const c of y.choices) expect(c.rel).toBeLessThanOrEqual(3);
    }
  });
  it('a choice pleases someone in particular, who brings it up once and only that year', () => {
    const s = newRun({ mode: 'custom', seed: 5, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all')); s.location = 'millbrook'; s.sys.outings = { v: 1 } as never;
    s.flags['outing:sit:bridge'] = 'toll'; const u = CUSTOMS[0];
    expect(u.key).toBe('bridge'); while (seasonName(s) !== u.season) season(s);
    const before = s.relations.hl_miller_odo?.value ?? 0;
    apply(s, 'custom.bridge.boards', newCtx({ source: 'test' }));
    expect(s.relations.hl_miller_odo.value).toBeGreaterThan(before);
    expect(customSaid(s, read(s), 'hl_miller_odo')).toBe('sp_custom_bridge_boards');
    expect(customSaid(s, read(s), 'hl_reeve_hollis')).toBeUndefined();
    apply(s, 'heard.bridge', newCtx({ source: 'test' }));
    expect(customSaid(s, read(s), 'hl_miller_odo')).toBeUndefined();
    for (let i = 0; i < 4; i++) season(s);
    apply(s, 'custom.bridge.teach', newCtx({ source: 'test' })); expect(customSaid(s, read(s), 'hl_reeve_hollis')).toBe('sp_custom_bridge_teach');
    for (let i = 0; i < 4; i++) season(s);
    expect(customSaid(s, read(s), 'hl_reeve_hollis')).toBeUndefined();
  });
  it('every choice in every custom leads somewhere, and every line is a real choice', () => {
    expect(Object.keys(AFTERWARDS).sort()).toEqual(CUSTOMS.map(u => u.key).sort());
    for (const [key, map] of Object.entries(AFTERWARDS)) {
      const ids = new Set(CUSTOMS.find(u => u.key === key)!.years.flatMap(y => y.choices.map(c => c.id)));
      expect(Object.keys(map).sort()).toEqual([...ids].sort());
      expect(new Set(Object.values(map).map(v => v[0])).size).toBeGreaterThanOrEqual(3);
      for (const pick of ids) expect(all('event').some(e => e.id === `sp_custom_${key}_${pick}`)).toBe(true);
    }
  });
  it.each(['give', 'keep'])('when the words run out it asks once; %s', how => {
    const s = newRun({ mode: 'custom', seed: 5, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all')); s.location = 'millbrook';
    s.flags['outing:sit:bridge'] = 'toll'; s.sys.outings = { v: 1, custom: { bridge: { n: 7, at: 0, pick: 'boards' } } } as never; const u = CUSTOMS[0];
    for (let i = 0; i < 16 && !customScene(s, read(s), u); i++) season(s);
    expect(customScene(s, read(s), u)).toBe('ou_custom_bridge_handon');
    apply(s, 'custom.bridge.boards', newCtx({ source: 'test' })); expect(read(s).custom!.bridge.n).toBe(7);
    apply(s, `custom.bridge.${how}`, newCtx({ source: 'test' }));
    let later: string | undefined; for (let i = 0; i < 40; i++) { season(s); later ??= customScene(s, read(s), u); }
    if (how === 'give') expect(later).toBeUndefined(); else { expect(later).toBeTruthy(); expect(later).not.toContain('handon'); }
    for (const x of CUSTOMS) expect(all('event').some(e => e.id === `ou_custom_${x.key}_handon`)).toBe(true);
  });
  it('twelve finished matters still make at most one custom a season, and every one gets its turn', () => {
    const s = newRun({ mode: 'custom', seed: 5, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all')); s.location = 'millbrook'; s.sys.outings = { v: 1 } as never;
    for (const u of CUSTOMS) s.flags[`outing:sit:${u.key}`] = Object.keys(u.years[0].openings)[0];
    expect(CUSTOMS.length).toBe(12); const got = new Set<string>(); const texts = new Set<string>();
    for (let i = 0; i < 100; i++) {
      season(s); const due = CUSTOMS.filter(u => customScene(s, read(s), u)); expect(due.length).toBeLessThanOrEqual(1);
      const u = due[0]; if (!u) continue;
      const scene = customScene(s, read(s), u)!; expect(all('event').some(e => e.id === scene), scene).toBe(true);
      if (lookScene(s, u.mark) !== scene) continue;
      const real = all('event').find(e => e.id === scene)!.choices.filter(c => c.text !== 'Not today'); const step = real[i % real.length] as unknown as { outcomes: { effects: { step: string }[] }[] };
      apply(s, step.outcomes[0].effects[0].step, newCtx({ source: 'test' })); got.add(u.key); texts.add(scene);
    }
    expect(got.size).toBe(12); expect(texts.size).toBeGreaterThan(60);
  });
  it('an apprentice is told the ending was the predecessor’s; whoever ended it is not', () => {
    for (const u of CUSTOMS) for (const k of Object.keys(u.years[0].openings)) {
      expect(u.years[0].before![k], `${u.key}.${k}`).toBeTruthy();
      const s = newRun({ mode: 'custom', seed: 5, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all')); s.location = 'millbrook'; s.flags[`outing:sit:${u.key}`] = k;
      while (seasonName(s) !== u.season) season(s);
      expect(customScene(s, read(s), u)).toBe(`ou_custom_${u.key}_0_before_${k}`);
      s.sys.outings = { v: 1, sit: { done: { [`${u.key}3`]: { pick: k, at: s.clock.turn - 4 } } } } as never;
      expect(customScene(s, read(s), u)).toBe(`ou_custom_${u.key}_0_${k}`);
    }
  });
  it.each(CUSTOMS.map(u => [u.key, u] as const))('%s comes round in its season, tells the next year differently, and a missed year loses nothing', (_k, u) => {
    let s = newRun({ mode: 'custom', seed: 5, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all')); s.location = 'millbrook';
    s.sys.outings = { v: 1 } as never; s.flags[`outing:sit:${u.key}`] = Object.keys(u.years[0].openings)[0];
    const seen: string[] = []; let skipped = false;
    for (let i = 0; i < 40 && seen.length < 4; i++) {
      season(s); s = deserialize(serialize(s, 0)); const scene = customScene(s, read(s), u); if (!scene) continue;
      expect(seasonName(s)).toBe(u.season); expect(all('event').some(e => e.id === scene), scene).toBe(true);
      expect(opportunities(s).some(r => r.id === `custom_${u.key}`)).toBe(true);
      if (seen.length === 1 && !skipped) { skipped = true; continue; }
      if (lookScene(s, u.mark) !== scene) continue;
      expect(s.flags[`scenery:matter_${u.mark}`]).toBe(true);
      const c = u.years[yearOf(seen.length)].choices[0];
      apply(s, `custom.${u.key}.${c.id}`, newCtx({ source: 'test' })); seen.push(scene);
      expect(customScene(s, read(s), u)).toBeUndefined();
    }
    expect(seen.length).toBe(4); expect(new Set(seen).size).toBe(4); expect(skipped).toBe(true);
    expect(new Set(u.later).size).toBe(3);
    expect(seen.map(x => x.split('_')[3])).toEqual(['0', '1', '2', '3']);
  });
});

describe('what bridge day leaves to be seen', () => {
  it.each([['boards', 'scenery:bridge_mended', 'ou_bridge_mark', 'mark.show', 12], ['lamps', 'scenery:custom_bridge_lamps', 'ou_bridge_moths', 'moths.watch', 19]] as const)('%s', (pick, flag, scene, step, hour) => {
    const s = newRun({ mode: 'custom', seed: 5, class: 'wizard', race: 'human', startAge: 16 }, metaFor('all')); s.location = 'millbrook';
    s.flags['outing:sit:bridge'] = 'toll'; s.sys.outings = { v: 1, custom: { bridge: pick === 'boards' ? { n: 0, at: -9 } : { n: 1, at: -9, pick: 'boards' } } } as never; const u = CUSTOMS[0];
    for (let i = 0; i < 16 && !customScene(s, read(s), u); i++) season(s);
    apply(s, `custom.bridge.${pick}`, newCtx({ source: 'test' })); expect(s.flags[flag]).toBe(true);
    advanceMinutes(s, ((hour - calendar(s).hour + 24) % 24) * HOUR); expect(lookScene(s, 'bridge_shallows')).toBe(scene); expect(s.log.some(l => (pick === 'lamps' ? /turns up to them once it is dusk/ : /cut on the underside/).test(l.text))).toBe(true);
    apply(s, `bridge.${step}`, newCtx({ source: 'test' })); expect(lookScene(s, 'bridge_shallows')).not.toBe(scene);
  });
});
