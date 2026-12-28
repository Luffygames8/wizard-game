# World thread handoff (claude/world-development)

## Done
- Millbrook rebuilt to 32x48 toward the reference art; door, spawn and person ids unchanged; old saves load outside walls.
- Outings: deliveries, herb basket, lost kid, millers' stones, sightings (`docs/WORLD_ACTIVITIES_SPEC.md`).
- One story and keepsake for each of the four named adults; grown-up lines after helping them.
- First-evening talk for the guardian and classmates; stale childhood questions give way at sixteen.
- People views carry `young` for the artwork (`shared:` commit for `awakening/ceremony.ts`).

- Sixteen and older: later chapters for the four stories, six rotating errands, one calling find per life.

## Checks
Sixteen-and-older slice: typecheck, 1,776 tests, build, smoke, and a phone-size browser walk of one errand and the wizard find (simulated, not a phone). Chapters and other callings are covered by unit tests only.

Earlier slices:
Typecheck, 1,750 unit tests, build. In a simulated phone browser on the story build: spatial-smoke 220/220 and first-evening talk 6 of 6 people.
On the build just before the stories: s3 27, s4 17, s5 11, s6 21, s18 47, all passing. Earlier on the new map: orchard, morning, s1, s2, touch 78/78.

## Not verified
No physical phone. The four stories were walked by unit tests, not in a browser. Whether it is enjoyable has not been judged by a person.

## Requests to other lanes
- UI: show the "has nothing new to say" reply from `spatial_talk` (`src/ui/game/Play.tsx` only logs it).
- UI: keepsakes are ordinary armour items (`src/data/outings/keepsakes.content.ts`); confirm children can see and wear them sensibly.

## Next
Orchard lesson not clearing "go to a morning lesson" (QA_ACTIVE_VS_PASSIVE finding 9); more variation in repeat jobs.
