/**
 * Helpers for calamity content (not a content file).
 *
 * Conventions used by every calamity in this folder:
 * - Hint / escalation events: `cond: hintCond(calamity)` so they only fire while that calamity is this run's threat
 *   and is not yet averted. Some carry a "follow the trail" choice that starts the counter chain (`canStart`).
 * - Chain steps: step 1 has an `event` (queued at once as a briefing). Later steps have NO step event on purpose:
 *   setChain would queue it immediately. Instead each step's event sits in the deck of the location/region where
 *   that step happens, gated by `stepCond`, so the chain walks the hero across the map. `cooldown: 2` lets a failed
 *   attempt be retried later.
 * - Final step success: `victory(chain)` sets flag `calamity_averted` (stops the doom clock, lets the Blacksmith's
 *   legendary_blade post-action fire), completes the chain (reward: feat `calamity_stopped`), then queues the
 *   shared `calamity_epilogue`, where the hero claims win path `stop_calamity` or walks on.
 * - Villain path: the final confrontation offers a corrupt/cruel hero the power itself → win path `dark_lord`.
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

/** Advance a chain and push the doom clock back a little. */
export const adv = (chain: string, to: string, doom = -3): Effect[] => [{ op: 'chain', id: chain, to }, { op: 'doom', amount: doom }];

/** Final-step success. */
export const victory = (chain: string): Effect[] => [
  { op: 'flag', id: 'calamity_averted', value: true },
  { op: 'chain', id: chain, to: 'done' },
  { op: 'startEvent', event: 'calamity_epilogue' },
];

/** Villain win: take the calamity's power instead of ending it. */
export const darkLord = (text: string): Effect[] => [
  { op: 'res', id: 'corruption', amount: 25 }, { op: 'meter', id: 'infamy', amount: 40 }, { op: 'meter', id: 'morality', amount: -30 },
  { op: 'flag', id: 'villain', value: true }, { op: 'win', path: 'dark_lord', text },
];
/**
 * Who may reach for the villain path: a hero who is both cruel AND already tainted (Phase 4 tuning: a pragmatic
 * hero who merely cut corners no longer qualifies), or one who has openly embraced villainy.
 */
export const VILLAIN: Cond = { any: [{ flag: 'villain' }, { all: [{ meter: { id: 'morality', max: -50 } }, { res: { id: 'corruption', min: 30 } }] }] };

/**
 * The villain's final gamble (Phase 4 tuning). A real dark commitment: the rite costs corruption, sanity and blood
 * up front, win or lose; it is a hard check; a partial tears years out of you and feeds the Calamity; a failure
 * throws you to the Calamity's champion in a fight to the death.
 */
export function villainChoice(o: {
  text: string; using: CheckSource[]; label?: string; show?: Cond; win: string; darkLord: string;
  partial: string; fail: string; champion: string;
}): Ch {
  return checked({
    text: o.text, badge: 'Villain', show: o.show ?? VILLAIN, dc: 22, using: o.using, label: o.label ?? 'dominate',
    hint: 'The rite takes its price whether or not you master it.',
    cost: [{ op: 'res', id: 'corruption', amount: 10 }, { op: 'res', id: 'sanity', amount: -15 }, { op: 'res', id: 'health', amount: -15 }],
    win: { text: o.win, effects: darkLord(o.darkLord) },
    partial: { text: o.partial, effects: [{ op: 'age', seasons: 8 }, { op: 'res', id: 'corruption', amount: 10 }, { op: 'doom', amount: 5 }] },
    fail: { text: o.fail, effects: [{ op: 'doom', amount: 5 }, fight(o.champion, [{ op: 'log', text: 'You cut your way out of the dark with nothing to show for it but scars.', tone: 'bad' }], [], true)] },
  });
}

/** A way out of a final confrontation, at a price (Phase 4 tuning: every finale has a retreat). */
export const retreat = (text = 'Withdraw while you still can', out = 'You fall back to lick your wounds. The enemy grows bolder while you do.'): Ch =>
  plain(text, { text: out, effects: [{ op: 'res', id: 'stamina', amount: -10 }, { op: 'doom', amount: 1 }] });

export const hintCond = (calamity: string, extra: Cond = {}): Cond => ({ calamity, notFlag: 'calamity_averted', ...extra });
export const stepCond = (calamity: string, chain: string, step: string): Cond => ({ calamity, chain: { id: chain, step }, notFlag: 'calamity_averted' });
/** The counter chain has not been taken up yet. */
export const canStart = (chain: string): Cond => ({ not: { chain: { id: chain } } });
export const start = (chain: string): Effect => ({ op: 'chain', id: chain, to: 'start' });

export const hurt = (n: number): Effect => ({ op: 'res', id: 'health', amount: -n });
export const shaken = (n: number): Effect => ({ op: 'res', id: 'sanity', amount: -n });
export const tired = (n: number): Effect => ({ op: 'res', id: 'stamina', amount: -n });
export const doom = (n: number): Effect => ({ op: 'doom', amount: n });
export const fame = (n: number): Effect => ({ op: 'meter', id: 'fame', amount: n });
export const rep = (n: number, key = '$region'): Effect => ({ op: 'meter', id: 'reputation', key, amount: n });
export const gold = (n: number): Effect => ({ op: 'gold', amount: n });
export const time = (slots: number): Effect => ({ op: 'time', slots });
