// Bundles scripts/sim.ts with esbuild (ships with Vite) and runs it.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const out = join(mkdtempSync(join(tmpdir(), 'arcane-sim-')), 'sim.cjs');
await build({ entryPoints: ['scripts/sim.ts'], bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'error' });
execFileSync(process.execPath, [out, ...process.argv.slice(2)], { stdio: 'inherit', env: process.env });
