#!/usr/bin/env node
/**
 * Asset checks and previews (development time only):   node tools/assets/check.mjs <command> ...
 *   source <sheetId> [cols rows]            verify an original against art/manifests/sources.json (hash, size, format, whole-pixel cells)
 *   grid <png>                              detect the logical pixel block size and its confidence
 *   cells <png> <cols> <rows>               detect the tile/cell boundaries of a sheet from its gutters
 *   seams <png...>                          wrap-seam analysis per tile
 *   alpha <png> [opaque|binary|any]         transparency audit (partial alpha, matte fringe, cropping)
 *   palette <png> [other.png]               palette summary, or the distance between two palettes
 *   atlas <env|hero|terrain>                anchors, cropping, registration of every frame of an engine-ready atlas
 *   preview-repeat <png> <nx> <ny> <out>    a tile repeated, with seam marks
 *   preview-anim <atlas> <idRegex> <out.html> [fps]   animation preview (strip png + self-contained html)
 *   compare <a.png> <b.png> <out.png>       before/after: side by side with a difference map and numbers
 *   overlays [t5]                           every overlay the source draws must reach the atlas with its shape (lost, shrunk, structural errors; adapted from codex 43a5285)
 *   validate-t5                             the full validation of the T5 water collection (writes art/manifests/validation_t5_water.json and previews)
 *   all                                     every engine-ready atlas plus the source lock (exit 1 on any failure)
 * Nothing here ever writes under art/source.
 */
import fs from 'node:fs';
import path from 'node:path';
import { readImage, writePng } from './lib.mjs';
import { makeKnown } from './known.mjs';
import { SPECS, applyKnownOverlayIssues, auditOverlays, loadInputs } from './overlays.mjs';
import { STANDARDS, keySpillCount, alphaReport, anchorReport, animationHtml, animationStrip, assertWritable, classify, compareImages, comparePalettes, croppedReport, crop, detectCells, detectPixelGrid, paletteReport, repeatPreview, seamReport, sideBySide, stage, stretchReport, toneFamilyReport, verifySource } from './integrity.mjs';

const [cmd, ...args] = process.argv.slice(2);
const sources = JSON.parse(fs.readFileSync('art/manifests/sources.json', 'utf8'));
const out = (o) => console.log(JSON.stringify(o, (k, v) => (v instanceof Uint8ClampedArray ? undefined : v), 1));
const w = async (img, f) => { assertWritable(f); fs.mkdirSync(path.dirname(f), { recursive: true }); await writePng(img, f); };
const atlasOf = async name => { const doc = JSON.parse(fs.readFileSync(`src/art/millbrook/${name}.json`, 'utf8')); const img = await readImage(`src/art/millbrook/${name}.png`); return { doc, img }; };
const GROUPS = { hero: d => Object.fromEntries(['s', 'w', 'e', 'n'].map(k => [`hero_${k}`, [`hero_${k}_stepA`, `hero_${k}_idle`, `hero_${k}_stepB`].filter(i => d.frames[i])])), env: d => ({ splash: (d.anims?.splash ?? []).filter(i => d.frames[i]) }), terrain: () => ({}) };

