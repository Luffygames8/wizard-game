# S18 proposal: what to build next (read-only; NOT authorised for implementation)

Sizes are rough, judged from how much of each already exists. No calendar estimate is given.

## Where things stand
- The deep systems added since the opening (academy, professions, standing, patrons, talent) apply only to opening-test lives, reached through `?opening=1`. A normal New Life gets none of them.
- One academy is playable in depth; the others keep their older behaviour.
- Professional work with clients exists for smiths, tamers and researchers. Alchemy, martial, magic, exploration and faith have progression but no client work.
- Combat is a text resolver with tactical pre-choices (`core/combat.ts`, `systems/combat`): no turns the player commands.
- Schools of magic have content; martial techniques and spells have no shared catalogue with variants.

## The candidates
| priority | exists today | depends on | effort | value to the player | main risk |
|---|---|---|---|---|---|
| Normal New Life | the whole opening path, behind a flag | a decision on old lives, onboarding, a balance pass | medium | very high: everything built since the opening reaches ordinary play | two rule sets must be reconciled; save and balance surprises |
| Professional gameplay, more disciplines | the client, standing and rival framework | content, plus one work loop per craft | medium per two crafts | high for those characters | breadth before depth; each loop needs its own balance work |
| Command-based combat | resolver, enemies, options, dungeons | a turn model, UI, encounter balance | large | high, and visibly new | largest technical and design risk; touches saves, dungeons, arena, balance |
| Ability catalogue | schools, styles, combat options, the S17 variant seam | the combat design, or it is built twice | medium to large | moderate alone, high with combat | designing abilities before knowing how they are used |
| More academy life | one complete academy, the campus framework | content | medium per academy | moderate: most lives attend at most one | much content for a narrow slice of play |
| Exploration and dungeons | dungeons system, spatial prototype (one settlement) | maps, art authorisation for scale, better combat to shine | large | high long term | blocked on art and map scope |

## Recommendation
1. **S18: make the opening the normal New Life.** It is the cheapest way to put the most finished work in front of a player, it removes the growing split between two rule sets, and every later priority would otherwise have to choose which of them to build on. It includes: migration policy for existing lives (they keep their rules), childhood pacing and skip options, a first-session review on a phone (this is the kind of milestone that warrants one), and a balance pass across backgrounds.
2. **Then design command combat and the ability catalogue together** (design documents first), and build combat before the catalogue's full content.
3. **Then widen professions**, starting with alchemy (closest to the existing loops).

## Decisions for the owner
- Is the opening ready to be the default, or does something in it need work first?
- Should existing lives ever be offered the new rules? (Recommended: no.)
- Is command combat the next large investment, ahead of exploration?
