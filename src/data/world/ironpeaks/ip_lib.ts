/**
 * Small effect/check helpers shared by the Ironpeaks content files (not a content file itself).
 */
import type { Effect, CheckSource, Cond } from '../../schemas';

export const gold = (amount: number): Effect => ({ op: 'gold', amount });
export const pay = (amount: number, allowDebt = false): Effect => (allowDebt ? { op: 'pay', amount, allowDebt } : { op: 'pay', amount });
export const res = (id: string, amount: number): Effect => ({ op: 'res', id, amount });
export const hp = (n: number) => res('health', n);
export const stam = (n: number) => res('stamina', n);
export const san = (n: number) => res('sanity', n);
export const corrupt = (n: number) => res('corruption', n);
export const tox = (n: number) => res('toxicity', n);
export const meter = (id: string, amount: number, key?: string): Effect => (key ? { op: 'meter', id, amount, key } : { op: 'meter', id, amount });
export const rep = (n: number) => meter('reputation', n, '$region');
export const holds = (n: number) => meter('reputation', n, 'faction:deep_holds');
export const fame = (n: number) => meter('fame', n);
export const honor = (n: number) => meter('honor', n);
export const infamy = (n: number) => meter('infamy', n);
export const moral = (n: number) => meter('morality', n);
export const prestige = (n: number) => meter('prestige', n);
export const influence = (n: number) => meter('influence', n);
export const piety = (n: number) => meter('piety', n, 'ferrum');
export const flag = (id: string, value?: number | boolean | string): Effect => (value === undefined ? { op: 'flag', id } : { op: 'flag', id, value });
export const unflag = (id: string): Effect => ({ op: 'unflag', id });
export const rel = (npc: string, amount: number): Effect => ({ op: 'rel', npc, amount });
export const meet = (npc: string): Effect => ({ op: 'meetNpc', npc });
export const time = (slots: number): Effect => ({ op: 'time', slots });
export const loot = (table: string, rolls?: number): Effect => (rolls ? { op: 'loot', table, rolls } : { op: 'loot', table });
export const item = (id: string, qty = 1): Effect => ({ op: 'item', id, qty });
export const ingr = (id: string, qty = 1): Effect => ({ op: 'ingredient', id, qty });
export const potion = (id: string, qty = 1): Effect => ({ op: 'potion', id, qty });
export const mat = (id: string, qty = 1): Effect => ({ op: 'material', id, qty });
export const smithXp = (amount: number): Effect => ({ op: 'smithXp', amount });
export const alcXp = (amount: number): Effect => ({ op: 'alchemyXp', amount });
export const martialXp = (amount: number): Effect => ({ op: 'martialXp', amount });
export const schoolXp = (school: string, amount: number): Effect => ({ op: 'schoolXp', school, amount });
export const bond = (amount: number, beast?: string): Effect => (beast ? { op: 'beastBond', amount, beast } : { op: 'beastBond', amount });
export const injury = (id: string): Effect => ({ op: 'injury', id });
export const doom = (amount: number): Effect => ({ op: 'doom', amount });
export const fight = (enemy: string, onWin: Effect[] = [], onLose: Effect[] = [], deadly = false): Effect =>
  ({ op: 'combat', enemy, onWin, onLose, ...(deadly ? { deadly } : {}) });
export const encounter = (beast: string) => flag(`encounter:${beast}`, true);
export const chain = (id: string, to: string): Effect => ({ op: 'chain', id, to });
export const log = (text: string, tone: 'good' | 'bad' | 'info' | 'gold' = 'info'): Effect => ({ op: 'log', text, tone });
/** Only when the run's calamity is the dragon war. */
export const ifDragon = (then: Effect[], otherwise: Effect[] = []): Effect => ({ op: 'if', cond: { calamity: 'dragon_war' }, then, else: otherwise });

export const MIGHT: CheckSource = { attr: 'might' };
export const AGI: CheckSource = { attr: 'agility' };
export const INT: CheckSource = { attr: 'intellect' };
export const WIL: CheckSource = { attr: 'willpower' };
export const CHA: CheckSource = { attr: 'charisma' };
export const LUCK: CheckSource = { attr: 'luck' };
export const SMITH: CheckSource = { smithing: true };
export const MARTIAL: CheckSource = { martial: true };
export const ALC: CheckSource = { alchemy: true };
export const TAMER: CheckSource = { tamer: true };
export const MAGIC: CheckSource = { school: '*' };
export const school = (id: string, minRank?: number): CheckSource => (minRank ? { school: id, minRank } : { school: id });

export const CLASS = {
  wizard: { class: 'wizard' } as Cond,
  alchemist: { class: 'alchemist' } as Cond,
  tamer: { class: 'beast_tamer' } as Cond,
  swordsman: { class: 'swordsman' } as Cond,
  smith: { class: 'blacksmith' } as Cond,
};
