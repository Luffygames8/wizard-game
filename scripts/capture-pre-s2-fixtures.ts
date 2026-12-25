/**
 * Real opening-test saves captured BEFORE S2 "People of Millbrook" changed anything (run at 7409a39, the accepted S1 build). Never regenerate casually.
 *   npx vite-node scripts/capture-pre-s2-fixtures.ts
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { boot } from '../src/core/boot';
import { serialize } from '../src/core/save';
import { addRel, advanceMinutes, calendar, choiceViews, choose, closeEvent, doAction, HOUR } from '../src/core';
import { ensureSpatial, spatial } from '../src/systems/spatial';
import { newOpeningRun, awakeningState } from '../src/systems/awakening';
import { guardianId, teacherId, voiceOf } from '../src/systems/morning';
import { metaFor } from '../src/sim/sim';
import type { RunState } from '../src/core/state';

boot();
const META = metaFor('all');
const OUT = 'src/core/__tests__/saves/pre_s2';
mkdirSync(OUT, { recursive: true });
const save = (name: string, s: RunState) => writeFileSync(`${OUT}/${name}.json`, serialize(s, 0));
const at = (s: RunState, x: number, y: number, map = 'millbrook') => { ensureSpatial(s); const t = spatial(s)!; t.map = map; t.x = x; t.y = y; };
const ok = (s: RunState, id: string, p?: unknown) => { const r = doAction(s, id, p); if (!r.ok) throw new Error(`${id}: ${r.msg}`); };
const step = (s: RunState, part: string) => { const c = choiceViews(s).find(v => v.text.includes(part)); if (!c) throw new Error(`no choice ${part} in ${s.pending?.id}`); choose(s, c.index); };
const pick = (s: RunState, part: string) => { step(s, part); if (s.pending?.result) closeEvent(s); };
const talk = (s: RunState, id: string) => ok(s, 'spatial_talk', { npc: id });
const until = (s: RunState, hour: number) => advanceMinutes(s, ((hour - calendar(s).hour + 24) % 24) * HOUR);
const morning = (family?: string, seed = 4242) => { const s = newOpeningRun({ seed, family }, META); at(s, 19, 8); ok(s, 'opening_wait_awakening'); ok(s, 'opening_go_home'); return s; };
const lesson = (s: RunState) => { at(s, 4, 6, 'millbrook_school'); ok(s, 'child_lessons'); };
const meet = (s: RunState) => { until(s, 8); talk(s, teacherId(s)!); pick(s, 'Just say hello'); };
const nextDay = (s: RunState) => { advanceMinutes(s, 24 * HOUR); until(s, 8); ensureSpatial(s); };

// the guardian spoken to, the awakening not yet told or witnessed (missed ceremony) and the repeatable scene open
const g = newOpeningRun({ seed: 4242 }, META); at(g, 15, 16); ok(g, 'opening_wait_awakening'); ok(g, 'opening_go_home');
talk(g, guardianId(g)!); pick(g, 'Quiet'); talk(g, guardianId(g)!); save('guardian_again_open', g);
// teacher met, orchard declined, nothing else
const t = morning(); meet(t); until(t, 8); lesson(t); pick(t, 'No, not me'); save('orchard_declined', t);
// poor households: the schooling drawn before S2 (temple or home) with the practice it gave
for (const family of ['destitute', 'peasant']) {
  const seen = new Set<string>();
  for (let seed = 1; seed < 40 && seen.size < 2; seed++) {
    const p = morning(family, seed); meet(p); until(p, 8); lesson(p); pick(p, 'No, not me');
    const id = (p.sys.childhood as { schooling: string }).schooling;
    if (seen.has(id)) continue; seen.add(id);
    for (let i = 0; i < 3; i++) { nextDay(p); lesson(p); }
    save(`${family}_${id}`, p);
  }
}
const b = morning('burgher'); meet(b); lesson(b); pick(b, 'No, not me'); save('burgher_village_school', b);
// an S1 activity half-way through, and a relationship already above the new routine ceiling
const a = morning(); meet(a); until(a, 15);
const c = awakeningState(a)!.peers.find(id => voiceOf(a, id) === 'curious')!;
talk(a, c); if (a.pending!.id.startsWith('m_peer')) { pick(a, 'No. Keep'); talk(a, c); }
pick(a, 'The mill wheel'); pick(a, 'More water'); save('wheel_open', a);
addRel(a, c, 75 - (a.relations[c]?.value ?? 0)); save('relation_above_60', a);
console.log('written');
