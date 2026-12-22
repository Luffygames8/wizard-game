/**
 * Real opening-test saves captured BEFORE P2A-1 changed anything (run at 5f9aa71, the P1B head): the regression net for continuing and rolling back opening lives.
 *   npx vite-node scripts/capture-p1b-fixtures.ts [outDir] [prefix]
 * `p1_*` fixtures were captured the same way from a worktree at 7eebe2b (the P1 build, without the wait action). Never regenerate casually.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { boot } from '../src/core/boot';
import { serialize } from '../src/core/save';
import { advanceMinutes, HOUR } from '../src/core/clock';
import { newOpeningRun } from '../src/systems/awakening';
import { ensureSpatial, spatial } from '../src/systems/spatial';
import { metaFor } from '../src/sim/sim';
import type { RunState } from '../src/core/state';

boot();
const OUT = process.argv[2] ?? 'src/core/__tests__/saves/opening'; const PRE = process.argv[3] ?? 'p1b';
mkdirSync(OUT, { recursive: true });
const at = (s: RunState, x: number, y: number) => { ensureSpatial(s); const st = spatial(s)!; st.map = 'millbrook'; st.x = x; st.y = y; };
const save = (name: string, s: RunState) => writeFileSync(`${OUT}/${PRE}_${name}.json`, serialize(s, 0));
const open = () => newOpeningRun({ seed: 4242 }, metaFor('all'));
{ const s = open(); at(s, 19, 8); save('before_midnight', s); advanceMinutes(s, 6 * HOUR); save('attended', s); advanceMinutes(s, 6 * HOUR); save('attended_morning', s); }
{ const s = open(); at(s, 15, 16); advanceMinutes(s, 6 * HOUR); save('missed', s); }
console.log('written', OUT, PRE);
