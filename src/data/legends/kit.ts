/**
 * Helpers for the legendary storylines (not a content file). These were the four Calamities; they are now independent legends
 * that every life can find, with no clock. Ids (chains, events, feats) are unchanged because saves refer to them.
 *
 * Conventions used by every legend in this folder:
 * - Hint events: `cond: hintCond(legend)` so they are available until that legend is finished. Later hints are gated by
 *   how far the player has walked the chain (`reached`), never by time. Some carry a "follow the trail" choice that starts
 *   the chain (`canStart`).
 * - Chain steps: step 1 has an `event` (queued at once as a briefing). Later steps have NO step event on purpose:
 *   setChain would queue it immediately. Instead each step's event sits in the deck of the location/region where
 *   that step happens, gated by `stepCond`, so the chain walks the hero across the map. `cooldown: 2` lets a failed
 *   attempt be retried later.
 * - Final step success: `victory(chain, text)` sets flag `legend_completed` (lets the Blacksmith's legendary_blade fire) and
 *   completes the chain. The chain's legendary feat is granted automatically from its trigger. It is an accomplishment,
 *   not a victory: it never ends or secures a life.
 * - Villain path: the final confrontation offers a corrupt/cruel hero the power itself → win path `dark_lord` (unchanged for now).
 */
import type { CheckSource, Cond, ContentInput, Effect } from '../schemas';

export type Ev = ContentInput<'event'>;
export type Ch = Ev['choices'][number];
export type Out = { text: string; effects?: Effect[] };

/** Check sources per build. Every list ends in an attribute so anyone can attempt it, just worse. */
export const USING = {
  magic: [{ school: '*' }, { attr: 'intellect' }],
  martial: [{ martial: true }, { style: '*' }, { attr: 'might' }],
  beasts: [{ tamer: true }, { attr: 'charisma' }],
  alchemy: [{ alchemy: true }, { attr: 'intellect' }],
  smithing: [{ smithing: true }, { attr: 'might' }],
  diplomacy: [{ attr: 'charisma' }, { meter: 'influence', per: 0.1 }, { meter: 'honor', per: 0.1 }],
  stealth: [{ attr: 'agility' }, { attr: 'luck' }, { itemTag: 'lockpicks', bonus: 3 }],
  will: [{ attr: 'willpower' }, { school: 'spirit' }],
  wits: [{ attr: 'intellect' }, { attr: 'luck' }],
  brawn: [{ attr: 'might' }, { attr: 'agility' }],
} satisfies Record<string, CheckSource[]>;

/** Build gates for `show`. */
export const SHOW = {
  magic: { school: { id: '*', rank: 2 } },
  martial: { martialLevel: { min: 2 } },
  beasts: { beastCount: { min: 1 } },
  alchemy: { alchemyRank: { min: 1 } },
  smithing: { smithRank: { min: 1 } },
} satisfies Record<string, Cond>;

const outs = (o: Out) => [{ text: o.text, effects: o.effects ?? [] }];

/** A risky choice with a check and tiered outcomes. */
export function checked(o: {
  text: string; badge?: string; show?: Cond; enable?: Cond; hint?: string; cost?: Effect[];
  dc: number; using: CheckSource[]; label?: string; crit?: Out; win: Out; partial?: Out; fail: Out;
}): Ch {
  return {
    text: o.text, badge: o.badge, show: o.show, enable: o.enable, hint: o.hint, cost: o.cost,
    check: { dc: o.dc, using: o.using, label: o.label },
    outcomes: { crit: o.crit ? outs(o.crit) : undefined, success: outs(o.win), partial: o.partial ? outs(o.partial) : undefined, fail: outs(o.fail) },
  };
}

/** A sure choice (its price is in `cost`). */
export function plain(text: string, out: Out, extra: { badge?: string; show?: Cond; enable?: Cond; hint?: string; cost?: Effect[] } = {}): Ch {
  return { text, ...extra, outcomes: outs(out) };
}

export const fight = (enemy: string, onWin: Effect[], onLose: Effect[] = [], deadly = false): Effect =>
  ({ op: 'combat', enemy, onWin, onLose, deadly });

/** Advance a chain. */
export const adv = (chain: string, to: string): Effect[] => [{ op: 'chain', id: chain, to }];

/** Final-step success: the legend is ended. An accomplishment, not a victory. */
export const victory = (chain: string, text = 'The legend is ended. People will tell it for a long time.'): Effect[] => [
  { op: 'flag', id: 'legend_completed', value: true },
  { op: 'flag', id: `legend_done:${chain}`, value: true }, // personal: the feat is earned by the life that did it (a successor inherits the world, not the deed)
  { op: 'chain', id: chain, to: 'done' },
  { op: 'log', text, tone: 'gold' },
];

