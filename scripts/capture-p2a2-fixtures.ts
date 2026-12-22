/**
 * Real opening-test saves captured BEFORE P2B-1 changed gameplay (run at 0aa6b68, the P2A-2 closeout). Never regenerate casually.
 *   npx vite-node scripts/capture-p2a2-fixtures.ts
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
const save = (name: string, s: RunState) => writeFileSync(`${OUT}/p2a2_${name}.json`, serialize(s, 0));
const lesson = () => {
  const s = newOpeningRun({ seed: 4242 }, metaFor('all')); at(s, 19, 8); must(s, 'opening_wait_awakening'); must(s, 'opening_go_home'); advanceMinutes(s, 3 * HOUR);
  at(s, 4, 6, 'millbrook_school'); talk(s); pick(s, 'Just say hello'); must(s, 'child_lessons'); return s;
};
const q = lesson(); save('orchard_pending', q);
for (const [name, answer] of [['accepted', 'Yes, I would like to'], ['declined', 'No, not me'], ['later', 'Let me think']] as const) { const s = lesson(); pick(s, answer); save(name, s); }
const a = lesson(); pick(a, 'Yes, I would like to'); talk(a); save('accepted_scene_pending', a);
const d = lesson(); pick(d, 'No, not me'); talk(d); save('reconsider_scene_pending', d);
const r = lesson(); pick(r, 'Yes, I would like to'); talk(r); choose(r, choiceViews(r)[0].index); save('accepted_result_open', r);
console.log('written');
