/** Writes a save of an ordinary life newly enrolled at the Ossuary Athenaeum, for s13-verify.mjs: `npx vite-node scripts/make-campus-save.ts -- out.json` */
import { writeFileSync } from 'node:fs';
import { boot } from '../src/core/boot';
import { applyEffects, newCtx, serialize } from '../src/core';
import { newRun } from '../src/core/run';

boot();
const s = newRun({ mode: 'custom', seed: 4, startAge: 16, class: 'wizard', race: 'human' });
for (const a of ['intellect', 'willpower', 'charisma'] as const) s.hero.attrs[a] = 24;
applyEffects(s, [{ op: 'enroll', academy: 'ossuary_athenaeum' }], newCtx());
s.location = 'duskhallow'; s.pending = undefined; s.queue = [];
writeFileSync(process.argv[process.argv.length - 1], serialize(s, Date.now()));
