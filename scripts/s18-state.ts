/** S18 browser check: saved lives built by player actions alone, printed as save text. Usage: npx vite-node scripts/s18-state.ts <child|grown> */
import { ageYears, doAction, serialize } from '../src/core';
import { ensureBoot, metaFor } from '../src/sim/sim';
import { lesson, meetGuardian, meetTeacher, newChild, settle, tryInterest } from '../src/sim/childDriver';
import { weekOptions } from '../src/systems/morning/week';

ensureBoot();
const s = newChild(4242, 'peasant', metaFor('all'));
meetTeacher(s); meetGuardian(s); lesson(s); tryInterest(s, 'research'); settle(s);
if (process.argv.includes('grown')) {
  for (let i = 0; i < 700 && ageYears(s) < 16; i++) {
    settle(s); const o = weekOptions(s);
    if (!doAction(s, 'child_routine', { lesson: typeof o !== 'string' && o.lessonOffered, until: 'something' }).ok) { lesson(s); settle(s); }
  }
  for (let i = 0; i < 3; i++) { settle(s); if (!s.flags['grown:marked'] && !s.pending) doAction(s, 'spatial_wait', { hours: 1 }); }
  settle(s);
}
process.stdout.write(serialize(s, 1));
