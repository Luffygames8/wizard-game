/** Deterministic position hash in [0,1): the one source of variation for scenery, so nothing changes between visits or reloads. */
export const hash = (x: number, y: number, n = 0) => { let h = (x * 374761393 + y * 668265263 + n * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
