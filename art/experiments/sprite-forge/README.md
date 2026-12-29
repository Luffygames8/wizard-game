# Hero walk experiment (experimental, not production art)

Nothing here is used by the game. `src/art/**`, `art/source/**` and the runtime are unchanged.

**No image model was used.** `hero-walk/build.py` keeps the approved hero's head and torso pixels and draws legs and
arms with code in the hero's colours.

    bash tools/sprite-forge/setup.sh
    python3 hero-walk/build.py
    tools/sprite-forge/.venv/bin/python tools/sprite-forge/review.py --out <new> --set current=... --set rebuilt-3=... --set rebuilt-8=...

(paths from the repository root are under `art/experiments/sprite-forge/`)

| Path | What |
|---|---|
| `hero-walk/frames/{current,three,eight}/` | approved frames; rebuilt 3-frame; rebuilt 8-frame |
| `hero-walk/review/compare.webp` | animated side by side, game speed then quarter speed |
| `hero-walk/review/index.html` | walk about with arrows or buttons |
| `hero-walk/review/frames-*.png` | every frame enlarged |
| `hero-walk/movement-template/` | Sprite Forge's eight-direction, eight-drawing walk on a plain body: a pose reference |
| `hero-walk/handoff-stand/` | its painter sheet and prompt for the standing figure |

## Results
- **What changed:** down and up 3-frame poses are the approved ones, untouched. Left and right are rebuilt: the legs now
  alternate (the current side steps both lead with the lit leg), arms swing against legs, one boot stays on the feet
  row, head pixels are identical in every side frame and dip one pixel at contact.
- **What is worse:** the drawn legs and sleeves are flatter than the painted originals, the belt and pouch lose detail
  where the old arm was removed, and the side idle frame's legs do not match the new ones in style.
- **Down/up 8-frame** is the three approved poses plus one-pixel bobs and lifts. It adds little.
- **8 frames versus 3:** a tile step takes 140 ms in the game, so eight frames a cycle are 35 ms each, about two screen
  refreshes. The extra frames are barely visible at that speed. Recommendation: stay with three poses and put the
  effort into drawing them well.
- **Sprite Forge QC** flags near-duplicate silhouettes on every set (a walk's two halves look alike) and, without
  colour groups, cannot judge which leg leads. Read it as a hint, not a verdict.
- **Verdict:** a movement reference, not a replacement. It should not go into the game as drawn.

## Getting painted frames (handoff)
Use the existing brief, `art/briefs/walking-frames-brief.md` in the project files (96x144 and 64x96), or brief 1 in
`docs/ART_BACKLOG.md` for 32x48. Attach as a **pose reference only** `frames-rebuilt-3.png` (side poses) and
`movement-template/walk.png` (all directions; its round bald figure is not the design). Then:

    tools/sprite-forge/.venv/bin/python tools/sprite-forge/review.py --out <new> --set approved=<current frames> \
        --set delivered=<unzipped folder> --cell 96x144 --feet-row 140

The `handoff-stand` sheet is Sprite Forge's own route (paint over a plan, then `eight_ways.py read`). It suits figures
of 30 to 80 pixels, so the 32x48 hero but not the 96x144 one, and nobody has run it with a real painter yet.
