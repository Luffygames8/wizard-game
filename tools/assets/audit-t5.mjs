// Read-only checks of the source and the packed runtime pixels. Run from the repo root.
import { readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readImage, writePng, blank, crop, paste, scaleNearest, seamAxes, sha256, stats } from './lib.mjs';

const json = path => JSON.parse(readFileSync(path, 'utf8'));
const keyed = (d, i) => d[i] > 200 && d[i + 2] > 200 && d[i + 1] < 90;
const name = (r, c) => r === 0 ? (c < 4 ? 'w_deep_' : 'w_shallow_') + c % 4
  : (r === 1 ? 'wg_' : 'wr_') + c;

export async function inputs() {
  const file = 'art/source/sheet11_t5_water.png';
  return {
    source: await readImage(file), hash: sha256(file),
    record: json('art/manifests/sources.json').find(s => s.file === file),
    report: json('art/manifests/terrain_report.json').filter(t => t.sheet === 't5'),
    atlas: await readImage('src/art/millbrook/terrain.png'),
    map: json('src/art/millbrook/terrain.json')
  };
}

export function audit({source, hash, record, report, atlas, map}) {
  const errors = [], review = [], cells = [], tiles = new Map();
  if (record?.sha256 !== hash) errors.push('Source checksum mismatch');
  if (record?.width !== source.w || record?.height !== source.h || source.w !== 2 * source.h)
    errors.push('Source dimensions disagree with manifest or 8×4 sheet proportions');
  if (atlas.w !== map.width || atlas.h !== map.height) errors.push('Atlas dimensions mismatch');
  const occupied = new Set();
  for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {
    const id = r === 3 ? 'reserved-' + c : name(r, c);
    const matched = report.filter(t => t.row === r && t.col === c);
    const frame = map.frames[id];
    // Same key as terrain.mjs, but count every pixel, including tiny marks.
    let ink = 0;
    for (let y = Math.floor(r * source.h / 4); y < Math.floor((r+1) * source.h / 4); y++)
      for (let x = Math.floor(c * source.w / 8); x < Math.floor((c+1) * source.w / 8); x++) {
        const i = 4 * (y * source.w + x);
        if (source.d[i+3] > 128 && !keyed(source.d, i)) ink++;
      }
    const cell = {id, ink};
    cells.push(cell);
    if (r === 3) {
      if (ink) review.push(id + ' contains non-key pixels');
      if (matched.length || frame) errors.push(id + ' was processed');
      continue;
    }
    if (!frame && !matched.length && r > 0) {
      review.push(id + ' absent from extraction and atlas (' + ink + ' source pixels)');
      continue;
    }
    if (!frame || matched.length !== 1 || matched[0].mode !== (r ? 'decal' : 'tile')) {
      errors.push(id + ' missing or inconsistent report/frame');
      continue;
    }
    const {x,y,w,h,ax,ay} = frame;
    if (![x,y,w,h].every(Number.isInteger) || x<0 || y<0 || w<1 || h<1 || x+w>atlas.w || y+h>atlas.h) {
      errors.push(id + ' outside atlas');
      continue;
    }
    if (!r && (w!==18 || h!==18 || ax!==9 || ay!==18)) errors.push(id + ' unexpected period or anchor');
    const tile = crop(atlas, [x,y,x+w,y+h]);
    tiles.set(id, tile);
    Object.assign(cell, stats(tile));
    let overlap = false, keyLeak = false, alphaError = false;
    for (let i=0; i<w*h; i++) {
      const offset = (y + Math.floor(i/w)) * atlas.w + x + i%w;
      if (occupied.has(offset)) overlap = true;
      occupied.add(offset);
      if (tile.d[i*4+3] && keyed(tile.d,i*4)) keyLeak = true;
      if (!r && tile.d[i*4+3] !== 255) alphaError = true;
    }
    if (overlap) errors.push(id + ' overlaps another water frame');
    if (keyLeak || alphaError || !cell.opaque) errors.push(id + ' invalid transparency or key colour');
    if (!r && w===18 && h===18) {
      cell.seams = seamAxes(tile);
      if (Math.min(...cell.seams)<1) review.push(id + ' wrap contrast exceeds interior on at least one axis');
    }
  }
  return {errors, review, cells, tiles};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const data = await inputs();
  const {tiles, ...result} = audit(data);
  console.log(JSON.stringify({source:[data.source.w,data.source.h], ...result}, null, 2));
  if (result.errors.length) process.exitCode = 1;
  else if (process.argv.includes('--preview')) {
    const dir = mkdtempSync(join(tmpdir(), 'arcane-t5-'));
    const sheet = blank(4*56, 2*56);
    for (let i=0; i<8; i++) for (let y=0; y<3; y++) for (let x=0; x<3; x++)
      paste(sheet, tiles.get(name(0,i)), i%4*56+x*18, Math.floor(i/4)*56+y*18);
    const path = join(dir,'repeat.png');
    await writePng(scaleNearest(sheet, 4), path);
    console.error(path);
  }
}
