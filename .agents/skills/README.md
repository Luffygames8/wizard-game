# Arcane Life project skills

Six procedures the owner's tools share. **Canonical copies live here (`.agents/skills`, the folder Codex reads); `.claude/skills` is a mirror for Claude Code.**
Edit only this folder, then run `npm run skills:sync`; `npm run skills:check` (and the test suite) fails if the mirror, the skills or `AGENTS.md` drift.

The standards themselves are NOT copied into the skills. One source of truth: `docs/ART_DIRECTION.md`, `docs/ART_STANDARDS.md` (prose, authoritative), `tools/assets/standards.json` (the numbers the validators read), `CLAUDE.md` (project rules). Skills say how to work and point to those.

| Skill | Use it for |
|---|---|
| `arcane-art-direction` | judging or briefing artwork against the approved visual direction |
| `arcane-terrain-production` | terrain textures, seams, transitions, water, banks: producing and validating |
| `arcane-sprite-production` | sprites, anchors, animation frames, atlases |
| `arcane-interface-motion` | HUD, controls, dialogue, menus, motion and reduced motion (Canvas 2D and CSS; no animation library) |
| `arcane-visual-regression` | identical-camera screenshots, hashes, diffs, performance comparisons |
| `arcane-asset-management` | provenance, source versus normalised versus engine-ready, manifests, read-only originals |

Format: one `SKILL.md` per folder with `name` (equal to the folder) and `description` front matter only, which both Claude Code and Codex accept.
External skill repositories were evaluated and are not installed (see `docs/TOOLING_EVALUATION.md`).
