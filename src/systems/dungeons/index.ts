/**
 * Agent J — Dungeons (§18). See NOTES.md for the public API.
 */
import { registerTrigger } from '../../core/commands';
import { chooseRoom } from './delve';
import { z } from 'zod';
import {
  registerAction, registerCombatProvider, registerCondition, registerDeckProvider, registerEffect, registerModProvider,
  registerPostAction, registerSeasonHook, registerMode, applyEffect, chance, find, newCtx, type RunState,
} from '../../core';
import { lootOp } from './loot';
import {
  advance, atFloorEnd, canExtract, cleanupIfDead, dungeonAvailable, dungeonsAt, eligibleCompanions, endDelve, killCompanion,
  panicFlight, startDelve, suggestedSupplies, supplyCost, useSupply, exhausted,
} from './delve';
import { SYS, delveOf, type Supply } from './state';

import { installOptions } from './options';
export * from './state';
export { generateFloors, roomPool, roomDef, SYNTHETIC, KIND_WEIGHT } from './gen';
export { rollTable, describe as describeLoot, resolveTable } from './loot';
export {
  roomView, chooseRoom, closeRoom, delveView, dismissReport, dungeonsAt, dungeonAvailable, eligibleCompanions, suggestedSupplies,
  supplyCost, canExtract, atFloorEnd, type RoomView, type RoomChoiceView,
} from './delve';

const O = SYS;
const MAX_COMPANIONS = 3;

interface EnterParams { dungeon: string; supplies?: Partial<Record<Supply, number>>; companions?: string[]; beasts?: string[] }

