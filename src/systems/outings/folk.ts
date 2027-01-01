/**
 * People a finished matter leaves in town (src/data/outings/folk.table.ts). Who is here follows from the ending flags alone, so older saves and apprentices
 * get them too. Flags: `folk:<key>` the person's id, `folk:<key>:since` when they settled, `folk:<key>:said` what their one question was answered.
 */
import { calendar, seasonName, withDerivedRng, type RunState } from '../../core';
import { FOLK, type Folk } from '../../data/outings/folk.table';
import { generateNpc } from '../social/npcs';

const ending = (s: RunState, f: Folk) => { const e = s.flags[`outing:sit:${f.thread}`]; return typeof e === 'string' && f.endings.includes(e) ? e : undefined; };
const idOf = (s: RunState, f: Folk) => { const id = s.flags[`folk:${f.key}`]; return typeof id === 'string' && s.npcs[id]?.alive && s.npcs[id].location === 'millbrook' ? id : undefined; };

/** Give each person whose matter has ended a place among the town's people, once. */
export function settleFolk(s: RunState) {
  for (const f of FOLK) {
    if (!ending(s, f) || s.flags[`folk:${f.key}`]) continue;
    s.flags[`folk:${f.key}`] = withDerivedRng(s, `outings:folk:${f.key}`, () => {
      const n = generateNpc(s, { location: 'millbrook', age: 24 }); n.name = f.name; n.young = false; n.role = f.role; n.class = undefined; return n.id;
    });
    s.flags[`folk:${f.key}:since`] = s.clock.turn;
  }
}

/** Those standing on the town map just now: by day, and in summer only for one who lives away. */
export function folkStanding(s: RunState): { at: Folk['at']; id: string }[] {
  const h = calendar(s).hour; if (h < 9 || h >= 18) return [];
  return FOLK.flatMap(f => {
    const e = ending(s, f), id = idOf(s, f);
    return e && id && (!f.summers?.includes(e) || seasonName(s) === 'summer') ? [{ at: f.at, id }] : [];
  });
}

/** Whether their one question is ready: two seasons after they settled, and not yet answered. */
export const folkAsking = (s: RunState, f: Folk) => !s.flags[`folk:${f.key}:said`] && s.clock.turn >= Number(s.flags[`folk:${f.key}:since`] ?? 0) + 2;

/** What this person says when spoken to. */
export function folkTalk(s: RunState, npc: string): string | undefined {
  const f = FOLK.find(x => s.flags[`folk:${x.key}`] === npc); const e = f && ending(s, f); if (!f || !e) return undefined;
  if (folkAsking(s, f)) return `ou_folk_${f.key}_ask`;
  const season = seasonName(s) as keyof Folk['seasons'], said = s.flags[`folk:${f.key}:said`];
  // every other season the talk turns on what came of things; the rest of the year it is the weather and their own work
  if (season === 'spring' || season === 'autumn') return said ? `ou_folk_${f.key}_said_${said}` : `ou_folk_${f.key}_end_${e}`;
  return `ou_folk_${f.key}_${season}`;
}
