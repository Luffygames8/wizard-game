/**
 * Heartlands content helpers (not a content file). Short builders for the effects and checks the
 * heartlands events, contracts and chains use over and over.
 */
import type { Effect, Cond, CheckSource } from '../../schemas';

export const REGION = 'heartlands';

// ---------------------------------------------------------------- effects
export const gold = (amount: number): Effect => ({ op: 'gold', amount });
export const meter = (id: string, amount: number, key?: string): Effect => (key ? { op: 'meter', id, amount, key } : { op: 'meter', id, amount });
export const rep = (n: number): Effect => meter('reputation', n, REGION);
export const crown = (n: number): Effect => meter('reputation', n, 'faction:crown_of_aldermere');
export const dawn = (n: number): Effect => meter('reputation', n, 'faction:order_of_dawn_faction');
export const fame = (n: number): Effect => meter('fame', n);
export const honor = (n: number): Effect => meter('honor', n);
export const infamy = (n: number): Effect => meter('infamy', n);
export const prestige = (n: number): Effect => meter('prestige', n);
export const influence = (n: number): Effect => meter('influence', n);
export const morality = (n: number): Effect => meter('morality', n);
export const piety = (n: number): Effect => meter('piety', n, 'solenne');
export const hp = (amount: number): Effect => ({ op: 'res', id: 'health', amount });
export const stam = (amount: number): Effect => ({ op: 'res', id: 'stamina', amount });
export const sanity = (amount: number): Effect => ({ op: 'res', id: 'sanity', amount });
export const corruption = (amount: number): Effect => ({ op: 'res', id: 'corruption', amount });
export const toxicity = (amount: number): Effect => ({ op: 'res', id: 'toxicity', amount });
export const time = (slots: number): Effect => ({ op: 'time', slots });
export const flag = (id: string, value?: number | boolean | string): Effect => (value === undefined ? { op: 'flag', id } : { op: 'flag', id, value });
export const unflag = (id: string): Effect => ({ op: 'unflag', id });
export const item = (id: string, qty = 1): Effect => ({ op: 'item', id, qty });
export const potion = (id: string, qty = 1): Effect => ({ op: 'potion', id, qty });
export const ingredient = (id: string, qty = 1): Effect => ({ op: 'ingredient', id, qty });
export const loot = (table: string, rolls?: number): Effect => (rolls ? { op: 'loot', table, rolls } : { op: 'loot', table });
export const rel = (npc: string, amount: number): Effect => ({ op: 'rel', npc, amount });
export const meet = (npc: string): Effect => ({ op: 'meetNpc', npc });
export const injury = (id: string): Effect => ({ op: 'injury', id });
export const chain = (id: string, to: string): Effect => ({ op: 'chain', id, to });
export const encounter = (beast: string): Effect => flag(`encounter:${beast}`);
export const fight = (enemy: string, onWin: Effect[] = [], onLose: Effect[] = [], deadly = false): Effect =>
  (deadly ? { op: 'combat', enemy, onWin, onLose, deadly } : { op: 'combat', enemy, onWin, onLose });
export const log = (text: string, tone: 'good' | 'bad' | 'info' | 'gold' = 'info'): Effect => ({ op: 'log', text, tone });
export const chance = (p: number, then: Effect[], otherwise: Effect[] = []): Effect => ({ op: 'if', cond: { chance: p }, then, else: otherwise });

// ---------------------------------------------------------------- checks
export const CHA: CheckSource[] = [{ attr: 'charisma' }];
export const INT: CheckSource[] = [{ attr: 'intellect' }];
export const AGI: CheckSource[] = [{ attr: 'agility' }];
export const MIG: CheckSource[] = [{ attr: 'might' }];
export const WIL: CheckSource[] = [{ attr: 'willpower' }];
export const LUCK: CheckSource[] = [{ attr: 'luck' }];
export const FIGHT: CheckSource[] = [{ martial: true }, { school: '*' }, { attr: 'might' }];
export const SNEAK: CheckSource[] = [{ attr: 'agility' }, { itemTag: 'veil', bonus: 3 }];
export const LOCKS: CheckSource[] = [{ attr: 'agility' }, { itemTag: 'lockpicks', bonus: 4 }];
export const TALK: CheckSource[] = [{ attr: 'charisma' }, { meter: 'prestige', per: 0.02 }];
export const COURT: CheckSource[] = [{ attr: 'charisma' }, { meter: 'influence', per: 0.1 }, { meter: 'prestige', per: 0.02 }];
export const ARCANA: CheckSource[] = [{ school: '*' }, { attr: 'intellect' }];
export const BREW: CheckSource[] = [{ alchemy: true }, { attr: 'intellect' }];
export const FORGE: CheckSource[] = [{ smithing: true }, { attr: 'might' }];
export const TAME: CheckSource[] = [{ tamer: true }, { attr: 'charisma' }, { attr: 'willpower' }];
export const TRACK: CheckSource[] = [{ attr: 'intellect' }, { beastAbility: 'scout' }, { tamer: true }];

// ---------------------------------------------------------------- conditions
export const at = (loc: string): Cond => ({ location: loc });
export const isClass = (id: string): Cond => ({ class: id });
