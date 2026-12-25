#!/usr/bin/env node
/**
 * Save transfer on the hosted single-file build (docs/P2B2_SPEC.md, closeout criterion 5): export, copy, paste into a fresh browser, import, load.
 * The page runs inside a sandboxed iframe without clipboard or download permission, as a stand-in for the artifact viewer (it is not the viewer itself).
 *   node scripts/transfer-verify.mjs [--no-build]
 */
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const require = createRequire(import.meta.url); const { chromium, devices } = require('playwright');
const OUT = join(tmpdir(), 'arcane-transfer.html'); const PORT = 4195;
if (!process.argv.includes('--no-build') && spawnSync('node', ['scripts/build-single-file.mjs', OUT], { stdio: 'ignore' }).status !== 0) process.exit(2);
const srv = createServer((q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(q.url.startsWith('/frame') ? '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"><iframe sandbox="allow-scripts allow-same-origin" src="/game?opening=1" style="border:0;width:100vw;height:100vh"></iframe>' : readFileSync(OUT)); }).listen(PORT);
const b = await chromium.launch(); let pass = 0, fail = 0; const errors = []; const sleep = ms => new Promise(r => setTimeout(r, ms));
const check = (name, ok, detail = '') => { if (ok) pass++; else fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  ' + String(detail).slice(0, 300)}`); };
const fixture = readFileSync('src/core/__tests__/saves/opening/p2b2_heard.json', 'utf8');
const open = async (seed, vp) => {
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: vp }); const page = await ctx.newPage(); page.on('pageerror', e => errors.push(String(e)));
  await page.goto(`http://localhost:${PORT}/game`); await page.evaluate(t => { localStorage.clear(); if (t) localStorage.setItem('arcane-life:run:v2:1', t); }, seed);
  await page.goto(`http://localhost:${PORT}/frame`); await sleep(1200);
  const f = page.frames()[1]; await f.getByRole('button', { name: 'Saved lives' }).click(); await sleep(400); return { ctx, page, f };
};
try {
  for (const [orient, vp] of [['portrait', { width: 390, height: 664 }], ['landscape', { width: 664, height: 390 }]]) {
    const T = `[${orient}]`;
    const a = await open(fixture, vp);
    await a.f.getByRole('button', { name: 'Export Slot 1' }).click(); await sleep(300);
    const box = a.f.getByLabel('Exported save text'); const text = await box.inputValue();
    check(`${T} export shows the whole save`, text === fixture, `${text.length} vs ${fixture.length}`);
    check(`${T} no download button on the hosted build`, (await a.f.getByRole('button', { name: 'Download file' }).count()) === 0);
    await a.f.getByRole('button', { name: 'Copy text' }).click(); await sleep(500);
    const note = await a.f.getByTestId('export-note').innerText();
    const selected = await box.evaluate(e => e.selectionStart === 0 && e.selectionEnd === e.value.length);
    check(`${T} with the clipboard permission refused, it either copies the older way or leaves everything selected and says so`, /^Copied all/.test(note) || (/blocked/.test(note) && selected), note);
    await a.f.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('no')); document.execCommand = () => false; });
    await a.f.getByRole('button', { name: 'Copy text' }).click(); await sleep(400);
    check(`${T} when every way is refused, the text is selected and the message is honest`, /blocked/.test(await a.f.getByTestId('export-note').innerText()) && (await box.evaluate(e => e.selectionEnd - e.selectionStart === e.value.length)));
    await a.f.getByRole('button', { name: 'Export Slot 1' }).click(); await sleep(300);
    check(`${T} opening an export again starts with no old "copied" message`, (await a.f.getByTestId('export-note').count()) === 0);
    await a.ctx.close();
    // a different browser with nothing saved: paste, check, import
    const n = await open('', vp);
    await n.f.getByRole('button', { name: /Import a saved life/ }).click();
    await n.f.getByLabel('Saved text to import').fill(text.slice(0, -20)); await n.f.getByRole('button', { name: 'Check text' }).click(); await sleep(400);
    check(`${T} a cut-off paste is refused and nothing changes`, /Nothing was changed/.test(await n.f.getByRole('alert').innerText()) && (await n.f.evaluate(() => localStorage.length)) === 0);
    await n.f.getByLabel('Saved text to import').fill(text); await n.f.getByRole('button', { name: 'Check text' }).click(); await sleep(500);
    await n.f.getByRole('button', { name: 'Import', exact: true }).click(); await sleep(500);
    const got = await n.f.evaluate(() => JSON.parse(localStorage.getItem('arcane-life:run:v2:1') ?? 'null')); const want = JSON.parse(fixture);
    // an older save arrives at the current version: taking the v13 education additions back out must give exactly what was pasted
    const back = structuredClone(got?.run ?? {}); const inst = back.sys?.institutions; if (inst) { delete inst.qualifications; if (inst.academy) delete inst.academy.division; } back.version = want.run.version;
    check(`${T} the pasted save arrives whole, at the current version with the same state`, got?.version === (want.version === 12 ? 13 : want.version) && JSON.stringify(back) === JSON.stringify(want.run));
    await n.ctx.close();
  }
  check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
} finally { await b.close(); srv.close(); }
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
