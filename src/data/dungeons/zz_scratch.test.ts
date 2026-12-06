import { it } from 'vitest';
import { installCore } from '../../core/builtins';
import { registerContent, validateContent, validateRefs } from '../../core/db';
it('scratch', async () => {
  installCore();
  const systems = import.meta.glob<{ install: () => void }>('../../systems/*/index.ts', { eager: true });
  for (const [, m] of Object.entries(systems).sort(([a], [b]) => a.localeCompare(b))) m.install();
  const files = import.meta.glob<any>('../**/*.content.ts');
  for (const [p, load] of Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) {
    let mod; try { mod = await load(); } catch (e) { console.log('SKIP', p, String(e).slice(0, 80)); continue; }
    const packs = Array.isArray(mod.default) ? mod.default : [mod.default];
    for (const pk of packs) registerContent(pk.type, pk.items, p);
  }
  const issues = [...validateContent(), ...validateRefs()].filter(i => i.file.includes('dungeons/'));
  for (const i of issues) console.log('ISSUE', i.type, i.id, i.path, i.message);
});
