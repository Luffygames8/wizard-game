# Millbrook artwork: backlog and production briefs

2026-12-28. Art lane. Standards: `docs/ART_STANDARDS.md`, `tools/assets/standards.json`. Visual target: `docs/reference/millbrook_master_composition.png`.
Nothing in the project can generate images: every "missing" item below is drawn in ChatGPT Images and dropped into `art/source/`.

## Available now (12 sheets processed, no new art needed)
Grass, dirt, cobble, soil, water and riverbank terrain; inn, cottage, watermill, four market stalls; fountain, shrine, open shelter, two bridges, well;
11 trees, bushes, hedges, flowers, ground cover; crops; about 60 props (fences, barrels, crates, signs, lamps, bench, notice board, haystacks, rocks, stone walls);
one walking hero (4 directions).

## Needs correction
| Asset | Problem | Fix |
|---|---|---|
| Watermill wheel | face-on and wobbles between frames; reference is nearly edge-on | brief 4 |
| Wooden bridge | arched side view; reference deck is flat and seen from above | brief 4 |
| Fountain | narrow and frontal for a round plaza | brief 4 |
| Inn, cottage, mill | tall front walls; the approved direction is roof-dominant | replace progressively, after brief 3 is approved |
| Pebble decals `sd_*`, `pd_*` | read as pink or purple stones in game; left out of Millbrook | pipeline colour fix or new art |
| Tree sheet crops | stray fragments beside two trees | pipeline fix, no new art |

## Missing, in priority order
| # | What | Blocking | Brief |
|---|---|---|---|
| 1 | Villagers: four named people, teacher, two classmates | yes: everyone but the hero is a coloured block | 1 |
| 2 | Inn and schoolroom interiors | yes: interiors are placeholder squares | 2 |
| 3 | Schoolhouse and more house types | yes: only three buildings exist for six in town | 3 |
| 4 | Flat bridge, round fountain, edge-on wheel, orchard discoveries | no: existing art stands in | 4 |
| 5 | Adult and teenage hero, clothing variants | no: the present hero reads as a child, which fits the start of a life | later |
| 6 | Activity props for new errands and secrets | no: waits for the world design | later |
| 7 | Item icons and interface frames | no | later, with the interface thread |
| 8 | Purpose-made road props: milestone, handcart down on one wheel, swept hearth, willow-root den with a dark opening | no: composed from the approved sheets for now (`MARK_PARTS` in `village.ts`) | to be written |

## Stand-ins now in the game (to be replaced)
Villagers are the hero's sprite with the tunic dyed by role. The schoolhouse and cottages share one cottage sprite; thatched houses use it too.
The big house on the old layout uses the mill body. Stones and finds use a tablet, log, rocks or a low wall; reeds at a look point use a bush.
Interiors are still placeholder squares: no approved sheet has indoor walls, floors or furniture, so they wait for brief 2.
The waystation is a ruin built from the stone wall sprite; past the edge of a small map the screen shows woodland made from the tree sprites.

## Technical requirements (all briefs)
- True transparency; no background colour, no drop shadows, no text, no labels, no grid lines.
- Pixel art, crisp edges, dark outline, warm light from the upper left, the same palette as the references.
- One scale within a sheet; every object separate, with clear empty space around it.
- Game sizes after processing: terrain tile 32x32; character cell 32x48 (child about 36 px tall, adult about 41, halfling about 30, feet on one baseline); buildings 3 to 6 tiles wide.
- Characters: 3 columns (left foot forward, standing, right foot forward) x 4 rows (facing down, left, right, up).
- Send the original PNG file, not a screenshot.

## Brief 1b: walking, side and back frames at 96x144 and 64x96
The owner approved the higher-resolution direction and supplied south-facing idles (`src/art/trial96/`). Brief 1 below is superseded by this:
12 frames per character (down, left, right, up; step left, stand, step right) at 96x144 (last opaque row 140, centre x 48), plus the same set drawn
natively at 64x96 (last opaque row 93, centre x 32) for 2x screens. Left and right are drawn separately, never mirrored. The current, prioritised
prompts for every request are in the project files, `art/briefs/current-briefs.md`.

## Brief 1: villagers (outdated: replaced by Brief 1b)
Attach `art/source/sheet06_character.png`. Send the first message, then one message per person in the same chat.

