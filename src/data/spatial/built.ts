/** Tiles a finished public work covers (tiles from the art drawing): solid once its flag is set. Saplings, beds, troughs and barrels stay walkable. */
const run = (x0: number, x1: number, y: number): [number, number][] => Array.from({ length: x1 - x0 + 1 }, (_, i) => [x0 + i, y]);
export const BUILT: Record<string, { map: string; tiles: readonly (readonly [number, number])[] }> = {
  'scenery:work_well_deep': { map: 'millbrook', tiles: [[13, 18]] },
  'scenery:work_school_yard': { map: 'millbrook', tiles: [...run(8, 10, 34), ...run(8, 10, 35)] },
  'scenery:work_hall_porch': { map: 'millbrook', tiles: [...run(19, 21, 24), ...run(19, 21, 25)] },
  'scenery:work_hall_shed': { map: 'millbrook', tiles: [[20, 25], [21, 25]] },
};
