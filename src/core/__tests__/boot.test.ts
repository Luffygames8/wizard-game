import { it, expect } from 'vitest';
import { boot } from '../boot';
import { all } from '../db';

it('boot discovers systems and content and the shipped content validates', () => {
  const issues = boot();
  expect(issues).toEqual([]);
  expect(all('meter').map(m => m.id)).toContain('noble_rank');
});
