/**
 * The town goes on. When one of the people the hero deals with in Millbrook dies of old age, someone raised beside them takes up the same place two
 * seasons later: the same record (so stall, hours, jobs and stories carry on), a new person in it who knows the hero only a little.
 * Grown or not, New Life only.
 */
import { isOpeningLife, log, type RunState } from '../../core';
import { FOLK } from '../../data/outings/folk.table';

/** how long a place stands empty */
const EMPTY = 2;
const CORE = [
  { key: 'odo', id: 'hl_miller_odo', name: 'Odo Brakes the Younger', keeps: 'the mill and the stall' },
  { key: 'hollis', id: 'hl_reeve_hollis', name: 'Reeve Ada Hollis', keeps: 'the town seal' },
  { key: 'wren', id: 'hl_herbalist_wren', name: 'Wren Ashby the Younger', keeps: 'the garden' },
  { key: 'bramble', id: 'hl_tamer_bramble', name: 'Young Bramble Kettering', keeps: 'the goats' },
];

export function succeedTown(s: RunState) {
  if (!isOpeningLife(s) || s.status !== 'active') return;
  const folk = FOLK.flatMap(f => { const id = s.flags[`folk:${f.key}`]; return typeof id === 'string' ? [{ key: f.key, id, name: `${f.name} the Younger`, keeps: 'the same work' }] : []; });
  for (const p of [...CORE, ...folk]) {
    const n = s.npcs[p.id];
    if (!n || n.alive || n.diedTurn === undefined || s.clock.turn < n.diedTurn + EMPTY) continue;
    const before = n.name;
    n.alive = true; n.name = p.name; n.bornTurn = s.clock.turn - 24 * 4; n.young = false; delete n.diedTurn;
    if (n.role === 'retired' && p.key === 'hollis') n.role = 'noble';
    // they have heard of you: a little of the old feeling, none of the quarrels
    const rel = s.relations[p.id];
    if (rel) { rel.value = Math.max(0, Math.min(20, Math.round(rel.value / 3))); rel.loyalty = 0; rel.tags = []; rel.lastTurn = s.clock.turn; }
    for (const f of ['trust', 'mend', 'told']) delete s.flags[`outing:heard:${f}_${p.key}`];
    if (CORE.some(c => c.key === p.key)) s.flags[`outing:heard:new_${p.key}`] = 'due';
    if (p.key === 'hollis') { delete s.flags['outing:heard:retire']; delete s.flags['outing:heard:retire_told']; }
    if (s.location === 'millbrook') log(s, `${p.name}, who grew up at ${before}’s elbow, has taken over ${p.keeps}.`, 'info');
  }
}

/** the core person here whose place has newly changed hands and has not been spoken with about it */
export const newcomerKey = (s: RunState, npc: string) => CORE.find(c => c.id === npc && s.flags[`outing:heard:new_${c.key}`] === 'due')?.key;
export const heirId = (key: string) => CORE.find(c => c.key === key)?.id;
