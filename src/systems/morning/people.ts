/**
 * S2 "People of Millbrook" (opening-test lives only; docs/S2_SPEC.md): what the teacher, the guardian and the four named adults of Millbrook remember, and which scene talking
 * to them opens. Everything is read from saved state; nothing is drawn. A memory is stored against the person's own id (`know:<id>:<key>`), so a replacement never has it.
 */
import { z } from 'zod';
import { DAY, isOpeningLife, registerCondition, registerEffect, totalMinutes, type RunState } from '../../core';
import { isChildTime } from './afterschool';

export const HOME_ACTIVITIES = ['home_task', 'home_trade'] as const;
/** The named adults of Millbrook and the one thing each of them may come to share with the hero. */
export const ADULTS: Record<string, { key: string; activity: string }> = {
  hl_miller_odo: { key: 'odo', activity: 'odo_weigh' },
  hl_reeve_hollis: { key: 'hollis', activity: 'hollis_race' },
  hl_herbalist_wren: { key: 'wren', activity: 'wren_leaves' },
  hl_tamer_bramble: { key: 'bramble', activity: 'bramble_wait' },
};

const knowKey = (npc: string, key: string) => `know:${npc}:${key}`;
const today = (s: RunState) => Math.floor(totalMinutes(s) / DAY);
/** Something shared on an earlier day that the person has not brought up yet. */
function due(s: RunState, npc: string, activity: string): string | undefined {
  const day = s.flags[knowKey(npc, `tell:${activity}`)];
  return typeof day === 'number' && day < today(s) ? (s.flags[knowKey(npc, `mem:${activity}`)] as string | undefined) : undefined;
}

/** The guardian's later talk: something done at home comes up first, then the usual talk (`base`). */
export function guardianScene(s: RunState, npcId: string, base: string): string {
  if (!isChildTime(s)) return base;
  for (const a of HOME_ACTIVITIES) { const mem = due(s, npcId, a); if (mem) return `g_ack_${a}_${mem}_${base === 'm_guard_known' ? 'known' : 'again'}`; }
  return base;
}
/** A named adult's scene for an opening child; nothing for anyone else (their ordinary talk is unchanged). */
export function adultScene(s: RunState, npcId: string): string | undefined {
  const who = ADULTS[npcId];
  if (!who || !isOpeningLife(s) || !isChildTime(s)) return undefined;
  const mem = due(s, npcId, who.activity);
  return mem ? `pa_ack_${who.activity}_${mem}` : `pa_${who.key}`;
}

export function installPeople() {
  registerEffect('remember', (s, e, c) => { if (c.npc) s.flags[knowKey(c.npc, e.key)] = e.value ?? today(s); }, { owner: 'morning', schema: z.object({ op: z.literal('remember'), key: z.string(), value: z.string().optional() }).strict() });
  registerEffect('forget', (s, e, c) => { if (c.npc) delete s.flags[knowKey(c.npc, e.key)]; }, { owner: 'morning', schema: z.object({ op: z.literal('forget'), key: z.string() }).strict() });
  registerCondition('openingChild', (s, want: boolean) => (isOpeningLife(s) && isChildTime(s)) === want, { owner: 'morning', schema: z.boolean() });
  registerCondition('knows', (s, a: { key: string; min?: number; is?: string }, c) => {
    const v = c.npc ? s.flags[knowKey(c.npc, a.key)] : undefined;
    if (a.is !== undefined) return v === a.is;
    return a.min === undefined ? v !== undefined : typeof v === 'number' && v >= a.min;
  }, { owner: 'morning', schema: z.object({ key: z.string(), min: z.number().optional(), is: z.string().optional() }).strict() });
  registerCondition('toldBefore', (s, key: string, c) => { const d = c.npc ? s.flags[knowKey(c.npc, `tell:${key}`)] : undefined; return typeof d === 'number' && d < today(s); }, { owner: 'morning', schema: z.string() });
  registerCondition('guardianTrade', (s, roles: string | string[], c) => [roles].flat().includes(s.npcs[c.npc ?? '']?.role ?? ''), { owner: 'morning', schema: z.union([z.string(), z.array(z.string())]) });
}
