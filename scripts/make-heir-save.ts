/** QA: saves for scripts/keymoments.mjs, made from committed old saves: one life with a victory pending and a grown apprentice (state set by hand). */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { endRun, openTrack, setNpcAge } from '../src/core';
import { boot } from '../src/core/boot';
import { deserialize, serialize } from '../src/core/save';
import { takeApprentice } from '../src/systems/social/lineage';

const out = process.argv[2]; mkdirSync(out, { recursive: true });
boot();
const s = deserialize(readFileSync(new URL('./qa-saves/c189354-adult.json', import.meta.url), 'utf8'));
s.location = 'millbrook';
openTrack(s, 'martial', 'martial').rank = 7;
const n = takeApprentice(s)!; n.young = false; setNpcAge(s, n, 24); n.location = 'millbrook';
endRun(s, 'win', 'archmage');
writeFileSync(`${out}/heir.json`, serialize(s));
process.stdout.write(`${n.name}\n`);
