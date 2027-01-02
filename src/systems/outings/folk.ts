/**
 * People a finished matter leaves in town (src/data/outings/folk.table.ts). Who is here follows from the ending flags alone, so older saves and apprentices
 * get them too. Flags: `folk:<key>` the person's id, `folk:<key>:since` when they settled, `folk:<key>:said` what their one question was answered.
 */
import { applyEffects, calendar, newCtx, seasonName, withDerivedRng, type RunState } from '../../core';
import { FOLK, type Folk } from '../../data/outings/folk.table';
import { LESSONS, type Teaching } from '../../data/outings/lessons.table';
import type { OutingState } from './state';
import { LATER } from '../../data/outings/sit.later';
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
    // they were known through their own story: an acquaintance, not a stranger
    applyEffects(s, [{ op: 'rel', npc: s.flags[`folk:${f.key}`] as string, amount: 20 }], newCtx({ source: 'outings' }));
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

/** seasons between one lesson and the next */
const BETWEEN = 2;
/** The lesson ready for this hero, if any: grown, their question answered, and not too soon after the last. */
export function lessonDue(s: RunState, o: OutingState, f: Folk): { scene: string; teaching: Teaching; lead: string; title: string } | undefined {
  const teaching = LESSONS.find(x => x.key === f.key), st = o.train?.[f.key];
  if (!teaching || s.hero.ageSeasons < 16 * 4 || !s.flags[`folk:${f.key}:said`]) return undefined;
  if (!st) return { scene: `ou_lesson_${f.key}_offer`, teaching, lead: teaching.offer.lead, title: teaching.offer.title };
  const way = teaching.ways.find(w => w.id === st.way);
  if (!way || st.n >= 3 || s.clock.turn < st.at + BETWEEN) return undefined;
  return { scene: `ou_lesson_${f.key}_${way.id}_${st.n + 1}`, teaching, lead: way.lead, title: (st.n === 1 ? way.second : way.third).title };
}

/** What this person says when spoken to. */
export function folkTalk(s: RunState, o: OutingState, npc: string): string | undefined {
  const f = FOLK.find(x => s.flags[`folk:${x.key}`] === npc); const e = f && ending(s, f); if (!f || !e) return undefined;
  if (folkAsking(s, f)) return `ou_folk_${f.key}_ask`;
  const due = lessonDue(s, o, f); if (due) return due.scene;
  const season = seasonName(s) as keyof Folk['seasons'], said = s.flags[`folk:${f.key}:said`];
  const way = o.train?.[f.key];
  // in winter they talk to a pupil who saw it through as to nobody else
  if (way && s.flags[`outing:heard:pupil_${f.key}`] && season === 'winter') return `ou_pupil_${f.key}_${way.way}_after`;
  // a later matter of theirs, once settled, is what they talk about in the spring (to an apprentice, as the predecessor's doing)
  const later = LATER.find(t => t.teller === `folk:${f.key}` && s.flags[`outing:sit:${t.key}`]);
  if (later && season === 'spring') return `sp_sit_${o.sit?.done[later.beats[2].id] ? '' : 'before_'}${later.key}_${s.flags[`outing:sit:${later.key}`]}`;
  if (way && way.n >= 3 && season === 'summer') return `ou_folk_${f.key}_way_${way.way}`;
  // every other season the talk turns on what came of things; the rest of the year it is the weather and their own work
  if (season === 'spring' || season === 'autumn') return said ? `ou_folk_${f.key}_said_${said}` : `ou_folk_${f.key}_end_${e}`;
  return `ou_folk_${f.key}_${season}`;
}
