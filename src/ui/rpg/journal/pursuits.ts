/**
 * Pursuits: the things the character is working toward, gathered into one read-only list for the Journal.
 *
 * Each CATEGORY is a small provider that reads existing run state and returns plain entries. Nothing here writes to the run, creates private
 * state, or invents an objective: an entry exists only when the engine already holds the matching state, its status is only 'done' or 'failed'
 * where the engine records that, and its text is only what the player has been told (a chain's current step text, a contract's own description,
 * a commission the player placed). Requirements, later steps and anything undiscovered are never read. New kinds of pursuit (research,
 * professional, exploration, personal, investigations) join by calling `registerPursuitCategory`; the page does not change.
 */
import { find, type RunState } from '../../../core';
import { LEGEND_CHAINS } from '../../../core/save';
import { all } from '../../../core';
import { firstDaysGoal } from '../../onboarding/firstDays';
import { SEASONS } from '../../../data/schemas';
import type { InstState } from '../../../systems/institutions/state';
import type { SmithState } from '../../../systems/smithing/state';

export type PursuitStatus = 'active' | 'done' | 'failed';
export interface Pursuit { id: string; title: string; status: PursuitStatus; /** short lines of detail, all of it known to the player */ lines: string[] }
export interface PursuitCategory {
  id: string; label: string; icon: string; /** shown when the category has entries and the player opens it; lower comes first */ order: number;
  collect(s: RunState): Pursuit[];
}

const registry = new Map<string, PursuitCategory>();
export function registerPursuitCategory(c: PursuitCategory) { registry.set(c.id, c); }
export function pursuitCategories(): PursuitCategory[] { return [...registry.values()].sort((a, b) => a.order - b.order); }

/** "Autumn 1323" for a season index counted from the start of the run. */
export const seasonLabel = (s: RunState, turn: number) => `${SEASONS[((turn % 4) + 4) % 4][0].toUpperCase()}${SEASONS[((turn % 4) + 4) % 4].slice(1)} ${s.clock.startYear + Math.floor(turn / 4)}`;
const peek = <X,>(s: RunState, key: string) => s.sys[key] as X | undefined;
const guarded = (f: () => Pursuit[]): Pursuit[] => { try { return f(); } catch (e) { console.error(e); return []; } };

function chainEntries(s: RunState, legendary: boolean): Pursuit[] {
  const out: Pursuit[] = [];
  for (const c of all('eventChain')) {
    if (LEGEND_CHAINS.includes(c.id) !== legendary) continue;
    const at = s.chains[c.id]; if (at === undefined) continue;        // never started: not in the journal at all
    if (at === 'done') out.push({ id: c.id, title: c.name, status: 'done', lines: ['Finished.'] });
    else if (at === 'failed') out.push({ id: c.id, title: c.name, status: 'failed', lines: ['This did not come to a good end.'] });
    else { const step = c.steps.find(x => x.id === at); out.push({ id: c.id, title: c.name, status: 'active', lines: [step?.desc ?? c.desc] }); }
  }
  return out;
}

registerPursuitCategory({
  id: 'now', label: 'Now', icon: 'journal', order: 1,
  collect: s => guarded(() => { const next = firstDaysGoal(s); return next ? [{ id: 'first_days', title: 'The first days', status: 'active', lines: [next] }] : []; }),
});
registerPursuitCategory({ id: 'stories', label: 'Stories', icon: 'journal', order: 10, collect: s => guarded(() => chainEntries(s, false)) });
registerPursuitCategory({ id: 'legends', label: 'Legendary quests', icon: 'journal', order: 20, collect: s => guarded(() => chainEntries(s, true)) });

registerPursuitCategory({
  id: 'contracts', label: 'Guild contracts', icon: 'journal', order: 30,
  collect: s => guarded(() => {
    const a = peek<InstState>(s, 'institutions')?.active; if (!a) return [];
    const c = find('contract', a.id); if (!c) return [];
    const lines = [c.desc, `Due by the end of ${seasonLabel(s, a.deadline - 1)}.`];
    return [{ id: a.id, title: c.title, status: 'active', lines }];
  }),
});

