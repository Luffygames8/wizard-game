/** Dungeons (§18) — private run state and shared helpers. Everything here is plain JSON (saved with the run). */
import type { ContentOf, Effect } from '../../data/schemas';
import { find, sys, type RunState, type CheckTier } from '../../core';

export const SYS = 'dungeons';
export type DungeonDef = ContentOf<'dungeon'>;
export type RoomDef = ContentOf<'dungeonRoom'>;
export type Supply = 'torches' | 'food' | 'potions';
export const SUPPLIES: Supply[] = ['torches', 'food', 'potions'];
/** Gold price per unit of a supply at the dungeon entrance (merchant rooms charge ×1.5). */
export const PRICES: Record<Supply, number> = { torches: 2, food: 3, potions: 12 };

export interface RoomResult {
  text: string; notes: string[]; tone: 'good' | 'bad' | 'info';
  tier?: CheckTier; roll?: { die: number; bonus: number; dc: number };
}
/** The room currently in front of the party (own pending-room mechanism; see NOTES.md). */
export interface RoomPending {
  room: string; kind: RoomDef['kind'];
  /** enemy picked for combat / elite / boss rooms */
  enemy?: string;
  /** notes from supply consumption / modifiers when this room was entered */
  upkeep: string[];
  result?: RoomResult;
}
export interface Delve {
  dungeon: string; location: string;
  /** 0-based index of this visit (seeds floor generation) */
  visit: number;
  /** 0-based current floor; `room` = index of the NEXT room to reveal on that floor */
  floor: number; room: number;
  floors: string[][];
  /** loot carried, not yet banked: gold total + other effect bundles */
  carriedGold: number; carried: Effect[][];
  supplies: Record<Supply, number>;
  party: { companions: string[]; beasts: string[] };
  modifiers: string[];
  /** flags this delve set (removed on exit) */
  setFlags: string[];
  /** loot multiplier from the enter action's diminishing returns (ctx.scale) */
  scale: number;
  startTurn: number; roomsSeen: number;
  /** party has a light capability (torch use reduced) */
  light: boolean;
  /** room kinds revealed so far, per floor (UI map) */
  seenKinds: string[][];
  /** loot rolls made per room (keys each roll to its room, so reloads and detours cannot change it) */
  lootN?: Record<string, number>;
  pending?: RoomPending;
}
export type DelveOutcome = 'extracted' | 'cleared' | 'fled' | 'died';
export interface DelveReport {
  dungeon: string; outcome: DelveOutcome; text: string; tone: 'good' | 'bad' | 'info';
  banked: { gold: number; bundles: number }; lost: { gold: number; bundles: number };
  firstClear?: boolean; floorReached: number;
}
export interface DungeonsSys {
  delve?: Delve;
  /** dungeon id -> number of delves started */
  visits: Record<string, number>;
  /** dungeon id -> number of full clears */
  clears: Record<string, number>;
  /** dungeon id -> deepest floor reached (1-based) */
  deepest: Record<string, number>;
  /** shown once after a delve ends; UI dismisses with dismissReport */
  report?: DelveReport;
}
export const ds = (s: RunState) => sys<DungeonsSys>(s, SYS, () => ({ visits: {}, clears: {}, deepest: {} }));
export const delveOf = (s: RunState) => ds(s).delve;
export const dungeonOf = (d: Delve) => find('dungeon', d.dungeon);

/** Rooms per floor: tier I–II 3, III–V 4, VI 5. */
export const roomsPerFloor = (tier: number) => 3 + Math.floor(tier / 3);
/** §18 anti-grind: loot multiplier by number of previous full clears of this dungeon. */
export const REPEAT_LOOT = [1, 0.6, 0.4, 0.25, 0.15];
export const repeatLootMult = (clears: number) => REPEAT_LOOT[Math.min(clears, REPEAT_LOOT.length - 1)];
/** Deeper floors pay better: gold ×(1 + 0.25 per floor below the first). */
export const depthMult = (floor: number) => 1 + 0.25 * floor;
