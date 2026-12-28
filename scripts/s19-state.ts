/** A grown life of the integrated rules standing before a fight, for the browser checks: `-- <event id> [companion]`. */
import { serialize, startEvent } from '../src/core';
import { newOpeningRun } from '../src/systems/awakening/opening';
import { ensureBoot, metaFor } from '../src/sim/sim';

ensureBoot();
const event = process.argv.slice(2).filter(a => a !== '--')[0] ?? 'dg_wb_grave_goods';
const s = newOpeningRun({ seed: 4242, family: 'peasant' }, metaFor('all'));
s.runId = 's19'; s.hero.ageSeasons = 90; s.queue = []; delete s.pending;
s.res.health = { cur: 60, max: 60 }; s.hero.attrs.might = 8; s.hero.attrs.agility = 8;
s.sys.fight = undefined;
startEvent(s, event);
process.stdout.write(serialize(s, 1));
