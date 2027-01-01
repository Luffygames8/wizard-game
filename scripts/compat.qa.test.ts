/**
 * QA: saves written by older builds of the integrated game (scripts/qa-saves, made by make-compat-saves.ts at those commits) load into this one without
 * losing anything, and live on for twenty years. The same life, reloaded every season, ends with the same values as the unreloaded one.
 * The second pass ends all twelve town matters by hand (synthetic) so that the yearly customs run alongside an old life.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { advanceMinutes, ageYears, calendar, choiceViews, choose, closeEvent, HOUR, newCtx, type RunState } from '../src/core';
import { boot } from '../src/core/boot';
import { deserialize, serialize } from '../src/core/save';
import { CUSTOMS } from '../src/data/outings/custom.table';
import { customScene } from '../src/systems/outings/custom';
import { apply, lookScene } from '../src/systems/outings/rules';
import { beatById, gate } from '../src/systems/outings/sit';
import { read } from '../src/systems/outings/state';

beforeAll(() => { boot(); });
const DIR = new URL('./qa-saves/', import.meta.url);
const files = readdirSync(DIR).filter(f => f.endsWith('.json'));

const finish = (s: RunState) => {
  for (let i = 0; i < 40 && s.pending; i++) { if (s.pending.result) closeEvent(s); else { const v = choiceViews(s); choose(s, (v.find(c => c.enabled) ?? v[0]).index); } }
  expect(s.pending, 'an event that cannot be answered').toBeFalsy();
};
const season = (s: RunState) => {
  const t = s.clock.turn;
  for (let d = 0; d < 200 && s.clock.turn === t && s.status === 'active'; d++) { finish(s); advanceMinutes(s, 24 * HOUR); }
  if (s.status === 'active') advanceMinutes(s, ((10 - calendar(s).hour + 24) % 24) * HOUR);
  finish(s);
};
/** go to whichever custom is in front this season and take the n-th choice that does anything */
const custom = (s: RunState, n: number): string | undefined => {
  const o = read(s); const u = CUSTOMS.find(x => customScene(s, o, x));
  if (!u) return undefined;
  // a matter waiting at the same spot comes first (by design): answer it, and the custom is there behind it
  for (let i = 0; i < 3 && lookScene(s, u.mark)?.startsWith('ou_sit_'); i++) {
    const b = beatById(read(s).sit!.cur!)!.beat;
    apply(s, `sit.${b.id}.${b.choices.find(c => gate(s, read(s), c.if))!.id}`, newCtx({ source: 'test' })); finish(s);
  }
  expect(lookScene(s, u.mark)).toBe(customScene(s, read(s), u));
  const before = read(s).custom?.[u.key]?.n ?? 0;
  // once there is nothing new it asks whether to hand it on; both answers happen over a long life
  if (customScene(s, o, u) === `ou_custom_${u.key}_handon`) {
    apply(s, `custom.${u.key}.${n % 2 ? 'give' : 'keep'}`, newCtx({ source: 'test' })); finish(s);
    expect(read(s).custom?.[u.key]?.end).toBeTruthy();
    return u.key;
  }
  const picks = [...new Set(u.years.flatMap(y => y.choices.map(c => c.id)))];
  for (let i = 0; i < picks.length; i++) {
    apply(s, `custom.${u.key}.${picks[(n + i) % picks.length]}`, newCtx({ source: 'test' })); finish(s);
    if ((read(s).custom?.[u.key]?.n ?? 0) > before) return u.key;
  }
  throw new Error(`no choice counts for ${u.key}`);
};
const kept = (s: RunState) => ({ age: ageYears(s), turn: s.clock.turn, gold: s.gold, relations: s.relations, flags: s.flags, sys: s.sys, hero: s.hero });

describe.each(files)('%s', file => {
  const text = readFileSync(new URL(file, DIR), 'utf8');

  it('loads with nothing lost', () => {
    const old = JSON.parse(text); const raw = old.run ?? old;
    const now = kept(deserialize(text)) as Record<string, unknown>;
    for (const k of ['gold', 'relations', 'flags', 'sys', 'hero']) expect(now[k], k).toMatchObject(raw[k]);
    expect(deserialize(serialize(deserialize(text), 0))).toEqual(deserialize(text));
  });

  for (const customs of [false, true]) it(`lives twenty more years${customs ? ' with the town customs running' : ''}`, () => {
    let reloaded = deserialize(text); const straight = deserialize(text); const seen = new Set<string>();
    if (customs) for (const s of [reloaded, straight]) {
      s.location = 'millbrook';
      const o = (s.sys.outings ??= { v: 1 }) as { sit?: { done: Record<string, unknown> } };
      for (const u of CUSTOMS) { s.flags[`outing:sit:${u.key}`] ??= Object.keys(u.years[0].openings)[0]; for (const n of [1, 2, 3]) ((o.sit ??= { done: {} }).done[`${u.key}${n}`] ??= { pick: 'x', at: 0 }); }
    }
    for (let i = 0; i < 80 && straight.status === 'active'; i++) {
      for (const s of [straight, reloaded]) { season(s); if (customs && s.status === 'active') { s.location = 'millbrook'; const k = custom(s, i); if (k) seen.add(k); } }
      reloaded = deserialize(serialize(reloaded, 0));
      expect(reloaded.gold).toBeGreaterThanOrEqual(0);
    }
    // compared as values: a key that was present but undefined (an NPC with no faction yet) is written in a different place after a reload
    expect(JSON.parse(serialize(reloaded, 0))).toEqual(JSON.parse(serialize(straight, 0)));
    expect(serialize(straight, 0).length).toBeLessThan(600_000);
    process.stdout.write(`${file}${customs ? ' +customs' : ''}: age ${ageYears(straight)}, ${straight.status}, ${seen.size} customs, ${serialize(straight, 0).length} bytes\n`);
  }, 120_000);
});
