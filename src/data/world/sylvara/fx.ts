/**
 * Sylvara content helpers (not a content file). Small effect builders shared by the region's event/contract files.
 */
import type { Effect, CheckSource, Cond } from '../../schemas';

export const meter = (id: string, amount: number, key?: string): Effect => (key ? { op: 'meter', id, amount, key } : { op: 'meter', id, amount });
/** Sylvara regional reputation */
export const rep = (n: number): Effect => meter('reputation', n, 'sylvara');
/** Standing with the elven Sylvan Court */
export const court = (n: number): Effect => meter('reputation', n, 'faction:sylvan_court');
export const fame = (n: number): Effect => meter('fame', n);
export const honor = (n: number): Effect => meter('honor', n);
export const morality = (n: number): Effect => meter('morality', n);
export const prestige = (n: number): Effect => meter('prestige', n);
export const infamy = (n: number): Effect => meter('infamy', n);
export const influence = (n: number): Effect => meter('influence', n);
export const piety = (n: number): Effect => meter('piety', n, 'verdana');

export const gold = (amount: number): Effect => ({ op: 'gold', amount });
export const pay = (amount: number): Effect => ({ op: 'pay', amount });
export const res = (id: string, amount: number): Effect => ({ op: 'res', id, amount });
export const hp = (n: number): Effect => res('health', n);
export const sta = (n: number): Effect => res('stamina', n);
export const san = (n: number): Effect => res('sanity', n);
export const corrupt = (n: number): Effect => res('corruption', n);
export const tox = (n: number): Effect => res('toxicity', n);
export const time = (slots: number): Effect => ({ op: 'time', slots });
export const flag = (id: string, value?: number | boolean | string): Effect => (value === undefined ? { op: 'flag', id } : { op: 'flag', id, value });
export const unflag = (id: string): Effect => ({ op: 'unflag', id });
export const item = (id: string, qty = 1): Effect => ({ op: 'item', id, qty });
export const ing = (id: string, qty = 1): Effect => ({ op: 'ingredient', id, qty });
export const potion = (id: string, qty = 1): Effect => ({ op: 'potion', id, qty });
export const loot = (table: string, rolls?: number): Effect => (rolls ? { op: 'loot', table, rolls } : { op: 'loot', table });
export const rel = (npc: string, amount: number): Effect => ({ op: 'rel', npc, amount });
export const meet = (npc: string): Effect => ({ op: 'meetNpc', npc });
export const encounter = (beast: string): Effect => flag(`encounter:${beast}`);
export const bond = (amount: number): Effect => ({ op: 'beastBond', amount });
export const egg = (id: string): Effect => ({ op: 'egg', id });
export const doom = (amount: number): Effect => ({ op: 'doom', amount });
export const chain = (id: string, to: string): Effect => ({ op: 'chain', id, to });
export const log = (text: string, tone: 'good' | 'bad' | 'info' | 'gold' = 'info'): Effect => ({ op: 'log', text, tone });
export const fight = (enemy: string, onWin: Effect[] = [], onLose: Effect[] = [], deadly?: boolean): Effect =>
  (deadly ? { op: 'combat', enemy, onWin, onLose, deadly } : { op: 'combat', enemy, onWin, onLose });

export const schoolXp = (amount: number, school = '*', source = 'practice'): Effect => ({ op: 'schoolXp', school, amount, source });
export const martialXp = (amount: number, source = 'combat'): Effect => ({ op: 'martialXp', amount, source });
export const styleXp = (style: string, amount: number, source = 'spar'): Effect => ({ op: 'styleXp', style, amount, source });
export const alchemyXp = (amount: number, source = 'experiment'): Effect => ({ op: 'alchemyXp', amount, source });
export const smithXp = (amount: number, source = 'commission'): Effect => ({ op: 'smithXp', amount, source });

/** Common check source bundles */
export const CHA: CheckSource[] = [{ attr: 'charisma' }];
export const WIT: CheckSource[] = [{ attr: 'intellect' }];
export const AGI: CheckSource[] = [{ attr: 'agility' }];
export const MIG: CheckSource[] = [{ attr: 'might' }];
export const WIL: CheckSource[] = [{ attr: 'willpower' }];
export const LUCK: CheckSource[] = [{ attr: 'luck' }];
export const COURTLY: CheckSource[] = [{ attr: 'charisma' }, { meter: 'reputation', key: 'faction:sylvan_court', per: 0.15 }, { meter: 'prestige', per: 0.02 }];
export const WILDCRAFT: CheckSource[] = [{ attr: 'willpower' }, { school: 'nature' }, { tamer: true }, { beastAbility: 'scout' }];
export const BEASTLY: CheckSource[] = [{ tamer: true }, { attr: 'charisma' }, { attr: 'willpower' }];
export const FIGHT: CheckSource[] = [{ martial: true }, { attr: 'might' }, { school: '*' }];
export const CLIMB: CheckSource[] = [{ attr: 'agility' }, { itemTag: 'climbing_gear', bonus: 4 }, { beastAbility: 'fly' }];
export const HERBAL: CheckSource[] = [{ alchemy: true }, { attr: 'intellect' }, { school: 'nature' }];

/** Condition: hero is an elf or fae-touched (welcome in the court). */
export const ELFKIN: Cond = { race: ['elf', 'fae_touched'] };
