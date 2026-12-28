# S18 report: the standard New Life and childhood integration

Spec: `docs/S18_SPEC.md`. Proposal only: `docs/S18_QUICK_START_PROPOSAL.md`. Save version 13.

## What changed
- **New life** on the title screen is now the integrated life (childhood, awakening, school, Assessment, recruitment, academy, work, people, talent and mastery). Custom, preset and random creation all lead into it; no profession is chosen at creation; presets describe a child's circumstances.
- A background's or flaw's adult belongings and debts are held until coming of age and handed over once. Bodily effects apply at birth.
- **Plan your time** can run week after week ("to the season's end" or "until something happens"). It uses the same weekly steps, answers nothing, stops for scenes, discoveries, academy deadlines and the last season of childhood, and is capped at 52 weeks.
- Grown lives find their entries in Millbrook (notice board, school seat, Start menu: calling, work, rest, season, repayment).
- Short dismissible hints (can be switched off in Settings).
- The public prototype buttons left the title screen; `?opening=1` and `?kit=1` test entries remain.

## Existing saves
Ordinary saves keep their rules; opening saves keep the integrated systems. Nothing is generated retroactively. Tested with old, existing opening and new lives in three slots, and by the v11, v12 and v13 fixtures.

## Choices made that the owner may wish to change
- Undead children live in Millbrook under a borrowed veil (one line of text).
- Presets give their starting equipment at sixteen, not at ten.
- "Explore Millbrook" is no longer public (`?kit=1`).
- The inn bed and bench behave as accepted in the calendar work; Rest and Let the season pass are Start-menu entries for grown lives.
- New lives no longer play ages 0-9.

## Whole lives
`npx vite-node scripts/integrated-lives.ts`: 24 lives from New Life across races, households, presets, flaws and random creation, with and without teacher, Assessment, academy and calling: **24 of 24 without a fault**. It drives engine actions, not the screen, and lets the simulator play adulthood; several lives end in death or debt or reach a legacy win, which is ordinary play.

## Input counts through childhood
- Accelerated, in the browser (`scripts/s18-inputs.mjs`, one child, keeping "until something happens"): age 10 to 16 in **206 taps** (44 routine starts of about 3-6 taps, 72 taps on scenes), about 3,000 words of scene text.
- By hand, from the engine runs: about 300 planned weeks, so **roughly 900 taps** at three a week (calculated, not measured).
- Interaction time is an estimate only: about 20 minutes accelerated (reading at 200 words a minute plus a few seconds a tap). No person has been timed.

## Browser verification
`scripts/s18-verify.mjs` (Chromium with touch emulation, portrait and landscape): 27 of 27. It found and led to fixing a hint card overlapping the Start button. No physical phone.

## Transitions
Cohort and birthdays, successors, inheritance and household support rest on the existing test suites; the sixteen-year change, early calling, held debt and academy deadlines have new tests (`src/systems/morning/s18audit.test.ts`).

## Audit
Independent audit, then recheck. Found and fixed: a held debt arriving unseen at sixteen (blocker); a calling taken before the coming-of-age scene disabling careers; the routine passing trial deadlines; successors missing the village entries; random creation exceeding a race's points. The recheck found the debt warning still invisible to players (it wrote only to the developer log); it now goes to the Activity Log and the character page, with a test. That last fix was not independently rechecked.

## Replaced or changed checks
Title prototype button check (spatial smoke) → no public test buttons; village sign test → notice board test; opening-verify's ordinary life → the standard New life flow; menu name "Plan your week" → "Plan your time"; S4 "no plan before anything has been tried" → the plan is offered but no untried interest can be chosen; spatial smoke Settings switch count 4 → 5 (the new Hints switch); hints now start as a small chip that opens on tap, so they never cover the town.

## Known limits
- The first two hints are about the time before the awakening and are missed if the player waits straight through it.
- Old ordinary adults with no calling see the notice board's entries (refused while children).
- No adult has been played through the screen for years; adulthood is covered by engine simulation.

## Closeout (D50)
- A held debt (any debt of an opening life) now opens a notice that must be answered: the amount, that it grows a tenth a season, that six unpaid seasons end the life, and how to repay; it returns when creditors turn impatient. Verified in the browser, portrait and landscape.
- "Carry on as before" repeats the last routine in one tap. The same child now takes **120 taps** from ten to sixteen (was 206); the 72 scene taps are unchanged, so no choice is skipped.
