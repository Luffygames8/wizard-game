/**
 * The shared project skills and the instruction files stay consistent: skills are well formed and mirrored for Claude Code, every file path, npm script and
 * check command a skill mentions exists, AGENTS.md carries CLAUDE.md's shared sections verbatim, and the existing agent definitions and models are untouched.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const SKILLS = ['arcane-art-direction', 'arcane-terrain-production', 'arcane-sprite-production', 'arcane-interface-motion', 'arcane-visual-regression', 'arcane-asset-management'];
const read = (f: string) => fs.readFileSync(f, 'utf8');
const front = (s: string) => { const m = /^---\n([\s\S]*?)\n---\n/.exec(s); const o: Record<string, string> = {}; if (m) for (const l of m[1].split('\n')) { const i = l.indexOf(':'); if (i > 0) o[l.slice(0, i).trim()] = l.slice(i + 1).trim(); } return o; };

describe('project skills', () => {
  it('there are exactly the six agreed skills, each a folder with a SKILL.md', () => {
    expect(fs.readdirSync('.agents/skills').filter(n => fs.statSync(path.join('.agents/skills', n)).isDirectory()).sort()).toEqual([...SKILLS].sort());
    for (const s of SKILLS) expect(fs.existsSync(`.agents/skills/${s}/SKILL.md`), s).toBe(true);
  });
  it('front matter is portable: only name (equal to the folder) and description (specific, at most 1024 characters); bodies stay short', () => {
    for (const s of SKILLS) { const text = read(`.agents/skills/${s}/SKILL.md`); const f = front(text); expect(Object.keys(f).sort(), s).toEqual(['description', 'name']); expect(f.name).toBe(s); expect(f.description.length).toBeGreaterThan(80); expect(f.description.length).toBeLessThanOrEqual(1024); expect(f.description).toMatch(/^Use when/); expect(text.split('\n').length, `${s} body length`).toBeLessThan(120); }
  });
  it('the Claude Code mirror and AGENTS.md are in sync with their sources (npm run skills:check)', () => { expect(execFileSync('node', ['tools/skills/sync.mjs', '--check'], { encoding: 'utf8' }).trim()).toBe('consistent'); });
  it('everything a skill refers to exists: repository paths, npm scripts, and tools/assets/check.mjs commands', () => {
    const pkg = JSON.parse(read('package.json')); const checkSrc = read('tools/assets/check.mjs'); const missing: string[] = [];
    for (const s of SKILLS) {
      const text = read(`.agents/skills/${s}/SKILL.md`);
      for (const m of text.matchAll(/`([^`\n]+)`/g)) {
        const tok = m[1].trim();
        for (const part of tok.split(/\s+/)) { const p = part.replace(/[,;:)]+$/, ''); if (/[<>*|{}$]/.test(p) || p.includes('...') || !/\/.*\.[a-z]{2,4}$|^(docs|src|tools|scripts|art)\/[\w./-]+$/.test(p) || /\.(png|html|json)$/.test(p) && /(out|before|after|hero_s|<)/.test(p)) continue; if (/^(art\/(contact|screens|baseline)|--)/.test(p) && !fs.existsSync(p)) continue; if (!fs.existsSync(p.replace(/\/$/, ''))) missing.push(`${s}: ${p}`); }
        const npm = /^npm run ([\w:-]+)/.exec(tok); if (npm && !pkg.scripts[npm[1]]) missing.push(`${s}: npm script ${npm[1]}`);
        const chk = /tools\/assets\/check\.mjs ([\w-]+)/.exec(tok); if (chk && !new RegExp(`case '${chk[1]}'`).test(checkSrc)) missing.push(`${s}: check command ${chk[1]}`);
      }
    }
    expect(missing).toEqual([]);
  });
});

describe('instruction files', () => {
  it('AGENTS.md contains CLAUDE.md\'s shared sections verbatim and says it is generated', () => {
    const claude = read('CLAUDE.md'), agents = read('AGENTS.md'); expect(agents.startsWith('<!-- GENERATED from CLAUDE.md')).toBe(true);
    for (const h of ['Commands', 'Architecture rules', 'Direction and authorisation', 'Working rules', 'Shared skills, tooling and instruction files', 'Collaboration with ChatGPT']) {
      const sec = claude.split(/^(?=## )/m).find(p => p.startsWith(`## ${h}`)); expect(sec, h).toBeTruthy(); expect(agents.includes(sec!.trimEnd()), `${h} is identical in AGENTS.md`).toBe(true);
    }
  });
  it('the binding owner decisions and the six working rules appear in both files', () => {
    for (const f of ['CLAUDE.md', 'AGENTS.md']) { const t = read(f); for (const phrase of ['No tuition of any kind', 'the engine has no romance, marriage or children', 'Acceptance criteria before code', 'Reproduce before fixing', 'Failures change the approach', 'Honest reports', 'Regression cases', 'Do only what the owner has authorised']) expect(t, `${f}: ${phrase}`).toContain(phrase); }
  });
  it('the layout section of AGENTS.md names only directories that exist', () => {
    const sec = read('AGENTS.md').split('## Repository layout')[1].split('## Working as Codex')[0]; const dirs = [...sec.matchAll(/`((?:src|art|tools|scripts|docs|\.claude|\.agents)[\w./-]*)`/g)].map(m => m[1]).filter(d => !d.includes('*'));
    expect(dirs.length).toBeGreaterThan(10); for (const d of dirs) expect(fs.existsSync(d.replace(/\/$/, '')), d).toBe(true);
  });
  it('the existing agent definitions and model assignments are unchanged', () => {
    const models: Record<string, string> = { 'code-auditor': 'opus', 'game-architect': 'opus', 'gameplay-developer': 'sonnet', 'testing-specialist': 'haiku', 'world-ui-developer': 'sonnet' };
    for (const [n, m] of Object.entries(models)) expect(/^model:\s*(\w+)/m.exec(read(`.claude/agents/${n}.md`))?.[1], n).toBe(m);
    expect(fs.readdirSync('.claude/agents').sort()).toEqual(Object.keys(models).map(n => `${n}.md`).sort());
    expect(JSON.parse(read('.claude/settings.json')).model).toBe('sonnet');
  });
});
