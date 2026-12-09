/** Small effect builders shared by the Tidelands content files (not a content file). */
import type { Effect } from '../../schemas';
export { hiddenDeed } from '../../standing/witness';

export const meter = (id: string, amount: number, key?: string): Effect => (key ? { op: 'meter', id, amount, key } : { op: 'meter', id, amount });
export const rep = (amount: number): Effect => ({ op: 'meter', id: 'reputation', key: '$region', amount });
export const consortium = (amount: number): Effect => ({ op: 'meter', id: 'reputation', key: 'faction:tide_consortium', amount });
export const gold = (amount: number): Effect => ({ op: 'gold', amount });
export const res = (id: string, amount: number): Effect => ({ op: 'res', id, amount });
export const flag = (id: string, value?: number | boolean | string): Effect => (value === undefined ? { op: 'flag', id } : { op: 'flag', id, value });
export const time = (slots: number): Effect => ({ op: 'time', slots });
export const loot = (table: string, rolls?: number): Effect => (rolls ? { op: 'loot', table, rolls } : { op: 'loot', table });
export const relNpc = (amount: number, npc = '$npc'): Effect => ({ op: 'rel', npc, amount });
export const encounter = (beast: string): Effect => ({ op: 'flag', id: `encounter:${beast}` });
export const log = (text: string, tone: 'good' | 'bad' | 'info' | 'gold' = 'info'): Effect => ({ op: 'log', text, tone });
