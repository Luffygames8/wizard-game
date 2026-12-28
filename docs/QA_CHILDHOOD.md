# QA: the childhood that never reached sixteen (2026-12-28)

**Verdict: a fault in the test script, not a soft-lock.** Reported in `docs/COORDINATOR_HANDOFF.md` section 2 (5 of 240 lives).

## Reproduce (before the fix, at `a5d6aab`)
`SEED_BASE=2000 npx vite-node scripts/integrated-lives.ts`: `human/destitute/street_urchin` stops at 14 in Duskhallow.

## Cause
The child accepts an academy place at 14 and leaves Millbrook. This plan is played "by hand", and the by-hand branch of
`scripts/integrated-lives.ts` only knew how to go home or wait, both of which exist only in Millbrook. Time stopped moving while the
loop counted to 700. The routine branch already fell back to "Let the season pass"; the by-hand branch now does too.

## Evidence
- Script after the fix: seed bases 0 to 9000, 240 of 240 lives without a fault.
- Real interface (built app, Chromium at 390x664, touch emulation, not a phone): loading the stuck save shows Duskhallow's action list
  with **Let the season pass** enabled, and five taps reach sixteen and the coming-of-age scene.
- Regression: `src/sim/academyChild.qa.test.ts` fails if a child away at an academy loses that action.

## Found on the way (how it plays, not a technical failure)
For the systems and interface thread (`src/ui/game/Play.tsx`, the action list shown where there is no map):
1. A 14-year-old student sees some 80 actions, nearly all greyed "Children cannot do that yet" (guild halls, businesses, dungeons,
   buying an academy). The two or three things that work are buried among them.
2. The only way to move time there is that list entry. The walking menu deliberately hides "Let the season pass" from children, so the
   two interfaces disagree about whether a child may do it.
