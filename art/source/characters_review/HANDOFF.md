# Millbrook • south-facing idle review

This set contains eight transparent 96×144 PNGs at three source pixels per logical pixel. Hero B, Martha V2, Odo V2, Bramble V3 and Wren V2 have new detail passes for review. The teacher and both classmates are the approved Revision 4 files, byte for byte. Keep the existing production artwork available. No animation frames are included.

## Renderer findings

The following references are relative to Luffygames8/wizard-game on claude/art-development. Check for changes before applying to a different branch.

- tools/assets/standards.json specifies one art pixel per logical pixel. The existing hero cell is 32×48 with logical anchor (16,46). The new PNGs need separate source dimensions and logical dimensions.
- src/ui/world/art/artMaps.ts sets Millbrook to 32 px per tile. src/ui/world/canvasRenderer.ts sizes the backing canvas in logical pixels, disables smoothing, then uses CSS pixelated scaling.
- In src/ui/world/art/scene.ts, drawHero uses frame width and height directly as destination dimensions. drawVillager builds recoloured stand-ins using villagerPixels. A PNG swap alone cannot display this set correctly.

## Suggested rendering experiment

Use a disposable preview scene with all eight idle poses. Keep logical tile size, camera, input mapping, collisions, depth order, shadow positions and interface dimensions unchanged. Select the named NPC frame by stable character identity. Skip recolouring and row stretching when a real frame exists. Keep the existing fallback for unavailable directions and walking.

Use a backing canvas sized to logical width and height multiplied by the chosen display scale for the test. At 3× this is nine times the logical pixel count. Keep CSS size unchanged. Apply a matching scale transform after each context reset. Use nearest-neighbour drawing. Draw the full 96×144 source into a logical 32×48 destination at the existing rounded position (footX − 16 − cameraX, footY − 46 − cameraY). The last opaque row is 140, covering the end of logical row 46. Avoid upscaling a completed low-resolution actor layer. Preserve the interleaving of actors with foreground objects.

Compare the legacy path and the trial at 1×, 2× and 3× display scales in portrait and landscape. At 3× verify direct source detail, stable feet, grass contrast, NPC occlusion, input hit positions, tint and shadow alignment. Report frame times and memory before deciding whether to keep a larger backing canvas. If the cost is excessive, investigate scaling only the visible compositing pass. Keep terrain caches at logical resolution.

The grass comparison is an offline sample. Its top row is a nearest-neighbour reduction to 32×48 enlarged threefold. The bottom row displays the source pixels directly. Neither is an engine capture. No renderer changes or device performance claims are included.

## Costume continuity

Wren has two brown apron straps and brass rivets. Keep them continuous into the rear apron ties. Bramble has paired shoulder studs, a plain front on each side of the centre fastening, a glove on his right hand and rope on his left hip. Preserve upper-left light and anatomical sides through future rotations.
