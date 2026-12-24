# S1 "After school" (opening-test lives only)

First step of the first season in Millbrook (D38). Roadmap: S1 After School, S2 People of Millbrook, S3 Your Interests, S4 Plan a Week, S5 Small Events, S6 News of
the Assessment. Only S1 is authorised. The future examination is the **World Awakening Assessment**: eligibility follows the awakening cohort, not current age; the
ceremony and the assessment are separate events; worldwide numerical ranking, independent F-S skill thresholds, free participation and reassessment every two years
are design requirements for later. None of it is implemented.

## What the player gets
From 14:00 to 19:00 the **curious** and the **cheery** classmate (the existing voices, so the same two people every time in a given life) are outdoors: one by the mill
pond, one on the green. Each offers two activities.

| Who | Activity | Shape | What they remember |
|---|---|---|---|
| Curious | The mill wheel | A guess, then a second look: keep it, change it, or admit you cannot tell | Your conclusion |
| Curious | The marked stone | An errand: agree, walk to a low stone south-west of town, look, come back and tell | What you chose to tell |
| Cheery | A game on the green | Choose a part, then a choice in the middle of the game | The part you played |
| Cheery | A tall tale | Choose who it is about and how it ends | The tale, both choices |

On a later day the classmate brings up what you did, once. "Not today" and "I have to go" cost nothing and nothing is nagged.

## Accounting (opening-test lives in childhood; ordinary lives are unchanged)
- **Sessions:** a completed lesson or classmate activity. One lesson a day (existing) and each activity once a day.
- **Week:** seven days counted from the first day of the season (days 1-7, 8-14, ...). The 90-day season has twelve full weeks and a six-day thirteenth week, which is a
  full accounting week. Weeks and seasons reset when the next session is counted.
- **Character XP:** 3 a session, three counted sessions a week, at most 120 a season (13 x 9 = 117 is the most that can be reached). No other award path for a session.
- **Discipline practice:** base credit x weekly factor (100%, 75%, 50%, 25%, then nothing for the same discipline), then clipped to 10 a discipline and 16 in all, then
  multiplied once by talent and once by mentorship. It feeds the existing `practice` tally (talent reveal, mentor subject, profession hint); it is not a level.
- **Lesson base credit:** 0.35 / 0.4 / 0.45 by schooling quality (was 0.75 / 1 / 1.25), so that four lessons a week reach the cap of 10 near week 9 to 11, not week 4.
  Lessons are the only training in S1: classmate activities pay XP and relationship but no discipline practice (specialised training is S3).
- **Schooling:** an opening child keeps the schooling of their first lesson.
- **Attributes:** at most one direct increase a season, and still at most 3 each in childhood. Lessons give intellect at the (5 - quality) x 8th lesson of a season.
- **Relationship:** +5 the first time an activity is ever done with someone, then +1 at most once a week per activity; routine gain at most +25 a person a season.
  Authored one-time scenes (awakening, teacher, orchard) are outside this limit and unchanged.
- **Money:** none in S1. The 8 gold errand limit is recorded for the milestone that adds errands.
- **Time:** an activity takes two hours (the stone: one hour, spent when you report).
- A limit stops the reward only: the activity, its text, its memory and every other interaction stay available.

## Saves
Version 12. New optional state only: `s.sys.childhood.ledger`, and `after:*` flags. Saves made before S1 keep every value they had (including XP and practice from
earlier lessons) and start an empty ledger at their next session.

## Done means
1. In the afternoon both classmates can be talked to; each offers both activities; the two activities of one person differ in what you do.
2. Choosing differently gives different replies, and the classmate later refers to what you actually chose.
3. Declining or leaving changes nothing: no reward, no time, no lost offer.
4. Repeating a day's activity is not offered; repeating across a week pays no more than the limits above, checked through the real actions.
5. A lesson pays 3 XP or 0, never twice.
6. Reload at any point of an activity continues it; a choice cannot be made twice.
7. No one stands on two places or on another person; the existing people, orchard history, leave, knowledge and relationships are untouched.
8. A classmate never states anything about the awakening they did not witness or hear.
9. Activities end with childhood (age 16 or a profession); ordinary lives draw the same random numbers and see nothing new.
10. Pre-S1 saves load, keep their values and can do the activities.
