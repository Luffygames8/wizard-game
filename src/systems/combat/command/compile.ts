/**
 * Turns a life into a fight: the two sides' numbers, the abilities that can be prepared (the authored catalogue plus everything the
 * existing systems already offer, under their old ids) and what the enemy may do.
 */
import type { Effect } from '../../../data/schemas';
import type { CombatAlly, CombatContext } from '../../../core/combat';
import { all, find } from '../../../core/db';
import { attr, modded, moddedExact } from '../../../core/mods';
import { rankOf } from '../../../core/progress';
import type { RunState } from '../../../core/state';
import type { EnemyDef, HeroStats, OptionView } from '../resolve';
import type { Move } from './rules';

export interface Prepared {
  id: string; move: Move; source: 'catalogue' | 'option';
  /** how many times in one fight; Infinity for what only the pools limit */
  uses: number;
  /** carried in the bag: offered under More and not one of the six */
  item: boolean;
  /** provider of an existing option, so its XP and side effects still happen */
  provider?: string;
  /** costs beyond mana, vigor and health, paid at settlement for each use */
  extra: Effect[];
  dark?: boolean;
  /** why it cannot be used at all, when it cannot */
  why?: string;
}

const move = (p: Pick<Move, 'id' | 'name'> & Partial<Move>): Move => ({
  desc: p.name, discipline: 'general', delivery: 'self', scaling: 'none', power: 0, accuracy: 95, priority: 0, cost: {}, protect: false, unblockable: false,
  glance: false, pierce: false, poise: 1, effects: [], tags: [], ...p,
});

export const strikeMove = (): Move => find('ability', 'strike') ?? move({ id: 'strike', name: 'Basic Strike', delivery: 'contact', scaling: 'physical' });

/** An option a system already offers, given a body in the round rules without changing its id. */
function fromOption(o: OptionView): Omit<Prepared, 'source' | 'uses' | 'item'> {
  const tags = o.tags ?? [];
  const spell = tags.includes('spell');
  const cost: Move['cost'] = {}; const extra: Effect[] = [];
  for (const e of o.cost ?? []) {
    const r = e as { op: string; id?: string; amount?: number };
    if (r.op === 'res' && (r.id === 'mana' || r.id === 'vigor') && (r.amount ?? 0) < 0) cost[r.id] = (cost[r.id] ?? 0) - r.amount!;
    else extra.push(e);
  }
  const base = { id: o.id, name: o.name, desc: o.desc ?? o.name, element: o.element === 'none' ? undefined : o.element, cost };
  const scaling = spell ? 'magical' as const : 'physical' as const;
  const delivery = spell ? 'projectile' as const : 'contact' as const;
  const p = o.eff;
  const status = (id: 'bound' | 'weakened' | 'exposed' | 'quickened', turns: number, on: 'target' | 'self' = 'target', chance = 1) => ({ t: 'status' as const, id, turns, on, chance });
  let m: Move;
  switch (o.kind) {
    case 'attack': case 'summon': m = move({ ...base, scaling, delivery, power: Math.round(o.kind === 'summon' ? p * 0.8 : p) }); break;
    case 'heal': m = move({ ...base, scaling, power: p, effects: [{ t: 'heal', factor: 1 }] }); break;
    case 'defend': m = move({ ...base, scaling, power: p, priority: 2, effects: [{ t: 'shield', factor: 1 }] }); break;
    case 'control': m = move({ ...base, delivery: 'projectile', poise: 5, effects: [status('bound', 2, 'target', 0.7)] }); break;
    case 'debuff': m = move({ ...base, delivery: 'projectile', effects: [status('weakened', 3), status('exposed', 2)] }); break;
    case 'flee': m = move({ ...base, effects: [{ t: 'flee', bonus: p / 50 }] }); break;
    default: m = move({ ...base, effects: [status('quickened', 3, 'self'), status('exposed', 2)] });
  }
  // what the advanced and ancient techniques do beyond their blow
  const mech = tags.find(x => x.startsWith('mech:'))?.slice(5);
  if (mech === 'pierce') m = { ...m, pierce: true, unblockable: true };
  if (mech === 'drain') m = { ...m, effects: [...m.effects, { t: 'drain', factor: 0.5 }] };
  if (mech === 'echo') m = { ...m, power: Math.round(m.power * 1.3) };
  if (mech === 'bind') m = { ...m, effects: [...m.effects, status('bound', 2)] };
  if (mech === 'surge') m = { ...m, effects: [...m.effects, status('quickened', 3, 'self')] };
  if (mech === 'ward') m = { ...m, effects: [...m.effects, { t: 'shield', factor: 0.5 }] };
  m = { ...m, tags };
  return { id: o.id, move: m, extra, dark: tags.includes('dark'), why: o.eff <= 0 ? 'Your injuries make this impossible' : undefined };
}

