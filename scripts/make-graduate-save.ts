/** A save of an Ossuary graduate (the S13 test career, then two seasons), with one piece of specialist work offered, for s14-verify.mjs. */
import { writeFileSync } from 'node:fs';
import { applyEffects, newCtx, serialize } from '../src/core';
import { career, student } from '../src/systems/institutions/campus.testkit';
import { campusOf } from '../src/systems/institutions/campus';
import { st } from '../src/systems/institutions/state';

const s = career(student(101, 16, 9), { path: 'archivists' });
if (!campusOf(s)?.left || !st(s).graduated.length) throw new Error('no graduate');
s.pending = undefined; s.queue = [];
applyEffects(s, [{ op: 'offerContract', contract: 'oss_c_record' }], newCtx());
writeFileSync(process.argv.at(-1)!, serialize(s, Date.now()));
