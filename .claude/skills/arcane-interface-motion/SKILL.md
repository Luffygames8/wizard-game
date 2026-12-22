---
name: arcane-interface-motion
description: Use when designing or changing Arcane Life's mobile interface and motion: the world HUD, D-pad and action buttons, dialogue, menus, notices, tap feedback, transitions, water and sprite animation timing, and reduced-motion behaviour. Applies to the Canvas 2D renderer and the React/CSS interface only.
---

# Interface and motion design

## Constraints (project decisions)
Canvas 2D renderer (src/ui/world), React 18 + CSS for panels, **no animation library and no engine migration** (GSAP, Phaser and similar were evaluated and rejected: `docs/TOOLING_EVALUATION.md`). Portrait is the primary phone presentation; controls are acceptable as they are (touch buttons at least 44 css px; 46 px in short landscape, 48 px below 360 px width). Menus and screens follow `docs/UI_DIRECTION.md`. Touch direction (approach and interact, feedback, cancellation) is `docs/UI_DIRECTION.md` section 21.

## Motion principles (distilled from the evaluated motion-design material, adapted)
- Motion explains or confirms; it is never decoration that hides the world. Feedback is subtle and short: an accepted tap is a 400 ms gold ring, a blocked tap a still grey mark, a notice about 1.7 s, never repeated within 1.5 s.
- Timing: instant for input response, 120-300 ms for UI changes, slow and restrained for ambient motion (the river drifts about 4 px per second). Prefer steps of whole pixels to smooth sub-pixel movement in pixel art.
- Every animation has a still equivalent: `prefers-reduced-motion` freezes water, reflections and the camera glide and removes fades (see `reducedMotion` in `src/ui/world/config.ts`); a check in `scripts/spatial-smoke.mjs` proves two frames a second apart are identical.
- Pixel-perfect: integer scale only (`src/ui/world/viewport.ts`), animations step in logical pixels.

## Procedure
1. Name the player-visible purpose of the motion before writing it.
2. Implement in CSS (UI) or the existing renderer layers (world); reuse `ping`, the notice component and the sprite frame tables.
3. Verify reduced motion, portrait and landscape (`?camera=` options, `scripts/camera-matrix.mjs`), controls not obstructing the view, and touch targets (`scripts/touch-verify.mjs`).
4. Capture before/after with the visual regression skill. Say what could not be verified headlessly; a phone review is asked for only in the cases listed under "Physical phone reviews" in CLAUDE.md.
