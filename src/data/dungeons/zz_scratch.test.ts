import { it } from 'vitest';
import { installCore } from '../../core/builtins';
import { registerContent, validateContent, validateRefs, all } from '../../core/db';
it('scratch', async () => {
  installCore();
  const systems = import.meta.glob<{ install: () => void }>('../../systems/*/index.ts', { eager: true });
  for (const [, m] of Object.entries(systems).sort(([a], [b]) => a.localeCompare(b))) m.install();
  const skipped: string[] = []; const files = import.meta.glob<any>('../**/*.content.ts');
  for (const [p, load] of Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) {
    let mod; try { mod = await load(); } catch (e) { skipped.push(p); continue; }
    const packs = Array.isArray(mod.default) ? mod.default : [mod.default];
    for (const pk of packs) registerContent(pk.type, pk.items, p);
  }
  require('fs').writeFileSync('/tmp/claude-0/s/518621236435/scratchpad/dg_counts.txt', ['enemy','lootTable','dungeon','dungeonRoom','event'].map(t => t + ' ' + all(t as any).length + ' ' + all(t as any).filter((x: any) => /^(dg_|room_|boss_)/.test(x.id) || t !== 'event').length).join('\n'));
  const allI = [...validateContent(), ...validateRefs()]; require('fs').writeFileSync('/tmp/claude-0/s/518621236435/scratchpad/dg_all.txt', allI.map(i => [i.file, i.id, i.message].join(' | ')).join('\n'));
  const issues = [...validateContent(), ...validateRefs()].filter(i => i.file.includes('dungeons/') || i.id === 'ALL');
  require('fs').writeFileSync('/tmp/claude-0/s/518621236435/scratchpad/dg_issues.txt', issues.map(i => [i.type, i.id, i.path, i.message].join(' | ')).join('\n'));
  require('fs').writeFileSync('/tmp/claude-0/s/518621236435/scratchpad/dg_skipped.txt', skipped.join('\n'));
});