const KNOWN = JSON.parse(fs.readFileSync(new URL('./known_issues.json', import.meta.url), 'utf8'));
const { split, staleKnown } = makeKnown(KNOWN);
async function atlasCheck(name) {
  const { doc, img } = await atlasOf(name); const groups = GROUPS[name](doc); const isTile = id => name === 'terrain' && /^(g_plain|g_meadow|g_shade|p_dirt|p_worn|p_trample|s_cob|s_mcob|s_flag|s_mflag|s_orn|f_furrow|f_plain|w_deep|w_shallow)_/.test(id); const rep = anchorReport(Object.fromEntries(Object.entries(doc.frames).filter(([id]) => !isTile(id))), img, groups);   // tiles repeat and need no anchor
  const spriteLike = Object.entries(doc.frames).filter(([id, f]) => (name === 'terrain' ? f.sprite || /^(gd|pd|sd|wg|wr)_/.test(id) : true) && !/^(g_|p_|s_|f_|w_)/.test(id));
  const alpha = []; for (const [id, f] of spriteLike) { const fi = crop(img, f.x, f.y, f.w, f.h); const a = alphaReport(fi, 'any'); if (!a.ok) alpha.push(`${id}: ${a.issues.join('; ')}`); const sp = keySpillCount(fi); if (sp) alpha.push(`${id}: ${sp} saturated magenta key-spill pixel(s)`); }
  const tiles = []; if (name === 'terrain') for (const [id, f] of Object.entries(doc.frames)) if (/^(g_plain|g_meadow|g_shade|p_dirt|p_worn|p_trample|s_cob|s_mcob|s_flag|s_mflag|s_orn|f_furrow|f_plain|w_deep|w_shallow)_/.test(id)) { const im = crop(img, f.x, f.y, f.w, f.h); const a = alphaReport(im, 'opaque'); const s = seamReport(im); if (!a.ok || s.verdict === 'reject') tiles.push(`${id}: ${[...a.issues, s.verdict === 'reject' ? `seam ${s.worst}` : ''].filter(Boolean).join('; ')}`); }
  const an = split(name, rep.issues); const al = split(name, alpha);
  return { atlas: name, kind: classify(`src/art/millbrook/${name}.png`), frames: Object.keys(doc.frames).length, anchorIssues: an.fresh, acceptedKnownIssues: an.known, groups: rep.groups, alphaIssues: al.fresh, acceptedAlphaIssues: al.known, tileIssues: tiles, ok: an.fresh.length === 0 && al.fresh.length === 0 && tiles.length === 0 };
}

