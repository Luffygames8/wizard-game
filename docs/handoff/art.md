# Art handoff

## Done
- Millbrook and the orchard are drawn with the approved artwork. `src/ui/world/art/village.ts` dresses any layout from its tiles and marks,
  so it works on the current map and on the world draft `f3be3a2` (32x48: inn, mill with wheel, bridge, fountain, stalls, round plaza).
- Villagers: the hero sprite with a dyed tunic until brief 1 arrives. Backlog and briefs: `docs/ART_BACKLOG.md`.

## Checks
`npm run typecheck`, `npm test` (1,706), `npm run build`, `scripts/spatial-smoke.mjs` (220/220), `npm run assets:check`, lane check: all pass on
the current layout. New village tests also pass with the draft map file swapped in. Screenshots: headless Chromium with an iPhone profile, not a phone.

## Not verified
The other browser scripts; a full walk of the draft layout; performance of the draft layout on its own; reaching every new look mark by tapping.

## Requests
- Integrator: `canvasRenderer.ts` now draws villagers with `ArtScene.drawVillager`; nothing shared changed.
- World: a new tile letter or mark id needs a line in `village.ts` (unknown blocked marks get a generic sprite; unknown blocked tiles fail the test).

## Next
Recheck after the layout is integrated; process brief 1 and 2 sheets when they arrive.
