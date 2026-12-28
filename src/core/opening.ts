/**
 * Opening-test lives (`?opening=1`): the one place that says what a ten-year-old of such a life may do beyond the ordinary childhood actions. Read by the childhood mode.
 * The `opening:life` flag is set at creation, so every opening save (including ones made before an action was added here) gets the same permissions.
 */
import type { RunState } from './state';
import { COMING_OF_AGE } from './run';
import { calendar } from './clock';
import { find } from './db';
import { applyEffects, newCtx } from './effects';
import { log } from './state';
import { notable } from './activity';
import type { Effect } from '../data/schemas';

export const OPENING_ACTIONS: ReadonlySet<string> = new Set(['sleep', 'spatial_wait', 'merchant_buy', 'sell_to_merchant', 'spatial_talk', 'spatial_look', 'opening_wait_awakening', 'opening_go_home']);
export const isOpeningLife = (s: RunState) => !!s.flags['opening:life'];
export const openingAllows = (s: RunState, actionId: string) => isOpeningLife(s) && OPENING_ACTIONS.has(actionId);
/**
 * A dependent child of an opening life: the household pays routine living expenses until adulthood. Household money itself is never shown or handed to the child.
 * `seasonsAgo` asks about an earlier season: a season boundary settles the season that just ENDED, and `ageSeasons` has already been advanced when the hooks run.
 */
export const householdSupports = (s: RunState, seasonsAgo = 0) => isOpeningLife(s) && Math.floor((s.hero.ageSeasons - seasonsAgo) / 4) < COMING_OF_AGE;

/** What a background and a flaw kept for this child (S18): handed over once, at coming of age, by whichever road gets there first. */
export function releaseKit(s: RunState) {
  const held = s.sys.openingKit as Effect[] | undefined; if (!held) return;
  delete s.sys.openingKit;
  const owed = s.debt.amount;
  applyEffects(s, held, newCtx({ source: 'inheritance' }));
  // a debt nobody mentions could end the life unnoticed: it is named the moment it becomes theirs
  if (s.debt.amount > owed) {
    const text = `A debt comes to you with it: ${s.debt.amount - owed} gold, owed in your name. It grows while it is left unpaid, and creditors will not wait for ever. You can repay it from the Start menu.`;
    log(s, text, 'bad'); notable(s, 'story', text, { tone: 'bad' });
  }
}

/**
 * A debt can end a life, so an opening life is never left to find it in a log: it is put in front of the player when it first appears ('new') and again when
 * creditors turn impatient ('last'), and each stays until acknowledged.
 */
export function debtNotice(s: RunState): 'new' | 'last' | undefined {
  if (!isOpeningLife(s) || s.status !== 'active' || s.debt.amount <= 0) return undefined;
  // from the fourth unpaid season every further one is warned of: the sixth ends the life
  if (s.debt.overdue >= 4 && s.debt.overdue > Number(s.flags['debt:warned'] ?? 0)) return 'last';
  return s.flags['debt:seen'] ? undefined : 'new';
}
export function ackDebtNotice(s: RunState) {
  if (s.debt.amount <= 0) return;
  s.flags['debt:seen'] = true;
  if (s.debt.overdue >= 4) s.flags['debt:warned'] = s.debt.overdue;
}
/** Once nothing is owed, or the danger is past, the next one is told afresh. */
export function settleDebtNotice(s: RunState) {
  if (s.debt.amount <= 0) { delete s.flags['debt:seen']; delete s.flags['debt:warned']; }
  else if (s.debt.overdue < 4) delete s.flags['debt:warned'];
}

/** The schoolroom (P2A-2). The hero's seat is a mark in the map content, so its place is read from there, never repeated here. */
export const SCHOOL = { map: 'millbrook_school', seat: 'school_seat' } as const;
/** When the teacher is in the room (a lesson may start; one already started runs to its end) and when the classmates are. */
export const TEACHER_HOURS = [6, 20] as const;
export const CLASS_HOURS = [8, 14] as const;
export function markPos(mapId: string, markId: string): { x: number; y: number } | undefined {
  const def = find('map', mapId) as { rows?: string[]; marks?: Record<string, { id: string }> } | undefined;
  const letter = Object.entries(def?.marks ?? {}).find(([, m]) => m.id === markId)?.[0];
  if (!letter) return undefined;
  for (const [y, row] of (def!.rows ?? []).entries()) { const x = row.indexOf(letter); if (x >= 0) return { x, y }; }
  return undefined;
}
/** Why an opening child cannot start a lesson here and now (the daily limit is checked by the action itself). Enforced by the action, so no interface can skip it. */
export function openingLessonBlock(s: RunState): string | undefined {
  const sp = s.sys.spatial as { map?: string; x?: number; y?: number } | undefined; const seat = markPos(SCHOOL.map, SCHOOL.seat);
  if (sp?.map !== SCHOOL.map || !seat || Math.abs((sp.x ?? -9) - seat.x) + Math.abs((sp.y ?? -9) - seat.y) !== 1) return 'Lessons are taken at your seat in the schoolroom.';
  const hour = calendar(s).hour; const teacher = s.npcs[s.flags['morning:teacher'] as string];
  if (!s.flags['morning:teacher']) return 'There is no teacher yet. Lessons begin after the new year.';
  if (!teacher?.alive || teacher.location !== s.location) return 'There is no teacher here any more.';
  if (hour < TEACHER_HOURS[0] || hour >= TEACHER_HOURS[1]) return 'No one is teaching now. The teacher is here from six until eight in the evening.';
  if (!s.flags['morning:met']) return 'Speak with the teacher first.';
  return undefined;
}
