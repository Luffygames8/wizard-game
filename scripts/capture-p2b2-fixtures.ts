/**
 * Real opening-test saves captured BEFORE the P2B-2 closeout changed anything (run at a507c20). Never regenerate casually.
 *   npx vite-node scripts/capture-p2b2-fixtures.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { boot } from '../src/core/boot';
import { deserialize, serialize } from '../src/core/save';
import { advanceMinutes, calendar, choiceViews, choose, closeEvent, doAction, HOUR } from '../src/core';
import { ensureSpatial, spatial } from '../src/systems/spatial';
import '../src/systems/morning';
import type { RunState } from '../src/core/state';

boot();
const OUT = 'src/core/__tests__/saves/opening';
const base = () => deserialize(readFileSync(`${OUT}/p2b1_acked.json`, 'utf8'));
const save = (name: string, s: RunState) => writeFileSync(`${OUT}/p2b2_${name}.json`, serialize(s, 0));
const pick = (s: RunState, part: string) => { const c = choiceViews(s).find(v => v.text.includes(part)); if (!c) throw new Error(`no choice ${part} in ${s.pending?.id}`); choose(s, c.index); if (s.pending?.result) closeEvent(s); };
const lesson = (s: RunState) => {
  advanceMinutes(s, 24 * HOUR); advanceMinutes(s, ((8 - calendar(s).hour + 24) % 24) * HOUR); ensureSpatial(s); const t = spatial(s)!; t.map = 'millbrook_school'; t.x = 4; t.y = 6;
  const r = doAction(s, 'child_lessons'); if (!r.ok) throw new Error(r.msg);
};
const a = base(); lesson(a); save('ask_pending', a);
for (const [name, part] of [['allowed_named', 'say it was me'], ['allowed_unnamed', 'leave my name out'], ['refused', 'between us']] as const) { const s = base(); lesson(s); pick(s, part); save(name, s); }
const m = base(); lesson(m); pick(m, 'say it was me'); lesson(m); save('mention_pending', m);
pick(m, 'Listen'); save('heard', m);
console.log('written');
