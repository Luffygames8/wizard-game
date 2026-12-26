# S14.1 report: adult life verification and independent paths (D46)

## What changed
- **Re-audit of S14.** Confirmed and fixed, each with a test: a predecessor's titles, permissions and regard reaching a successor; classmates lost when an early leaver studied elsewhere; a later degree lowering an earlier honour; dropout penalties on somebody who later graduated; aftermath losses able to kill; a payment scene playable without the money.
- **Independent paths.** Thirteen adult scenes for people without this degree: work that finds them for what they can do, being recalled by a college they left, successors inheriting circumstances and no credit, and the never-schooled meeting neighbours and pupils. All require the opening-test flag.
- **Why non-graduates got no specialist work (the S14 finding).** Nothing offered it to them: every offering scene was addressed to alumni. Independent scenes now offer the same four contracts, and the contracts still ask for real ability (research rank 2-3, a learned craft or a strong attribute).

## Verification
- `scripts/adult-lives.ts` is now labelled a controlled content-availability test. `scripts/career-sim.ts` lives careers through actions and choices only.
- Ordinary lives (no `?opening=1`): 30 wizard runs and 6 each of alchemist, blacksmith and beast tamer are identical to the accepted `bf3f87a`.
- Final numbers are in `docs/S15_REPORT.md` (one set of long careers serves both phases).

## Results against the criteria
| # | Verdict |
|---|---|
| 1 re-audit | Met. |
| 2 realistic simulation | Met, with limits below. Main rows 200 seeds (surface), matched Duskhallow rows 100, variants 60. |
| 3 distinct experiences | Met for content. Successor lives were tested, not simulated over long careers. |
| 4 specialist work for non-graduates | Met for scholars (never-schooled scholars in Duskhallow were offered it in 100% and completed it in 100% of lives). Not shown for smiths or tamers, who were offered none: the contracts are scholarly and priestly work. |
| 5 no degree ceiling | Met for discipline rank and for tamers and scholars. Smiths: see S15 report. |
| 6 ordinary lives, v13 | Met. |

## Audits
Two independent Opus audits. The second found that wider mentoring rules had leaked into ordinary lives; corrected and confirmed by the comparison above.

## Not verified
No physical phone. No hand playthrough of a whole adult life.
