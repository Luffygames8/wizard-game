/** QA: one save per town custom for scripts/customs-route.mjs: an old grown life, that custom's matter ended (synthetic flag), in its season at ten. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { advanceMinutes, calendar, choiceViews, choose, closeEvent, HOUR, seasonName, type RunState } from '../src/core';
import { boot } from '../src/core/boot';
import { deserialize, serialize } from '../src/core/save';
import { CUSTOMS } from '../src/data/outings/custom.table';
import { customScene } from '../src/systems/outings/custom';
import { read } from '../src/systems/outings/state';
import { at } from '../src/sim/childDriver';

const out = process.argv[2]; mkdirSync(out, { recursive: true });
boot();
const text = readFileSync(new URL('./qa-saves/c189354-adult.json', import.meta.url), 'utf8');
const finish = (s: RunState) => { for (let i = 0; i < 40 && s.pending; i++) { if (s.pending.result) closeEvent(s); else { const v = choiceViews(s); choose(s, (v.find(c => c.enabled) ?? v[0]).index); } } };
for (const u of CUSTOMS) {
  const s = deserialize(text);
  s.flags[`outing:sit:${u.key}`] = Object.keys(u.years[0].openings)[0];
  const o = (s.sys.outings ??= { v: 1 }) as { sit?: { done: Record<string, unknown> } };
  for (const n of [1, 2, 3]) (o.sit ??= { done: {} }).done[`${u.key}${n}`] = { pick: 'x', at: 0 };
  for (let i = 0; i < 400 && seasonName(s) !== u.season; i++) { finish(s); advanceMinutes(s, 24 * HOUR); }
  finish(s); advanceMinutes(s, ((10 - calendar(s).hour + 24) % 24) * HOUR); finish(s);
  s.location = 'millbrook'; at(s, 'millbrook', 19, 19);
  if (!customScene(s, read(s), u)) throw new Error(`${u.key} is not due`);
  writeFileSync(`${out}/${u.key}.json`, serialize(s));
}
process.stdout.write(CUSTOMS.map(u => `${u.key}\t${u.title}\n`).join(''));
