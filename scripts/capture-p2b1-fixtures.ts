/**
 * Real opening-test saves captured BEFORE P2B-2 changed anything (run at 56fa2e0, P2B-1 complete). Never regenerate casually.
 *   npx vite-node scripts/capture-p2b1-fixtures.ts
 */
import { writeFileSync } from 'node:fs';
import { boot } from '../src/core/boot';
import { serialize } from '../src/core/save';
import { advanceMinutes, choiceViews, choose, closeEvent, doAction, HOUR } from '../src/core';
import { newOpeningRun } from '../src/systems/awakening';
import { ensureSpatial, spatial } from '../src/systems/spatial';
import { teacherId } from '../src/systems/morning';
import { metaFor } from '../src/sim/sim';
import type { RunState } from '../src/core/state';

boot();
const OUT = 'src/core/__tests__/saves/opening';
const at = (s: RunState, x: number, y: number, map = 'millbrook') => { ensureSpatial(s); const st = spatial(s)!; st.map = map; st.x = x; st.y = y; };
const must = (s: RunState, id: string, p?: unknown) => { const r = doAction(s, id, p as never); if (!r.ok) throw new Error(`${id}: ${r.msg}`); };
const pick = (s: RunState, part: string) => { const c = choiceViews(s).find(v => v.text.includes(part)); if (!c) throw new Error(`no choice ${part} in ${s.pending?.id}`); choose(s, c.index); if (s.pending?.result) closeEvent(s); };
const talk = (s: RunState) => must(s, 'spatial_talk', { npc: teacherId(s)! });
const save = (name: string, s: RunState) => writeFileSync(`${OUT}/p2b1_${name}.json`, serialize(s, 0));
const lesson = () => {
  const s = newOpeningRun({ seed: 4242 }, metaFor('all')); at(s, 19, 8); must(s, 'opening_wait_awakening'); must(s, 'opening_go_home'); advanceMinutes(s, 3 * HOUR);
  at(s, 4, 6, 'millbrook_school'); talk(s); pick(s, 'Just say hello'); must(s, 'child_lessons'); return s;
};
const day = (s: RunState) => { advanceMinutes(s, 24 * HOUR); at(s, 4, 6, 'millbrook_school'); };
const look = (s: RunState, spot: string, x: number, y: number) => { at(s, x, y, 'millbrook_orchard'); must(s, 'spatial_look', { spot }); };
const equipped = () => { const s = lesson(); pick(s, 'Yes, I would like to'); talk(s); pick(s, 'I am ready'); return s; };
const reported = (part: string) => { const s = equipped(); look(s, 'road_end', 4, 6); choose(s, 0); closeEvent(s); at(s, 4, 6, 'millbrook_school'); talk(s); pick(s, part); return s; };
const l = equipped(); look(l, 'forked_rock', 6, 11); save('look_pending', l);
save('reported_unsure', reported('cannot tell yet'));
const m = reported('look further'); day(m); must(m, 'child_lessons'); pick(m, 'Thank you'); save('acked_more', m);
const k = reported('led somewhere'); day(k); must(k, 'child_lessons'); save('ack_pending', k);
pick(k, 'Thank you'); save('acked', k);
talk(k); save('again_scene_pending', k);
console.log('written');
