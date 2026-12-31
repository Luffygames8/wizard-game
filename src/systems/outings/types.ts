/**
 * The plain description of one thing to do in the world. Read-only: the interface lists it, nothing is stored in this shape.
 * Only things the hero has come across are ever listed, so the list never spoils a discovery.
 */
export type OpportunityState =
  /** can be started or done now */ 'open'
  /** started and in progress */ | 'active'
  /** heard of, but something is still needed (see `requirement`) */ | 'locked'
  /** done for now; it can be done again later */ | 'waiting'
  /** finished for good */ | 'done';

export interface Opportunity {
  id: string;
  kind: 'job' | 'errand' | 'gathering' | 'mystery' | 'sighting';
  title: string;
  /** location id (e.g. 'millbrook') */
  place: string;
  /** short plain words: where to walk */
  where: string;
  person?: { id: string; name: string };
  /** what is still needed, when state is 'locked' */
  requirement?: string;
  /** what it gives, in plain words */
  reward?: string;
  state: OpportunityState;
  /** one line: the next thing to do */
  hint?: string;
  /** one short line saying why now; set only while the row's thing can really be taken up this minute (the after-planning prompt reads it) */
  lead?: string;
  /** where one tap should walk for the lead: a person, or a mark on a map */
  at?: { npc: string } | { map: string; mark: string };
  /** one line on a row that is done or waiting, saying what may come of it */
  later?: string;
}
