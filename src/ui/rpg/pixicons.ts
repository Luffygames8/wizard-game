/**
 * Placeholder pixel icons, drawn from tiny hand-written bitmaps (no image files). They fix the layout and style of the icon slots; real art can
 * replace the bitmaps later without touching any screen. Each row is one pixel row; '.' is transparent and every other letter is a palette key.
 */
export interface IconDef { rows: string[]; palette: Record<string, string> }

const SKIN = '#f0c9a0', INK = '#3a2a20', GOLD = '#e6c15a', DGOLD = '#a8801f';
export const ICONS: Record<string, IconDef> = {
  character: { palette: { h: '#3b4fa8', b: GOLD, f: SKIN, e: INK, c: '#2f3f86' }, rows: [
    '.....hh.....', '....hhhh....', '....hhhh....', '...hhhhhh...', '..hhhbbbhh..', '.hhhhhhhhhh.',
    '...ffffff...', '..ffeffeff..', '..ffffffff..', '...ffffff...', '..cccccccc..', '.cccccccccc.' ] },
  bag: { palette: { b: '#b9733a', d: '#6b3d1c', g: GOLD }, rows: [
    '....dddd....', '...d....d...', '...d....d...', '..bbbbbbbb..', '.bbbbbbbbbb.', '.bbbbggbbbb.',
    '.bbbbggbbbb.', '.bbbbbbbbbb.', '.bbbbbbbbbb.', '.bbbbbbbbbb.', '..bbbbbbbb..', '..dddddddd..' ] },
  map: { palette: { p: '#ecdca8', d: '#8a6a30', g: '#78a858', r: '#c0392b' }, rows: [
    '............', '.dddddddddd.', '.dpgpppppppd', '.dpgggppprpd', '.dppgpppprrd', '.dpppppprrpd',
    '.dppgppppppd', '.dpgggpppppd', '.dppgppppppd', '.dpppppppppd', '.dddddddddd.', '............' ] },
  journal: { palette: { b: '#7a3d22', w: '#f3e8c4', l: '#8a7a55', q: '#e8e8f0', k: INK }, rows: [
    '............', '.bbbbbbbbbb.', '.bwwwbwwwwb.', '.bwlwbwlwwb.', '.bwwwbwwwlqb', '.bwlwbwwwqqb',
    '.bwwwbwwqkwb', '.bwlwbwlkwwb', '.bwwwbwwwwwb', '.bbbbbbbbbb.', '............', '............' ] },
  records: { palette: { s: '#b88a42', p: '#f1e3b6', l: '#8a7a55', r: '#c0392b' }, rows: [
    '..ssssssss..', '.sppppppppp.', '.spllllllpp.', '.sppppppppp.', '.spllllllpp.', '.sppppppppp.',
    '.spllllpppp.', '.sppppppppp.', '..sppppprrp.', '..sssssssss.', '............', '............' ] },
  save: { palette: { b: '#2f4a8a', d: '#1c2c55', y: GOLD, w: '#c9d4f0' }, rows: [
    '.dddddddddd.', '.dbbbbbbbbd.', '.dbbbyybbbd.', '.dbbyyyybbd.', '.dbyyyyyybd.', '.dbbbyybbbd.',
    '.dbbyyyybbd.', '.dbbbbbbbbd.', '.dbwwwwwwbd.', '.dbbbbbbbbd.', '.dddddddddd.', '............' ] },
  settings: { palette: { g: '#9a9a92', d: '#5c5c58', k: '#2a2a28' }, rows: [
    '.....gg.....', '..g..gg..g..', '..gggggggg..', '...gggggg...', '.ggggddgggg.', 'gggggkkggggg',
    'gggggkkggggg', '.ggggddgggg.', '...gggggg...', '..gggggggg..', '..g..gg..g..', '.....gg.....' ] },
  coin: { palette: { g: GOLD, d: DGOLD, h: '#fff3b0' }, rows: [
    '....gggg....', '..gggggggg..', '.gghhgggggd.', '.ghhgggggdd.', 'gghgggggggdd', 'gggggddgggdd',
    'gggggddgggdd', 'gggggggggddd', '.gggggggddd.', '.ggggggdddd.', '..dddddddd..', '....dddd....' ] },
};

export const ICON_NAMES = Object.keys(ICONS);
export const iconSize = (d: IconDef) => ({ w: Math.max(...d.rows.map(r => r.length)), h: d.rows.length });

const cache = new Map<string, string>();
/** A data URL for the icon (browser only). Cached. Drawn at 1 source pixel per bitmap pixel; the page scales it with nearest-neighbour. */
export function iconUrl(name: string): string {
  const hit = cache.get(name); if (hit) return hit;
  const d = ICONS[name]; if (!d || typeof document === 'undefined') return '';
  const { w, h } = iconSize(d);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); if (!g) return '';
  d.rows.forEach((row, y) => [...row].forEach((ch, x) => { const col = d.palette[ch]; if (ch !== '.' && col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); } }));
  const url = c.toDataURL(); cache.set(name, url); return url;
}
