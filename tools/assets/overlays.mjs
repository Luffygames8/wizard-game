/**
 * Overlay (decal) coverage audit: does every overlay that the SOURCE sheet draws arrive, with its shape, in the engine-ready atlas?
 *
 * The extractor (terrain.mjs) silently drops a cell that has too little ink and shrinks a thin one to a dot, and nothing downstream notices because the
 * atlas only contains what survived. This audit goes the other way: it starts from the original sheet, counts the ink of every cell with a TOLERANT key
 * (the generator's background is magenta plus compression noise, so exact-colour tests count noise as ink), and compares each cell with the report and the atlas.
 *
 * Adapted from the independent audit on codex/production-tooling (commit 43a5285: all 32 cells accounted for, structural errors vs review items, deliberately
 * damaged fixtures must be caught). Differences: tolerant ink, shape (extent) retention, and a reconcilable per-cell table. Read-only: it never writes assets.
 *   node tools/assets/check.mjs overlays [t5]
 */
import fs from 'node:fs';
import { readImage, sha256 } from './lib.mjs';

/** Collection layouts. `rows[r]` says what each source row holds and how its frames are named in the atlas. */
export const SPECS = {
  t5: {
    sheet: 'sheet11_t5_water', report: 't5', atlas: 'terrain', cols: 8, rows: 4, tileGrid: 18,
    layout: [
      { row: 0, kind: 'tile', id: c => (c < 4 ? 'w_deep_' : 'w_shallow_') + (c % 4) },
      { row: 1, kind: 'overlay', id: c => `wg_${c}` },
      { row: 2, kind: 'overlay', id: c => `wr_${c}` },
      { row: 3, kind: 'reserved', id: c => `reserved-${c}` },
    ],
  },
};
/** A pixel is ink when it is clearly not the magenta key. Distance from (255,0,255) beyond this is ink; 240 ignores the sheet's compression noise. */
export const INK_DISTANCE = 240;
/** Fewer ink pixels than this in a cell is noise, not an overlay. */
export const MIN_INK = 40;
/** A frame whose larger side keeps less than this share of the source ink's extent (in art pixels) is reported as shrunk. */
export const MIN_EXTENT_RETAINED = 0.6;

const isInk = (d, i) => d[i + 3] > 128 && Math.hypot(d[i] - 255, d[i + 1], d[i + 2] - 255) > INK_DISTANCE;

/** Ink count and bounding box of one source cell (an inset skips the grid lines the generator draws between cells). */
export function cellInk(sheet, cols, rows, r, c, inset = 3) {
  const cw = sheet.w / cols, ch = sheet.h / rows;
  const x0 = Math.floor(c * cw) + inset, y0 = Math.floor(r * ch) + inset, x1 = Math.floor((c + 1) * cw) - inset, y1 = Math.floor((r + 1) * ch) - inset;
  let n = 0, bx0 = 1e9, by0 = 1e9, bx1 = -1, by1 = -1;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (isInk(sheet.d, (y * sheet.w + x) * 4)) { n++; if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; }
  return { ink: n, box: n ? [bx0 - x0, by0 - y0, bx1 - x0 + 1, by1 - y0 + 1] : null, cell: [cw, ch] };
}

/** Load everything the audit reads. Nothing is written. */
export async function loadInputs(key = 't5') {
  const spec = SPECS[key]; const file = `art/source/${spec.sheet}.png`; const json = p => JSON.parse(fs.readFileSync(p, 'utf8'));
  return {
    spec, source: await readImage(file), hash: sha256(file), record: json('art/manifests/sources.json').find(s => s.file === file || s.id === spec.sheet),
    report: json('art/manifests/terrain_report.json').filter(t => t.sheet === spec.report),
    atlas: await readImage(`src/art/millbrook/${spec.atlas}.png`), doc: json(`src/art/millbrook/${spec.atlas}.json`),
  };
}

/**
 * Pure audit of loaded inputs (tests damage copies of the inputs and expect the right finding).
 * errors: structural; the build is wrong.   review: needs a human decision.   cells: one row per source cell.
 */
