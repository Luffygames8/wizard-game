/**
 * Real opening-test saves captured BEFORE S1 "After school" changed anything (run at 78f6646). Never regenerate casually.
 *   npx vite-node scripts/capture-pre-s1-fixtures.ts
 */
import { writeFileSync } from 'node:fs';
import { boot } from '../src/core/boot';
import { serialize } from '../src/core/save';
import { advanceMinutes, calendar, choiceViews, choose, closeEvent, doAction, HOUR } from '../src/core';
import { ensureSpatial, spatial } from '../src/systems/spatial';
import { newOpeningRun } from '../src/systems/awakening';
import { teacherId, witnessPeerId } from '../src/systems/morning';
import { metaFor } from '../src/sim/sim';
import type { RunState } from '../src/core/state';

boot();
const META = metaFor('all');
const OUT = 'src/core/__tests__/saves/pre_s1';
const save = (name: string, s: RunState) => writeFileSync(`${OUT}/${name}.json`, serialize(s, 0));
const at = (s: RunState, x: number, y: number, map = 'millbrook') => { ensureSpatial(s); const t = spatial(s)!; t.map = map; t.x = x; t.y = y; };
const ok = (s: RunState, id: string, p?: unknown) => { const r = doAction(s, id, p); if (!r.ok) throw new Error(`${id}: ${r.msg}`); };
const pick = (s: RunState, part: string) => { const c = choiceViews(s).find(v => v.text.includes(part)); if (!c) throw new Error(`no choice ${part} in ${s.pending?.id}`); choose(s, c.index); if (s.pending?.result) closeEvent(s); };
const until = (s: RunState, hour: number) => advanceMinutes(s, ((hour - calendar(s).hour + 24) % 24) * HOUR);
const morning = () => { const s = newOpeningRun({ seed: 4242 }, META); at(s, 19, 8); ok(s, 'opening_wait_awakening'); ok(s, 'opening_go_home'); return s; };
const lesson = (s: RunState) => { at(s, 4, 6, 'millbrook_school'); ok(s, 'child_lessons'); };
const nextDay = (s: RunState) => { advanceMinutes(s, 24 * HOUR); until(s, 8); ensureSpatial(s); };

// the witness asked, the question still open
const w = morning(); ok(w, 'spatial_talk', { npc: witnessPeerId(w)! }); save('witness_pending', w);
// met the teacher, afternoon of the first day
const a = morning(); ok(a, 'spatial_talk', { npc: teacherId(a)! }); pick(a, 'Just say hello'); until(a, 15); save('first_afternoon', a);
// five lessons taken on five days: practice and XP already accumulated under the old amounts
const b = morning(); ok(b, 'spatial_talk', { npc: teacherId(b)! }); pick(b, 'Just say hello'); until(b, 8); lesson(b); pick(b, 'No, not me');
for (let i = 0; i < 4; i++) { nextDay(b); lesson(b); }
save('five_lessons', b);
console.log('written');
