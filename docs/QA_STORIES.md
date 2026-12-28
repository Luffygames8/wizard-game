# QA: the four townspeople's stories, played by hand (2026-12-28)

Emulated iPhone 13 (390x664) in Chromium, not a phone; D-pad and A only, the game state read only to steer. Built from
`claude/world-development` `250ee8a` with `claude/systems-ui-development` `48d43bd`, the two that were then integrated.

**All four can be completed, and all four were offered on the first morning** after one round of jobs (Odo's parcel, Wren's sage,
Bramble's kid): an extra row on the person's panel. Each was then listed under Opportunities with where to go. The dawn and night steps
worked when waited for on the bench.

## Snags found on that first play (all four fixed; see the recheck below)
1. Orchard wall and heron reeds: the first visit at the right hour gave the unrelated sighting, so the story needed a second look.
2. A child could not equip any keepsake ("Children cannot do that yet"), so the reward did nothing until 16.
3. Story entries under Opportunities showed the same line twice.
4. "After dark" meant 20:00 while the bench offers 18:00; at 18:00 the willow showed only its plain sign.

## Finding them without prior knowledge
Nothing announces that a story exists: a player has to talk to the person again after helping them. The Reeve's needs two jobs done and
does not say so. Judged likely to be found by someone doing the jobs, not by someone who only walks and looks.

## Recheck on the integrated build (`claude/spatial-prototype` `3db0fae`)
`node scripts/stories-verify.mjs` plays a new life through all four by touch: every step passes. Willow and orchard wall open from the
bench's evening, the orchard wall gives the story on the first visit, all four are listed as finished, and a child can equip a keepsake.
It runs with the other browser checks in `scripts/verify.mjs`.
