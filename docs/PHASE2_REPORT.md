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

## Independent audits
- **Fees and v13:** two blockers (uncapped XP from revisiting a course; one trial still charged) and two major findings (leave-and-rejoin loop; proof from lectures). Fixed.
- **Recruitment and those fixes:** no blocker. Major: a second offer could overwrite the way home; leave could cause unfair strikes; a child cannot sit an exam although a scene said so; one new test could not fail. All fixed (the scene and spec were corrected rather than widening what a child can do).
- The second round of fixes has not had its own audit.

## Tests replaced (behaviour removed by design)
- Academy: fee and first tuition -> admission with an empty purse; scholarships and older-student surcharge -> recommendation eases the exam once, older students keep the study bonus; unpaid tuition leads to expulsion -> seasons of study cost nothing.
- Save: tests that asserted version 12 now assert 13; the v12 round-trip compares after taking the v13 additions back out.

## Balance findings
- The simulator's wizard appeared to fall from 42% to 0% wins when fees went. Cause: the bot sat an unfinishable capstone up to a thousand times. With the bot corrected: 17% over 12 runs. Twelve runs cannot separate this from 42%, so balance after free academies is **not established**.

## Provisional decisions for review
1. Offer bars: tier 2 top 25% and letter E; tier 3 top 8% and D; tier 5 top 1% and B; at most three; an offer stands two years.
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
- No academy-specific childhood scenes, no classmates visiting, and no browser script yet plays the Assessment, an offer or the journeys.

## Verification
(filled in from the final run)
