/**
 * S18 onboarding: short, optional hints, one at a time, each when what it speaks of is first in front of the player. Which ones have been read is a device preference,
 * never part of a save. A hint speaks only of what anyone can see: nothing here reads talent, aptitude or anything else a life has not been told.
 */
import { actionView, ageYears, isOpeningLife, type RunState } from '../../core';
import { awakeningState } from '../../systems/awakening';
import { routineOpen } from '../../systems/morning/week';

export interface Hint { id: string; title: string; text: string; when: (s: RunState) => boolean }
const child = (s: RunState) => ageYears(s) < 16;
const awake = (s: RunState) => !!awakeningState(s)?.people.hero;
const can = (s: RunState, id: string) => { try { return actionView(s, id).why !== 'hidden'; } catch { return false; } };
const offered = (s: RunState, id: string, params?: unknown) => { try { return actionView(s, id, params).ok; } catch { return false; } };
/** Gear owned and not worn (read as plain data: the interface never imports the smithing state). */
const spareGear = (s: RunState): string[] => {
  const sm = s.sys.smithing as { gear?: { uid: string }[]; equipped?: Record<string, string> } | undefined;
  const worn = new Set(Object.values(sm?.equipped ?? {}));
  return (sm?.gear ?? []).map(g => g.uid).filter(uid => !worn.has(uid));
};

export const HINTS: Hint[] = [
  { id: 'tonight', title: 'You awaken at midnight', text: 'You turned ten this year, so you awaken at midnight, wherever you are. The ceremony is in the paved square. The evening is yours until then: walk about and talk to people.', when: s => child(s) && !awake(s) },
  { id: 'move', title: 'Getting about', text: 'Tap the ground to walk, or use the pad. Face someone or something and press A. Start holds everything else.', when: s => child(s) && !awake(s) },
  { id: 'time', title: 'Time', text: 'Walking costs nothing. Lessons, work and waiting move the clock. A bench waits; a bed sleeps until morning.', when: s => child(s) && !awake(s) },
  { id: 'awakening', title: 'What woke in you', text: 'The Awakening page in the Start menu says what happened and what you now know of yourself. Character keeps it.', when: s => child(s) && awake(s) },
  { id: 'home', title: 'Home and money', text: 'Your household feeds and houses you until you are sixteen. The coins in your own pocket are yours, and the market will take them.', when: s => child(s) && awake(s) },
  { id: 'school', title: 'School and afternoons', text: 'Morning lessons are at your seat in the schoolroom. Other things are learned from the people who do them: talk to them, and go back.', when: s => child(s) && awake(s) },
  { id: 'plan', title: 'Planning your time', text: 'Plan your time, in the Start menu, lives a routine for you and stops as soon as something needs you.', when: s => routineOpen(s) },
  { id: 'gear', title: 'Something to wear', text: 'You carry gear you are not using. Open Start, then Bag: choose it to see what it would change, and equip it there.', when: s => spareGear(s).some(uid => offered(s, 'smith_equip', { uid })) },
  { id: 'assessment', title: 'The Assessment', text: 'When the examiners come you may sit, or not. It is free, you can sit again another year, and a life can be made without it.', when: s => offered(s, 'assessment_sit') || !!s.flags[`assessment:called:${s.clock.turn}`] },
  { id: 'academy', title: 'Academies', text: 'Academies take people on letters, trials and recommendations. Applying and answering an invitation are in the Start menu. No one has to go.', when: s => isOpeningLife(s) && ['academy_send_application', 'academy_set_out', 'academy_trial'].some(a => offered(s, a)) },
  { id: 'grown', title: 'Sixteen', text: 'Your days are your own now. Work is posted on the notice board; a calling can be taken up in the Start menu whenever you like, or never.', when: s => !!s.flags['grown:marked'] && !s.hero.class && ageYears(s) < 18 },
  { id: 'roads', title: 'Other roads', text: 'Roads out of the village lead to towns with their own halls, forges and markets. Skills grow by use, with or without a school.', when: s => !!s.flags['grown:marked'] && can(s, 'travel') },
  { id: 'records', title: 'Keeping track', text: 'Journal holds what you have been asked to do. Records holds what has happened and what you have done.', when: s => child(s) && awake(s) && s.clock.turn > 4 },
];

/** The first unread hint that applies now, for a life of the integrated rules. */
export function nextHint(s: RunState, seen: readonly string[]): Hint | undefined {
  if (!isOpeningLife(s) || s.status !== 'active') return undefined;
  return HINTS.find(h => { if (seen.includes(h.id)) return false; try { return h.when(s); } catch { return false; } });
}
