# Phase two report: coming of age to the academy (D41)

Source: design handoff on issue #2. Branch `claude/spatial-prototype`; nothing merged, nothing released.

## Delivered
| Step | What the player gets | Spec |
|---|---|---|
| S7 | Childhood ends visibly at sixteen, with no calling forced | `S7_SPEC.md` |
| S8 | Moments for ages 10 to 15 that recall earlier choices | `S8_SPEC.md` |
| S9 | Problems a practised interest can solve | `S9_SPEC.md` |
| S10 | The World Awakening Assessment | `S10_SPEC.md` |
| Fees | No tuition, exam fee or upper age limit at any academy (D9) | this report |
| v13 | Academy divisions and qualifications, with a downgrade script | `scripts/downgrade-v13.ts` |
| S11 | Offers of a place, and journeys to an academy and home | `S11_SPEC.md` |

## Independent reviews
- **ChatGPT (issue #2):** found the walking view could not accept an offer (also found by the browser check), offers lasting nine seasons, no moments for a child who never met the teacher, and the balance script's faults. All fixed. Its point that a child with no offer cannot sit an entrance exam is left as a decision for you (below).

## Independent audits
- **Fees and v13:** two blockers (uncapped XP from revisiting a course; one trial still charged) and two major findings (leave-and-rejoin loop; proof from lectures). Fixed.
- **Browser check of the journey:** found that the walking view had no way to accept an offer or take up a calling at all. Fixed.
- **Recruitment and those fixes:** no blocker. Major: a second offer could overwrite the way home; leave could cause unfair strikes; a child cannot sit an exam although a scene said so; one new test could not fail. All fixed (the scene and spec were corrected rather than widening what a child can do).
- The second round of fixes has not had its own audit.

## Tests replaced (behaviour removed by design)
- Academy: fee and first tuition -> admission with an empty purse; scholarships and older-student surcharge -> recommendation eases the exam once, older students keep the study bonus; unpaid tuition leads to expulsion -> seasons of study cost nothing.
- Save: tests that asserted version 12 now assert 13; the v12 round-trip compares after taking the v13 additions back out.

## Balance findings
- The simulator's wizard appeared to fall from 42% to 0% wins when fees went. Cause: the bot sat an unfinishable capstone up to a thousand times. With the bot corrected: 17% over 12 runs. Twelve runs cannot separate this from 42%, so balance after free academies is **not established**.

- **Offers were unreachable as first built.** With bars of 25/8/1% and the cohort mean at 16 + 6 a year, ordinary first-year play (best: top 37%) earned nothing. Now 30/15/2% and 12 + 4 a year, to 24 at most.
- (Script retired in S12; `scripts/balance-recruitment.ts` replaces it.) `balance-assessment.ts`: the same child lives the years through the week plan and sits at the examiners' 1st, 3rd and 5th visits (ages about 11, 13, 15). The first version of these figures was predicted eligibility: the script did not wait for publication or letters. It was corrected on 2026-12-25 (S12 step 0) and now counts each stage separately. In all rows the five counts were equal: lives eligible = sent a new letter = holding a letter = able to accept one = enrolled on accepting (on a copy of the life), out of 8:

| Plan | 11 | 13 | 15 |
|---|---|---|---|
| Lessons only, common paper | 0 | 0 | 0 |
| Lessons, shows magic unpractised | 0 | 0 | 0 |
| Lessons + lamp observance (no academy teaches it) | 0 | 1 | 8 |
| Lessons + ironwork | 0 | 8 | 8 |
| Lessons + herbs | 0 | 8 | 8 |

- For your judgement: practising a trade makes an offer near certain by 13, and lessons alone never earn one. Eight lives per row, one steady approach; no child who skips lessons was measured.
- An earlier version of this script neither practised the trades nor retook the paper; its figures are withdrawn.

## Provisional decisions for review
1. Offer bars: tier 2 top 30% and letter E; tier 3 top 15% and D; tier 5 top 2% and B; at most three; an offer stands two years.
2. Assessment: talent is not scored; results are a place and letters; retake after two years.
3. An opening child without an offer cannot sit an entrance exam before sixteen.
4. Lectures and revisited courses teach but prove nothing; first passes still do.
5. Leaving an academy costs the same wait as a refused exam; passed courses are remembered.
6. Academy cities have no walking map; study is through the menus.

## Owner questions
- Does "no tuition of any kind" cover the player-owned academy, which still earns tuition?
- Should ordinary (non-opening) lives be able to sit the Assessment?
- Should talent count in the Assessment?
- A successor still inherits graduation flags, which sits awkwardly with D21. Not changed here.

## Limitations
- Chromium emulation only; no physical phone. A playthrough of childhood to academy is due.
- `s11-verify` plays an offer, a lecture, leave and both journeys from a prepared save. No browser script plays the Assessment itself.
- No academy-specific childhood scenes and no classmates visiting. The academy's menu view lists many adult actions as blocked, which is noisy for a child.
- A grown opening character in Millbrook has no action list in the walking view; only offers, the journey back and taking up a calling were added to the Start menu. Other ordinary adult actions are reached only through places in the world.

## Verification
- Full suite on `a30c3d0`: typecheck, 1442 unit tests, build, skills and asset checks, terrain hashes identical, smoke 221/221, touch 78/78, opening 46, morning 79, s1 61, s2 57, s3 27, s5 11, s6 21, s11 11, transfer 15, storage 103. `orchard` and `s4` failed there because the scripts did not dismiss age-10 moments; with the scripts fixed (`772b852`) they passed 135 and 17.
- On the final code (`52e388b`): typecheck, 1443 unit tests, build, `s5` 11, `s11` 11, `morning` 79. The other browser suites were not repeated after the last two small rule changes.
- Simulator, 12 wizard runs before the last two rule changes: 16.7% wins, no crashes.
