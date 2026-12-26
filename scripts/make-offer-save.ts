/** Writes a save of an opening-test child who holds offers of a place, for s11-verify.mjs: `npx vite-node scripts/make-offer-save.ts -- out.json` */
import { writeFileSync } from 'node:fs';
import { boot } from '../src/core/boot';
import { advanceMinutes, calendar, doAction, HOUR, serialize } from '../src/core';
import { metaFor } from '../src/sim/sim';
import { newOpeningRun } from '../src/systems/awakening';
import { ensureSpatial, spatial } from '../src/systems/spatial';
import { deliver } from '../src/systems/institutions/intake';

boot();
const s = newOpeningRun({ seed: 3 }, metaFor('all')); ensureSpatial(s); Object.assign(spatial(s)!, { map: 'millbrook', x: 19, y: 8 });
doAction(s, 'opening_wait_awakening'); doAction(s, 'opening_go_home'); advanceMinutes(s, ((10 - calendar(s).hour + 24) % 24) * HOUR);
s.pending = undefined; s.queue = [];
s.flags['assessment:news'] = true;
s.sys.assessment = { v: 1, results: [{ turn: s.clock.turn, day: 0, letters: { research: 'C', magic: 'B' }, composite: 60, place: 100, of: 50000, published: true }] };
deliver(s, 'royal_arcanum'); s.pending = undefined; s.queue = [];
writeFileSync(process.argv[process.argv.length - 1], serialize(s, Date.now()));
