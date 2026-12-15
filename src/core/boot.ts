/**
 * Boot: install core, then every system (src/systems/<name>/index.ts exports `install()`),
 * then all content files (src/data/**\/*.content.ts export default `content(type, [...])`).
 * New files are picked up automatically, so parallel agents never edit a shared index.
 */
import { installCore } from './builtins';
import { registerContent, validateContent, validateRefs, type ValidationIssue } from './db';
import type { ContentType } from '../data/schemas';

let booted = false;
export function boot(): ValidationIssue[] {
  if (booted) return [];
  booted = true;
  installCore();
  const systems = import.meta.glob<{ install?: () => void }>('../systems/*/index.ts', { eager: true });
  for (const [path, mod] of Object.entries(systems).sort(([a], [b]) => a.localeCompare(b))) {
    if (typeof mod.install !== 'function') throw new Error(`${path} must export install()`);
    mod.install();
  }
  const files = import.meta.glob<{ default: { type: ContentType; items: unknown[] } | { type: ContentType; items: unknown[] }[] }>('../data/**/*.content.ts', { eager: true });
  for (const [path, mod] of Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) {
    const packs = Array.isArray(mod.default) ? mod.default : [mod.default];
    for (const p of packs) registerContent(p.type, p.items, path);
  }
  return [...validateContent(), ...validateRefs()];
}
