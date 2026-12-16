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

  potion: { palette: { g: '#d8d8e8', r: '#c0394f', h: '#ff8a9a', c: '#8a6a30' }, rows: [
    '....cccc....', '....gggg....', '....g..g....', '...gg..gg...', '..gggrrggg..', '.ggrrhrrrgg.',
    '.grrhrrrrrg.', '.grrrrrrrrg.', '.grrrrrrrrg.', '..grrrrrrg..', '...gggggg...', '............' ] },
  sword: { palette: { b: '#d8dce8', d: '#8a90a8', h: '#8a5a30', g: GOLD }, rows: [
    '..........bb', '.........bbd', '........bbd.', '.......bbd..', '......bbd...', '.g...bbd....',
    '..g.bbd.....', '...gbd......', '....gg......', '...hh.g.....', '..hh........', '.hh.........' ] },
  armor: { palette: { b: '#6f86b8', d: '#3f5288', l: '#a9bce6', g: GOLD }, rows: [
    '.bb......bb.', 'bbbb.bb.bbbb', 'bbbbbbbbbbbb', '.bbbbllbbbb.', '..bbbllbbb..', '..bbbllbbb..',
    '..bbbggbbb..', '..bbbbbbbb..', '...bbbbbb...', '...dbbbbd...', '....dbbd....', '.....dd.....' ] },
  leaf: { palette: { g: '#5aa84a', d: '#2f6b2a', l: '#9ad87a', s: '#6a4a2a' }, rows: [
    '........ggg.', '......gggggg', '.....ggllggg', '....gglllggd', '...gglllgggd', '..gglllgggd.',
    '..gllgggggd.', '.sgggggggd..', 'sgggggdd....', 'sdddd.......', 's...........', '............' ] },
  gem: { palette: { b: '#5fb6e8', d: '#2f6fa8', l: '#d8f4ff', w: '#a8dcf4' }, rows: [
    '............', '...bbbbbb...', '..bllbwwbb..', '.bllwbbwwbb.', 'bbbbbbbbbbbb', '.dbbbbbbbbd.',
    '..dbbbbbbd..', '...dbbbbd...', '....dbbd....', '.....dd.....', '............', '............' ] },
  book: { palette: { b: '#6a3a8a', d: '#3f2058', p: '#f3e8c4', y: GOLD }, rows: [
    '.dddddddddd.', 'dbbbbbbbbbbd', 'dbyyyyyybbbd', 'dbbbbbbbbbbd', 'dbbyyyybbbbd', 'dbbbbbbbbbbd',
    'dbbbbbbbbbbd', 'dppppppppppd', 'dppppppppppd', 'dppppppppppd', '.dddddddddd.', '............' ] },
  key: { palette: { g: GOLD, d: DGOLD, h: '#fff3b0' }, rows: [
    '..gggg......', '.ggddgg.....', 'ggd..dgg....', 'gd....dg....', 'gg....gg....', '.gg..gg.....',
    '..gggg......', '...gg.......', '...gg.......', '...ggggg....', '...gg.gg....', '...gg.......' ] },
  scroll: { palette: { s: '#b88a42', p: '#f1e3b6', l: '#8a7a55', r: '#c0392b' }, rows: [
    '.ssssssss...', 'spppppppps..', 'sppllllpps..', 'spppppppps..', 'sppllllpps..', 'spppppppps..',
    'spplllppps..', 'sppppprrps..', '.ssssssss...', '............', '............', '............' ] },
  sack: { palette: { b: '#b9955a', d: '#7a5a2a', t: '#d8b87a', r: '#8a3a2a' }, rows: [
    '....rrrr....', '...rbbbbr...', '....dbbd....', '...bbbbbb...', '..bbtbbtbb..', '.bbbbbbbbbb.',
    '.bbtbbbbtbb.', '.bbbbbbbbbb.', '.bbbbtbbbbb.', '..bbbbbbbb..', '...dddddd...', '............' ] },
  bread: { palette: { b: '#c98a3a', d: '#8a5a1a', l: '#e8b86a' }, rows: [
    '............', '...bbbbbb...', '..bllbbllb..', '.bbbbbbbbbb.', '.blbbbbblbb.', '.bbbbbbbbbb.',
    '.bbbbbbbbbd.', '..bbbbbbbd..', '..dddddddd..', '............', '............', '............' ] },
  tool: { palette: { g: '#9a9a92', d: '#5c5c58', h: '#8a5a30' }, rows: [
    '..gggggg....', '.gggddggg...', '.gg....gg...', '.gg....gg...', '..g...gg....', '.....gg.....',
    '....hh......', '...hh.......', '..hh........', '.hh.........', 'hh..........', '............' ] },
  star: { palette: { y: GOLD, o: DGOLD, h: '#fff3b0' }, rows: [
    '.....yy.....', '.....yy.....', '....yhhy....', 'yyyyyhhyyyyy', '.oyyyyyyyyo.', '..oyyyyyyo..',
    '...oyyyyo...', '...yyyyyy...', '..yyo..oyy..', '..yo....oy..', '.yo......oy.', '............' ] },
  equipment: { palette: { b: '#d8dce8', d: '#8a90a8', h: '#8a5a30', g: GOLD }, rows: [
    '..........bb', '.........bbd', '........bbd.', '.......bbd..', '......bbd...', '.g...bbd....',
    '..g.bbd.....', '...gbd......', '....gg......', '...hh.g.....', '..hh........', '.hh.........' ] },
  wand: { palette: { h: '#8a5a30', d: '#5a3a1e', g: GOLD, p: '#b58aff', w: '#f0e0ff' }, rows: [
    '.........pp.', '........pwwp', '........pwwp', '.........pp.', '.......gg...', '......hd....',
    '.....hd.....', '....hd......', '...hd.......', '..hd........', '.hd.........', 'dd..........' ] },
  shield: { palette: { b: '#6f86b8', d: '#3f5288', l: '#a9bce6', g: GOLD }, rows: [
    '.dddddddddd.', 'dbbbbbbbbbbd', 'dbllbbbbbbbd', 'dblbbggbbbbd', 'dbbbbggbbbbd', 'dbbbggggbbbd',
    'dbbbbggbbbbd', '.dbbbggbbbd.', '..dbbggbbd..', '...dbbbbd...', '....dbbd....', '.....dd.....' ] },
  hat: { palette: { h: '#3b4fa8', d: '#26357a', b: GOLD }, rows: [
    '.....hh.....', '....hhhh....', '....hhhh....', '...hhhhhh...', '...hhhhhh...', '..hhbbbbhh..',
    '..hhhhhhhh..', '.dhhhhhhhhd.', 'dddddddddddd', '............', '............', '............' ] },
  glove: { palette: { l: '#a8703a', d: '#6a4220', h: '#d09a5a' }, rows: [
    '..ll.ll.ll..', '..ll.ll.ll..', '.lllllllll..', '.lllllllll.l', '.llhhlllllll', '.lllllllll.l',
    '..lllllllll.', '..lllllll...', '...ddddd....', '...ddddd....', '...ddddd....', '............' ] },
  boot: { palette: { b: '#7a4a28', d: '#4a2a14', h: '#a8703a' }, rows: [
    '...bbbb.....', '...bbbb.....', '...bhhb.....', '...bbbb.....', '...bbbb.....', '...bbbbbb...',
    '...bbbbbbbb.', '..bbbbbbbbbb', '.dbbbbbbbbbd', '.dddddddddd.', '............', '............' ] },
  cloak: { palette: { c: '#8a2a3a', d: '#5a1a28', g: GOLD, h: '#b0485a' }, rows: [
    '...gg..gg...', '..gddggdd...', '.ccccccccc..', 'cchccccchcc.', 'ccccccccccc.', 'ccccccccccc.',
    'cchcccccchcc', 'cccccccccccc', 'ccccccccccdc', 'ccccccccccdd', 'cdcccccccdd.', 'dd.ccccdd...' ] },
  ring: { palette: { g: GOLD, d: DGOLD, b: '#5fb6e8', l: '#d8f4ff' }, rows: [
    '....bbbb....', '...bllbbb...', '...bbbbbb...', '....dddd....', '...gg..gg...', '..gg....gg..',
    '..g......dg.', '..g......dg.', '..gg....ddg.', '...gg..ddg..', '....gdddg...', '............' ] },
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
