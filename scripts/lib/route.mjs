/**
 * Walking routes for the browser scripts, worked out from the map content so a reshaped map needs no hand-written waypoints.
 * The scripts still move with real touches on the D-pad; this only says which button comes next.
 */
import { readFileSync } from 'node:fs';

const SRC = readFileSync(new URL('../../src/data/spatial/millbrook.content.ts', import.meta.url), 'utf8');
const rowsAfter = from => { const a = SRC.indexOf('rows: [', from); return SRC.slice(a + 7, SRC.indexOf('],', a)).match(/'[^']*'/g).map(r => r.slice(1, -1)); };
const solidMarks = new Set([...SRC.matchAll(/^\s*'?(\w)'?: \{ type: '(?:facility|sign|look)'/gm)].map(m => m[1]));
const passMarks = new Set([...SRC.matchAll(/^\s*'?(\w)'?: \{ type: '(?:door|exit)'/gm)].map(m => m[1]));
const OUTDOOR = 'twfRrWhFnjy', INDOOR = 'Wcth';
const MAPS = {
  millbrook: [rowsAfter(SRC.indexOf("id: 'millbrook', name")), OUTDOOR],
  millbrook_orchard: [rowsAfter(SRC.indexOf("id: 'millbrook_orchard'")), OUTDOOR],
  millbrook_school: [rowsAfter(SRC.indexOf("id: 'millbrook_school'")), INDOOR],
  millbrook_inn: [rowsAfter(SRC.indexOf("id: 'inn_small'")), INDOOR],
};
const DIRS = [['Move up', 0, -1], ['Move down', 0, 1], ['Move left', -1, 0], ['Move right', 1, 0]];

/** The D-pad presses from the hero to (tx, ty) as [button, steps in that direction], or null when there is no way. */
export function nextMove(view, tx, ty) {
  const [rows, solid] = MAPS[view.map]; const { x, y } = view.player;
  const npcs = new Set(view.npcs.map(n => `${n.x},${n.y}`));
  const free = (cx, cy) => { const c = rows[cy]?.[cx]; if (c === undefined || npcs.has(`${cx},${cy}`)) return false; if (passMarks.has(c)) return cx === tx && cy === ty; return !solid.includes(c) && !solidMarks.has(c); };
  const prev = new Map([[`${x},${y}`, null]]); const q = [[x, y]];
  while (q.length) {
    const [cx, cy] = q.shift();
    if (cx === tx && cy === ty) {
      const path = []; let k = `${cx},${cy}`;
      while (prev.get(k)) { const p = prev.get(k); path.unshift(p.dir); k = p.from; }
      if (!path.length) return null;
      let run = 1; while (path[run] === path[0]) run++;
      return [path[0], run];
    }
    for (const [dir, dx, dy] of DIRS) {
      const nx = cx + dx, ny = cy + dy, k = `${nx},${ny}`;
      if (!prev.has(k) && free(nx, ny)) { prev.set(k, { from: `${cx},${cy}`, dir }); q.push([nx, ny]); }
    }
  }
  return null;
}
/** Walk to the last of the given tiles (earlier ones are no longer needed: the route is worked out). `hold` presses a button for a time. */
export const walker = (snap, hold) => async (p, ...points) => {
  const [tx, ty] = points[points.length - 1];
  for (let i = 0; i < 300; i++) {
    const view = (await snap(p)).view; if (view.player.x === tx && view.player.y === ty) return true;
    const move = nextMove(view, tx, ty); if (!move) return false;
    await hold(p, p.getByRole('button', { name: move[0] }), move[1] > 2 ? 190 : (i % 2 ? 110 : 70));
  }
  return false;
};
