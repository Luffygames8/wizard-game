# S2 "People of Millbrook": report

Opening-test lives only. Criteria: `docs/S2_SPEC.md`. Branch `claude/spatial-prototype`, save version 12.

## Built
- **Guardian:** the earlier conversations, plus two ways to help at home (the household's work, by means; its livelihood, by the guardian's trade), honest home news by household, and telling them about your days.
- **Teacher:** ordinary talk beside every teacher scene that can repeat: progress by the lessons they taught, a question of your own answered another day, interests you tell them, the orchard work they were told.
- **Odo, Hollis, Wren, Bramble:** their old question (same answer), a second thing to ask, one shared decision each, recalled on a later day.
- **Routine ceiling 60** (one function, `routineGain`), applied to the resulting value. **One village schooling** for opening children.
- Shared changes: an event may declare 7 choices (was 6; needed by the orchard report, checked by real-touch scroll); an action description may depend on the run.

## S1 balance reconciliation (the reported 2,948 XP)
| Part | XP |
|---|---|
| 24 seasons x 117 routine session XP (includes seasons at age 16) | 2,808 |
| **Sworn Bond** feat, once: `notable` achievement 100 XP x discovery weight 1.4 | 140 |
| Total | 2,948 |

The feat fires when any relationship passes 80. In S1 routine time could take a classmate to 100, so it was a real progression source reached by routine play, not an accounting error. There is no starting XP
and no event XP in those runs. 2,714 was the child whose activities stop at 16 (22 x 117 + 140); 1,140 the weekly-lesson child. With the ceiling the same runs give exactly 2,808 / 2,574 / 1,140 and the feat is not reached.
**Practice tally** reaches about 276 over 24 seasons; nothing reads it beyond the talent reveal, mentor subject and profession hint. Redesign is deferred to S3 as instructed.
`scripts/balance-s1.ts -- 8 24` (executed): one season 117 XP, practice credit 10, one attribute, no gold, identical for all four households.

## Age 16 and childhood lessons (investigated, not changed)
- A life stays in childhood until a profession is chosen (`inChildhood = !hero.class`). `child_lessons` has no maximum age and the schoolroom rule (`openingLessonBlock`) checks place and hour, not age.
- So an opening hero of 16 or more who has not chosen can still take the lesson, and it pays through the childhood ledger (3 XP, three a week; practice; one attribute a season up to the childhood cap). This predates S1.
- Meanwhile the household stops paying living costs at 16, and classmate activities and every S2 scene stop at 16. `come_of_age` is offered from 16 and is never forced (binding: a calling is optional).
- **Smallest safe correction (for the owner to decide):** make `openingLessonBlock` answer "The free lesson is for children" from age 16. One line, no save change, no forced choice. It should wait until
  there is something a 16-year-old without a profession can do instead, which is adulthood design.

## Audit
Independent Opus audit (read-only). The named `code-auditor` agent type was not registered in this session, so a general agent on Opus was told to follow `.claude/agents/code-auditor.md`. Verdict: ship; no blocker or major.
Two minor findings, both fixed: the teacher's ordinary talk was missing while class leave was waiting; a documentation edit had overwritten an older "next action" line.

## Limits
Simulated devices only. Children are drawn with adult sprites. The adults are met at their routine places and hours; Wren is away after 17:00. Whether the writing and pacing feel right needs a player.
