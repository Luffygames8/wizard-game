/** The seed of the last opening-test character, kept in this browser so "REPLAY the same character" can recreate it exactly (same household, birth season, talents and cohort). Test-only convenience; never read by the game. */
const KEY = 'arcane-life:opening:last-seed';
const store = (): Storage | null => { try { return globalThis.localStorage ?? null; } catch { return null; } };
export const lastOpeningSeed = (): number | null => { try { const v = store()?.getItem(KEY); const n = v === null || v === undefined ? NaN : Number(v); return Number.isInteger(n) ? n : null; } catch { return null; } };
export const rememberOpeningSeed = (seed: number) => { try { store()?.setItem(KEY, String(seed)); } catch { /* storage may be blocked: replay is then unavailable */ } };
