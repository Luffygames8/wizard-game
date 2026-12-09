// Bundles scripts/generate-fixtures.ts and writes v2 save fixtures.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const out = join(mkdtempSync(join(tmpdir(), 'arcane-fixtures-')), 'fixtures.cjs');
await build({
  entryPoints: ['scripts/generate-fixtures.ts'],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  outfile: out,
  logLevel: 'error',
});
execFileSync(process.execPath, [out], { stdio: 'inherit' });