```
I'm making pixel-art characters for a top-down fantasy village game. Use the attached sheet as the exact style and layout guide: same pixel art, same dark outlines, same warm light from the upper left, same three-quarter top-down view, big head and compact body.
Every sheet I ask for must be: a portrait image with a transparent background; a grid of 3 columns by 4 rows; rows are facing down, facing left, facing right, facing up; columns are left foot forward, standing still, right foot forward; every figure the same size with feet level within its row; no shadows, text or grid lines. The attached sheet shows a child. Adults must be clearly taller, about 15% more. Reply "ready" and I will describe one character at a time.
```
```
Reeve Martha Hollis: adult human woman, the town's official. Sharp and practical. Dark hair pinned up with grey streaks, a fitted deep-red coat over a long skirt, a small crown badge, a ledger under one arm.
```
```
Odo Brakes: adult human man, the miller. Very large and round, cheerful, dusted with flour. Balding with a bushy brown beard, cream shirt with rolled sleeves, a flour-white apron, a coin pouch.
```
```
Wren Ashby: adult halfling woman, herbalist and beekeeper. Short (child height but adult proportions), curly copper hair tied with a green kerchief, moss-green dress, leather apron with sprigs of herbs, a small satchel.
```
```
Old Bramble Kettering: elderly beastfolk man with a bear-like face and ears, grizzled brown-grey fur, a beast tamer. Tall and broad, slightly stooped, weathered hide vest, a hawking glove on one hand, a rope coil at the belt.
```
```
The village teacher: adult human, slim, round spectacles, hair tied back, a long dark-blue robe with an ivory collar, holding a closed book.
```
```
A curious classmate: a child the same size as the attached character, black bobbed hair, mustard-yellow tunic, ink smudge on one sleeve, a notebook at the belt.
```
```
A cheerful classmate: a child the same size as the attached character, short sandy hair, freckles, rust-orange shirt, patched knees, a wooden practice stick at the belt.
```

## Brief 2: inn and schoolroom interiors
Attach `docs/reference/arcane_life_master_style.jpg` and `art/source/sheet04_objects.png`.

```
Pixel-art interior pieces for a top-down fantasy village game, in the exact style of the attached images: crisp pixels, dark outlines, warm light from the upper left, elevated three-quarter top-down view. One landscape sheet, transparent background, every item separate with space around it, all at the same scale, no text, no shadows, no grid lines.
Architecture: a square wooden plank floor tile that repeats seamlessly; a second floor tile of worn flagstones that repeats seamlessly; a straight back wall section of cream plaster and dark timber, about two floor tiles wide and two tall; the same wall with a window; a wooden interior door with a mat; a low side wall strip seen from above.
Inn: a long bar counter with mugs (about four tiles wide); a shelf of barrels and bottles; a stone fireplace with a fire; a round table with two mugs (two tiles wide); a wooden stool; a made bed with a green blanket; a red rug.
Schoolroom: a teacher's desk with books; a chalkboard on a stand; a two-seat pupil's desk; a small stool; a bookshelf; a wall map; a globe or orrery; a candle stand.
```

## Brief 3: more buildings
Attach `docs/reference/millbrook_master_composition.png` and `art/source/sheet02_architecture.png`.

```
Pixel-art buildings for a top-down fantasy village, matching the first attached image's viewpoint: elevated top-down, large prominent roofs, short front walls, door at the bottom centre with a small step. Match the second image's pixel detail, outlines and colours. Warm light from the upper left. One landscape sheet, transparent background, buildings separate and all at the same scale, no people, no text, no ground, no cast shadows.
1. A village schoolhouse with a slate-blue roof, a small bell turret and two arched windows (widest of the set).
2. A thatched farm cottage with a chimney and flower boxes.
3. A small house with an orange tile roof (narrowest of the set).
4. A reeve's house: stone lower wall, dark red roof, a crown pennant by the door.
5. A low timber barn with double doors.
```

## Brief 4: square, river and orchard
Attach `docs/reference/millbrook_master_composition.png`.

```
Pixel-art scenery for a top-down fantasy village, matching the attached image's viewpoint, detail, outlines and colours. One landscape sheet, transparent background, each item separate, same scale as each other, no text, no people, no ground around them, no shadows.
1. A round stone fountain seen from above at an angle, clear blue water, ringed by a low bed of pink and white flowers.
2. A flat wooden footbridge seen from above, running left to right, planks across, posts and a rail along the top and bottom edges, stone footings at both ends.
3. A wooden waterwheel seen almost edge-on (a tall narrow wheel fixed to the side of a mill), eight animation frames in one row, identical size and position, only the paddles moving.
4. Old worn stone steps leading down into the ground, half overgrown.
5. A tall grey rock split near the top into two prongs.
6. A small low grey standing stone with a faint carved symbol.
7. The broken end of an old cobbled road: a few cracked, mossy cobblestones trailing into nothing.
8. A beehive on a wooden stand, and a hawk perch.
```
