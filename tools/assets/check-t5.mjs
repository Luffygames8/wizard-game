// Standalone Node tests, outside the game's Vitest discovery pattern.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { audit, inputs } from './audit-t5.mjs';

const baseline = await inputs();
test('packed water is valid and every source cell is accounted for', () => {
  const {errors, cells, tiles} = audit(baseline);
  assert.deepEqual(errors, []);
  assert.equal(cells.length, 32);
  assert.equal([...tiles.keys()].filter(id => id.startsWith('w_')).length, 8);
});
function reject(title, change, pattern) {
  test(title, () => {
    const data = structuredClone(baseline);
    change(data);
    assert.ok(audit(data).errors.some(message => pattern.test(message)));
  });
}
reject('wrong provenance', d => d.record.sha256 = '', /checksum/);
reject('missing base', d => delete d.map.frames.w_deep_0, /w_deep_0 missing/);
reject('out of bounds', d => d.map.frames.w_shallow_1.x = -1, /outside atlas/);
reject('shifted anchor', d => d.map.frames.w_deep_0.ax++, /anchor/);
reject('duplicate placement', d => d.map.frames.w_deep_1 = d.map.frames.w_deep_0, /overlaps/);
reject('partial alpha', d => {
  const {x,y} = d.map.frames.w_deep_0;
  d.atlas.d[4*(y*d.atlas.w+x)+3] = 254;
}, /transparency/);
reject('key leak', d => {
  const {x,y} = d.map.frames.w_shallow_0;
  d.atlas.d.set([255,0,255,255], 4*(y*d.atlas.w+x));
}, /key colour/);
test('a lost overlay gets flagged even if also missing in the report', () => {
  const d = structuredClone(baseline);
  delete d.map.frames.wr_0;
  d.report = d.report.filter(t => t.row !== 2 || t.col !== 0);
  assert.ok(audit(d).review.some(s => s.startsWith('wr_0 absent')));
});
