/** An adult smith with no forge and no money, in a town with a public one, with a patron and somebody in the same trade, for s16-verify.mjs. */
import { writeFileSync } from 'node:fs';
import { boot } from '../src/core/boot';
import { newRun, serialize } from '../src/core';
import { mark, st } from '../src/systems/career/state';

boot();
const s = newRun({ mode: 'custom', seed: 16, startAge: 24, class: 'blacksmith', race: 'human' });
s.flags['opening:life'] = true; s.flags['grown:marked'] = true; s.flags.forge = 0; s.gold = 30; s.location = 'duskhallow';
for (const k of ['a', 'b']) for (let i = 0; i < 3; i++) mark(s, 'smithing', k, 3);
const who = (id: string, name: string) => { s.npcs[id] = { id, name, race: 'human', role: 'trader', location: s.location, morality: 5, honor: 10, skills: {}, values: [], personality: [], likes: [], alive: true, generated: true, seed: 1, bornTurn: s.clock.turn - 140 }; };
who('p', 'Hollis'); who('r', 'Bram'); who('c', 'Wren');
const C = st(s);
C.people.p = { jobs: 2, good: 2, last: s.clock.turn, craft: 'smithing' };
C.people.c = { jobs: 1, good: 1, last: s.clock.turn, craft: 'smithing' };
s.relations.c = { value: 30, loyalty: 0, lastTurn: 0, tags: [] };
C.patron = { npc: 'p', craft: 'smithing', since: s.clock.turn, sum: 12, declines: 0 };
C.rivals = { smithing: { npc: 'r', base: 2, cap: 3, since: s.clock.turn, regard: 1 } };
s.pending = undefined; s.queue = [];
writeFileSync(process.argv.at(-1)!, serialize(s, Date.now()));