async function validateT5() {
  const id = 'sheet11_t5_water'; const file = `art/source/${id}.png`; const dir = 'art/contact/validation_t5'; fs.mkdirSync(dir, { recursive: true });
  const report = { collection: 'T5 deep and shallow water', source: await verifySource(file, sources.find(s => s.id === id), { cols: 8, rows: 4 }) };
  const sheet = await readImage(file);
  report.cellDetection = (() => { const c = detectCells(sheet, { cols: 8, rows: 4 }); return { bands: c.bands.map(b => ({ y: b.y, method: b.method, cols: b.cols.length, boundaryStrength: b.boundaryStrength })), expectedCols: 8, tileBandMatchesExpected: c.tileBandsMatchExpected, maxOffsetFromEqualDivisionPx: c.maxOffsetFromEqualDivisionPx, background: c.background, note: 'bands = horizontal groups of cells; the tile band has no gutters (tiles are butted, boundaries found from colour-change energy), the decal bands are free-standing sprites separated by the background colour' }; })();
  const cw = sheet.w / 8, ch = sheet.h / 4; const cellOf = (r, c) => crop(sheet, Math.round(c * cw + cw * 0.07), Math.round(r * ch + ch * 0.07), Math.round(cw * 0.86), Math.round(ch * 0.86));
  report.sourceGrid = { deepCell: detectPixelGrid(cellOf(0, 0)), shallowCell: detectPixelGrid(cellOf(0, 5)), note: 'the generator enlarged each tile by a non-integer factor (cells 221.75 px), so no clean integer block grid exists in the source: extraction re-registers every cell (tools/assets/terrain.mjs)' };
  const tiles = []; for (let c = 0; c < 8; c++) { const f = `art/processed/t/t5_0_${c}.png`; if (fs.existsSync(f)) tiles.push({ id: `t5_0_${c}`, file: f, img: await readImage(f) }); }
  report.normalisedTiles = tiles.map(t => ({ id: t.id, kind: classify(t.file), size: [t.img.w, t.img.h], grid: detectPixelGrid(t.img).native ? 'native 1:1' : detectPixelGrid(t.img), stretch: stretchReport(t.img), alpha: alphaReport(t.img, 'opaque').ok, seam: seamReport(t.img) }));
  const atl = await atlasOf('terrain'); const fr = id => { const f = atl.doc.frames[id]; return f && crop(atl.img, f.x, f.y, f.w, f.h); };
  const deepIds = Object.keys(atl.doc.frames).filter(k => k.startsWith('w_deep_')), shallowIds = Object.keys(atl.doc.frames).filter(k => k.startsWith('w_shallow_'));
  report.engineReady = { atlas: 'src/art/millbrook/terrain.png', deepFrames: deepIds, shallowFrames: shallowIds, deepTone: toneFamilyReport(deepIds.map(fr)), shallowTone: toneFamilyReport(shallowIds.map(fr)), seams: Object.fromEntries([...deepIds, ...shallowIds].map(i => [i, seamReport(fr(i)).worst])) };
  const env = await atlasOf('env'); const ef = env.doc.frames.water; const oldWater = ef ? crop(env.img, ef.x, ef.y, ef.w, ef.h) : null;
  report.palette = { deep: paletteReport(fr(deepIds[0])), shallow: paletteReport(fr(shallowIds[0])), previousWater: oldWater && paletteReport(oldWater), deepVsShallow: comparePalettes(paletteReport(fr(deepIds[0])), paletteReport(fr(shallowIds[0]))), deepVsPrevious: oldWater && comparePalettes(paletteReport(fr(deepIds[0])), paletteReport(oldWater)) };
  const overlays = Object.keys(atl.doc.frames).filter(k => /^w[gr]_/.test(k)); report.overlays = { frames: overlays.length, alpha: overlays.map(i => [i, alphaReport(fr(i), 'binary').ok]).filter(([, ok]) => !ok).map(([i]) => i), note: 'overlay frames are packed tight to their pixels, so cropping by the frame cannot be judged (use `alpha` on fixed-cell sources)' };
  // previews and before/after
  await w(repeatPreview(fr(deepIds[0]), 6, 4, 3), `${dir}/repeat_deep.png`); await w(repeatPreview(fr(shallowIds[0]), 6, 4, 3), `${dir}/repeat_shallow.png`);
  const orig = cellOf(0, 0); const { default: sharp } = await import('sharp'); const origSmall = await readImage(await sharp(Buffer.from(orig.d.buffer, orig.d.byteOffset, orig.d.length), { raw: { width: orig.w, height: orig.h, channels: 4 } }).resize(18, 18, { kernel: 'lanczos3' }).png().toBuffer().then(async b => { const tmp = path.join(dir, '.tmp.png'); fs.writeFileSync(tmp, b); return tmp; }));
  fs.rmSync(path.join(dir, '.tmp.png'), { force: true });
  const cmp = compareImages(origSmall, fr(deepIds[0])); report.beforeAfter = { originalCellReducedTo18px_vs_processedDeep: { changedShare: cmp.changedShare, meanAbsDiff: cmp.meanAbsDiff, maxDiff: cmp.maxDiff, note: 'a reduction with filtering differs from block-median extraction by design; the sheet shows both' } };
  await w(sideBySide([repeatPreview(origSmall, 4, 3, 3, false), repeatPreview(fr(deepIds[0]), 4, 3, 3, false), repeatPreview(cmp.diffImage, 4, 3, 3, false)], 8), `${dir}/before_after_deep.png`);
  const strip = animationStrip(deepIds.map(fr), deepIds.map(() => [9, 17]), 4); await w(stage(strip), `${dir}/deep_variants_strip.png`);
  fs.writeFileSync(`${dir}/deep_variants_preview.html`, await animationHtml(deepIds.map(fr), 4, 'T5 deep water variants (a cycle of VARIANTS, not an animation: the collection is not a frame sequence)'));
  const issues = [...report.source.issues]; if (!report.source.integerCells) issues.push('source cells are not whole pixels (documented; handled by extraction)');
  for (const t of report.normalisedTiles) { if (!t.alpha) issues.push(`${t.id}: not opaque`); if (t.seam.verdict === 'reject') issues.push(`${t.id}: seam ${t.seam.worst}`); }
  { const oa = applyKnownOverlayIssues(auditOverlays(await loadInputs('t5')), KNOWN); const { cells, ...rest } = oa; report.overlayAudit = { ...rest, cells: cells.filter(c => c.row > 0) }; for (const x of [...oa.errors, ...oa.freshShrunk.map(i => `${i} shrunk`)]) issues.push(`overlay audit: ${x}`); }
  report.summary = { overlaysLost: report.overlayAudit.lost, overlaysShrunk: report.overlayAudit.shrunk, overlayAuditOk: report.overlayAudit.ok, sourceUnchanged: report.source.manifestMatch, nonIntegerSourceGrid: !report.source.integerCells, normalisedTilesOpaque: report.normalisedTiles.every(t => t.alpha), seamRejects: report.normalisedTiles.filter(t => t.seam.verdict === 'reject').map(t => t.id), deepToneOk: report.engineReady.deepTone.ok, shallowToneOk: report.engineReady.shallowTone.ok, issues };
  assertWritable('art/manifests/validation_t5_water.json'); fs.writeFileSync('art/manifests/validation_t5_water.json', JSON.stringify(report, (k, v) => (v instanceof Uint8ClampedArray ? undefined : v), 1) + '\n');
  return report;
}