export function install() {
  // a room is its own decision: a fight in it is replayed from here (S19)
  registerTrigger('room', (s, [key]) => { chooseRoom(s, key as number | string); return { ok: true }; });
  installOptions();
  // ------------------------------------------------------------ effects
  registerEffect('loot', (s, e, ctx) => lootOp(s, e, ctx), {
    owner: O, schema: z.object({ op: z.literal('loot'), table: z.string(), rolls: z.number().int().min(1).optional(), source: z.string().optional() }).strict(),
  });
  registerEffect('enterDungeon', (s, e, ctx) => {
    const d = find('dungeon', e.dungeon);
    if (!d) throw new Error(`unknown dungeon "${e.dungeon}"`);
    if (delveOf(s)) { ctx.notes.push('You are already underground.'); return; }
    if (s.flags[`collapsed:${d.id}`]) { ctx.notes.push(`${d.name} has collapsed.`); return; }
    startDelve(s, d, {});
    ctx.notes.push(`You find yourself inside ${d.name}, without supplies.`);
  }, { owner: O, schema: z.object({ op: z.literal('enterDungeon'), dungeon: z.string() }).strict() });

  // ------------------------------------------------------------ conditions
  registerCondition('inDungeon', (s, a: boolean) => !!delveOf(s) === a, { owner: O, schema: z.boolean() });

  // ------------------------------------------------------------ mode (roadmap §5.2)
  /** Inside a delve only dungeon actions are allowed (enforced in core doAction); you leave only by the dungeon's own
   *  exits: clearing it, extracting, retreating or escaping. */
  registerMode({
    id: 'dungeon', name: 'Dungeon', priority: 50, active: s => !!delveOf(s),
    allows: (_s, a) => (a.category === 'dungeon' ? true : 'You are inside a dungeon: clear it, extract, retreat or escape first.'),
  });

  // ------------------------------------------------------------ actions
  registerAction<EnterParams>({
    id: 'dungeon_enter', name: 'Enter dungeon', category: 'dungeon', desc: 'Delve with supplies and companions. Loot is carried until you extract.',
    slots: 1, fatigueKey: (_s, p) => (p?.dungeon ? `delve:${p.dungeon}` : undefined),
    available: (s, p) => {
      if (delveOf(s)) return 'hidden';
      if (!p?.dungeon) return dungeonsAt(s).length ? 'Choose a dungeon' : 'hidden';
      const d = find('dungeon', p.dungeon);
      if (!d) return 'Unknown dungeon';
      if (s.flags[`collapsed:${d.id}`]) return 'It has collapsed';
      if (!dungeonAvailable(s, d)) return 'You know of no such place';
      if (exhausted(s, d)) return 'Nothing is left down there';
      if (d.location !== s.location) return 'Not here';
      const comps = p.companions ?? [];
      if (comps.length > MAX_COMPANIONS) return `At most ${MAX_COMPANIONS} companions`;
      const ok = new Set(eligibleCompanions(s));
      if (comps.some(c => !ok.has(c))) return 'Only Close Friends and your apprentices will follow you below';
      if (supplyCost(p.supplies ?? suggestedSupplies(d)) > s.gold) return 'Cannot afford the supplies';
      return true;
    },
    run: (s, p, ctx) => {
      const d = find('dungeon', p.dungeon)!;
      const sup = p.supplies ?? suggestedSupplies(d);
      const cost = supplyCost(sup);
      if (cost > 0) applyEffect(s, { op: 'gold', amount: -cost }, ctx);
      startDelve(s, d, { supplies: sup, companions: p.companions, beasts: p.beasts, scale: ctx.scale });
      return { ok: true, msg: `You enter ${d.name}.` };
    },
  });
  const inDelve = (s: RunState): string | true => {
    const d = delveOf(s);
    if (!d) return 'hidden';
    if (d.pending) return d.pending.result ? 'Close the room first' : 'Resolve the room first';
    return true;
  };
  registerAction({
    id: 'dungeon_advance', name: 'Go deeper', category: 'dungeon', desc: 'Enter the next room (descending a floor costs time).',
    slots: s => { const d = delveOf(s); return d && atFloorEnd(d) ? 1 : 0; },
    available: s => { const v = inDelve(s); if (v !== true) return v; const d = delveOf(s)!; return atFloorEnd(d) && d.floor >= d.floors.length - 1 ? 'Nothing deeper' : true; },
    run: s => { const r = advance(s); return { ok: true, msg: r }; },
  });
  registerAction({
    id: 'dungeon_extract', name: 'Extract', category: 'dungeon', desc: 'Climb out and bank everything you carry.', slots: 1,
    available: s => { const v = inDelve(s); if (v !== true) return v; return canExtract(delveOf(s)!) ? true : 'Only between floors'; },
    run: s => { endDelve(s, 'extracted'); return { ok: true }; },
  });
  registerAction({
    id: 'dungeon_retreat', name: 'Retreat', category: 'dungeon', desc: 'Leave mid-floor in a hurry: lose some carried loot.', slots: 1,
    available: s => { const v = inDelve(s); if (v !== true) return v; return canExtract(delveOf(s)!) ? 'Extract instead' : true; },
    run: (s, _p, ctx) => { panicFlight(s, ctx, 20, 40); return { ok: true }; },
  });
  registerAction<{ supply: Supply }>({
    id: 'dungeon_use', name: 'Use supply', category: 'dungeon', desc: 'Drink a potion or eat a ration.', slots: 0,
    available: (s, p) => {
      const d = delveOf(s); if (!d) return 'hidden';
      if (!p?.supply) return 'Choose a supply';
      if (p.supply === 'torches') return 'Torches burn on their own';
      return d.supplies[p.supply] > 0 ? true : `No ${p.supply} left`;
    },
    run: (s, p) => ({ ok: true, msg: useSupply(s, p.supply) }),
  });

  // ------------------------------------------------------------ hooks
  /** A season spent underground eats a ration (or hurts). */
  registerSeasonHook('dungeons:underground', 600, s => {
    const d = delveOf(s); if (!d) return;
    if (d.supplies.food > 0) d.supplies.food--;
    else { const c = newCtx(); applyEffect(s, { op: 'res', id: 'health', amount: -5 }, c); applyEffect(s, { op: 'res', id: 'sanity', amount: -5 }, c); }
  });
  /** Safety net: if an effect moves the hero out mid-delve it counts as a panic flight; death clears the delve. */
  registerPostAction('dungeons:watch', s => {
    const d = delveOf(s);
    if (d && s.location !== d.location) panicFlight(s, newCtx(), 40, 60);
    cleanupIfDead(s);
  });
  registerDeckProvider(s => { const d = delveOf(s); return d ? ['dungeon', `dungeon:${d.dungeon}`] : []; });
  /** Darkness without light or torches, and curses, make every check harder while underground. */
  registerModProvider('dungeons', s => {
    const d = delveOf(s); if (!d) return [];
    let add = 0;
    if (d.modifiers.includes('darkness') && !d.light && d.supplies.torches <= 0) add -= 3;
    if (d.modifiers.includes('cursed')) add -= 1;
    return add ? [{ target: 'check:*', add }] : [];
  });
  // ------------------------------------------------------------ companions in combat
  registerCombatProvider({
    id: 'dungeons:party',
    allies: (s, c) => {
      const d = delveOf(s);
      if (!d || !c.context?.startsWith('dungeon')) return [];
      return d.party.companions.filter(id => s.npcs[id]?.alive).map(id => {
        const n = s.npcs[id];
        const lvl = Math.max(2, ...Object.values(n.skills ?? {}));
        return { id: `companion:${id}`, name: n.name, kind: 'companion' as const, system: O, stats: { hp: 15 + lvl * 5, atk: 2 + lvl, def: 1 + Math.floor(lvl / 2), spd: 3 + Math.floor(lvl / 3) }, abilities: [] };
      });
    },
    after: (s, r) => {
      if (!r.context?.startsWith('dungeon')) return;
      const kind = r.context.split(':')[2];
      const p = kind === 'boss' ? 0.5 : kind === 'elite' ? 0.35 : 0.2;
      for (const a of r.alliesDown) if (a.startsWith('companion:') && chance(s, p)) killCompanion(s, a.slice(10));
    },
  });
}
