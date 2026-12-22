/**
 * Real opening-test saves captured BEFORE P2A-2 changed gameplay (run at 5e3c581, the P2A-1 closeout). Never regenerate casually.
 *   npx vite-node scripts/capture-p2a1-fixtures.ts
 */
import { writeFileSync } from 'node:fs';
import { boot } from '../src/core/boot';
import { serialize } from '../src/core/save';
import { choiceViews, choose, closeEvent, doAction } from '../src/core';
import { newOpeningRun } from '../src/systems/awakening';
import { ensureSpatial, spatial } from '../src/systems/spatial';
import { teacherId, witnessPeerId } from '../src/systems/morning';
import { metaFor } from '../src/sim/sim';
import type { RunState } from '../src/core/state';

boot();
const OUT = 'src/core/__tests__/saves/opening';
const at = (s: RunState, x: number, y: number) => { ensureSpatial(s); const st = spatial(s)!; st.map = 'millbrook'; st.x = x; st.y = y; };
const must = (s: RunState, id: string, p?: unknown) => { const r = doAction(s, id, p as never); if (!r.ok) throw new Error(`${id}: ${r.msg}`); };
const pick = (s: RunState, part: string) => { const c = choiceViews(s).find(v => v.text.includes(part))!; choose(s, c.index); if (s.pending?.result) closeEvent(s); };
const talk = (s: RunState, id: string) => must(s, 'spatial_talk', { npc: id });
const save = (name: string, s: RunState) => writeFileSync(`${OUT}/p2a1_${name}.json`, serialize(s, 0));
const s = newOpeningRun({ seed: 4242 }, metaFor('all')); at(s, 19, 8); must(s, 'opening_wait_awakening'); must(s, 'opening_go_home');
at(s, 15, 6); save('morning', s);                       // standing where the schoolroom sign will be
talk(s, witnessPeerId(s)!); save('asked_pending', s); pick(s, 'Yes, tell them');
talk(s, teacherId(s)!); pick(s, 'It is true'); save('met_no_lesson', s);
must(s, 'child_lessons'); save('orchard_pending', s); pick(s, 'Let me think'); save('lesson_taken', s);
console.log('written');
