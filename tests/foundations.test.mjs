import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('Phase 1 foundations migrate and enforce core rules', async () => {
  const out = join(mkdtempSync(join(tmpdir(), 'arcane-foundations-')), 'test.cjs');
  await build({
    entryPoints: ['tests/foundations-entry.ts'],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    outfile: out,
    logLevel: 'error',
  });

  execFileSync(process.execPath, [out], { stdio: 'pipe' });
  assert.ok(true);
});
