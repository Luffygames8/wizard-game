---
name: arcane-art-direction
description: Use when judging, briefing or reviewing Arcane Life artwork (buildings, characters, terrain, props, UI art) against the approved visual direction; when deciding if an asset is acceptable, needs processing, correction or regeneration; or when writing a generation brief for the owner. Not for producing assets (see the terrain, sprite and asset skills) and never for generating or replacing approved artwork.
---

# Arcane Life art direction

## Sources of truth (read, do not copy)
- `docs/ART_DIRECTION.md`: the approved references, the master Millbrook composition (`docs/reference/millbrook_master_composition.png`), the **global compact, roof-dominant architectural perspective** (owner decision, section 10), regional identity within global standards.
- `docs/ART_STANDARDS.md`: the permanent integrity standards (section 7) and the split between **technical acceptance (automated)** and **artistic acceptance (the owner)** (section 8).
- `tools/assets/standards.json`: the numbers (32 px logical tile, 1 art pixel = 1 logical pixel, the 36-37 px visible hero in a 32x48 cell, alpha and seam limits).
- `CLAUDE.md` working rules apply: ask before choosing an interpretation of an ambiguous brief.

## Procedure
1. State what is being judged and at what scale: always **gameplay scale** (phone, integer scale 3, 32 css px tiles), never only zoomed.
2. Run the technical checks first (`node tools/assets/check.mjs ...`, skill `arcane-asset-management`). A failing check is a finding, not an opinion.
3. Then review the things automation cannot judge, and say plainly that these need the owner: object identity, mechanical coherence (does a wheel, door, stall or bridge look like it works), perspective against the global standard, proportions (hero 36-37 px visible; the 41 px candidate is not approved), regional consistency, malformed details.
4. Classify per `docs/VISUAL_REFINEMENT_ASSESSMENT.md` part 2: A retain, B technical processing, C artistic correction, D regenerate or redraw, E missing.
5. Report: what passed automatically, what is judged by eye, what is for the owner. Never call a technically passed asset "approved".

## Hard rules
- Original artwork is preserved (`art/source` is read-only); never replace approved artwork; never generate, commission or upload artwork to a third party (no paid services, no credits).
- A brief for the owner's image tool states: target pixel size (one art pixel = one logical pixel on 32 px tiles), fixed camera angle, one density for the whole collection, transparent or flat magenta background, seamless where it repeats, anchor convention. Density that differs between sheets is a recorded defect (the T1-T5 collections were 30, 48, 94, 60 and 18 art px per tile).
