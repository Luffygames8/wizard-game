# Waterwheel animation sheet specification (replacement for the static wheel)

Goal: a stable turning wheel: the building and the axle never move; only the spokes and paddles turn; no wobble, no change of perspective or size between frames.

## Subject and camera (identical for all frames)
- An undershot or breast-shot timber waterwheel mounted on the EAST wall of a stone-and-timber mill, seen from the same three-quarter top-down camera as the existing mill sprite (camera from the south-east, about 30 degrees above the horizon). The wheel axis runs east-west through the wall; the wheel face looks toward the camera, foreshortened horizontally to **0.92** of its vertical size; the rim thickness is visible on the WALL side (left edge) as in the current art.
- Lit from the upper left. Dark outline 1 art pixel.
- **8 spokes** (so the pattern repeats every 45 degrees), 16 outer paddle boards (the paddle count must divide evenly into the 8-spoke period: 8, 16 or 24 only; with 16 the paddle pattern repeats every 22.5 degrees, which closes the 45-degree loop).

## Frames
- **8 frames** showing ONE full 45-degree spoke period in equal steps of 5.625 degrees, clockwise (the top of the wheel moves toward the right = away from the wall, i.e. the wheel turns with the river flow under the bottom).
- Frames are numbered 0-7. Frame 7 must be followed seamlessly by frame 0 (the next step after frame 7 is frame 0 rotated by 45 degrees, which looks identical to frame 0).
- Alternative accepted: 16 frames over 45 degrees (2.8 degrees each) for smoother motion.

## Registration (the critical part)
- Every frame in an identical **80x80 art-pixel cell** (processed size; source 400x400 at an exact 5:1 factor).
- **Axle (hub) centre at exactly art pixel (40, 40) of the cell in every frame (cell centre)**, hub square 8x8 art pixels, pixel-identical in all frames.
- The rim silhouette (outer ellipse, 66 art pixels wide x 72 tall, i.e. 0.92 foreshortening; it spans x 7..72 and y 4..75, fully inside the cell), the wall-side thickness band (10 px wide) and the hub are **pixel-identical in every frame** except where the paddles pass; shading on the rim does not rotate with the wheel (static light from the upper left).
- The cell has a transparent background, true alpha (0 or 255 only), the wheel centred as above, nothing outside the cell, no cropping of the rim.
- Provide the frames on a 4x2 grid sheet: source 1600x800, cell 400x400, row-major frame order 0-7, plus a single PNG of frame 0 on its own.

## Splash overlay (separate sheet)
- 4 frames, 48x24 art pixels each (source 240x120), white-blue water spray and ring at the point where the lowest paddles enter the water, transparent background, same upper-left light, loops seamlessly; hot spot (the water entry point) at art pixel (24, 18).

## Delivery checks I will run
Hub position identical across frames; silhouette outside the paddle band identical; loop closure frame 7 -> 0; size 80x80; alpha binary; palette within the shared ramps.
