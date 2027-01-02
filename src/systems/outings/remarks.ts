/** What the four remember (words in data/outings/remarks.table.ts): offered once each, by the one it concerns. New Life only. */
import { isOpeningLife, type RunState } from '../../core';
import { REMARKS, type Remark } from '../../data/outings/remarks.table';

const ID: Record<Remark['by'], string> = { odo: 'hl_miller_odo', hollis: 'hl_reeve_hollis', wren: 'hl_herbalist_wren', bramble: 'hl_tamer_bramble' };
const heard = (id: string) => `outing:heard:say_${id}`;
const due = (s: RunState, r: Remark) => !s.flags[heard(r.id)] && !!s.flags[r.flag] && (r.is === undefined || s.flags[r.flag] === r.is);

/** one at a time for each person, so nobody has a list */
export function remarkAsk(s: RunState, npc: string): { id: string; label: string; scene: string } | undefined {
  const r = isOpeningLife(s) ? REMARKS.find(x => ID[x.by] === npc && due(s, x)) : undefined;
  return r && { id: `say_${r.id}`, label: 'They have something to say about it', scene: `ou_say_${r.id}` };
}
export function remarkStep(s: RunState, id: string | undefined, warm: (npc: string) => void) {
  const r = REMARKS.find(x => x.id === id); if (!r || !isOpeningLife(s) || !due(s, r)) return;
  s.flags[heard(r.id)] = true; warm(ID[r.by]);
}
