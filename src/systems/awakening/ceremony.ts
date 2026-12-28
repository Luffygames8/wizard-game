/**
 * The ceremony as the player meets it (P1B): a contextual "Wait until the awakening" action that keeps the hero where they are, and the guardian and cohort peers drawn on
 * the square during the ceremony window. What is drawn is exactly what the witness logic counts: only living people who are in the town, only while the window is open and the
 * awakening has not yet happened. They use the existing placeholder people sprites; no population simulation (a full crowd would need P2 infrastructure).
 */
import { SEASON_MINUTES, calendar, find, minuteOfSeason, registerAction, registerPresenceProvider, type RunState } from '../../core';
import { CEREMONY_SITE, CEREMONY_START_HOUR, TURNS_PER_YEAR } from './constants';
import { awakeningState } from './index';

/** True from 18:00 on the last day of the year until the awakening resolves, for an opening life that has not yet awakened. */
export function ceremonyActive(s: RunState): boolean {
  const st = awakeningState(s); if (!st?.opening || st.people.hero) return false;
  const c = calendar(s); return s.clock.turn % TURNS_PER_YEAR === TURNS_PER_YEAR - 1 && c.dayOfSeason === 90 && c.hour >= CEREMONY_START_HOUR;
}
/** The last day of the year (the action's availability: you cannot wait for the awakening months ahead). */
const lastDay = (s: RunState) => s.clock.turn % TURNS_PER_YEAR === TURNS_PER_YEAR - 1 && calendar(s).dayOfSeason === 90;

/** Paving tiles of the square, nearest the 'square' anchor first (a fixed order, so the picture is the same every time). */
function squareTiles(mapId: string): { x: number; y: number }[] {
  const def = find('map', mapId) as { rows?: string[]; marks?: Record<string, { type: string; id?: string }>; tileset: string; kind?: string; location: string } | undefined;
  if (!def?.rows || def.kind === 'interior' || def.location !== CEREMONY_SITE.location) return [];
  const anchorCh = Object.entries(def.marks ?? {}).find(([, m]) => m.type === 'anchor' && m.id === 'square')?.[0]; if (!anchorCh) return [];
  let ax = -1, ay = -1; def.rows.forEach((r, y) => { const x = r.indexOf(anchorCh); if (x >= 0) { ax = x; ay = y; } }); if (ax < 0) return [];
  const tiles = find('tileset', def.tileset)?.tiles; const out: { x: number; y: number; d: number }[] = [];
  def.rows.forEach((r, y) => [...r].forEach((ch, x) => { if (tiles?.[ch]?.kind === CEREMONY_SITE.tileKind && !tiles[ch].solid) out.push({ x, y, d: Math.hypot(x - ax, y - ay) }); }));
  return out.sort((p, q) => p.d - q.d || p.y - q.y || p.x - q.x);
}

export function installCeremony() {
  registerAction({
    id: 'opening_wait_awakening', name: 'Wait until the awakening', category: 'self', slots: 0,
    desc: 'Stay exactly where you are until midnight, when the awakening comes. Whether you are at the square then decides who is with you.',
    minutes: s => Math.max(1, SEASON_MINUTES - minuteOfSeason(s)),
    available: s => { const st = awakeningState(s); if (!st?.opening || st.people.hero) return 'hidden'; return lastDay(s) ? true : 'You can wait for the awakening only on the last day of the year.'; },
    run: () => ({ ok: true, msg: 'You wait for midnight.' }),
  });
  // the guardian and the living peers, standing on the square while the ceremony is on (the same people the witness logic counts as present)
  registerPresenceProvider('awakening:ceremony', (s, mapId) => {
    if (!ceremonyActive(s) || s.location !== CEREMONY_SITE.location) return [];
    const st = awakeningState(s)!; const tiles = squareTiles(mapId); if (!tiles.length) return [];
    const sp = s.sys.spatial as { map?: string; x?: number; y?: number } | undefined; const onHero = (t: { x: number; y: number }) => sp?.map === mapId && t.x === sp.x && t.y === sp.y;
    const who = [...st.household, ...st.peers].filter(id => s.npcs[id]?.alive && s.npcs[id].location === CEREMONY_SITE.location);
    // fixed places from the full list, so nobody moves when the hero walks about; only a person whose place is the hero's own tile steps to the next free tile
    const taken = new Set<number>(); const slot = (i: number) => Math.min(tiles.length - 1, 2 + i * 2);
    who.forEach((_, i) => taken.add(slot(i)));
    return who.map((id, i) => {
      let k = slot(i); if (onHero(tiles[k])) { k = tiles.findIndex((t, j) => !taken.has(j) && !onHero(t)); taken.add(k); }
      const t = tiles[k]; const n = s.npcs[id]; return { id, name: n.name, role: n.role, young: n.young, x: t.x, y: t.y, facing: 's' as const };
    });
  });
}
