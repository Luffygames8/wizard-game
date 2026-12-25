# S2 "People of Millbrook" (opening-test lives only)

Second step of the first season (D38). **Owner:** S1 accepted at `7409a39`; S2 authorised (D39). S3-S6, paid errands, specialised training, random childhood events, weekly
scheduling, the assessment, academy admissions, combat, new artwork, Millbrook reconstruction, succession and v13 are not. Save version stays 12. Written before the code.

## Decisions built into S2
- **Routine relationship ceiling 60.** A routine activity may raise a relationship to 60 and never past it. It is applied to the resulting value, so it does not matter how the
  value was reached. It never lowers anything, does not touch losses, authored one-time rewards, or non-routine events, and stops only the number: the activity, its text, its
  memory and later offers stay. The +25 routine gain per person per season stays. Relationships above 60 are left to authored or contextual experiences (later; no new system now).
- **One village schooling.** Every opening child in the Millbrook schoolroom gets the village-school lesson (research, quality 2, base credit 0.4), whatever the household.
  Talent still multiplies individually. Earlier education records and practice in older saves are kept; a child who was recorded as tutored, temple or home taught gains one new
  village-school record at their next lesson. Ordinary lives are unchanged.

## What the player gets (opening-test child, under 16, after the awakening)
| Who | Ordinary talk | One thing to remember |
|---|---|---|
| Guardian | How things are at home (by household means); telling them about your days | Two ways to help, each once a day: the household's work, and learning its livelihood |
| Teacher | How you are getting on; asking a question of your own; saying what has caught your interest | Your question (answered another day), your interests, the orchard work they were told |
| Odo, miller | Business; the mill and its history | Checking a sack that weighs short |
| Reeve Hollis | What the town needs; what a reeve does | A disagreement over the mill race |
| Wren, herbalist | The garden; what the cuttings are for | Telling two leaves apart |
| Bramble, tamer | The creature; how he learned patience | Waiting for her to decide about you |

Help at home and the four adults' interactions use the S1 ledger: 3 XP a counted session (three a week, shared with lessons and classmates), +5 the first time with a person then
+1 a week, +25 a season, ceiling 60. No discipline practice, no attribute, no gold, no unlocks. Conversations pay nothing, except the four adults' old question, which keeps its
old +1 (once in six seasons) and now obeys the ceiling.

## Knowledge
- The teacher knows: lessons they taught, what the hero reported about the orchard, questions asked of them, and interests the hero chooses to tell them. Never talents.
- The guardian knows what they witnessed and what the hero tells them. The adults know what they did with the hero.
- A memory is stored against the person's own id (`know:<id>:...`): a replacement never inherits it.

## Done means
1. Each of the six can be talked to with the visible controls and has its own voice; every choice that existed before S2 is still offered when it was offered before (the orchard
   report and leave, the awakening disclosure, the four old questions).
2. Both ways of helping at home, and each adult's interaction, take a decision and time, and are recalled later with what was actually chosen.
3. "Not today" and leaving cost nothing. Nothing is mandatory or daily; missing it changes nothing.
4. Repeating conversations pays nothing further; activities obey the S1 limits and the ceiling, checked through real actions.
5. Relationships starting below, at and above 60 behave as above.
6. Every household, including destitute with an empty purse, can do everything; the allowance and living-cost cover are unchanged; no gold appears.
7. The teacher supports a child who refused or never took up the orchard question.
8. Dead or departed people open nothing; ordinary lives, adults and 16+ opening lives see no new scenes, and no new scene draws a random number.
9. Saves captured before S2 (`saves/pre_s2/`) load, keep every value, and can reach the new content.

## Saves
Version 12. New optional state only: `know:*` flags, and new ids inside the existing ledger. No existing field changes meaning.

## Interpretations (tell the owner; change on request)
- The ceiling and season limit apply to routine gains of **opening-test lives**. Ordinary-life gains (for example playing with friends) are unchanged, as S1 left them.
- Each adult's interaction happens once; afterwards it is remembered and their ordinary talk continues. Help at home can be repeated on later days.
