# S15.1 report: professional balance and economic accessibility (D47)

Spec: `docs/S15_1_SPEC.md`. All game changes apply to opening-test lives only; save version stays 13 (additive private state).

## A correction to the S15 figures
S15 reported graduate smiths at standing 3.79. That was each life's best standing in **any** craft. Measured in smithing, the figure at `30dd890` was **1.20**, with 0 of 84 reaching standing 4. The simulator now reports each profession's own standing, rank, work and money, with unrelated money apart.

## What was wrong
A young smith owed about 7 gold a season, the order book paid less for each season in a row, forging common pieces to sell lost money, and three unpaid seasons stripped the forge (250 to rebuild). After that there was no other way to work. A second problem appeared once that was fixed: every starter commission left the same mark and no fine pattern was reachable without money or luck, so everyone stopped at rank 2.

## Changes
- A hired bench in towns with a public forge (forge level 1, 85% order pay, no Unique work, no upkeep).
- A shift at a workshop once a season: a wage, a little practice, the bench free. It builds no name. At rank 2, every fourth shift teaches a fine pattern.
- Two common commissions come with the client's own material; giving up returns it or leaves its price owed (held back from later fees). The old once-a-life advance is still honoured for jobs already taken.
- Commission pay is built from material, labour by difficulty, the client's means and standing, agreed when the work is taken.
- A blade and a coat are recorded as different work.
- Standing thresholds unchanged: the top standing is reached by 0–2% in the corrected data.

## Smithing, before and after
Matched seeds, competent strategy, lived from 16. Standing is smithing standing (0–4).

| row | standing before → after | reach 3 before → after | lost the forge before → after |
|---|---|---|---|
| graduate (200 after, 100 before) | 1.20 → 1.97 | 6% → 6% | 19% → 0% |
| never schooled, Duskhallow | 0.00 → 2.17 | 0% → 20% | 100% → 0% |
| never schooled, surface town | 1.05 → 2.25 | 0% → 28% | 80% → 1% |

Against the graduate with the same seed, an independent finishes higher in 28% of lives (34% in the surface town), level in 62% (60%). 20% (28%) finish above the median graduate's standing, and 10% (20%) above the median graduate's smithing rank.

**For the owner:** on these figures independents now average slightly *above* graduates in smithing standing. Graduates start four years later and keep more gold (median 345 against 268). The academy gives a smith no lifetime standing advantage in this simulation. I did not lower either group to change that.

## What causes what (surface town, 100 seeds each; ablations are controlled, not player-achievable)
| condition | standing | reach 3 | rank | reading |
|---|---|---|---|---|
| baseline | 2.25 | 28% | 2.37 | |
| 250 gold more at the start | 2.35 | 36% | 2.15 | capital: small |
| no forge upkeep | 2.23 | 26% | 2.39 | upkeep: none now that there is another way to work |
| iron never runs out | 2.45 | 46% | 2.85 | materials: the largest remaining limit |
| born destitute / no meta unlocks | 2.26 / 2.27 | 29% | 2.36 | background: none measured |
| optimized strategy | 2.28 | 30% | 2.36 | little above competent |
| novice (ignores commissions) | 0.54 | 0% | 2.10 | still loses the forge (77%) and is often broke |

The novice row matters: the bench and shift are there for a player who looks for them, and this simulated novice does not.

## Other professions
| row | standing | reach 3 | rank | trade net, median |
|---|---|---|---|---|
| tamer, graduate / never | 1.68 / 1.66 | 3% / 0% | 4.92 / 4.98 | 1591 / 2195 |
| scholar, graduate / never | 1.03 / 2.82 | 0% / 79% | 2.18 / 3.88 | 2817 / 2482 |

The scholar gap was not introduced here. The graduate rows finish with guild rank 4.5 against 1.0 and fulfil 89 contracts against 67. A controlled run with no guild and no contracts (40 seeds) closes it: graduate 1.62 against never-schooled 1.65, rank 2.54 against 2.55. So the gap is how the simulated graduate spends seasons, not something the academy takes away. Whether real players who join a guild feel the same crowding is not tested.

## Limits
- Simulated players, not real ones. No physical device was used.
- These rows were run before S16. S16 raised graduate standing and changed the comparison with independents; `docs/S16_REPORT.md` has the final-code figures, and on them the standing half of acceptance criterion 5 is not met.
- An S15 save that already holds the old single commission mark can earn the new blade and coat marks as well, so it may run slightly ahead of a new life. Accepted: nothing is lost.
- The S15 test "advances materials once in a life" was replaced by tests for client stock, debt and the old advance.

## Verification of the final code (`dfe158d`; covers S15.1 and S16)
- Typecheck clean; 1,593 tests; production build; skills, asset and terrain-hash checks.
- Browser checks, all passing: `s16` 17, `s15` 21, `s14` 15, `s13` 21, `s12` 17, `s11` 11, morning 79, `s1`-`s6` 61/57/27/17/11/21, orchard 135, opening 46, transfer 15, storage 103, spatial smoke 221/221, touch 78/78, four-year academy career 11.
- A container restart interrupted the suite; the checks from `s1` on were run again from a clean start, on the same code.
- Chromium emulation only. No physical phone and no hand playthrough.
