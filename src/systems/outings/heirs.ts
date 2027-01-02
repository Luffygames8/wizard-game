/**
 * The town goes on. When one of the people the hero deals with in Millbrook dies of old age, someone raised beside them takes up the same place two
 * seasons later: the same record (so stall, hours, jobs and stories carry on), a new person in it who knows the hero only a little.
 * Grown or not, New Life only.
 */
import { find, isOpeningLife, log, type RunState } from '../../core';
import { FOLK } from '../../data/outings/folk.table';
import { GROWN_PATH } from '../../data/outings/temper.grown.content';

/** how long a place stands empty */
const EMPTY = 2;
/** names alternate by generation, so nobody grows up at the elbow of their own name */
const CORE = [
  { key: 'odo', id: 'hl_miller_odo', names: ['Odo Brakes', 'Odo Brakes the Younger'], keeps: 'the mill and the stall' },
  { key: 'hollis', id: 'hl_reeve_hollis', names: ['Reeve Martha Hollis', 'Reeve Ada Hollis'], keeps: 'the town seal' },
  { key: 'wren', id: 'hl_herbalist_wren', names: ['Wren Ashby', 'Wren Ashby the Younger'], keeps: 'the garden' },
  { key: 'bramble', id: 'hl_tamer_bramble', names: ['Old Bramble Kettering', 'Young Bramble Kettering'], keeps: 'the goats' },
];

export function succeedTown(s: RunState) {
  if (!isOpeningLife(s) || s.status !== 'active') return;
  const folk = FOLK.flatMap(f => { const id = s.flags[`folk:${f.key}`]; return typeof id === 'string' ? [{ key: f.key, id, names: [f.name, `${f.name} the Younger`], keeps: 'the same work', role: f.role }] : []; });
  const taught = (s.sys.social as { appr?: Record<string, unknown> } | undefined)?.appr ?? {};
  for (const p of [...CORE.map(c => ({ ...c, role: find('npc', c.id)?.role })), ...folk]) {
    const n = s.npcs[p.id];
    // one who was the hero's apprentice stays dead: their place in the lineage is a record, not a post to fill
    if (!n || n.alive || n.diedTurn === undefined || taught[p.id] || s.clock.turn < n.diedTurn + EMPTY) continue;
    const before = n.name, name = before === p.names[1] ? p.names[0] : p.names[1];
    n.alive = true; n.name = name; n.bornTurn = s.clock.turn - 24 * 4; n.young = false; delete n.diedTurn;
    n.location = 'millbrook'; if (p.role) n.role = p.role;
    delete n.mentor; delete n.generation; delete n.traits; delete n.traitsRolled;
    // they have heard of you: a little of the old feeling, none of the quarrels or the private ties
    const rel = s.relations[p.id];
    if (rel) { rel.value = Math.max(0, Math.min(20, Math.round(rel.value / 3))); rel.loyalty = 0; rel.tags = []; rel.lastTurn = s.clock.turn; }
    for (const f of ['trust', 'told']) delete s.flags[`outing:heard:${f}_${p.key}`];
    s.flags[`outing:heard:mend_${p.key}`] = 'heir';   // what was done to the one before is not held by this one
    if (s.flags.custodian === p.id) delete s.flags.custodian;
    if (s.flags.duel_challenge === p.id) delete s.flags.duel_challenge;
    for (const k of Object.keys(s.flags)) if (k === `vouch:${p.id}` || k.startsWith(`know:${p.id}:`)) delete s.flags[k];
    if (CORE.some(c => c.key === p.key)) {
      s.flags[`outing:heard:new_${p.key}`] = 'due';
      // what was shared with the one before is not this one's to remember
      delete s.flags[`outing:story:${p.key}`]; delete s.flags[`outing:chapter:${p.key}`];
      for (const [way, g] of Object.entries(GROWN_PATH)) if (g.npc === p.id) s.flags[`temper:after:${way}`] = 'heir';
    }
    if (p.key === 'hollis') { delete s.flags['outing:heard:retire']; delete s.flags['outing:heard:retire_told']; }
    if (s.location === 'millbrook') log(s, `${name}, who grew up at ${before}’s elbow, has taken over ${p.keeps}.`, 'info');
  }
}

/** the core person here whose place has newly changed hands and has not been spoken with about it */
export const newcomerKey = (s: RunState, npc: string) => CORE.find(c => c.id === npc && s.flags[`outing:heard:new_${c.key}`] === 'due')?.key;
export const heirId = (key: string) => CORE.find(c => c.key === key)?.id;
