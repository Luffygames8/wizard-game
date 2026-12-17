# Terrain texture generation specification (owner-generated replacement artwork)

The reusable transition system stays: it needs only seamless BASE textures, never transition sheets. Deliver each sheet below as a separate PNG, original files kept unmodified. Do not request or supply 47-case transition sheets.

## Common requirements (every sheet)
- **Pixel density:** one art pixel = one logical pixel at 32 px tiles. Draw as true pixel art on a 32x32 grid per tile, then deliver upscaled by an exact integer factor of **5** (source cell 160x160 px, each art pixel a crisp 5x5 block, nearest-neighbour, no smoothing, no anti-aliasing, no blur, no dithering noise finer than one art pixel). Processed size: 32x32.
- **Perspective:** flat top-down ground surface, lit from the upper left, no perspective convergence, no horizon.
- **Seamless:** every tile must tile with itself on both axes (right edge continues into left edge, bottom into top). Verify by placing four copies in a 2x2 block; no visible seam, no repeated "hot spot" or dark corner. Variants of one family must also tile next to each other: all variants of a family share the same average colour and contrast (they differ only in detail placement).
- **Palette:** shared ramps from `docs/reference/palette_study.png`: 4-5 tones per ground (shadow, base, light, accent). Total across all terrain sheets about 40 colours. Dark tones must not go darker than the sprite outline colour.
- **No frame, no border, no dashed outline, no baked shadow, no baked edge or transition** (the generator's habit of drawing a dashed tile frame must be avoided: tiles are delivered as a plain grid).
- **Layout:** cells exactly 160x160, no gap, no margin, fixed grid, row-major, left to right; a thin guide JSON/text listing what each cell is. Opaque (no alpha).
- **Quality bar:** readable detail of 1-2 art pixels (blade clusters, pebbles, grains), restrained contrast, calm enough that sprites and characters stand out; roughly the crispness of the supplied buildings and hero.

## Sheet T1: Grass (most important)
Source 1280x960 (8 columns x 6 rows of 160 px cells). Processed: 8x6 tiles of 32x32.
- Row 1: **8 plain grass variants** (low contrast, small blade clusters, 3 greens plus one yellow-green accent). Variants must be interchangeable.
- Row 2: **4 meadow variants** (as plain but slightly lighter and yellower, scattered 1-pixel white and yellow flower dots, at most 6 per tile) + **4 shade variants** (slightly darker and bluer, for under trees).
- Row 3: **8 small decals on solid magenta (#FF00FF) background** within a cell, each at most 16x16 art pixels: tuft, three-blade clump, clover, pebble pair, dry grass, fern sprig, tiny flower (white), tiny flower (yellow). (Delivered on magenta so they can be keyed; do not draw shadows.)
- Rows 4-6: empty or omitted.

## Sheet T2: Path and dirt
Source 960x480 (6 columns x 3 rows). Processed 6x3 tiles.
- Row 1: **6 dirt variants**: muted tan to ochre (NOT saturated orange; target hue about 35 degrees, saturation under 35%), 1-pixel pebbles and grain, faint wheel-rut hint in two of them (horizontal ruts that still tile).
- Row 2: **3 worn-centre variants** (slightly lighter, smoother centre line) + **3 trampled variants** (darker, more pebbles, small grass flecks).
- Row 3: **6 pebble/edge decals on magenta**, 8x8 to 16x16 art pixels: stone, two stones, root, grass fringe tuft (to overhang path edges), puddle (blue-grey), hoofprint.

## Sheet T3: Cobblestone and paving
Source 960x480. Processed 6x3 tiles.
- Row 1: **4 cobble variants** (irregular rounded stones, 2-pixel dark mortar lines, 3 grey tones with slight warm and cool variation) + **2 flagstone variants** (larger rectangular slabs).
- Row 2: **3 worn variants** + **3 moss-in-cracks variants** (green only in the mortar).
- Row 3: **2 ornate centre tiles** (compass/diamond pattern, seamless to plain cobble at the edges so it can sit in a plain field) + 4 loose-stone decals on magenta (8-16 px).

## Sheet T4: Cultivated soil
Source 960x320. Processed 6x2 tiles.
- Row 1: **4 tilled-soil variants** with horizontal furrows 4 art pixels apart (dark trough, lighter ridge), 3 browns, tiling vertically and horizontally (furrow lines continue across the seam) + 2 **freshly turned** variants (darker, clods).
- Row 2: **3 seedbed/herb-bed variants** (finer, with dark soil flecks) + 3 **straw-mulch variants**.

## Sheet T5: Water (flowing river)
Source 1280x640 (8 columns x 4 rows, 160 px cells). Processed 8x4.
- Row 1: **4 deep water tiles**: blue-teal, diagonal ripple pattern, **designed to scroll vertically**: when the texture is shifted down by 8, 16 or 24 art pixels it must still tile (the pattern is periodic in 32 px vertically, flow direction top to bottom).
- Row 2: **4 shallow water tiles**: lighter, sandy-green-blue, visible sand ripples and a few submerged pebbles, same periodic rule.
- Row 3: **4 glint overlays on solid magenta**: bright highlight pixels only (1-2 art pixels each, 10-16 per tile), tile-sized, used as a sparkle layer.
- Row 4: **4 foam/shore overlays on magenta**: 32x8 art-pixel strips of white foam, 2-3 variations, tileable horizontally.

## Sheet T6: Rocky riverbank pieces (authored edges, optional but recommended)
The generated edge works for flat banks; rocky and stepped banks need authored pieces. Source 1600x800 (10 columns x 5 rows). Processed 10x5 tiles. All transparent PNG (true alpha), drawn to overlay on grass/water.
- A rock-bank strip, 1 tile high, in 6 variants that join end to end (left end, middle x3, right end, inner corner), mossy stones above a waterline.
- 6 mid-stream rocks (16-32 px) with a white water ring (static) on transparent.
- 4 reed/cattail clumps (16x24) and 4 lily-pad groups (16-24 px) on transparent.
- Optional waterfall (only if a future map has a real level change; deliver as its own separate sheet with 160x240 source cells, i.e. 32x48 processed): column in a 4-frame loop, a splash pool, and 2 cliff-face tiles (rock, moss). Not needed for the mill quarter.
Delivery notes for the transparent pieces: true alpha, fully opaque or fully transparent pixels only, a 1 px dark outline where the piece meets the viewer, no glow.

## What the pipeline will do with them
Cut cells exactly (5:1 integer reduction, no resampling blur), keep the palette, register tiles in the atlas, bake terrain with the existing transition system (organic edges, rim treatment, bank, foam) using the new base textures, and delete the current painterly tiles. Variants are chosen deterministically per tile so scenery never changes between visits.
