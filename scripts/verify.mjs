#!/usr/bin/env node
/**
 * The whole verification in one command, in a throwaway copy of the working tree, so nothing in the repository is rewritten (the browser scripts save
 * screenshots over committed files). Uncommitted and untracked files are included.
 *   node scripts/verify.mjs              everything
 *   node scripts/verify.mjs --quick      without the browser scripts
 *   node scripts/verify.mjs --only=s19,storage   for re-running failures: the build, then only browser scripts whose names contain these
 *   JOBS=3 node scripts/verify.mjs       browser scripts at once (default 2)
 *   --keep                               keep the copy (screenshots and logs) even when everything passes
 */
import { execFileSync, spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { constants, copyFileSync, createWriteStream, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const args = process.argv.slice(2), quick = args.includes('--quick'), keep = args.includes('--keep');
const only = args.find(a => a.startsWith('--only='))?.slice(7).split(',');
const JOBS = Math.max(1, Number(process.env.JOBS ?? 2));
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64e6 });
if (!existsSync(join(ROOT, 'node_modules'))) { console.error('Run `npm ci` first.'); process.exit(2); }

const before = git('status', '--porcelain');
const WORK = mkdtempSync(join(tmpdir(), 'arcane-verify-')), COPY = join(WORK, 'repo'), LOGS = join(WORK, 'logs');
mkdirSync(COPY); mkdirSync(LOGS);
for (const f of git('ls-files', '-z', '--cached', '--others', '--exclude-standard').split('\0').filter(Boolean)) {
  const from = join(ROOT, f), to = join(COPY, f);
  let st; try { st = lstatSync(from); } catch { continue; }          // deleted but not yet staged
  mkdirSync(dirname(to), { recursive: true });
  if (st.isSymbolicLink()) symlinkSync(readlinkSync(from), to); else copyFileSync(from, to, constants.COPYFILE_FICLONE);
}
symlinkSync(join(ROOT, 'node_modules'), join(COPY, 'node_modules'));

const live = new Set();
const stop = pid => { try { process.kill(-pid, 'SIGKILL'); } catch { /* already gone */ } };
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { live.forEach(stop); process.exit(130); });

const results = [];
function run(name, cmd, argv, minutes = 20) {
  const log = join(LOGS, `${name}.log`), out = createWriteStream(log), t0 = Date.now();
  return new Promise(done => {
    // its own process group, so a preview server or browser a script leaves behind goes with it
    const p = spawn(cmd, argv, { cwd: COPY, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
    live.add(p.pid); p.stdout.pipe(out, { end: false }); p.stderr.pipe(out, { end: false });
    let late = false; const timer = setTimeout(() => { late = true; stop(p.pid); }, minutes * 60_000);
    p.on('exit', code => {
      clearTimeout(timer); stop(p.pid); live.delete(p.pid);
      setTimeout(() => {
        out.end(() => {
          const ok = code === 0 && !late, secs = Math.round((Date.now() - t0) / 1000);
          results.push({ name, ok, secs, log });
          console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${secs}s${late ? `  (stopped after ${minutes} minutes)` : ''}`);
          if (!ok) console.log(readFileSync(log, 'utf8').split('\n').filter(l => /FAIL|Error|✗|×|failed/.test(l)).slice(0, 12).map(l => `        ${l.slice(0, 240)}`).join('\n'));
          done(ok);
        });
      }, 200);
    });
  });
}

const t0 = Date.now();
if (!only) {
  await Promise.all([
    run('typecheck', 'npx', ['tsc', '--noEmit']),
    run('skills', 'npm', ['run', '-s', 'skills:check']),
    run('assets', 'npm', ['run', '-s', 'assets:check']),
  ]);
  await run('tests', 'npx', ['vitest', 'run']);
  // the review kit's generated-input properties; it keeps its own lockfile, so its packages are installed into the copy unless already here
  const kit = join(ROOT, 'tools/review/node_modules');
  if (existsSync(kit)) symlinkSync(kit, join(COPY, 'tools/review/node_modules'));
  if (existsSync(kit) || await run('review-install', 'npm', ['ci', '--prefix', 'tools/review', '--ignore-scripts'])) await run('review-properties', 'npm', ['test', '--prefix', 'tools/review']);
}
const built = await run('build', 'npx', ['vite', 'build']);

if (!quick && built) {
  const scripts = readdirSync(join(COPY, 'scripts')).filter(f => /(-verify|^spatial-smoke|^s13-career)\.mjs$/.test(f) && (!only || only.some(o => f.includes(o)))).sort();
  // two scripts that serve on the same port never run together
  const port = f => readFileSync(join(COPY, 'scripts', f), 'utf8').match(/(?:PORT\s*=\s*|localhost:|open\([^)]*,\s*)(\d{4})/)?.[1] ?? f;
  const queue = scripts.map(f => ({ f, port: port(f) })), busy = new Set();
  // a preview server left over from earlier work would be tested instead of this build (several scripts would silently use it)
  const free = p => new Promise(ok => { const s = createServer().once('error', () => ok(false)).listen(Number(p), () => s.close(() => ok(true))); });
  const stale = [];
  for (const { port: p } of queue) if (/^\d+$/.test(p) && !stale.includes(p) && !(await free(p))) stale.push(p);
  if (stale.length) { console.log(`FAIL  port ${stale.join(', ')} already in use: stop the server holding it and run again`); process.exit(2); }
  await new Promise(done => {
    let running = 0;
    const next = () => {
      while (running < JOBS) {
        const i = queue.findIndex(q => !busy.has(q.port));
        if (i < 0) break;
        const { f, port: at } = queue.splice(i, 1)[0];
        busy.add(at); running++;
        // a script that builds the single-file page itself cannot reuse the build
        run(f.replace(/\.mjs$/, ''), 'node', [`scripts/${f}`, ...(readFileSync(join(COPY, 'scripts', f), 'utf8').includes('build-single-file') ? [] : ['--no-build'])], 30).then(() => { busy.delete(at); running--; next(); });
      }
      if (!running && !queue.length) done();
    };
    next();
  });
}

const failed = results.filter(r => !r.ok);
const untouched = git('status', '--porcelain') === before;
console.log(`\n${results.length - failed.length} of ${results.length} steps passed in ${Math.round((Date.now() - t0) / 60_000)} minutes${quick ? ' (browser scripts not run)' : ''}${only ? ` (only the build and "${only.join(', ')}")` : ''}.`);
console.log(untouched ? 'Working tree unchanged.' : 'WARNING: the working tree changed while this ran.');
if (failed.length || keep) console.log(`Logs and screenshots: ${WORK}`); else rmSync(WORK, { recursive: true, force: true });
process.exit(failed.length || !untouched ? 1 : 0);
