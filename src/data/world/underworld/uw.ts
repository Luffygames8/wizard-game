/**
 * Shared helpers for the Underworld region content (not a content file: boot only loads *.content.ts).
 * Living vs Undead: Undead are the races whose `realm` is `underworld` (revenant, wight, ghoul).
 */
import type { Cond, Effect, CheckSource } from '../../schemas';

export const UNDEAD_RACES = ['revenant', 'wight', 'ghoul'];
export const UNDEAD: Cond = { race: UNDEAD_RACES };
export const LIVING: Cond = { not: { race: UNDEAD_RACES } };

export const gold = (amount: number): Effect => ({ op: 'gold', amount });
export const pay = (amount: number): Effect => ({ op: 'pay', amount });
export const res = (id: string, amount: number): Effect => ({ op: 'res', id, amount });
export const hp = (amount: number): Effect => res('health', amount);
export const sta = (amount: number): Effect => res('stamina', amount);
export const san = (amount: number): Effect => res('sanity', amount);
export const cor = (amount: number): Effect => res('corruption', amount);
export const meter = (id: string, amount: number, key?: string): Effect => (key ? { op: 'meter', id, amount, key } : { op: 'meter', id, amount });
export const fame = (n: number) => meter('fame', n);
export const honor = (n: number) => meter('honor', n);
export const infamy = (n: number) => meter('infamy', n);
export const moral = (n: number) => meter('morality', n);
export const prestige = (n: number) => meter('prestige', n);
export const influence = (n: number) => meter('influence', n);
export const piety = (n: number) => meter('piety', n, 'morrowen');
export const rep = (n: number) => meter('reputation', n, '$region');
export const court = (n: number) => meter('reputation', n, 'faction:pale_court');
export const flag = (id: string, value?: number | boolean | string): Effect => (value === undefined ? { op: 'flag', id } : { op: 'flag', id, value });
export const unflag = (id: string): Effect => ({ op: 'unflag', id });
export const item = (id: string, qty = 1): Effect => ({ op: 'item', id, qty });
export const time = (slots: number): Effect => ({ op: 'time', slots });
export const age = (seasons: number): Effect => ({ op: 'age', seasons });
export const loot = (table: string, rolls?: number): Effect => (rolls ? { op: 'loot', table, rolls } : { op: 'loot', table });
export const injury = (id: string): Effect => ({ op: 'injury', id });
export const doom = (amount: number): Effect => ({ op: 'doom', amount });
export const rel = (npc: string, amount: number): Effect => ({ op: 'rel', npc, amount });
export const meet = (npc: string): Effect => ({ op: 'meetNpc', npc });
export const encounter = (beast: string): Effect => flag(`encounter:${beast}`, true);
export const schoolXp = (school: string, amount: number, source = 'practice'): Effect => ({ op: 'schoolXp', school, amount, source });
export const martialXp = (amount: number, source = 'combat'): Effect => ({ op: 'martialXp', amount, source });
export const alchemyXp = (amount: number, source = 'experiment'): Effect => ({ op: 'alchemyXp', amount, source });
export const smithXp = (amount: number, source = 'forge'): Effect => ({ op: 'smithXp', amount, source });
export const bond = (amount: number): Effect => ({ op: 'beastBond', amount });
export const chain = (id: string, to: string): Effect => ({ op: 'chain', id, to });
export const log = (text: string, tone: 'good' | 'bad' | 'info' | 'gold' = 'info'): Effect => ({ op: 'log', text, tone });
export const fight = (enemy: string, onWin: Effect[] = [], onLose: Effect[] = [], deadly = false): Effect =>
  ({ op: 'combat', enemy, onWin, onLose, ...(deadly ? { deadly } : {}) });
/** Undead-safe mending: the Undead are healed by grave salts and rites, the living by rest. */
export const mend = (amount: number): Effect => ({ op: 'if', cond: UNDEAD, then: [hp(Math.round(amount / 2)), san(Math.round(amount / 2))], else: [hp(amount)] });

// check source bundles
export const MIGHT: CheckSource[] = [{ martial: true }, { attr: 'might' }];
export const WITS: CheckSource[] = [{ attr: 'intellect' }, { school: '*' }];
export const SILVER: CheckSource[] = [{ attr: 'charisma' }, { meter: 'influence', per: 0.1 }];
export const NECRO: CheckSource[] = [{ school: 'necromancy' }, { school: 'spirit' }, { attr: 'willpower' }];
export const SNEAK: CheckSource[] = [{ attr: 'agility' }, { style: 'moonless_edge' }, { school: 'illusion' }];
export const NERVE: CheckSource[] = [{ attr: 'willpower' }, { school: 'mind' }];
export const BEASTLY: CheckSource[] = [{ tamer: true }, { attr: 'charisma' }];