export function auditOverlays({ spec, source, hash, record, report, atlas, doc }) {
  const errors = [], review = [], cells = [], lost = [], shrunk = [];
  if (!record) errors.push('source is not in the provenance manifest'); else {
    if (record.sha256 !== hash) errors.push('source checksum differs from the manifest');
    if (record.width !== source.w || record.height !== source.h) errors.push('source dimensions differ from the manifest');
  }
  if (Math.abs(source.w / spec.cols - source.h / spec.rows) > 1) review.push(`source cells are not square (${(source.w / spec.cols).toFixed(2)} x ${(source.h / spec.rows).toFixed(2)})`);
  if (doc.width !== atlas.w || doc.height !== atlas.h) errors.push('atlas image and its json disagree on size');
  const owner = new Map();   // atlas pixel -> frame id, for overlap detection
  const blockPx = source.w / spec.cols / spec.tileGrid;
  for (const lay of spec.layout) for (let c = 0; c < spec.cols; c++) {
    const id = lay.id(c); const ink = cellInk(source, spec.cols, spec.rows, lay.row, c);
    const entry = report.find(t => t.row === lay.row && t.col === c); const frame = doc.frames[id];
    const cell = { id, row: lay.row, col: c, kind: lay.kind, sourceInk: ink.ink, inReport: !!entry, inAtlas: !!frame, status: 'ok' };
    cells.push(cell);
    if (lay.kind === 'reserved') {
      if (ink.ink >= MIN_INK) { cell.status = 'review'; review.push(`${id} is meant to be blank but has ${ink.ink} ink pixels`); }
      if (entry || frame) { cell.status = 'error'; errors.push(`${id} was processed although the cell is reserved`); }
      continue;
    }
    if (!frame) {
      if (ink.ink >= MIN_INK) { cell.status = 'lost'; lost.push(id); errors.push(`${id}: the source draws ${ink.ink} ink pixels but the atlas has no frame${entry ? '' : ' and the extraction report has no entry'}`); }
      else cell.status = 'blank';
      continue;
    }
    if (!entry) { cell.status = 'error'; errors.push(`${id} is in the atlas but not in the extraction report`); continue; }
    if (entry.mode !== (lay.kind === 'tile' ? 'tile' : 'decal')) errors.push(`${id}: extraction mode ${entry.mode} does not match a ${lay.kind} cell`);
    const { x, y, w, h } = frame;
    if (![x, y, w, h].every(Number.isInteger) || x < 0 || y < 0 || w < 1 || h < 1 || x + w > atlas.w || y + h > atlas.h) { cell.status = 'error'; errors.push(`${id} lies outside the atlas`); continue; }
    let opaque = 0, leak = 0, partial = 0;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const p = ((y + j) * atlas.w + x + i) * 4; const a = atlas.d[p + 3];
      if (a) { opaque++; if (atlas.d[p] > 235 && atlas.d[p + 2] > 235 && atlas.d[p + 1] < 40) leak++; if (a !== 255) partial++; }
      const o = (y + j) * atlas.w + x + i; if (owner.has(o) && owner.get(o) !== id) { if (!cell.overlaps) cell.overlaps = owner.get(o); } owner.set(o, id);
    }
    cell.frame = [w, h]; cell.opaque = opaque;
    if (cell.overlaps) { cell.status = 'error'; errors.push(`${id} overlaps ${cell.overlaps} in the atlas`); }
    if (leak) { cell.status = 'error'; errors.push(`${id} contains ${leak} pixel(s) of the pure magenta key`); }
    if (partial) { cell.status = 'error'; errors.push(`${id} has ${partial} partially transparent pixel(s) (the atlas is binary)`); }
    if (lay.kind === 'tile') { if (w !== spec.tileGrid || h !== spec.tileGrid) errors.push(`${id}: a water tile must be ${spec.tileGrid} x ${spec.tileGrid}, is ${w} x ${h}`); if (opaque !== w * h) errors.push(`${id} is not fully opaque`); if (frame.ax !== (w >> 1) || frame.ay !== h) review.push(`${id}: tile anchor ${frame.ax},${frame.ay} differs from the recorded convention (${w >> 1},${h})`); continue; }
    if (!opaque) { cell.status = 'error'; errors.push(`${id} has a frame but no opaque pixel`); continue; }
    if (ink.box) {
      const ew = (ink.box[2] - ink.box[0]) / blockPx, eh = (ink.box[3] - ink.box[1]) / blockPx; cell.sourceExtentArtPx = [+ew.toFixed(1), +eh.toFixed(1)];
      const keep = Math.max(w / Math.max(ew, 1), h / Math.max(eh, 1)); cell.extentRetained = +Math.min(keep, 9).toFixed(2);
      if (keep < MIN_EXTENT_RETAINED) { cell.status = 'shrunk'; shrunk.push(id); review.push(`${id}: the source drawing is about ${ew.toFixed(1)} x ${eh.toFixed(1)} art pixels but only ${w} x ${h} survived (${opaque} opaque)`); }
    }
  }
  return { errors, review, lost, shrunk, cells, summary: { cells: cells.length, ok: cells.filter(c => c.status === 'ok' || c.status === 'blank').length, lost: lost.length, shrunk: shrunk.length } };
}

/** Known overlay losses that are accepted until they are corrected; exact ids only, so a NEW loss cannot hide behind an old one. */
export function applyKnownOverlayIssues(result, known) {
  const accepted = known.filter(k => k.kind === 'overlay-lost' || k.kind === 'overlay-shrunk');
  const lostOk = new Set(accepted.filter(k => k.kind === 'overlay-lost').flatMap(k => k.ids)), shrunkOk = new Set(accepted.filter(k => k.kind === 'overlay-shrunk').flatMap(k => k.ids));
  const freshLost = result.lost.filter(i => !lostOk.has(i)), freshShrunk = result.shrunk.filter(i => !shrunkOk.has(i));
  const stale = [...lostOk].filter(i => !result.lost.includes(i)).concat([...shrunkOk].filter(i => !result.shrunk.includes(i)));
  const errors = result.errors.filter(e => !result.lost.some(i => lostOk.has(i) && e.startsWith(i + ':')));
  return { ...result, errors, freshLost, freshShrunk, staleKnown: stale, ok: errors.length === 0 && freshShrunk.length === 0 && stale.length === 0 };
}
