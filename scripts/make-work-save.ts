/** An adult in an opening-test life holding one of each kind of work, with a piece forged that answers the commission, for s15-verify.mjs. */
import { writeFileSync } from 'node:fs';
import { boot } from '../src/core/boot';
import { applyEffects, deed, newCtx, newRun, openTrack, serialize } from '../src/core';
import { addGear, makeGear } from '../src/systems/smithing/state';

boot();
const s = newRun({ mode: 'custom', seed: 15, startAge: 30, class: 'wizard', race: 'human' });
s.flags['opening:life'] = true; s.flags['grown:marked'] = true;
openTrack(s, 'research', 'research').rank = 3; openTrack(s, 'tamer', 'bond').rank = 2;
for (const k of ['forge', 'contract', 'exam']) deed(s, { craft: 'smithing', kind: k, diff: 2 });
const people = [['cw_c_watch_coat', 'c_watch_coat', 'Hollis'], ['cw_k_mill_horse', 'k_mill_horse', 'Oda'], ['cw_q_sick_well', 'q_sick_well', 'Wren']] as const;
for (const [, opp, name] of people) {
  const id = `w_${opp}`;
  s.npcs[id] = { id, name, race: 'human', role: 'trader', location: s.location, morality: 5, honor: 10, skills: {}, values: [], personality: [], likes: [], alive: true, generated: true, seed: 1, bornTurn: s.clock.turn - 140 };
  applyEffects(s, [{ op: 'careerTake', id: opp }], newCtx({ npc: id }));
}
addGear(s, makeGear(s, 'leather_cap', { forgedBy: 'hero' })!);
s.pending = undefined; s.queue = [];
writeFileSync(process.argv.at(-1)!, serialize(s, Date.now()));