/** Villain win: take the legend's power instead of ending it. */
export const darkLord = (text: string): Effect[] => [
  { op: 'res', id: 'corruption', amount: 25 }, { op: 'meter', id: 'infamy', amount: 40 }, { op: 'meter', id: 'morality', amount: -30 },
  { op: 'flag', id: 'villain', value: true }, { op: 'win', path: 'dark_lord', text },
];
/**
 * Who may reach for the villain path: a hero who is both cruel AND already tainted (Phase 4 tuning: a pragmatic
 * hero who merely cut corners no longer qualifies), or one who has openly embraced villainy.
 */
export const VILLAIN: Cond = { any: [{ flag: 'villain' }, { all: [{ meter: { id: 'morality', max: -50 } }, { res: { id: 'corruption', min: 20 } }] }] };

/**
 * The villain's final gamble (Phase 4 tuning). A real dark commitment: the rite costs corruption, sanity and blood
 * up front, win or lose; it is a hard check; a partial tears years out of you; a failure
 * throws you to the legend's champion in a fight to the death.
 */
export function villainChoice(o: {
  text: string; using: CheckSource[]; label?: string; show?: Cond; win: string; darkLord: string;
  partial: string; fail: string; champion: string;
}): Ch {
  return checked({
    text: o.text, badge: 'Villain', show: o.show ?? VILLAIN, dc: 20, using: o.using, label: o.label ?? 'dominate',
    hint: 'The rite takes its price whether or not you master it.',
    cost: [{ op: 'res', id: 'corruption', amount: 10 }, { op: 'res', id: 'sanity', amount: -15 }, { op: 'res', id: 'health', amount: -15 }],
    win: { text: o.win, effects: darkLord(o.darkLord) },
    partial: { text: o.partial, effects: [{ op: 'age', seasons: 8 }, { op: 'res', id: 'corruption', amount: 10 }] },
    fail: { text: o.fail, effects: [fight(o.champion, [{ op: 'log', text: 'You cut your way out of the dark with nothing to show for it but scars.', tone: 'bad' }], [], true)] },
  });
}

/**
 * The four legends: legend id -> its counter chain and the chain's steps in order. The steps are checked against the real
 * chain content by a test, so this can never drift out of date.
 */
export const LEGENDS = {
  lich_ascendant: { chain: 'chain_lich', steps: ['omens', 'true_name', 'barrow', 'millbrook', 'threshold', 'phylactery'] },
  void_rift: { chain: 'chain_void', steps: ['starfall', 'measure', 'hunt', 'anchor', 'lumenhal', 'seal'] },
  dragon_war: { chain: 'chain_dragon', steps: ['burning_sky', 'council', 'saltmere', 'forge', 'cult', 'lair'] },
  plague_of_silence: { chain: 'chain_plague', steps: ['first_silence', 'quarantine', 'saltmere', 'moonbloom', 'bell', 'cathedral'] },
} as const;
export type LegendId = keyof typeof LEGENDS;

/** The legend is not finished yet (it can be found and taken up at any age, in any season). */
export const legendOpen = (legend: LegendId): Cond => ({ not: { chain: { id: LEGENDS[legend].chain, step: 'done' } } });
/** The player has walked at least `k` steps into this legend, or finished it (k = 1: it has been taken up). Nothing here reads the calendar. */
export const reached = (legend: LegendId, k: number): Cond => ({ any: [...LEGENDS[legend].steps.slice(Math.max(0, k - 1)), 'done'].map(step => ({ chain: { id: LEGENDS[legend].chain, step } })) });
/** The player is at least `k` steps into any legend. Used by regional events that reflect legends being pursued. */
export const anyLegendReached = (k: number): Cond => ({
  any: (Object.keys(LEGENDS) as LegendId[]).flatMap(l => [...LEGENDS[l].steps.slice(Math.max(0, k - 1)), 'done'].map(step => ({ chain: { id: LEGENDS[l].chain, step } }))),
});
export const hintCond = (legend: LegendId, extra: Cond = {}): Cond => ({ ...legendOpen(legend), ...extra });
export const stepCond = (_legend: LegendId, chain: string, step: string): Cond => ({ chain: { id: chain, step } });
/** The counter chain has not been taken up yet. */
export const canStart = (chain: string): Cond => ({ not: { chain: { id: chain } } });
export const start = (chain: string): Effect => ({ op: 'chain', id: chain, to: 'start' });

export const hurt = (n: number): Effect => ({ op: 'res', id: 'health', amount: -n });
export const shaken = (n: number): Effect => ({ op: 'res', id: 'sanity', amount: -n });
export const tired = (n: number): Effect => ({ op: 'res', id: 'stamina', amount: -n });
export const fame = (n: number): Effect => ({ op: 'meter', id: 'fame', amount: n });
export const rep = (n: number, key = '$region'): Effect => ({ op: 'meter', id: 'reputation', key, amount: n });
export const gold = (n: number): Effect => ({ op: 'gold', amount: n });
export const time = (slots: number): Effect => ({ op: 'time', slots });
