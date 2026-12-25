# First season (S2-S6): integrated audit and balance

Opening-test lives (`?opening=1`) only. Save version 12. Balance figures come from `scripts/balance-season.ts`: real week plan, conversations and scenes, 12 seeds by four households for one season,
2 by four for seven years. Positions are set directly instead of walked. Figures are engine runs, not play sessions.

## Balance, one season (90 days)
| Routine | XP | Attribute points | Gold | Highest practice tally | Highest bond | Small moments | Betrayals |
|---|---|---|---|---|---|---|---|
| Lessons only | 117 | 1 | 0 | 17.5 | 43 | 7.5 | 0 |
| Lessons + one interest | 117 | 1 | 0 | 14 | 60 | 7.5 | 0 |
| Lessons + rotating interests | 117 | 1 | 0 | 9.5 | 54 | 7.5 | 0 |
| Interest only (no lesson at all) | 117 | 0 | 0 | 17.5 | 43 | 7.1 | 0 |

- Households are identical. The limits hold whatever the mix, and nothing earns gold. No soft locks.
- The Assessment notice arrives on day 60 in every run: the script checks the recorded day of each seed, household, routine and span, and lists any exception (there were none).
- A planned week is interrupted often in the first season (about half of them): moments, first recognitions, the notice. Later seasons interrupt far less.

## Balance, childhood to sixteen
About 2,675 XP (level 7), up to 3 attribute points, practice tallies up to about 400. No betrayal before sixteen (checked by `season.test.ts`, 25 seeds; the table's figures cover the whole seven years); ordinary grown-up betrayal can occur afterwards, as it always has.

## Independent audit (Opus, read-only, the season as a whole)
No blocker, no soft lock or save problem; all 44 older saves lived on to sixteen. Ordinary lives came out identical to the S1 baseline.
- **Major, fixed:** the game's existing betrayal and rivalry rolls fired on the bonds the season builds (38 of 40 childhoods had a betrayal, guardians and teachers included). A dependent opening child is now exempt. Ordinary lives keep the old behaviour.
- Fixed: a bond at the ceiling drifted down despite daily time together; a successor could see the predecessor's interests; the week plan appeared in ordinary lives' menu data; repeated or season-bound wording; a guardian answered the notice twice.

## Left as it is (for the owner)
- **Ordinary children** can still be betrayed by a parent or friend. That behaviour predates the season.
- **The thirteen moments run out** in the second or third season; after that, six years of childhood are routine only.
- **At sixteen** the week plan and the afternoons simply stop. Nothing yet marks coming of age.
- **Townspeople change jobs** in some lives (pre-existing): a teacher can be logged as becoming a smith while still teaching.
- **The witness classmate** repeats the same line about the awakening for years (from P2A-1).
- **"Nobody is made to sit it"** is the notice's wording; D38 says only that the Assessment is free. Confirm before designing it.
- A named adult can stand on the hero's tile after waiting (pre-existing).

## Final verification
On `49a0723`: typecheck, 1408 unit tests, build, skills and asset checks, terrain hashes identical, smoke 221/221, touch 78/78, opening 46, morning 79, S1 61, S2 57, S3 27, S4 17, S5 11, S6 21,
transfer 15, storage 103. The orchard check failed once there because a small moment arrived during an overnight wait that the script did not expect; the script now answers it, and passed four times (135/135).
No game code changed for that. All browser checks are Chromium with emulated touch; no physical device.

## Recommended next scope
1. A phone playthrough of the season: it is now a major integrated milestone.
2. Coming of age at sixteen: what ends, what carries over, and a scene that says so.
3. Design (not build) of the World Awakening Assessment itself.
4. More moments for seasons two onward, or a way for earlier ones to have sequels.
