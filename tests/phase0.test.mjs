import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { join } from 'node:path';

const fixtureDir = join(process.cwd(), 'fixtures', 'v2');

test('Phase 0 v2 fixtures cover required save states', () => {
  const names = readdirSync(fixtureDir).sort();
  assert.deepEqual(names, [
    'class-fire.json',
    'class-nature.json',
    'enrolled-student.json',
    'guild-member.json',
    'mid-delve.json',
  ]);
});

test('Every Phase 0 fixture has a valid v2 save shape', () => {
  for (const name of readdirSync(fixtureDir)) {
    const wrapped = JSON.parse(readFileSync(join(fixtureDir, name), 'utf8'));
    assert.equal(wrapped.game, 'arcane-life');
    assert.equal(wrapped.state.version, 1);
    assert.equal(typeof wrapped.state.seed, 'number');
    assert.equal(typeof wrapped.state.player.name, 'string');
    assert.ok(wrapped.state.location);
  }
});
