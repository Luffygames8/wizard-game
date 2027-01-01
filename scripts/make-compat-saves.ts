/**
 * QA: writes saves made by THIS checkout's own code, for loading into a newer build (scripts/compat.qa.test.ts). Copy into an older checkout and run
 * `npx vite-node scripts/make-compat-saves.ts <outDir> <label>`. One child of twelve and one adult of nineteen, both lived by player actions only.
 */
import { writeFileSync } from 'node:fs';
import { boot } from '../src/core/boot';
import { ageYears } from '../src/core';
import { serialize } from '../src/core/save';
import { lesson, liveOneWeek, meetGuardian, meetTeacher, newChild, settle } from '../src/sim/childDriver';
import { metaFor } from '../src/sim/sim';

const [out, label] = process.argv.slice(2);
boot();
const s = newChild(7, 'peasant', metaFor('all'));
meetTeacher(s); meetGuardian(s); lesson(s);
const grow = (to: number) => { for (let w = 0; w < 900 && ageYears(s) < to && s.status === 'active'; w++) { settle(s); liveOneWeek(s, 'magic', true); } settle(s); };
grow(12); writeFileSync(`${out}/${label}-child.json`, serialize(s, 0));
grow(19); writeFileSync(`${out}/${label}-adult.json`, serialize(s, 0));
process.stdout.write(`${label}: age ${ageYears(s)} turn ${s.clock.turn} status ${s.status}\n`);
