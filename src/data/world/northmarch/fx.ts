/**
 * Northmarch content helpers (not a content file: boot only loads *.content.ts).
 * Short effect builders and check-source lists shared by the Northmarch event, chain and contract files.
 */
import type { Effect, CheckSource } from '../../schemas';

type In = { op: string } & Record<string, unknown>;
const e = (x: In) => x as unknown as Effect;

// --- core resources & gold
export const gold = (amount: number) => e({ op: 'gold', amount });
export const pay = (amount: number) => e({ op: 'pay', amount });
export const hp = (amount: number) => e({ op: 'res', id: 'health', amount });
export const sta = (amount: number) => e({ op: 'res', id: 'stamina', amount });
export const san = (amount: number) => e({ op: 'res', id: 'sanity', amount });
export const mana = (amount: number) => e({ op: 'res', id: 'mana', amount });
export const vigor = (amount: number) => e({ op: 'res', id: 'vigor', amount });
export const tox = (amount: number) => e({ op: 'res', id: 'toxicity', amount });
export const cor = (amount: number) => e({ op: 'res', id: 'corruption', amount });
export const stag = (amount: number) => e({ op: 'res', id: 'stagnation', amount });
export const time = (slots: number) => e({ op: 'time', slots });
export const injury = (id: string) => e({ op: 'injury', id });
export const doom = (amount: number) => e({ op: 'doom', amount });

// --- meters
const meter = (id: string, amount: number, key?: string) => e(key ? { op: 'meter', id, amount, key } : { op: 'meter', id, amount });
export const honor = (n: number) => meter('honor', n);
export const fame = (n: number) => meter('fame', n);
export const infamy = (n: number) => meter('infamy', n);
export const prestige = (n: number) => meter('prestige', n);
export const influence = (n: number) => meter('influence', n);
export const morality = (n: number) => meter('morality', n);
export const rep = (n: number) => meter('reputation', n, 'northmarch');
export const clan = (n: number) => meter('reputation', n, 'faction:clans_of_northmarch');
export const crown = (n: number) => meter('reputation', n, 'faction:crown_of_aldermere');
export const piety = (n: number, deity = 'verdana') => meter('piety', n, deity);

// --- social
export const rel = (npc: string, amount: number) => e({ op: 'rel', npc, amount });
export const meet = (npc: string) => e({ op: 'meetNpc', npc });

// --- flags, items, flow
export const flag = (id: string, value?: number | boolean | string) => e(value === undefined ? { op: 'flag', id } : { op: 'flag', id, value });
export const unflag = (id: string) => e({ op: 'unflag', id });
export const enc = (beast: string) => flag(`encounter:${beast}`);
export const item = (id: string, qty = 1) => e({ op: 'item', id, qty });
export const ingr = (id: string, qty = 1) => e({ op: 'ingredient', id, qty });
export const potion = (id: string, qty = 1) => e({ op: 'potion', id, qty });
export const weapon = (id: string) => e({ op: 'weapon', id });
export const loot = (table: string, rolls?: number) => e(rolls ? { op: 'loot', table, rolls } : { op: 'loot', table });
export const egg = (id = '*') => e({ op: 'egg', id });
export const log = (text: string, tone: 'good' | 'bad' | 'info' | 'gold' = 'info') => e({ op: 'log', text, tone });
export const chain = (id: string, to: string) => e({ op: 'chain', id, to });
export const schedule = (event: string, inSeasons: number, location?: string) => e(location ? { op: 'schedule', event, inSeasons, location } : { op: 'schedule', event, inSeasons });
export const offer = (contract: string) => e({ op: 'offerContract', contract });
export const fight = (enemy: string, onWin: Effect[], onLose: Effect[], deadly = false) => e({ op: 'combat', enemy, onWin, onLose, deadly });
export const random = (...options: [number, Effect[]][]) => e({ op: 'random', options: options.map(([weight, effects]) => ({ weight, effects })) });
export const feat = (id: string) => e({ op: 'feat', id });

// --- power-system XP
export const mxp = (amount: number) => e({ op: 'martialXp', amount });
export const sxp = (amount: number, style = '*') => e({ op: 'styleXp', style, amount });
export const schXp = (amount: number, school = '*') => e({ op: 'schoolXp', school, amount });
export const alcXp = (amount: number) => e({ op: 'alchemyXp', amount });
export const smXp = (amount: number) => e({ op: 'smithXp', amount });
export const bond = (amount: number, beast = '*') => e({ op: 'beastBond', amount, beast });
export const learnStyle = (style: string) => e({ op: 'learnStyle', style });
export const learnRecipe = (recipe: string) => e({ op: 'learnRecipe', recipe });

// --- check source lists
export const MARTIAL: CheckSource[] = [{ martial: true }, { style: '*' }, { attr: 'might' }];
export const DUEL: CheckSource[] = [{ martial: true }, { style: '*' }, { attr: 'agility' }];
export const MIGHT: CheckSource[] = [{ attr: 'might' }, { martial: true }];
export const AGILE: CheckSource[] = [{ attr: 'agility' }, { style: 'gale_step' }];
export const TALK: CheckSource[] = [{ attr: 'charisma' }, { meter: 'honor', per: 0.1 }];
export const WITS: CheckSource[] = [{ attr: 'intellect' }, { school: 'divination' }];
export const WILL: CheckSource[] = [{ attr: 'willpower' }];
export const LUCK: CheckSource[] = [{ attr: 'luck' }];
export const MAGIC: CheckSource[] = [{ school: '*' }, { attr: 'intellect' }];
export const TAMER: CheckSource[] = [{ tamer: true }, { attr: 'charisma' }];
export const ALCH: CheckSource[] = [{ alchemy: true }, { attr: 'intellect' }];
export const SMITH: CheckSource[] = [{ smithing: true }, { attr: 'might' }];
export const HUNT: CheckSource[] = [{ style: 'hawk_eye' }, { tamer: true }, { beastAbility: 'scout' }, { attr: 'agility' }];
export const SURVIVE: CheckSource[] = [{ attr: 'willpower' }, { attr: 'might' }, { beastAbility: 'guard' }, { school: 'ice' }];
