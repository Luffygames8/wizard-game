# Sprite Forge (artwork development tooling)

[Agent Sprite Forge](https://github.com/0x0funky/agent-sprite-forge), MIT (licence copy: `LICENSE.agent-sprite-forge`),
pinned to `76e432ef1901038731ef4404508fe63ab9468342`. Nothing here ships with the game or changes `package.json`.

    bash tools/sprite-forge/setup.sh --test     # needs python3 3.10+, git, network access to github.com and PyPI

It installs into the git-ignored `.upstream/` and `.venv/` beside this file. We do not load the upstream plugin or
its `SKILL.md` files: the upstream scripts are run directly, and the project skill `arcane-sprite-production` points here. To move the pin, read the upstream diff first, change `pin=` in `setup.sh`, and rerun with `--test`.

No image generator is available in the Claude Code cloud environment (no Codex, Antigravity or Grok CLI, no API key).
`route_media.py` and `master_still.py generate` therefore cannot run here, and no key or paid service may be added
without the owner's say-so.

## Tools in use

| Need | Tool |
|---|---|
| Pose plan and painter prompt for a small figure | upstream `generate2dsprite/scripts/eight_ways.py show`, `ask`, `read`, `join` |
| Recover true pixels from an enlarged picture | upstream `pixel_reduce.py` (refuses art with no clean grid) |
| Fix a few cells of one bad frame | upstream `pixel_edit.py show`, `apply` |
| Duplicates, drift, baselines, loop seam | upstream `sheet_qc.py frames` (leg alternation needs `--near-colors`/`--far-colors`) |
| Frames to atlas and timed animation | upstream `assemble_frames.py` |
| Validate, enlarge, compare, walk about | ours: `review.py` (any cell size; see its `--help`) |

`video2dsprite` (needs a video model) and `generate2dmap` (maps; could matter for Millbrook later) are fetched but not
adopted. Neither has been evaluated on our art.

## Workflow
1. **Master.** The approved sprite in `src/art` is the character's identity. Never redraw or replace it.
2. **Template.** One body file per build (`art/experiments/sprite-forge/hero-walk/body.json`), `eight_ways.py show`.
3. **Art.** Hand off with the existing brief (see `art/experiments/sprite-forge/README.md`). Say which route made every
   picture; never call code-drawn art painted.
4. **Intake.** Keep originals unchanged. `pixel_reduce.py` only for enlarged pixel art with a clean grid.
5. **Validate** with `review.py`, then **look** at `compare.webp` and `index.html` at game speed. Numbers do not approve movement.
6. **Fix one bad frame** with `pixel_edit.py` and an edits file kept beside it, not by regenerating the whole set.
7. **Package** only after the owner approves the look: into `art/source` with provenance, then the existing
   `tools/assets` pipeline. Experiments stay in `art/experiments/`.

Upstream defaults that differ from our standards (HD finish, its own master stills, `class` framing) lose to ours.
