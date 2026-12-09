/** Test helpers (imported only by *.test.ts). */
import { setup, run } from '../../core/__tests__/fixture';
import { registerContent, registerEffect, REG } from '../../core';
import { install } from './index';
import powerSystems from '../../data/creation/power_systems.content';
import classes from '../../data/creation/classes.content';
import families from '../../data/creation/family.content';
import talents from '../../data/creation/talents.content';
import flaws from '../../data/creation/flaws.content';
import winPaths from '../../data/creation/win_paths.content';

/** Other agents' ops used by our content, stubbed: each records `stub:<op>:<id>` in s.flags. */
export const STUB_OPS = ['learnSchool', 'learnSpell', 'learnStyle', 'learnRecipe', 'ingredient', 'material', 'weapon', 'beast', 'egg'];
export function stubOps() {
  for (const op of STUB_OPS) {
    if (REG.effects.has(op) && REG.effects.get(op)!.owner !== 'stub') continue;
    registerEffect(op, (s, e) => {
      const id = e.school ?? e.style ?? e.recipe ?? e.spell ?? e.id;
      s.flags[`stub:${op}:${id}`] = true;
    }, { owner: 'stub', override: true });
  }
}
export const PACKS = [powerSystems, classes, families, talents, flaws, winPaths];
export function loadContent() { for (const p of PACKS) registerContent(p.type, p.items, `creation/${p.type}`); }

/** Fixture world + creation system + our content + stubs + a Beastfolk race. */
export function world() {
  setup();
  install();
  stubOps();
  loadContent();
  registerContent('race', [{ id: 'beastfolk', name: 'Beastfolk', desc: 'd', lifespan: 70, beastSlots: 1, trait: { name: 'Keen', desc: 'd' },
    lineages: [{ id: 'lupine', name: 'Lupine', desc: 'd' }, { id: 'feline', name: 'Feline', desc: 'd' }] }]);
}
export { run };