const KIND: Record<string, string> = { masterwork: 'A masterwork', unique: 'A one-of-a-kind piece', awaken: 'An awakening', legendary: 'A legendary blade' };
registerPursuitCategory({
  id: 'commissions', label: 'Commissions', icon: 'bag', order: 40,
  collect: s => guarded(() => (peek<SmithState>(s, 'smithing')?.commissions ?? []).map(c => ({
    id: c.id, title: c.name ?? KIND[c.kind] ?? 'A commission', status: 'active' as const,
    lines: [`Ordered from ${s.npcs[c.npc]?.name ?? 'a smith'}.`, `Expected by the end of ${seasonLabel(s, c.due - 1)}.`],
  }))),
});

registerPursuitCategory({
  id: 'study', label: 'Studies', icon: 'character', order: 50,
  collect: s => guarded(() => {
    const inst = peek<InstState>(s, 'institutions'); if (!inst) return [];
    const out: Pursuit[] = [];
    const e = inst.academy;
    if (e) {
      const a = find('academy', e.id); const lines = [`Year ${e.year ?? 1}.`, `${e.credits} of ${a?.creditsToGraduate ?? '?'} credits.`];
      if (e.status === 'probation') lines.push('On probation.');
      if (e.mentor && s.npcs[e.mentor]) lines.push(`Mentor: ${s.npcs[e.mentor].name}.`);
      if (e.leaveUntil !== undefined && e.leaveUntil > s.clock.turn) lines.push(`On leave until ${seasonLabel(s, e.leaveUntil)}.`);
      out.push({ id: `enrolled:${e.id}`, title: `Studying at ${a?.name ?? e.id}`, status: 'active', lines });
    }
    for (const id of inst.graduated ?? []) out.push({ id: `graduated:${id}`, title: `${find('academy', id)?.name ?? id}`, status: 'done', lines: ['Graduated.'] });
    for (const id of inst.expelled ?? []) out.push({ id: `expelled:${id}`, title: `${find('academy', id)?.name ?? id}`, status: 'failed', lines: ['Expelled.'] });
    return out;
  }),
});

export interface PursuitGroup { id: string; label: string; icon: string; active: Pursuit[]; finished: Pursuit[] }
/** Every non-empty category, with open pursuits first and finished ones apart. Reads only; safe to call on every render. */
export function pursuitGroups(s: RunState): PursuitGroup[] {
  const groups: PursuitGroup[] = [];
  for (const c of pursuitCategories()) {
    let items: Pursuit[] = [];
    try { items = c.collect(s); } catch (e) { console.error(e); }
    if (!items.length) continue;
    groups.push({ id: c.id, label: c.label, icon: c.icon, active: items.filter(x => x.status === 'active'), finished: items.filter(x => x.status !== 'active') });
  }
  return groups;
}

const SEEN_WORD: Record<string, string> = { road: 'where the road ends', steps: 'the old steps', rock: 'the forked rock' };
registerPursuitCategory({
  id: 'investigations', label: 'Investigations', icon: 'map', order: 5,
  collect: s => guarded(() => {
    if (s.flags['morning:orchard'] !== 'accepted') return [];
    const report = s.flags['orchard:report'];
    const seen = Object.keys(SEEN_WORD).filter(k => s.flags[`orchard:seen:${k}`]).map(k => SEEN_WORD[k]);
    const next = !s.flags['orchard:materials'] ? 'Go to a morning lesson and sit at your seat; your teacher will give you what you need.'
      : report ? 'You told your teacher what you found.' : seen.length ? 'Tell your teacher what you saw.' : 'Look for yourself. The orchard gate is west of the inn path.';
    const lines = ['Why does the orchard road stop among the trees?', next, ...(seen.length ? [`Seen: ${seen.join(', ')}.`] : [])];
    return [{ id: 'orchard_road', title: 'The orchard road', status: report && report !== 'more' ? 'done' : 'active', lines }];
  }),
});
