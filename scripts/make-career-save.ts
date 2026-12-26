/** A save of an underworld-born adult of 16 standing in Duskhallow, not yet a student, for s13-career.mjs. No attribute, rank or item is set by hand. */
import { writeFileSync } from 'node:fs';
import { boot } from '../src/core/boot';
import { doAction, get, serialize } from '../src/core';
import { newRun } from '../src/core/run';
import { metaFor } from '../src/sim/sim';

boot();
const s = newRun({ mode: 'custom', seed: Number(process.argv.at(-2)), startAge: 16, class: 'wizard', race: 'wight', attrBuy: { intellect: 3, willpower: 3 } }, metaFor('all'));
const prev: Record<string, string | null> = { [s.location]: null }, q = [s.location];
while (q.length) { const a = q.shift()!; for (const b of Object.keys(get('location', a).connections ?? {})) if (!(b in prev)) { prev[b] = a; q.push(b); } }
const road: string[] = [];
for (let x: string | null = 'duskhallow'; x && x !== s.location; x = prev[x] ?? null) road.unshift(x);
for (const to of road) { s.pending = undefined; s.queue = []; const r = doAction(s, 'travel', { to }); if (!r.ok) throw new Error(r.msg); }
s.pending = undefined; s.queue = [];
writeFileSync(process.argv.at(-1)!, serialize(s, Date.now()));
