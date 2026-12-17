import { it, expect, beforeEach } from 'vitest';
import { setup, run } from './fixture';
import { registerCapability, requirementOptions, hasCapability } from '../capabilities';
import { registerContent } from '../db';
import { doAction } from '../actions';

beforeEach(setup);

it('capabilities collect every qualifying option across systems, deduplicated', () => {
  const s = run();
  registerCapability('school', (_s, c) => [{ id: 'school:earth', label: 'Earth Adept', system: 'magic', bonus: 3 }, { id: 'school:fire', label: 'Fire Adept', system: 'magic', bonus: 2 }].filter(() => c.rank <= 3));
  registerCapability('martialLevel', () => [{ id: 'martial', label: 'Martial 4', system: 'martial', bonus: 2 }]);
  registerCapability('itemTag', (st, c) => st.inventory.some(i => i.id === 'lens') && c.itemTag === 'scry' ? [{ id: 'item:lens', label: 'Lens', system: 'core', bonus: 1 }] : []);
  const opts = requirementOptions(s, [{ school: '*', rank: 3 }, { martialLevel: 4 }, { school: 'earth', rank: 3 }]);
  expect(opts.map(o => o.id)).toEqual(['school:earth', 'school:fire', 'martial']);
  expect(hasCapability(s, { itemTag: 'scry' })).toBe(false);
});

it('undead need a veil for the surface; the living need passage below', () => {
  registerContent('race', [{ id: 'wight', name: 'Wight', desc: 'd', lifespan: 2000, realm: 'underworld', trait: { name: 'Cold', desc: 'd' } }]);
  registerContent('region', [{ id: 'below', name: 'Below', desc: 'd', realm: 'underworld', wealth: 2 }]);
  registerContent('location', [
    { id: 'necropolis', name: 'Necropolis', desc: 'd', region: 'below', kind: 'city', tier: 2, connections: { gate_up: 1 }, danger: 1 },
    { id: 'gate_up', name: 'Gate', desc: 'd', region: 'vale', kind: 'special', tier: 2, connections: { necropolis: 1 }, danger: 1 },
  ]);
  const u = run({ race: 'wight' });
  expect(u.location).toBe('necropolis');
  expect(doAction(u, 'travel', { to: 'gate_up' }).msg).toMatch(/veil/);
  u.flags.veil = true;
  expect(doAction(u, 'travel', { to: 'gate_up' }).ok).toBe(true);
  const h = run(); h.location = 'gate_up'; h.discovered.push('necropolis');
  expect(doAction(h, 'travel', { to: 'necropolis' }).msg).toMatch(/writ/);
});