switch (cmd) {
  case 'source': { const id = args[0]; out(await verifySource(`art/source/${id}.png`, sources.find(s => s.id === id), args[1] ? { cols: +args[1], rows: +args[2] } : undefined)); break; }
  case 'grid': out(detectPixelGrid(await readImage(args[0]))); break;
  case 'cells': out(detectCells(await readImage(args[0]), { cols: +args[1], rows: +args[2] })); break;
  case 'seams': for (const f of args) console.log(f, JSON.stringify(seamReport(await readImage(f)))); break;
  case 'alpha': { const im = await readImage(args[0]); out({ alpha: alphaReport(im, args[1] ?? 'binary'), cropped: croppedReport(im) }); break; }
  case 'palette': { const a = paletteReport(await readImage(args[0])); out(args[1] ? { a, b: paletteReport(await readImage(args[1])), compare: comparePalettes(a, paletteReport(await readImage(args[1]))) } : a); break; }
  case 'atlas': out(await atlasCheck(args[0])); break;
  case 'preview-repeat': await w(repeatPreview(await readImage(args[0]), +args[1], +args[2], 3), args[3]); console.log('wrote', args[3]); break;
  case 'preview-anim': { const { doc, img } = await atlasOf(args[0]); const re = new RegExp(args[1]); const ids = Object.keys(doc.frames).filter(i => re.test(i)); const fr = ids.map(i => crop(img, doc.frames[i].x, doc.frames[i].y, doc.frames[i].w, doc.frames[i].h)); await w(stage(animationStrip(fr, ids.map(i => [doc.frames[i].ax, doc.frames[i].ay]))), args[2].replace(/\.html$/, '.png')); fs.writeFileSync(args[2], await animationHtml(fr, +(args[3] ?? 6), `${args[0]} ${args[1]}`)); console.log('wrote', args[2], ids.length, 'frames'); break; }
  case 'compare': { const a = await readImage(args[0]), b = await readImage(args[1]); const c = compareImages(a, b); await w(sideBySide([a, b, c.diffImage], 6, 2), args[2]); const { diffImage, ...rest } = c; out(rest); break; }
  case 'overlays': { const r = applyKnownOverlayIssues(auditOverlays(await loadInputs(args[0] ?? 't5')), KNOWN); const { cells, ...rest } = r; out({ ...rest, cells: cells.filter(c => c.status !== 'ok' && c.status !== 'blank') }); process.exit(r.ok ? 0 : 1); }
  case 'validate-t5': { const r = await validateT5(); out(r.summary); break; }
  case 'all': { let bad = 0; for (const n of ['env', 'hero', 'terrain']) { const r = await atlasCheck(n); console.log(`${r.ok ? 'PASS' : 'FAIL'} ${n}: ${r.frames} frames (${r.acceptedKnownIssues.length + r.acceptedAlphaIssues.length} accepted known issue(s))`, r.ok ? '' : JSON.stringify({ anchor: r.anchorIssues.slice(0, 5), alpha: r.alphaIssues.slice(0, 5), tiles: r.tileIssues.slice(0, 5) })); if (!r.ok) bad++; }
    { const r = applyKnownOverlayIssues(auditOverlays(await loadInputs('t5')), KNOWN); console.log(`${r.ok ? 'PASS' : 'FAIL'} overlays t5: ${r.summary.cells} cells, ${r.lost.length} lost, ${r.shrunk.length} shrunk (all accepted known issues: ${r.freshLost.length + r.freshShrunk.length === 0})`, r.ok ? '' : JSON.stringify({ errors: r.errors, freshShrunk: r.freshShrunk, stale: r.staleKnown })); if (!r.ok) bad++; }
    { const st = staleKnown().filter(x => !/^t5-overlays/.test(x)); console.log(`${st.length ? 'FAIL' : 'PASS'} known issues: ${st.length} stale exception(s)`, st.slice(0, 6).join('; ')); if (st.length) bad++; }
    for (const s of sources) { const r = await verifySource(s.file, s); console.log(`${r.manifestMatch ? 'PASS' : 'FAIL'} source ${s.id}`, r.issues.join('; ')); if (!r.manifestMatch) bad++; } process.exit(bad ? 1 : 0); }
  default: console.error(fs.readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0]); process.exit(cmd ? 2 : 0);
}