const trackRank = (s: RunState, key: string) => rankOf(s, key);
/** Has the life earned an authored ability? Known abilities are worked out from ranks, never stored. */
export function meets(s: RunState, m: Move, hasBeast: boolean): boolean {
  const r = m.requires;
  if (!r) return true;
  if (r.tamer !== undefined) return hasBeast && trackRank(s, 'tamer') >= r.tamer;
  if (r.school) return trackRank(s, `school:${r.school}`) >= (r.rank ?? 1);
  if (r.style) return trackRank(s, `style:${r.style}`) >= (r.rank ?? 1);
  return trackRank(s, 'martial') >= (r.martial ?? 0);
}

/** Everything the life could prepare for this fight, usable or not. */
export function knownAbilities(s: RunState, _c: CombatContext, options: OptionView[], allies: CombatAlly[]): Prepared[] {
  const hasBeast = allies.some(a => a.kind === 'beast');
  const authored: Prepared[] = all('ability')
    .filter(m => m.id !== 'strike' && m.discipline !== 'enemy' && !m.beast && meets(s, m, hasBeast))
    .sort((a, b) => a.id.localeCompare(b.id))
    .map(m => ({ id: m.id, move: m, source: 'catalogue', uses: m.tags.includes('once') ? 1 : Infinity, item: false, extra: [], dark: m.tags.includes('dark') }));
  const offered: Prepared[] = options.map(o => {
    const f = fromOption(o);
    const item = /^(potion|item|bomb|scroll):/.test(o.id) || o.id.startsWith('alch');
    const paid = (f.move.cost.mana ?? 0) + (f.move.cost.vigor ?? 0) > 0;
    return { ...f, source: 'option', provider: o.provider, item, uses: o.uses ?? (paid && !item ? Infinity : 1) };
  });
  return [...offered, ...authored];
}

export function heroMagic(s: RunState, armour: number): { matk: number; mdef: number } {
  const best = Math.max(0, ...all('school').map(x => trackRank(s, `school:${x.id}`)));
  const int = attr(s, 'intellect'), wil = attr(s, 'willpower');
  // spells stand on the same scale as blows (2 + might + half agility, and training): otherwise a mage's fist outdoes their craft
  return { matk: modded(s, 'combat:atk', 2 + int + 0.5 * wil + 2 * best), // armour and hardiness still count for half against spells and breath, so a flame is not twice a blade
    mdef: modded(s, 'combat:def', 1 + 0.4 * wil + 0.3 * int + 2 * trackRank(s, 'school:warding') + 0.5 * Math.max(0, armour - moddedExact(s, 'combat:def', 0))) };
}

/** A companion's own repertoire: a plain blow and what its species is named for. */
export function beastMoves(a: CombatAlly): Move[] {
  const own = a.kind === 'beast' ? all('ability').filter(m => m.beast && a.abilities.includes(m.beast)) : [];
  return [strikeMove(), ...own.sort((x, y) => x.id.localeCompare(y.id))];
}

export interface EnemyPlan { endurance: number; moves: { move: string; weight: number }[]; temperament: string; immune: string[]; absorb: string[]; phases: { below: number; say: string; moves: { move: string; weight: number }[] }[] }
const ELEMENT_MOVE: Record<string, string> = { fire: 'e_flame', ice: 'e_frost', shadow: 'e_bolt', death: 'e_bolt', void: 'e_bolt', water: 'e_frost', earth: 'e_heavy', metal: 'e_guard', nature: 'e_venom' };
export function enemyPlan(e: EnemyDef): EnemyPlan {
  const script = all('enemyScript').find(x => x.enemy === e.id);
  if (script) return { moves: script.moves, temperament: script.temperament, endurance: script.endurance, immune: script.immune, absorb: script.absorb, phases: script.phases ?? [] };
  const w = (move: string, weight: number) => ({ move, weight });
  return {
    endurance: 1, moves: [w('e_blow', 4), w('e_heavy', 2), w(ELEMENT_MOVE[e.element] ?? (e.level >= 3 ? 'e_lunge' : 'e_rake'), 2)],
    temperament: e.behaviour === 'pack' ? 'wild' : 'aggressive', immune: e.element === 'death' ? ['poisoned'] : [], absorb: [], phases: [],
  };
}
export const moveById = (id: string): Move => find('ability', id) ?? strikeMove();
export type { HeroStats };
