# S12: competitive academy recruitment

Owner authorisation: 2026-12-25 (steps 0-5). Follows S10 (Assessment) and S11 (letters). Where this or the owner's S12 decisions differ from older text
(`DIRECTION_PLAN.md` §6 "hidden talent" and "family standing"), these win.

**Scope:** opening-test lives. Ordinary lives keep the entrance exam exactly as before and draw no new randomness.

## What the player sees
- **Apply to an academy** (Start menu in Millbrook, and the academy menus): free, from age ten, no teacher, no Assessment needed. It says how that academy takes people, when it decides, and how many places it has.
  - *Open* academies: apply, then sit their trial (a short free task, at home, by sealed letter).
  - *Portfolio*: send what you have done. No trial.
  - *Invitation*: cannot be applied to until they write. What draws them is told: an outstanding published Assessment, or a specialist who saw something exceptional and said so.
- **The answer** comes at that academy's intake day, once a year: a letter of place, or a refusal that says whether the standard was not met or the places were filled.
- Letters stand eight seasons, at most three held. A full hand means an academy's answer waits: the player is told, and may turn a letter down to free room.
- Nothing about hidden talent, scores or confidence is ever shown. Academies can be wrong.

## Scoring (the same function for the hero and every named applicant)
Total 0-100 = Σ selection weight × component. A component with no evidence has its weight spread over the others, proportionally. Growth is never missing: it is 50.

| Component | Built from | Missing when |
|---|---|---|
| Current ability | per discipline: attributes 25, practical proficiency 25, mastered techniques 20, varied experience 15, demonstrated performance 10, accomplishments 5 (absent parts redistributed), then weighted by the academy's discipline weights; a discipline never shown scores 0 | never |
| Estimated growth | per discipline `50 + confidence × (observed − 50)`; observed = learning rate 60, transfer 25, appraisal 15; weighted by discipline weights | never |
| Assessment or trial | the best of the trial for this application and the published Assessment letters in the academy's disciplines | neither exists |
| Curriculum compatibility | how much of the applicant's demonstrated strength falls in what the academy teaches (square root of relative weight, so a side subject still counts); schooling is never counted against them | nothing demonstrated |
| Relevant background | the guardian's trade, time spent with someone who does the work, lessons and preparation; only for the academy's disciplines | never (0 is real) |
| Reputation | the applicant's own standing and recognised deeds | never |

Wealth, household class, ancestry and a predecessor's reputation are never read. Talent is never read; it has only shaped how fast practice grew.

- **Confidence** = min(1, independent observations / 6). An observation is a distinct person seeing a distinct discipline in a distinct season, or a published Assessment. Repeating an activity in one season adds nothing. A specialist's appraisal adds 0.25 within their own discipline.
- **Learning rate** = practice gained per session shared, against what the same sessions give an ordinary learner, with a fixed per-observer error so one look can mislead.
- **Reference:** children are measured against what a child of the same age can have done, so a ten-year-old is not compared with a fifteen-year-old.

## Academies
Selection order: ability / growth / trial / curriculum / background / reputation. Discipline order: research / magic / alchemy / martial / smithing / bond / faith / exploration.

| Academy | Route | Threshold | Selection | Disciplines |
|---|---|---|---|---|
| Royal Arcanum | open | 65 | 25/25/20/15/10/5 | 20/50/10/10/0/0/5/5 |
| Skald Dojo | open | 48 | 35/20/10/25/2/8 | 5/0/0/65/0/0/15/15 |
| Starlight Conservatory | open | 50 | 15/35/10/30/5/5 | 10/5/5/0/0/60/0/20 |
| Anvil College | open | 48 | 35/20/10/20/10/5 | 10/0/10/5/70/0/0/5 |
| Tidewright College | open | 50 | 25/25/20/20/5/5 | 20/5/60/0/5/0/0/10 |
| Ossuary Athenaeum | portfolio | 63 | 15/35/10/30/5/5 | 25/40/10/0/0/0/20/5 |
| Concordium Arcanum | invitation | 82 | 20/35/25/15/0/5 | 35/45/10/0/0/0/0/10 |
| Grand Forge Collegium | invitation | 80 | 30/30/15/15/5/5 | 15/10/15/0/60/0/0/0 |

Starting values; recalibrated from simulation, with changes listed in the report. Capacities and intake days are set from balance data and recorded in the same place.

## Intake
- One intake a year per academy. Decided once, stored, never re-rolled.
- Places: 70% standard, 20% specialist (primary proficiency ≥ 75 and within 8 of threshold), 10% discretionary (growth ≥ 70, confidence ≥ 0.6, within 10). At least one discretionary place whenever there are three or more. Unfilled reserved places go back to qualified standard applicants.
- The rest of the field is generated from the world's seed: comparable profiles scored the same way, not persistent people. Named children of the hero's cohort are scored individually and each replaces one generated applicant.
- A named applicant holds at most one enrolled place. A place offered and still open is reserved: the next intake has one fewer. Declining or lapsing frees it for the next intake.
- Ties: score, then growth, then a seeded order fixed per intake.
- A place taken up ends every open application. An invitation stands through a refusal for the rest of its two years, and does not run out while its holder is enrolled elsewhere.
- "Places filled" is said only when they were; otherwise the refusal says the standard was not met.
- Where there is no trial, a published letter counts only when it helps.

## Saves
New private state `s.sys.institutions.recruiting` (applications, evidence, intakes), added when first needed; letters may gain optional fields. No existing field changes meaning, so the save version stays 13. S11 letters, qualifications and enrolments stand as they are.

## Acceptance
1. A ten-year-old with no money and no teacher can apply to at least the open academies from a visible control, and qualify by what they do.
2. Skipping the Assessment closes no open or portfolio route.
3. Reload at any step gives the same answers; no seat is given twice; never more than three new letters held.
4. Household class and wealth do not change a score when the demonstrated record is the same.
5. A talented child may be overlooked and an ordinary one overrated, from the evidence.
6. Older saves load and keep their letters and places. Ordinary seeded lives are unchanged.
7. Balance: admission rates by academy, route, background and plan from at least 200 matched seeds, with anything dominant or closed investigated.

## Not included
Named classmates do not physically leave Millbrook when they win a place. No new curriculum, art, combat or succession work. Ordinary lives do not use the intake.
