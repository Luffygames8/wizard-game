/**
 * S15 professional identity: what somebody has shown they can do, craft by craft, the work they hold and the people they have done it for.
 * Private run state (`s.sys.career`), made only when first needed, personal to a life: a successor starts with none of it.
 */
import { find } from '../../core/db';
import { grantAchievement } from '../../core/character';
import { log, sys, type RunState } from '../../core/state';
import { CRAFTS, type Craft, type OpportunityDef } from '../../data/schemas';

export interface Job { opp: string; npc: string; turn: number; pay: number; labour?: number; stock?: { id: string; qty: number }; advance?: number; last?: number; trust?: number; visits?: number; found?: string[] }
/** Somebody work was done, or not done, for. `soured`: the latest thing between them went badly. */
export interface Known { jobs: number; last: number; good: number; craft?: Craft; soured?: boolean; superb?: number; patronDone?: boolean }
export interface Patron { npc: string; craft: Craft; since: number; sum: number; asking?: string; asked?: number; declines: number; idle?: boolean }
/** A person in the same trade. `base` and `cap` are theirs: nothing the hero does moves their skill. `regard` is private and runs from -3 to 3. */
export interface Rival { npc: string; base: number; cap: number; since: number; regard: number; closed?: boolean }
export interface CareerState {
  v: 1;
  /** craft -> "kind:difficulty" -> times shown (counted to three) */
  marks: Record<string, Record<string, number>>;
  /** jobs finished well, by craft */
  done: Record<string, number>;
  /** opportunity id -> turn it last came */
  met: Record<string, number>;
  jobs: Job[];
  people: Record<string, Known>;
  /** S16 */
  patron?: Patron; patronEnded?: number; lastPeople?: number;
  rivals?: Partial<Record<Craft, Rival>>;
  /** the last season each connection was drawn on */
  used?: Record<string, number>;
  last?: number;
  advanced?: true;
  /** what a client's material cost that was never made good: taken from the next fee */
  owed?: number;
  milestones: string[];
}
const fresh = (): CareerState => ({ v: 1, marks: {}, done: {}, met: {}, jobs: [], people: {}, milestones: [] });
/** Read without creating, so that looking never changes a save. */
export const peek = (s: RunState) => s.sys.career as CareerState | undefined;
export const st = (s: RunState) => sys<CareerState>(s, 'career', fresh);

export const oppDef = (id: string) => find('opportunity', id) as OpportunityDef | undefined;
export const kindOf = (d: OpportunityDef) => (d.commission ? 'commission' : d.case ? 'case' : d.inquiry ? 'inquiry' : 'offer');
export const jobOfKind = (s: RunState, kind: string) => peek(s)?.jobs.find(j => { const d = oppDef(j.opp); return d && kindOf(d) === kind; });

export const STANDING = ['Unknown', 'Noticed', 'Trusted', 'Renowned', 'Master of note'] as const;
const WORTH = [1, 1, 2, 3, 5, 7, 9], REPEAT = [1, 1.4, 1.6], EASY_CAP = 4, SELF_CAP = 12, STEPS = [4, 12, 26, 45];
/** What one kind of work at one difficulty is worth. Anything harder than the table knows counts as the hardest it knows. */
const worthOf = (diff: number) => WORTH[Math.max(0, Math.min(WORTH.length - 1, Math.floor(diff) || 0))];
/** How a craft's people regard somebody, from what they have shown and nothing else: not rank, degree, gold, class or fame. */
export function standing(s: RunState, craft: Craft): number {
  const C = peek(s); if (!C) return 0;
  let easy = 0, hard = 0, best = 0;
  for (const [key, n] of Object.entries(C.marks[craft] ?? {})) {
    const diff = Number(key.split(':')[1]);
    const v = worthOf(diff) * REPEAT[Math.min(3, n) - 1];
    // what was done beside other people is worth no more, all told, than routine work: a name is made by work somebody asked for
    if (diff <= 1 || key.startsWith('peer_')) easy += v;
    else { hard += v; best = Math.max(best, diff); }
  }
  const score = Math.min(EASY_CAP, easy) + hard;
  let level = STEPS.filter(t => score >= t).length;
  // nobody is a master of note on small work, or without having brought off something somebody asked of them
  if (level === 4 && (best < 4 || !C.done[craft])) level = 3;
  return level;
}
export const bestStanding = (s: RunState) => CRAFTS.map(c => ({ craft: c, level: standing(s, c) })).filter(x => x.level > 0).sort((a, b) => b.level - a.level);

export const MILESTONES: Record<string, string> = {
  first_commission: 'First commission delivered',
  first_case: 'First troubled creature brought round',
  first_discovery: 'First question answered in your own name',
  exceptional_work: 'An exceptional piece of work',
  known_master: 'Recognised by your own craft',
};
export function milestone(s: RunState, id: keyof typeof MILESTONES, text: string) {
  const C = st(s);
  if (C.milestones.includes(id)) return;
  C.milestones.push(id);
  grantAchievement(s, `career:${id}`);
  log(s, text, 'gold');
}

/** Note a piece of work shown. The same kind at the same difficulty counts a little more twice, then no more. */
export function mark(s: RunState, craft: string, kind: string, diff: number) {
  const C = st(s), m = (C.marks[craft] ??= {}), key = `${kind}:${diff}`;
  // D48: nobody becomes exceptional by setting themselves the same exercise. A treatise counts once at each difficulty, and all of them together
  // only so far. (Applied as marks are made: nothing already earned is taken away.)
  if (kind === 'treatise') {
    if (m[key]) return;
    const worth = (k: string) => worthOf(Number(k.split(':')[1])) * REPEAT[m[k] - 1];
    const written = Object.keys(m).filter(k => k.startsWith('treatise:')).sort((a, b) => Number(a.split(':')[1]) - Number(b.split(':')[1]));
    const was = written.reduce((a, k) => a + worth(k), 0);
    // a harder treatise takes the place of easier single ones, so that the order they were written in does not matter
    let left = was; const replaced: string[] = [];
    for (const k of written) if (left + worthOf(diff) > SELF_CAP && m[k] === 1 && Number(k.split(':')[1]) < diff) { left -= worth(k); replaced.push(k); }
    if (left + worthOf(diff) > SELF_CAP || left + worthOf(diff) <= was) return;
    for (const k of replaced) delete m[k];
  }
  if ((m[key] ?? 0) >= 3) return;
  const before = standing(s, craft as Craft);
  m[key] = (m[key] ?? 0) + 1;
  const after = standing(s, craft as Craft);
  if (after > before) log(s, `Your name in ${craft}: ${STANDING[after]}.`, 'info');
  if (after >= 3) milestone(s, 'known_master', 'People who do this work for a living have started to use your name.');
}
