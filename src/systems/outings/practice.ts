/**
 * What doing things in town teaches a grown hero. Every number is in this file.
 * It is practice on top of study, never instead of it: repeatable jobs share a season limit of their own per discipline, so it cannot be farmed,
 * and only a once-a-life discovery counts as a deed, for an early rank. Children learn through the childhood system instead.
 */
import { find, gainXp, isOpeningLife, openTrack, tracks, type Ctx, type RunState } from '../../core';

/** practice from a repeatable job, limited per discipline and season */
export const FIELD_SEASON_CAP = 30;
export const PRACTICE = {
  round: ['exploration', 6], basket: ['alchemy', 8], visit: ['bond', 5],
  work: { stone: ['martial', 16], coop: ['bond', 14], plank: ['smithing', 16], sluice: ['smithing', 16], sage: ['alchemy', 11], lamps: ['exploration', 12] },
  /** once a life */
  story: { odo: ['smithing', 30], wren: ['alchemy', 30], bramble: ['bond', 30], hollis: ['research', 30] },
  box: ['research', 40], sightings: ['bond', 30],
  /** the east road */
  cart: ['smithing', 20], cache: ['exploration', 40], left: ['exploration', 6],
  /** the last evening of the den, once */
  den: ['exploration', 40],
  /** the wheel mystery, by the way it was come at */
  wheel: { arcane: 'magic', arms: 'martial', beast: 'bond', town: 'research', amount: 80 },
  /** a season's job */
  town: 10,
  chapter: 50,
  find: 80,
  calling: { wizard: 'magic', alchemist: 'alchemy', beast_tamer: 'bond', swordsman: 'martial', blacksmith: 'smithing', none: 'exploration' },
} as const;

/** The track a system's practice goes to. Magic is learned school by school, so it goes to the hero's strongest school that can still learn. */
function trackFor(s: RunState, system: string): string | undefined {
  if (system === 'magic') return Object.entries(tracks(s)).filter(([, t]) => t.system === 'magic')
    .sort((a, b) => Number(!!a[1].ready) - Number(!!b[1].ready) || b[1].rank - a[1].rank || b[1].xp - a[1].xp)[0]?.[0];
  const key = system === 'bond' ? 'tamer' : system;
  if (!tracks(s)[key]) openTrack(s, key, system);
  return key;
}

/** The last rank a once-a-life discovery can help to prove; higher ranks ask for professional work. */
export const DISCOVERY_PROVES_TO = 2;
/**
 * Give practice in a discipline; true when it was taught (or never applies to this life). 'field' is repeatable and season-limited.
 * 'once' and 'discovery' happen once a life and are not limited; a discovery also counts as a deed for an early rank.
 * Only opening lives have this progression; ordinary older lives keep their rules.
 */
export function practise(s: RunState, ctx: Ctx, system: string, amount: number, how: 'field' | 'once' | 'discovery' = 'field'): boolean {
  if (!isOpeningLife(s) || !find('powerSystem', system)) return true;
  const key = trackFor(s, system); if (!key) return false;
  const source = how === 'field' ? 'fieldwork' : how === 'discovery' && tracks(s)[key].rank < DISCOVERY_PROVES_TO ? 'discovery' : 'errand';
  const r = gainXp(s, key, amount, source, 1, how === 'field' ? { cap: FIELD_SEASON_CAP } : {});
  if (r.gained > 0) ctx.notes.push(`${find('powerSystem', system)!.name}: +${r.gained} practice`);
  return r.gained > 0 || how === 'field';
}
