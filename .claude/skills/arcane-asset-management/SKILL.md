---
name: arcane-asset-management
description: Use when receiving, recording, storing or auditing Arcane Life artwork files: separating generated source from normalised and engine-ready assets, provenance and hash manifests, keeping originals read-only, running the integrity checks, accepting or recording known issues, and adding a new sheet or collection to the pipeline.
---

# Asset management

## Three kinds of file (never mix them)
| Kind | Where | Rule |
|---|---|---|
| Generated source (owner-supplied) | `art/source/` | read-only; every tool refuses to write here (`assertWritable`, `writePng`); hash recorded in `art/manifests/sources.json` |
| Normalised (our extraction output) | `art/processed/` | reproducible from source by the scripts; may be regenerated |
| Engine-ready | `src/art/millbrook/*.png|json` | built atlases the game loads; never hand-edited; rebuilt by `build.mjs` and `terrain_pack.mjs` |
Manifests: `art/manifests/{sources,assets,report,terrain_report,terrain_findings,terrain_atlas}.json`. Standards numbers: `tools/assets/standards.json`.

## Receiving a new sheet
1. Copy it unchanged to `art/source/<id>.png`; `chmod 444`.
2. Add it to the list in `tools/assets/inspect.mjs` with a one-line content note and run `node tools/assets/inspect.mjs` (records size, hash, format, alpha behaviour, provenance class `generated`, `verified: false`).
3. `node tools/assets/check.mjs source <id> <cols> <rows>` and `cells` / `grid`: record the real dimensions, whether cells are whole pixels and what the density is. Do not trust the generator's stated specs.
4. Write down findings next to the collection (as `docs/VISUAL_REFINEMENT_PHASE3.md` and `art/manifests/terrain_findings.json` do).

## Auditing
- `npm run assets:check` (= `node tools/assets/check.mjs all`): every original still matches its hash, every atlas passes anchors, alpha and seams, with accepted exceptions listed with reasons in `tools/assets/known_issues.json` (a new defect is not an exception).
- `npx vitest run src/tools src/ui/world/art/atlas.test.ts src/ui/world/art/terrain_atlas.test.ts`.
- Report format: provenance, what is source versus normalised versus engine-ready, checks run, findings, what needs the owner's eye.

## Never
Overwrite or edit an original; replace approved artwork; generate artwork; send artwork to a third party; spend credits; commit secrets; put pipeline dependencies into the runtime bundle (`sharp` is a dev dependency used only by tools and tests).
