# Direction Plan: Arcane Life as a life-RPG (DRAFT FOR OWNER REVIEW)

## Current state (read first; update before ending any session)

*Last updated: 2026-12-29, after ChatGPT's review round.*

**Now:** D51 (`CLAUDE.md`, "Current authorisation"). Private build at code `593fc27` (custom choices are noticed and mentioned afterwards; verify 29 of 29). Before that, private build at code `2e73d5e` (twelve yearly town customs, see-through control over a story marker; verify 29 of 29; the GitHub review now plays a new life in Chromium and WebKit). Before that, private build at code `4b2782d` (playtest candidate: walking waits for morning and places have walk buttons, story markers, dressed schoolroom, stale rows dropped; verify 29 of 29; testing calls it ready for DJ; emulated phones only). Before that, private build at code `9705b38` (twelve three-part town stories that keep arriving over the years; successors hear their endings as the predecessor's deeds; verify 29 of 29). Next: whatever the lanes report ready; the antagonist organization waits for DJ. Before that, private build at code `80418c0` (eight situations that follow from earlier choices, waystation and child-label fixes; successors inherit what came of things as settled; verify 29 of 29). Before that, private build at code `a758e7b` (second review round: east road and den outings with later returns, after-planning card for grown characters, outing scenery; verify 28 of 29, then the one failure fixed and re-run). Before that, private build at code `8e4a67b` (ChatGPT's review of 26902e2, issue #2: season-rollover row fixed, mill race outing with a later return, one optional lead after planned time, walk offered only when the person is there, beast pen and ward stone art; verify 29 of 29). Known gap: grown characters do not yet get the after-planning card (systems thread has it). Next: world `72431d5` and that card fix. Before that, private build at code `26902e2` (adds childhood ties that return after sixteen, richer seasonal jobs and testing fixes; verify 29 of 29); before that `effdf11` (adds seasonal town jobs, themed fight screens and notice/portrait fixes; verify 29 of 29); before that `2207603` (adds the wheel mystery, a "Next" step guide, first-morning planner and woodland art polish; verify 29 of 29); before that `1051835` (adds lasting town perks, ward stones, road art; verify 29 of 29); before that `cab9700` (adds places in town for grown training and craft work, results for long actions, keepsakes never sold; verify 29 of 29); before that `37b49fa` (childhood den chapters, one-answer read scenes, walk-to); before that `24c72ec` (walkable east road); before that `d77e3d2`: milestone 1 plus sixteen-and-older town content, fewer taps on foot, and discipline practice from town work for grown characters. One-command verification passed all 28 steps (the touch step re-run alone after a time limit; emulated phones only). **Art experiment:** the higher-resolution character rendering on `claude/art-development` stays out of this branch and the private build until the owner has seen its findings and decided. **Also integrated (2026-12-29, `6753c26`):** the Codex mobile review kit (`tools/review/`, GitHub "Game review" run passed) and the Sprite Forge artwork tooling (`tools/sprite-forge/`, development only). **Next action (coordinator):** more adult life in Millbrook. Still open: hand play costs more taps than planned time, the road out of town is a text screen, villagers are stand-ins until new sheets, S19 balance. No phone review until artwork and content are substantially better. The handoff below is history where it conflicts.

**S13 (D44, 2026-12-26):** spec `docs/S13_SPEC.md` (section 11 = as built), report `docs/S13_REPORT.md` (verification, balance, audit and limitations). The other seven academies are unchanged; no new art, combat, succession, romance, marriage or children. Unverified: a hand playthrough of four years and a physical phone. Open for the owner: whether the academy should be harsher (a diligent student almost always graduates); which academy, or what system, comes next. **S12.1** accepted at `f86f3e3`; its audit fixes and threshold change were re-audited before S13 delivery.

### Session handoff (start here)
- **Branch:** work and push only on `claude/spatial-prototype`. Stable `claude/gifted-planck-6qmw2c` stays untouched; nothing has been merged; no pull request unless asked. Codex works only on `codex/*`.
- **Owner acceptance (D38):** the storage safety correction at `78f6646`, with its low-severity limitations recorded in `docs/TECH_BACKLOG.md`.
- **Authorised (D41, 2026-12-25):** phase two from the design handoff (issue #2): coming of age and childhood boundaries, more childhood experiences and relationships, specialisation, the World Awakening Assessment, recruitment and academy education including v13. Continue without routine approvals; an hourly resume task exists; check issue #2 between milestones; no overages, stable-branch changes or releases.
- **Delivered (specs in `docs/`):** S7 sixteen, S8 ages 10-15 moments, S9 problems a practised interest can solve, S10 Assessment, no fees anywhere (D9), save v13, S11 recruitment and academy journeys. Audits and reviews answered. Report, verification, limitations and owner questions: `docs/PHASE2_REPORT.md`.
- **Where things stand:** the opening test (`?opening=1`) runs from a ten-year-old's final winter evening through the awakening (P1, P1B), the morning after (P2A-1), the schoolroom (P2A-2) and the orchard investigation (P2B-1: the teacher hands over a copy of a cave painting; gate west of the inn path; road's end, worn steps, forked rock; a report the teacher remembers; one private word after the next lesson) and the class mention (P2B-2: the teacher asks leave on a later lesson; only classmates in the room when the lesson begins hear it, and leave holds for one conclusion and can be withdrawn; P2B-2 closeout). Saves move between devices as copied text. (Save version is now 13.) **First season (opening-test lives):** S2 the guardian, teacher and four adults (`S2_*`); S3 eight practice interests with recognition and a focus (`S3_*`); S4 "Plan the week" (`S4_*`); S5 thirteen weekly moments (`S5_*`); S6 the Assessment announcement (`S6_*`). Each has a spec and a report in `docs/`. Reviews arrive on GitHub issue #2.
- **Exact next action:** see "Now" above.
- **Not authorised:** P2B-3, command combat, new artwork, Millbrook reconstruction, dynasty simulation, succession changes, a generalised investigation engine, a default New Life change, Phase XIV-XVI implementation.
- **Read first:** `CLAUDE.md`, this section, `docs/P2B2_SPEC.md`, `docs/P2B1_SPEC.md`, `docs/P2A2_SPEC.md`, `docs/P2A1_SPEC.md`, `docs/P1_OPENING_SPEC.md`.
- **Code map:** `src/systems/awakening/` (creation, awakening, ceremony), `src/systems/morning/` (`index.ts` schedule and scenes, `orchard.ts`, `afterschool.ts`), rewards in `src/systems/childhood/ledger.ts`, scenes in `src/data/story/morning.content.ts` and `orchard.content.ts`, `src/core/opening.ts` (opening permissions, household support, schoolroom rule), maps in `src/data/spatial/millbrook.content.ts`, provider hooks (talk, look, presence, arrival) in `src/core/registry.ts`. First season: `src/systems/morning/` `people.ts`, `week.ts`, `small.ts`, `news.ts`; `src/data/story/` `people`, `interests`, `small`, `news`; `src/ui/rpg/WeekPage.tsx`; season balance `scripts/balance-season.ts`.
- **Last verified (first season, `49a0723`):** typecheck, 1408 unit tests, build, skills and asset checks, terrain hashes, smoke 221/221, touch 78/78, opening 46, morning 79, orchard 135 (after a script fix), `s1`-`s6-verify` 61/57/27/17/11/21, transfer 15, storage 103; independent Opus audits per milestone and across the season. Chromium emulation only.
- **Last verified (S1, commit `0f28e73`):** typecheck, 1324 unit tests, build, skills and assets checks, terrain hashes, 12-run simulator (no crashes; run before the last audit fixes), smoke 221/221, touch 78/78, opening 46, morning and schoolroom 79, orchard 135, `s1-verify` 61, transfer 15, storage 103; independent `code-auditor` (Opus) audit, one major and several minor findings, fixed. Chromium emulation only.
- **Last verified (storage safety):** typecheck, 1302 unit tests, build, skills and assets checks, terrain hashes, smoke 221/221, touch 78/78, opening 46, morning 79, orchard 135, transfer 15, `storage-verify` 103; independent Opus audit. Failures were injected in Chromium; no real private-browsing or full-storage phone.
- **Last verified (P2B-2 closeout):** typecheck, unit tests, build, skills and assets checks, terrain hashes, smoke, touch, `opening-verify`, `morning-verify`, `orchard-verify`, `transfer-verify` (hosted build in a sandboxed frame); Opus audit (no blocker or major; one minor defect and two test gaps fixed). Emulated devices only.
- **Model routing (reviewed after Sonnet 5.6):** configuration unchanged. Aliases now resolve to Sonnet 5.6, Opus 5.6 and Haiku 5.5 (transcripts show this session on Sonnet 5.6 and the latest auditor on Opus 5.6); they move automatically and are not pinned. The owner accepted these arrangements (D33): do not change or pin them.
- **Verify:** `npm run typecheck`, `npx vitest run`, `npm run build`, `npm run skills:check`, `npm run assets:check`, `npx vite-node scripts/terrain-hashes.ts -- --check art/manifests/baseline_terrain_hashes.json`, then `node scripts/spatial-smoke.mjs --no-build`, `node scripts/touch-verify.mjs`, `node scripts/opening-verify.mjs --no-build`, `node scripts/morning-verify.mjs --no-build`, `node scripts/orchard-verify.mjs --no-build`, `node scripts/transfer-verify.mjs`, `node scripts/storage-verify.mjs`, `node scripts/s1-verify.mjs --no-build` (run the browser ones one at a time, in the background: together they take about 25 minutes).
- **Artifact:** private, https://claude.ai/artifact/XjgnWjndhE64b9Ttn9dMu9 . Rebuild with `node scripts/build-single-file.mjs <out>/index.html` (sets the opening test entry), add the `claude:search` meta tag if absent, then update that artifact over its current version.
- **Fixtures (never regenerate casually):** `src/core/__tests__/saves/` (v2, v11, v12) and `saves/opening/` (P1, P1B, P2A-1, P2A-2, P2B-1 and P2B-2 opening lives).
- **Open owner questions:** what the awakening should reveal (currently all tiers, diagnostic); allowance amounts (provisional); youth rules for all ages 10-15 later; succession's 50% transfer of reputation and relationships (recorded as a future correction); what v13 is for; the older World Engine art candidates (water overlays, decal despill) and A2 landscape start-up misses.
- **Known limits:** children drawn with adult sprites; teacher name is generated; builds older than `a507c20` cannot load a save with a closeout scene open (`docs/P2B2_SPEC.md`); the class mention needs a lesson begun 08:00-13:59 and is told looking back; saves live in one browser's storage and move only by copied text; the schoolroom and orchard use placeholder tiles and only opening lives get scenes there; the six-choice report scrolls on phone screens; an allowance already taken from a save made before the household fix is not returned.

### Earlier history
- **Codex follow-up (done, 3 separate commits):** tooling (T5 overlay audit ported from codex 43a5285, exact known issues with stale detection, key-spill detection, candidate generators, Codex coordination rules in CLAUDE.md/AGENTS.md); artwork candidates **not applied** (water overlays, decal despill) pending owner decision; **World Engine Foundation completed** (depth audit, map kit + validator, size and transition measurements, before/after sets, 1082 tests, smoke 221/221, touch 78/78): `docs/WORLD_ENGINE_FOUNDATION_REPORT.md`. Exact next action: none until the owner reviews (decisions listed in that report, section 8).
- **Tooling expansion (done, separate commit):** shared skills (`.agents/skills`, mirrored `.claude/skills`), generated `AGENTS.md`, asset integrity tooling (`npm run assets:check`, `tools/assets/check.mjs`), evaluation of four external repos in `docs/TOOLING_EVALUATION.md` (ideas only, nothing installed). Checks run: typecheck, vitest 1056/1056, build, skills:check, assets:check. Open findings awaiting owner: magenta spill on T1/T3 decals, decal anchor convention. The **World Engine Foundation phase is paused**: bridge/overlay/landscape rule 8 committed; leftovers (depth audit write-up, map construction fixtures, map-size/transition measurements, before/after sets, artifact rebuild) not started.
- **P2A-1 "The morning after" (approved by the owner's phone review).** **The owner's physical phone review of P1B was successful and the opening foundation is accepted.** P2A-1 adds, for opening-test lives only: going home to sleep until morning, talking, the guardian, one witnessing classmate, a generated teacher outdoors, permission and voluntary disclosure, the existing free lesson, the orchard question and a remembered response (`docs/P2A1_SPEC.md`, `src/systems/morning/`). NOT authorised: P2A-2, P2B, combat, new artwork, the full Millbrook map, succession changes, Phase XIV-XVI implementation. Final-build checks run: typecheck, 1209 tests, build, skills and assets checks, terrain hashes, smoke 221/221, real-touch 78/78, `opening-verify` 46/46, `morning-verify` 55/55 (visible controls, portrait and landscape); independent Opus audit: two major knowledge-rule defects found and fixed. Unverified: a real phone. Known, not changed: the existing season-boundary lifestyle charge takes a ten-year-old's small allowance at the first midnight (owner decision needed). **Exact next action: none until the owner reviews.**
- **P1B (accepted by the owner's phone review).** Same-character replay (Title: NEW and REPLAY with the seed, second tap before replacing a saved life), the Start-menu entries "Wait until the awakening" and "Awakening" (result page, talents marked provisional, nothing unimplemented shown), the guardian and four peers on the square during the ceremony (placeholder sprites, drawn by the same rule as the witnesses, via a generic presence provider), the performance-report correction (`docs/P0B_REPORT.md` section 2) and the owner's P1B design decisions (D29) are done. Final-build checks run: typecheck, 1183 tests, build, skills and assets checks, terrain hashes identical, smoke 221/221, real-touch 78/78, `scripts/opening-verify.mjs` 46/46 through visible controls in portrait and landscape; independent Opus audit: no blocker or major, three minors fixed. The private artifact is updated (build flag `VITE_OPENING_TEST`). Command combat, new artwork, Millbrook reconstruction, academy expansion and dynasties remain NOT authorised.
- **P0B / P1 (latest):** P1 opening foundation built (`src/systems/awakening/`, `docs/P1_OPENING_SPEC.md` revision 2, `docs/P0B_REPORT.md`): an age-ten life on the final winter evening, a deterministic cohort and guardian, the year-end awakening resolved at the midnight boundary (opt-in, derived random streams, witnesses by actual presence, attended/missed/transit), a youth layer for opening lives only (walk, wait, inn sleep, market, one three-hour lesson a day; everything else refused), no schema change, v12 saves untouched. Test entry: `?opening=1` (the private artifact build shows it as "TEST: The last evening of the year"). Checks run: typecheck, full vitest, 18 v12 + v11 + v2 fixtures, terrain hashes, smoke 221/221, real-touch verification, `scripts/opening-verify.mjs` (20 browser checks), independent Opus audit (one MAJOR, a gold/XP farm through short steps, fixed). Unverified: a real phone; the opening's feel. **Exact next action: none until the owner reviews the opening on a phone and answers the open decisions in the P0B report.** P2, command combat, new artwork, Millbrook reconstruction, academy expansion and dynasties are NOT authorised.
- **Current phase/task:** the three authorised items are built, audited and reported in `docs/VISUAL_REFINEMENT_ASSESSMENT.md` part 5: (R) viewReadyMs as the primary A2 measurement with all misses listed, worker-lifecycle race reproduced and fixed with a pool test suite; (4A.1) orientation-aware camera (portrait 11, landscape 9 capped to the portrait scale, very small portrait 10) as prototype evaluation settings, `?camera=legacy` rolls back; (4A.2) touch: D-pad gaps pass through, artwork-aware target regions (inn doorway and steps, stall with merchandise, bench, sign), people by figure, feedback, revalidation and cancellation. Waiting for the owner's review. Stage 4B, 4C, replacement artwork, reconstruction, new content: not started.
- **Checks passed (actually run):** typecheck clean; vitest 1029/1029; mobile smoke 218/218 (walking 59.6-60 fps); real-touch verification 69/69 (portrait and landscape); reduced-motion screenshots byte-identical to the 4A-0 baseline (12/12) and portrait/landscape-on-tablet identical between camera policies; terrain hashes identical; 150 x 150 stress run passes (estimated 96 MB); simulator 12 runs 0 crashes; independent audit, findings fixed.
- **A2 is NOT complete.** Misses present in both of the last two samples: view ready in landscape at every CPU rate, and the 6x longest block (320-413 ms vs 300). Primary measure viewReadyMs, first sample (the second sample was somewhat better; both are in part 5): 1x portrait 432 ms (target 450 met), 1x landscape 611 (missed), 4x portrait 996 (target 950 missed), 4x landscape 1410 (missed), 6x portrait 1397 (target 1300 missed), 6x landscape 1620 (missed); 6x longest block 399-413 ms vs 300 (missed). Run-to-run spread about +-25%. No target relaxed; broad engine/text-UI optimisation deferred pending authorisation.
- **Unverified / remaining:** everything on a physical device (finger accuracy, real `screen` and safe areas, real browser bars in landscape, the Claude artifact viewer frame, thermal); landscape at about 10 tiles tall is a deliberate trade (larger character, fewer tiles) that needs the owner's judgement; 568x250 @2 landscape stays at k=1; locked-entrance feedback not implemented because no door lock exists; targets exist only on the mill quarter; target data duplicates prop placements; the core regression scenarios still have no single runnable UI script (covered by simulator, smoke and unit tests); no `Worker`-pool test against a real browser worker beyond smoke/stress.
- **Decisions made:** owner-approved: the three authorised items and their criteria. Mine, awaiting owner view: the landscape cap to the portrait scale; the 48 px controls below 360 css px; target regions limited to the doorway/steps for the inn; a faint grey mark (no text) for inert decoration; replan limit of two for moving people.
- **Title screen (owner request, after review):** the three prototype buttons are consolidated into one, **Explore Millbrook**, which starts the pixel-art mill quarter. The plain placeholder Millbrook and the test-kit bag remain available only by adding `?kit=1` to the address (used by the test scripts). Smoke 221/221 with 3 new checks.
- **Exact next action:** none until the owner reviews (ideally on a physical phone: landscape camera, the touch targets, the controls on a narrow phone) and authorises. Likely next: decisions on the camera trial, then Stage 4B (asset integrity and visual regression, with one runnable regression-scenario script), then the remaining A2 misses if wanted. Before any of them: write acceptance criteria and ask about ambiguities.

---

**Status:** revision 2, after the owner's answers. Only the items under "Authorization" are being implemented; everything else is planning. Companion document: `docs/STORY.md` (the organisation).
The foundation is branch `claude/keen-brahmagupta-656nww` (Phase 13), now merged into the working branch. The other branches are
untouched historical references (`main`, `v1-classic`, `roguelite-redesign`).

Two read-only design consultations (Opus `game-architect`) informed sections 3–6. Their claims about file locations were taken
from the code, but **I have not independently re-verified every line reference**. Treat those as pointers for the implementer.

---

### Authorization (from the owner)
**Accepted:** the isolated v12 removal pass (see `docs/REMOVAL_PASS_REPORT.md`), including its migration, legend preservation, audit and tests.
**Authorized now:** the spatial architecture evaluation and relevant read-only code analysis (`docs/SPATIAL_APPROACH.md`), consulting `game-architect` and `world-ui-developer`.
**Not authorized:** installing a renderer, any spatial implementation, redesigning character creation, the expanded education system, the Fourth Crown, and
large-scale map production. The owner will review the technical approach, renderer recommendation, map-authoring workflow, architectural changes and
prototype scope before any implementation.

## 1. Decisions incorporated (ledger)

| # | Decision | Where it lands |
|---|---|---|
| D1 | Remove the Calamity doom clock and stagnation entirely | §3 (authorized, isolated v12 pass) |
| D2 | One fixed, authored organisation (the Fourth Crown). Core is constant; regional members and minor events vary by seed | `STORY.md`, §4 |
| D3 | Bounded independent activity; **ambitions advance only through the player**; no game over, no forced story, nothing lost to time | `STORY.md` §7, §4 |
| D4 | The Examination Board and recruitment are **legitimate institutions**. The organisation influences particular officials only | `STORY.md` §11, G11, G12 |
| D5 | All four legendary threats stay available **in every life** as independent storylines; not all threats belong to the organisation | §3, §5 |
| D6 | Unfinished calamity chains migrate into their legendary storylines; finishing one is a **legendary accomplishment**, not a recreated Calamity victory | §3 |
| D7 | Previously earned victories and achievements are preserved | §3 |
| D8 | Remove clock-dependent ascension now, preserve historical records. Legacy unlocks and optional difficulty are separate, and are redesigned **later** | §3, §14 |
| D9 | **No tuition of any kind**, not even means-tested, and no exam fee. Optional costs (equipment, materials, private mentors, upgraded lodging) are fine if they never become a disguised gate | §6 |
| D10 | A character may stay **without a calling** past 17 and beyond. Calling, profession, talent, discipline and education are distinct | §6 |
| D11 | Influence effects are bounded, contextual, localised and reversible; **no regionwide penalties**. Ten percent is a starting guideline | `STORY.md` §7, §4 |
| D12 | Start at 10 with a believable generated background, **not** ten years of achievements, quests, experience or legacy. Existing saves keep what they earned | §6 |
| D13 | Successors inherit **selectively** (mentorship, journals, documents). The world persists; the predecessor's character state does not | §4, §6 |
| D14 | Sprites are the standard in the world. **Portraits for important recurring characters**, not every NPC. Consistency over quantity | §13, §15 |
| D15 | Academic posts and player-owned institutions share a **foundation** but keep **distinct roles** (a professor need not run an institution) | §6 |
| D16 | The **150–200 map figure is withdrawn** as a target. Judge the real cost from the vertical slice | §8, §12 |
| D17 | The vertical slice must be a **playable RPG**, not map movement. It validates how the systems interact | §12 |
| D18 | `keen` is the foundation. Sprites, portraits and illustrated maps are allowed at design level | §13 |

| D19 | **Lifetime accomplishments replace single victory conditions.** A character can accomplish many extraordinary things (several legends, legendary forging, prestigious ranks, Grand Champion, discoveries, institutions, defeating the Fourth Crown, training exceptional apprentices). They are **not mutually exclusive**. Eventually they form a personal lifetime **chronicle** feeding reputation, history, legacy and unlocks | §16 |
| D20 | Legendary forging is **kept but reclassified** (not a victory). Villainous bargains and alternative paths are kept, but **accepting one is not winning**; it yields abilities, opportunities, relationships, reputation and consequences. Historical victories in existing saves are preserved. **No rewrite of victory or legacy yet** | §16 |
| D21 | **Succession (confirmed):** the world inherits the consequences of accomplishments; resolved legends stay resolved; records name who did the deed; equipment, research, documents and knowledge pass by inheritance and mentorship; the successor does **not** receive the predecessor's personal credit, memories, experience or reputation. An independent new life still has all four legends | §16 |
| D22 | Professions such as alchemy and blacksmithing need **meaningful independent accomplishments**, not reliance on a legend. Simulated characters should eventually choose by personality, ambition, capability, relationships and circumstance, **not by optimising victory conditions** | §16 |
| D23 | The extra exploration a legend now needs is a **documented tuning issue only**; in the spatial RPG, legendary discoveries become physical (clues, NPCs, history, hidden places). The cap-rounding leak stays in the progression-redesign backlog | §16 |
| D24 | **Next milestone: the spatial technical foundation** (evaluation, then a small technical prototype), distinct from the larger vertical slice. Game state stays authoritative; no renderer-owned gameplay state | `docs/SPATIAL_APPROACH.md` |
| D25 | **P1 opening decisions (owner, P0B):** everyone who turned ten during the calendar year awakens naturally on its final night; the ceremony begins 18:00 winter day 90; awakening resolves at the midnight year boundary; attendance depends on physical location at resolution; birth seasons are deterministically generated; attendance, wealth and ceremony quality never change innate awakening results; a missed ceremony still awakens; witnesses must actually be present (a solitary awakening has none); the deceased do not awaken; the living awaken wherever they are; household wealth is separate from personal money; an opening character may receive an allowance fitting the household, zero personal money stays viable; no personal borrowing at ten; adulthood stays 16; succession eligibility stays separately configurable with today's behaviour; the youth layer applies only to opening-test lives; existing saves are unchanged (no retroactive rewards or penalties); gold and the save version are preserved where compatible | `docs/P1_OPENING_SPEC.md` |
| D26 | **Family and succession possibilities retained as long-term design** (family relationships, marriage, biological children, adoption, apprentices, living predecessors, voluntary succession): **not authorised for implementation**. D21's distinction between inherited circumstances and personal reputation is preserved | CLAUDE.md |
| D27 | **First playable milestone: "The Night and the Orchard"**, built phase by phase (P1 foundation first); command combat is a separate development and testing phase, not yet authorised | P0A/P0B |
| D28 | **Plaza: the analytic circular approach is approved** (exact disk and ring shapes in the baker, tile grid stays the collision authority); the full Millbrook reconstruction is not authorised | P0B |
| D29 | **P1B design decisions (owner):** the analytic plaza is approved for future maps; allowance figures stay provisional; youth rules are intended to cover ages 10-15 eventually, opening-only now; succession must NOT automatically transfer 50% of personal reputation and relationships (a future correction, not implemented); do not consume v13 unnecessarily; the final awakening revelation rules remain under design | `docs/P0B_REPORT.md` section 7 |
| D30 | **P1B accepted (owner phone review); P2A-1 authorised:** disclosure shares only that the hero awakened and how it felt, never talent tiers; the guardian knows only if they witnessed it or are told; NPC knowledge is witnessed, told, relayed with permission, or unknown, and told knowledge cannot be erased; the ceremony boundary stays for now; combat, P2A-2 and P2B are not authorised | `docs/P2A1_SPEC.md` |
| D31 | **P2A-1 approved (owner phone review).** A dependent child of an opening life has routine living expenses paid by the household until adulthood: the allowance is preserved, no social-class penalty, no household funds shown or granted, ordinary lives and adult economics unchanged | `docs/P2A1_SPEC.md` closeout |
| D32 | **Standing (owner): no routine physical phone review between milestones.** Claude Code owns routine QA; phone review only for major playable milestones, substantial visual or control redesigns, major alpha/beta/release candidates, or device-only defects. Owner authorisation still governs phases, consequential design, scope, final art and releases | CLAUDE.md "Physical phone reviews" |
| D33 | **P2A-1 closeout accepted; model routing and audit arrangements retained unchanged. P2A-2 authorised:** lesson only from the hero's seat, enforced in gameplay; teacher 06-20, classmates 08-14; building visible to all lives; conversations private; guardian outdoors | `docs/P2A2_SPEC.md` |
| D34 | **P2A-2 accepted, including the removal of the pre-awakening lesson; no phone review required for it. P2B-1 authorised:** a small optional orchard investigation on existing systems; no evidence, deduction or quest engine; stable untouched; P2B-2 not authorised | `docs/P2B1_SPEC.md` |
| D35 | **P2B-2 authorised (the recommended smallest form):** drop an unknown open scene on load; the teacher may mention the orchard finding in class only with leave, named or not, and only classmates present learn it | `P2B2_SPEC.md` |
| D36 | **P2B-1 and P2B-2 formally accepted after a successful physical iPhone playtest; limited closeout authorised:** classmates present at lesson start decide who hears; leave is for one conclusion, withdrawable until said; copy-and-paste save transfer on the hosted build | `P2B2_SPEC.md` |
| D37 | **P2B-2 closeout (`064ad20`) accepted.** A first season in Millbrook is to be developed before the opening becomes the default New Life experience. Authorised: the save-storage safety correction, and read-only planning of the first season. D32, model routing and audit arrangements unchanged | `docs/STORAGE_SAFETY.md` |
| D38 | **Storage safety correction (`78f6646`) accepted**, low limitations recorded. First-season roadmap: S1 After School, S2 People of Millbrook, S3 Your Interests, S4 Plan a Week, S5 Small Events, S6 News of the Assessment. The future examination is the **World Awakening Assessment** (eligibility by awakening cohort; ceremony and assessment separate; worldwide ranking, F-S thresholds, free, retake every two years: future requirements). **Only S1 authorised**, with its reward limits. D32, model routing and audit arrangements unchanged | `S1_SPEC.md`, `S1_REPORT.md` |
| D39 | **S1 "After school" (`7409a39`) accepted. S2 "People of Millbrook" authorised.** Routine relationship ceiling **60** (resulting value; never reduces; authored rewards and losses unchanged; +25 routine per person per season kept). Every opening child in the Millbrook schoolroom receives the same village schooling; household advantages come later through optional extras, never tuition or examination fees. Specialised training stays S3, random childhood events S5; broader discipline progression is reviewed in S3. D32, model routing and audit arrangements unchanged | `S2_SPEC.md` |
| D40 | **Extended authorisation (supersedes "stop after S2"):** S2-S6 built sequentially and autonomously: S3 Your Interests (introductory discipline practice, specialisation, progression, recognition), S4 Plan a Week (optional scheduling, deterministic interruptions), S5 Small Events (about 10-15 contextual childhood events, isolated randomness, eligibility), S6 News of the Assessment (the announcement only). Then an integrated first-season audit and balance pass. Coordination on GitHub issue #2 (public: no private links, save contents or unpublished designs; comments are proposals to verify). NOT authorised: the assessment itself, academy admissions, default New Life change, command combat, new art, Millbrook reconstruction, succession, v13, any change to stable, spending. D32, model routing, independent Opus audits and save version 12 unchanged | owner message |
| D41 | **Phase two authorised (2026-12-25)** from the design handoff on issue #2: childhood boundaries, more childhood experience, specialisation, World Awakening Assessment, academy recruitment and education with the v13 migration. Reversible provisional decisions are made and recorded for review. |
| D42 | **S12 competitive academy recruitment authorised (2026-12-25), steps 0-5.** Demonstrated ability and perceived potential scored separately; no hidden talent, wealth, class or ancestry; limited yearly places; free applications from ten; invitations; save stays v13. |
| D43 | **S12 accepted at `0094a42`; S12.1 authorised (2026-12-26):** recruitment balance, accessibility and simulation integrity; then a proposal (not implementation) for S13 Playable Academy Life. Exceptional talent with dedicated practice may be nearly certain; no arbitrary rejection; hidden talent alone never suffices; no multiplier aimed at the player. |
| D44 | **S12.1 accepted at `f86f3e3` (2026-12-26). S13 Playable Academy Life authorised, option A** (the Ossuary Athenaeum, deeply), continuous to completion; `docs/S13_SPEC.md`. The 30-session rule is kept provisionally (lessons excluded; rank two still counts); no forced equal admission rates; re-audit the S12.1 fixes and the threshold change first. |
| D45 | **S13 accepted at `e984149`** as a functional milestone. **S13.1 Academic Balance and Simulation Integrity, then S14 Life After the Academy, authorised**, both to completion without routine approval. Realistic simulations without restored resources; no forced failure quotas; a successor keeps knowledge of a predecessor's achievements, not their qualifications; no second academy, combat redesign, new art or succession redesign. |
| D46 | **S13.1 and S14 accepted at `bf3f87a`** (2026-12-26); academic difficulty, graduation requirements and honours thresholds retained. **S14.1 Adult Life Verification and Independent Paths, then S15 Professional Identity and Advancement, authorised**, continuously. A degree gives recognition, knowledge and connections but no professional ceiling; an accomplished independent may surpass an average graduate. | Owner |
| D49 | **S16.1 and S17 accepted at `5ef42ac` (2026-12-27). S17.1 Mastery Verification and Alternative Progression, then S18 Standard New Life and Childhood Integration, authorised; S19 command combat and ability catalogue: read-only design only.** The opening becomes the standard New Life for newly created characters; existing saves keep their rules. | CLAUDE.md, D49 |

### `CLAUDE.md` and agent instructions: updated (this revision)
The binding decisions about birth, the Calamity clock and "no sprites, portraits or illustrated maps" are replaced with the approved direction.
The `world-ui-developer` agent's art rule is revised.

### Phase XIII proposals recorded as PENDING (not decided, not canon)
From the owner's Phase XIII design package (`Arcane_Life_Master_Design.md` and sources). Recorded so they are not lost; none is adopted by this document and none is implemented. Open owner questions, with the assessment's findings:
- **Geography:** the four-continent, 24-settlement atlas versus the existing regions and locations (`docs/WORLD.md`, ids are canon); where Aldermere and Kingswell sit; the two incompatible Millbrook plans; the legend homes are absent from the atlas.
- **Talent:** natural odds (code [40, 28, 16, 9, 4.5, 2, 0.5] against the workbooks' [50, 30, 14.5, 4.5, 0.9, 0.095, 0.005]); display names of tiers 6 and 7; creation budgets (three pools, T6 purchase, T7 gate); ceilings, affinity matrix and the full talent specification.
- **Combat:** priority bands, protection decay, charge and interrupt rules, companion commands (a separate `command` mode is proposed; the existing auto-battle stays).
- **Lifespan and power ladder:** the 80/200/1,000/5,000-year sequence and godhood; racial lifespan scaling (elf 260 and undead 400-500 exist in code).
- **Currency:** copper as a design unit; repricing of about 130 items; gold stays for now.
- **Scale and cost:** named-people cap (about 300-500 proposed), cohort denominator (a statistical cohort with named members), second-settlement cost, dynasty and market simulations.
- **People and politics:** Isaura's fate between lives, echoes versus the predecessor as an NPC, the five starting origins versus the existing races and unlocks, seed-varied local mysteries.
- **Existing-code questions:** succession's 50% inheritance of standing and relationships against D21; tuition removed from academies (D9); the player-owned academy still earns tuition (owner question).

## 2. What the foundation gives us (and what it does not)

Verified on `keen`: typecheck clean, **548 of 548 tests pass** (42 files), 0 content validation issues. 22 locations, 90 NPCs, 691
events, 424 spells, 135 techniques, 129 items, 63 enemies, 14 dungeons, 49 beasts, 12 guilds, 8 academies, 20 races.
Not verified: how the game feels to play, and the visual quality of the current UI.

---

## 3. Removing the Calamity and stagnation

### What is connected (inventory)
About 115 source files mention the Calamity, doom or stagnation. The machinery is small. The footprint is content.
- **Core:** the `s.calamity` state; the `core:calamity` season hook; the `calamity` loss check; `rollCalamity`, `startCalamity`,
  `updateCalamityStage`, `doomMax` in `run.ts`; story pace (`accrueStoryPace` in `modes.ts` and `clock.ts`, and a `pace` field on four mode
  registrations); the `doom` effect, the `doom` and `calamityStage` conditions, the `doom:rate` modifier; `parts.calamity` in Legacy.
- **Stagnation:** the resource (`CORE_RESOURCES`, `LIMITED_RES`), its season hook, `stagnationMult`, `noteActivity` and `novelty` in
  `actions.ts`, a variety counter, and a few content effects.
- **Systems:** social (bond pacts and lineage), standing (`mobilize_realm`), smithing (`calamity_blades`, the legendary-blade
  trigger), childhood (omens), plus the sim bots and metrics, and the Play, CharSheet and DevShell screens.
- **Content:** about **167 `doom` effects** (most inside the four calamity files), 6+ stagnation effects, about **19 world events** gated on
  a calamity or its stage, a hidden dungeon and a dragon helper that depend on it, an achievement and a feat.
- **Meta:** ascension shortens the clock 6% per level (the clock is going, so ascension needs a new meaning or removal).

### Ordered removal plan (each step ships with its test replacements)
1. **Core neutralisation.** Delete the loss check, the calamity and stagnation hooks, the roll and trigger code, story pace and
   stagnation in the repetition code. Make `doom` a registered no-op for a while so content keeps loading. Replace the removed
   random draw with a plain one so seeded tests do not shift.
2. **Systems cleanup** (disjoint folders, parallelisable): social, standing, smithing, childhood, the four mode registrations,
   sim, UI.
3. **State and save v12.** *(authorized; the v11 fixtures were captured before this step.)* Remove the calamity state; migrate: delete `calamity`, `res.stagnation` and related flags and stats. If
   a life has a counter-chain in progress, **keep the chain and its step** and record a legacy marker so the chain's events stay
   reachable. Keep old `cause: 'calamity'` results and the old win-path entries so past Chronicle records still render.
4. **Content strip.** Remove the doom ops and stagnation effects. Add a validator that rejects unknown resource ids (today a missing
   resource is silently recreated). Unregister the old conditions and the Calamity schema.
5. **Build the organisation slice** (section 4).
6. **Re-gate the dead content** onto the new organisation or legacy-marker conditions. Without this step about 19 world events
   and one dungeon become unreachable, which would break guardrail G5.

**Tests to replace (CLAUDE.md: replace, never silently delete; each is listed in the phase report).** About 20 test files touch
these systems. The main ones: the core tests that assert doom advance, stagnation, calamity decks and "the calamity completing ends the
run" (replaced by one test that no world event ends a life over 60 seasons); the four story-pace tests in `foundations.test.ts`; the
v2→v3 save test; and several in social, standing, smithing, martial, creation and childhood. Mechanical edits touch fixtures and `toBe(11)`
assertions. **The 12 fixture saves stay unchanged**; new assertions check that no calamity or stagnation remains after load and that
in-progress counter-chains survive.

---

### Legendary storylines after removal (owner decisions D5–D7)
- **All four are available in every life.** The birth-time roll is removed. Their hint events are re-gated from "this life's calamity" to
  **regional and discovery-based** conditions (where you are, what you have learned, what you can do), with no deadline.
- **Escalation stage decks disappear.** Nothing escalates with time. A legend is the same problem whenever you find it.
- **Completing a chain grants a legendary accomplishment** (one feat per legend). The shared epilogue and the `stop_calamity` win path are no
  longer offered by new play. **Earned victories, feats and achievements are kept**, including old `stop_calamity` records.
- **Migration of an unfinished chain:** the chain id and step are kept as they are (the chain is already per-legend, not per-calamity). Re-gating
  keeps the next step reachable. A chain already `done` keeps its old calamity feat and also gains the matching legendary accomplishment at load.
- **Cases where a direct conversion is impractical** (to be handled by dropping, not converting; each is logged in the phase report):
  1. Doom, stage and the started flag in a save: there is nothing to convert to. They are dropped.
  2. A bond **pact** that raised doom: the pact bonus is kept where it is a flat bonus, and the doom link is dropped.
  3. A life whose calamity was *one* legend but who is mid-chain on *another*: both chains keep their steps and both remain reachable.
  4. Hint events that fired only while "this life's calamity" was active: they become ordinary regional events, so a few may be seen later or twice.
  5. Fixtures and records of the form `cause: 'calamity'` stay readable but no new life can end that way.
- **Ascension:** only the clock-shrinking effect is removed now. The enemy and Legacy multipliers are left in place and **flagged** for the separate
  redesign (legacy unlocks versus optional difficulty). Historical records of ascension are preserved.

## 4. The organisation: architecture

### Recommendation
One new system, `src/systems/org/`, with its state at `s.sys.org`. It is a thin metadata layer over what already exists (events, event
chains, the choice helpers, deck keys, conditions, the check and capability engine). **No new mechanics in core.** Core changes are limited
to the removal work plus two small seams: a content-validator hook, and protection for org NPCs.

### Alternatives considered and rejected
- **Reuse `guild` for org ranks.** The guild system allows only one main guild, so joining the organisation would clash with the player's
  Adventurers' Guild membership. The org keeps its own `standing` and `rank` in its state.
- **Reuse `npc` content for the leader and lieutenants.** Instantiating NPC definitions consumes the main RNG, so adding any would shift every
  seeded outcome. The org system creates its members itself with a derived RNG.
- **Reuse `calamity`.** It is a doom clock by definition.

### Content types (all strict, validated at boot)
`org` (exactly one), `orgMember` (authored fixed people), `orgFoothold` (a presence in an *existing* guild, academy, merchant or location, with
up to 3 stages), `orgClue` (whisper, lead or proof), `orgProblem` (a problem with several approaches, each an existing event choice).

### State and registered hooks
- **State:** footholds and their stages; NPC affiliations (capped per region); seat holders; clues; problem status; chapter; the hero's
  standing, rank and suspicion; per-seat favour.
- **Registered through the existing registry:** conditions (`clue`, `orgKnows`, `orgChapter`, `orgStage`, `orgProblem`, `orgAffiliated`,
  `orgRank`, `orgSuspicion`, `orgSeat`); effects (`clue`, `orgInfluence`, `orgProblem`, `orgExpose`, `orgJoin`, `orgRank`, `orgSuspicion`);
  a yearly drift hook; a deck provider; a modifier provider; a chapter-advance post-action; a run-start initialiser.
- **Old saves** initialise lazily and deterministically from the save's seed, so a reload always produces the same org state.
  **World-level facts persist to a successor (footholds, fallen Seats, exposed institutions). Hero-level state does not** (clues, standing, suspicion, rank). A successor learns what the predecessor deliberately left: journals, documents and mentorship can *grant* clues.

### Bounded independent activity
Drift runs once a year with a derived RNG. It moves at most one foothold per region by one step and **never above a fixed cap of 2.** Stage 3 is reachable only
through player choices, and exposing a foothold reverses it. Drift only changes org state. It never queues events or forces anything.

### How the guardrails are enforced (G1–G10)
| Guardrail | Mechanism | Enforcing test |
|---|---|---|
| No game over | The org registers no loss check and no `lose` effect | Assert the set of loss checks equals the core five; a validator walks org-owned content |
| No forced story | Drift mutates only org state; it never pushes to the event queue | Run the hook 200 times and deep-compare everything outside org state |
| Nothing lost to time | Problems have no expiry. Chapter conditions may not use age, year or turn count | Validator, plus an 80-year idle-bot simulation with no chapter or problem change |
| Life stays playable | Influence effects attach only to **named** targets (one merchant, one official, one assignment), never to a whole region; price effect ≤ 10% as a starting guideline; org stage banned inside travel, join and requirement conditions | Force every foothold to maximum and assert every location, service and guild stays reachable; sim gold and XP within 10% of stage 0 |
| Story is findable | Each clue thread needs at least 3 distinct routes; each archetype (magic, martial, alchemy, smithing, beasts, generic) needs at least 2 natural sources | Validator rules; sim median age of first clue by class |
| Every problem has several solutions | At least 3 approach categories plus a generic attribute fallback; no class id in any org condition | Validator |
| Villain route does not set morality | Org join and rank effects may not touch morality, honour or a villain flag | Validator |
| Defeat is a milestone | A feat and a flag, no `win` effect in org content | Validator |

*The architect's regionwide ±2 check modifier is dropped, per the owner (D11).*

### Discovery
Clue events reuse the existing hint pattern (a condition, a cooldown, and always a free "walk away" choice) and sit in decks other systems
already emit: academies, guilds, dungeons, beasts, martial, arena, region and location decks, contracts. A clue's route (`via`) is named
explicitly, not inferred, so the validator and simulator can count it. An optional "nudge" event appears only after the hero already holds clues
and has been idle on the thread for years.

### Org defeat and the first-victory-only model
Defeat is a **legendary feat plus a flag**, not a victory. It needs **no core change**, and `endRun`'s single-victory rule stays untouched.
Feats earned after a secured victory still count towards Legacy. Conflicts to note (not to fix now): the "End my story / Live on" prompt
can invite ending a life while the organisation story is unfinished (a UI-copy fix); lives now run to old age, which inflates the years
part of Legacy; smithing's legendary-blade win needs the new flag; the GDD's "you can lose" section and acceptance row 6.2 need rewriting.

---

## 5. What happens to the existing Calamity content (review)

Reviewed from the authored content. Each of the four is a self-contained mythic threat with its own villain, a six-step counter-chain
that crosses the map, and a dungeon. None is a human organisation.

| Storyline | Reusable mechanics | Fits the Fourth Crown? | Needs rewriting | Better as | Remove |
|---|---|---|---|---|---|
| **Hollow King** (Ossian Vire, Hollow Deep) | chain steps across locations; hint events; checks with build-gated options; villain "kneel or steal" fork | No. It belongs to the Underworld and the Pale Court | Stage and escalation text ("the world ends"); the 10 hint events | **Independent legendary encounter** with its dungeon | Doom ops, stage decks |
| **Ember Tyrant** (Vharoskar, Ashen Slopes) | same | Partly: the war council in Aldermere is political (an optional touchpoint) | Stage text; the 10 hints | **Regional conflict + dungeon storyline** | Doom ops, stage decks |
| **The Hush** (drowned spirit, Mangrove Mire) | same | Partly: the quarantine can be exploited by the Ledger (an optional touchpoint) | Stage text; the 10 hints | **Ancient mystery** | Doom ops, stage decks |
| **Void Rift** (Deepwood) | same | Partly: the Chair may *study* it (an optional touchpoint) | Stage text; the 10 hints | **Ancient mystery + dungeon** | Doom ops, stage decks |

- **Reusable mechanics across all four:** the chain engine; hint events gated by a condition; the `checked`/`plain` choice helpers and the per-build
  check sources and display gates (this is the multi-approach pattern the new story needs); the shared epilogue structure; the villain
  "bargain" fork (a template for the villain route).
- **About 64 of the 94 calamity-referencing events** belong to the four storylines (10 hints and 6 chain events each). The other **about 30** are scattered
  through region, dungeon and Underworld content and mostly need only their doom effect or condition changed.
- **Shared items to remove:** the shared epilogue claiming `stop_calamity`; the single `dark_lord` win path (the per-threat bargains can stay
  as local choices); `ach_doom_survivor` (re-pointed, keeping its id).
- **A change of premise, approved (D5):** today each life rolls *one* calamity. Without the roll, all four are available in every life as optional, independent storylines.
- **Old saves:** a life with a counter-chain in progress keeps it. Finishing it grants the legendary accomplishment (see section 3).

## 6. Starting at age 10 and lifelong education

### Starting at age 10

### What is keyed on age today (verified in code)
- `COMING_OF_AGE = 16` and `DEFAULT_START_AGE = 0` (`src/core/run.ts`). A start below 16 clears the class.
- The childhood mode (`src/systems/childhood/index.ts`) allows only childhood actions, plus academy actions from age 10. Each
  childhood action takes a season from age 7. `come_of_age` is gated on 16. `birth()` assumes a newborn (parents aged 18–40
  at the hero's birth). Omens fire at ages 7 and 12.
- The "adult" age 16 is defined twice (`npcage.ts` and `social/npcs.ts`). Succession reuses the coming-of-age constant, so
  changing one silently changes who can succeed.
- Academy admission is from 10, but tier 4–5 only up to age 18, and there is an `OLDER_AGE = 25` tuition surcharge
  (`institutions/academy.ts`). Adventurer peers must be 16+.
- Innate traits have awakening windows from age 1 to 16. A start at 10 would lose the awakenings meant for earlier childhood.
- Legacy counts years from turn 0, so a life starting at 10 would lose about 20 Legacy.
- Content age conditions are rare (a handful of `age` and `ageStage` uses), so most content is unaffected.

### Recommendation
1. **A generated background at creation.** `DEFAULT_START_AGE = 10`. A deterministic *compression* step runs the existing birth
   logic and then generates the background from family and realm: modest attribute growth, a foundational education record, one or two
   revealed talents, friends and possibly a rival with relations already set, parents of plausible age, and traits whose
   window has closed. It is seeded, so the creation preview equals the result.
   **Limit:** it must land *below* the median of a played childhood (from the simulator), and grant no ranks, feats, quests or Legacy.
2. **A light "youth" rule layer for ages 10–15** replaces the childhood mode. It refuses only actions that carry adult
   *responsibility* (owning a business, court politics, borrowing, illegal contracts, arena death matches), each with a stated
   reason. Everything else is open: exploring, relationships, study, training, travel, academies, apprenticeships. Exceptions
   open by **qualification** (a matching enrolment or rank), not by age.
3. **Calling becomes optional and open-ended.** It may be declared whenever the character is ready, from 10 on, and never has to be. There is no
   age at which it is forced. The design question is what a classless life gets (resources, kit, cross-training), so that waiting is neither
   punished nor an exploit.
4. **Childhood actions:** the 0–9 actions stay for old saves. For 10 and over, the parallel `child_practice` is replaced by
   the normal `study`. Play, mentor and chores actions stay, shortened from a season to days or weeks.
5. **Constants:** one exported adult age, and a separate succession minimum age.
6. **Saves:** a new run is a creation-only change, so **no save version bump is needed for this alone.** A v11 save from a birth
   start loads unchanged: under 10 keeps the legacy actions, and ages 10–15 re-sync to the new youth layer.

**Decided by the owner:**
- **A believable background, not completed play.** Race, family, birthplace, upbringing and innate talent set starting attributes, basic knowledge,
  initial relationships, early talent development, equipment and background memories. **No ten years of generated achievements, completed quests,
  excessive experience, feats or Legacy.** Anything meaningful is earned in play. (This replaces the earlier idea of matching the simulator's median
  experience at 10: compression must stay *below* what a played childhood earns.)
- **Existing saves keep the childhood progress they actually earned.**
- **No forced calling.** A character may remain without a calling at 17 and later. The terms are distinct: a **calling** is an identity and a
  specialisation; a **profession** is work; a **talent** is innate aptitude; a **discipline** is a field of study or practice; **education** is
  institutional learning. A calling shapes, but must not restrict, wider development. How a classless life is treated by class resources, the
  starting kit and cross-training is still to be designed.
- **Legacy for the skipped years:** none credited. Legacy counts only what is earned, so a life starting at 10 simply starts with fewer years.

### Lifelong education and institution consolidation

### Today
An `Academy` is one discipline with one program: tuition, an exam difficulty, credits, courses, clubs and a capstone. Enrolment is
single and keyed by academy id, with hard-coded four academic years. Content refers to academy ids directly (conditions, flags,
service keys, decks), and graduation rank is read by magic, guilds and contracts. The player-owned academy is a separate model.

### Design
- **Divisions inside an institution.** An academy gains a list of divisions: *foundational, academy, higher, research,
  professional*. Each has its own admission routes, courses, length, qualification and training ceiling. A helper gives every
  existing academy one implicit "academy" division, so **existing content needs no edits**.
- **Compatibility key:** the academy division keeps today's keys, so saves, flags and content references keep working. Other
  divisions use a compound key.
- **Higher education has a different purpose from the academy,** not just a longer one. It offers research projects that produce
  treatises and discoveries (which already count as proof in the engine), interdisciplinary courses, access to restricted
  collections and tomes, and a teaching licence. Research appointments produce output on a salary instead of credits.
- *(Superseded for hidden talent and family standing by D42: admissions read neither; see `S12_SPEC.md`.)*
- **Admission by merit.** A yearly recruitment hook, from age 10, scores the hero on hidden talent, track ranks, attributes,
  recommendations, prestige and a little family standing. Offers arrive as letters through events. Rolls use a derived seed, so a
  reload cannot reroll them. Late bloomers enter by exam with no age cap, by rank threshold, or by a master's recommendation.
  Higher levels need a qualification, a rank or a higher exam, so a prodigy of 14 can enter.
- **No mandatory tuition of any kind** (owner decision D9). Not flat, not means-tested, not an exam fee. Admission rests on talent, potential,
  examination, qualifications, recommendations, reputation and recruitment. Optional spending (equipment, research materials, a private
  mentor, better lodging) is allowed provided it never becomes a disguised requirement. The age surcharge and tier 4–5 age limit are removed.
  A validator will assert that no admission or enrolment path requires gold.
- **Careers.** A hero post (assistant, lecturer, professor, dean later) with actions to apply, teach and research. Teaching earns
  income and prestige and produces apprentice candidates through the existing social system. Running or owning an institution
  stays with the player-owned academy.
- **Succession (D13).** A successor inherits the *world* their predecessor shaped, and what was deliberately passed on (mentorship, journals,
  research, documents, records). They do not inherit every memory, relationship, secret, faction rank or completed quest. Succession in the
  same world is distinct from beginning an unrelated new life.
- **Shared foundation, distinct roles (D15).** Eventually both use one educational foundation: courses, faculty, students, institutional
  reputation, facilities, research, mentorship and qualifications. The *responsibilities* stay separate: a student, a researcher, a professor,
  a department head, a headmaster and a founder are different jobs, and **becoming a professor must not require running an institution.**
  I recommend a shared data layer first, with the two role layers on top, and not merging the systems until that proves its value.
- **Saves:** this needs one version bump (**v12 in the architect's numbering**). Existing enrolments become the "academy" division, and
  qualifications are built from existing graduation records. Paid fees are not refunded.

---

## 7. Progression without grinding

### What the review found
- The repeat penalty applies only to *consecutive* use of the same activity. Alternating A, B, A, B avoids it. **Stagnation was the
  guard against alternation**, so once it is removed the per-season XP caps are the only bound.
- **Legitimate study is punished today.** A month with your mentor decays to 10%. Lectures and courses share one study source capped
  at 20 per season, so the Concordium's 55-XP Grand Synthesis is clipped, while real combat is capped at 40. A full-time student
  out-earns nothing; fighting is faster.
- The `study` action already scales by teacher, facility and mastery, but it uses *any* teacher you are close to, not the best one
  for the discipline.

### Proposed mechanism
- **A training ceiling**, derived, not stored. Anything that teaches (an enrolled division, a mentor, a trainer, a library, a
  tome) provides a ceiling as a fraction of the top rank. Below the ceiling, gains are full. At it they slow sharply, and above it
  nearly stop. Self-taught learning sits near 30% of top rank. Prodigy-level talent adds a rank so exceptional characters are not
  blocked. This applies only to *instruction* sources.
- **Challenge for accomplishments.** Combat, contracts, delves and discoveries are scaled by how hard they were against your rank:
  trivial work pays little, matched work pays fully, a stretch pays a little extra.
- **Repetition split.** Training actions are bounded by the ceiling and season cap instead of the consecutive-repeat curve.
  Actions that turn time into gold, meters or items keep today's strict curve. Those are the real exploit loops.
- **Remove the separate mastery factor** so rank is not slowed three times over.
- **Validation:** a simulator probe for alternation (A/B pairs), XP per season by ceiling band, and years to rank 3, 5 and top for
  academy-focused, self-taught and mentored bots. The balance claim to verify: academy students rise faster until the
  institution's ceiling and then plateau; self-taught characters plateau around 30%; combat stops being the fastest route for scholars.
- **Saves:** none needed (no new state).

---

## 8. Settlement and world design (owner principles → budgets)

### What exists today (measured from the content database)
- 22 locations: 8 cities, 5 towns, 6 wilds, 3 specials. 21 travel edges, average 1.33 slots each. 14 dungeons.
- Services per place vary from 2 (Frostford, Coralreach) to 11 (Aldermere). Today every service is just a menu entry.
  If each became its own building, Aldermere alone would need 11 interiors, which is the "crowded city" problem you want to avoid.

### Guideline budgets (flexible, not rigid)
| Settlement class | Outdoor maps | Enterable interiors | Notes |
|---|---|---|---|
| Hamlet or small town (T1) | 1 | 3–4 | Inn with tavern, a general store, one specialty or temple, one NPC home that matters. |
| Town or small city (T2) | 1–2 | 6–8 | One distinctive institution, and a reason to come back. |
| City (T3) | 2 | 9–11 | |
| Capital (T5) | 2–3 districts | 12–16, including a campus | Campuses count as one institution with several rooms. |
Decorative buildings are expected to outnumber enterable ones at least 2:1.

### The purpose test (every enterable building must pass at least one)
Gameplay (it hosts an action, service or facility). Narrative (it hosts a story beat or a recurring NPC). Social (it is where a
relationship develops). Exploration (it holds a discovery). A building that fails all four stays decorative.

### Consolidating the existing services
| Existing service(s) | Becomes |
|---|---|
| `market` + `inn` | A market square (outdoor stalls, no interior) plus **one inn-and-tavern** with the rumour board and recruiters. |
| Several `guild:*` in one city | **Minor guilds share one Guildhall** with a wing per chapter. A major guild with its own identity (Mages' Conclave, Imperial Sword Order, Adventurers' Guild) keeps a dedicated hall. |
| `arena` + `grand_arena` + `training_hall` | **One arena complex** (stands, pit, practice yard, bookmaker). |
| `academy` | **One campus**: Administration and Examination Hall, Lecture and Study halls, Library and Research wing, one discipline yard or workshop. Faculty offices, mentorship and classrooms are dialogue and management screens, not maps. |
| `forge` | Inside the smith guild or collegium where one exists; a standalone smithy only in towns without one. |
| `library` | Inside the campus where there is one. A standalone library only where the city has no academy. |
| `court` + noble business | One keep or court hall. |
| `temple:*` | One temple per city, no more. |

### Making cities different
Give each settlement a **signature**: one institution, one trade, one landmark, one reason to visit. For example, Aetherfall
(scholarship, wards, bridges), Anvilspire (forge-city in the volcano), Saltmere (harbour and counting-houses), Skaldhold
(mead-hall moots), Lumenhal (living trees). Services should **not** repeat across cities by default. A new character should
want to travel to Anvilspire for something Aetherfall cannot give. Some rooms open by relationship, employment,
qualification or story (for example, a faculty wing for professors, the Examination Board's back office).

### Scale
**There is no map-count target.** An earlier rough estimate has been withdrawn (D16). The real cost and quality of an explorable location will be
measured on the vertical slice before any plan for the rest of the world. The budgets above are guidelines, not quotas. A smaller, memorable,
interconnected world is preferred to a larger one with repetitive interiors. The world expands only after the slice is judged.

### Organisation presence (from `docs/STORY.md`)
No dedicated towns or fortresses. One new dungeon (the Lattice Vault) and at most four embedded back-rooms inside existing buildings.

---

## 9. Existing systems: retain, adapt, remove or redesign
(`src/systems/*`, lines of non-test code in parentheses)

| System | Verdict | Why |
|---|---|---|
| alchemy (1106), smithing (1398), magic (757), martial (719), beasts (1242) | **Retain** | The discipline engines. Only their XP and training inputs are touched by the progression redesign. Smithing has some calamity-linked ancient-weapon content to clean up. |
| combat (833) | **Adapt** | The resolver is a pure auto-battle. Providers and content stay. An interactive turn-by-turn wrapper is needed for the RPG (a separate topic, see the renderer notes). |
| dungeons (907) | **Retain, adapt later** | The delve state machine stays. Rooms will later map to tile maps. Discovery type `calamity` becomes `clue`. |
| institutions (1633) | **Adapt (heaviest)** | Academies gain divisions and qualifications, admission by exam, no tuition barrier. Guilds, assignments and graduation rank stay. |
| study (201), paths (204), and `core/progress.ts` | **Redesign (progression)** | Home of the training-ceiling model. |
| childhood (219) | **Adapt** | Becomes character generation backstory plus a few playable age-10-to-16 threads, rather than a mandatory mode from birth. |
| creation (384) | **Adapt** | Character creation produces the backstory state at age 10. |
| social (1382) | **Retain** | Relationships, companions, lineage, institutions founded by the player. Heavy in calamity references (lineage, bonds) that are only about the doom clock. |
| standing (893) | **Retain** | Meters, nobility, feats. The home for reputation and the new problems' gates. |
| succession (126) | **Adapt** | Apprentice heirs are currently age 16 and over. At a start age of 10 the eligibility needs a fresh look. |
| business (433) and trade (327) | **Retain** | Player-owned academy stays and connects to the new education model. |
| arena (1178) | **Retain** | Self-contained. |
| lore (171) | **Retain, extend** | The natural home for the clue graph (historical discovery). |
| *(new)* organisation system | **Build** | See the architecture sections. |

Additional specifics from the architects' reviews: **social** needs its bond-pact and lineage doom links removed; **standing**'s `mobilize_realm`
is retargeted to org influence or hidden; **smithing** loses `calamity_blades` and its legendary-blade win accepts the new org-defeated flag;
**institutions** also loses the age-based tuition surcharge and the tier-4/5 age limit; **succession** gets its own minimum age and carries the org
state. **Combat** keeps its providers and content; the new interactive wrapper is deferred to the spatial phase.


---

## 10. Save compatibility summary

| Change | Save impact |
|---|---|
| Calamity and stagnation removal | **v11 → v12** migration (see section 3). Old chains and old results preserved. |
| Starting age 10 | **None** (creation only). v11 birth-start saves load unchanged. |
| Training ceiling and challenge | **None** (derived, no new state). |
| Institution divisions, qualifications, recruitment | **v12 → v13** migration (existing enrolments become the "academy" division). |
| Organisation system | **None** (lazy, deterministic initialisation; added to the world state passed to successors). |

**The v11 fixtures have now been captured** (see section 11). Both architects proposed "v12" for their own change. They are reconciled as **v12 = removal, v13 = education.** One caveat from the
education review: **today's 12 fixture saves are all v2 adults with no enrolment, childhood or admissions**, so they cannot catch an academy
or childhood regression. **Capture new v11 fixtures with the current code before any migration work** (an enrolled student, a graduate, a
child at 7, a youth at 12, a life with a calamity chain in progress). These are the regression net for v12 and v13.

---

## 11. Dependencies and sequence

```
 0. v11 fixtures (done) ─► 1. REMOVAL + save v12 (authorized, isolated) ─► [owner review] ─┬─► 3. Life core: start at 10
                                                                                          ├─► 4. Progression + education (v13)
                                                                                          └─► 5. Organisation skeleton
 2. Renderer spike ─────────────────────────────────────────────────────────────────────┐
 3 + 4 + 5 ─────────────────────────────────────────────────────────────────────────────┴─► 6. Spatial vertical slice
```

| Step | Work | Status |
|---|---|---|
| **0** | Capture v11 fixtures from the current code, with load tests | **Authorized, done first** |
| **1** | **Removal pass and save v12**, independently committed and tested; `code-auditor` review of core and migration | **Done and accepted** |
| **2** | **Spatial technical prototype** (a compact Millbrook; see `docs/SPATIAL_APPROACH.md`) on a **separate feature branch**, not merged until the owner authorises it (D32: phone reviews only at major milestones). Distinct from the vertical slice | **Evaluation approved; prototype authorized** |
| **3** | Life core: start at 10, generated background, optional calling | Not authorized |
| **4** | Training ceiling, then academy divisions, merit admission, no tuition, faculty posts (v13) | Not authorized |
| **5** | Organisation skeleton (one Seat, one region, one clue thread, one problem with three approaches) | Not authorized |
| **6** | Spatial vertical slice (section 12) | Not authorized |
| **7+** | Expansion region by region, interactive combat, remaining Seats, Charter chapter, villain route, ascension and legacy redesign | Later |

Shared foundations (`core/**`, `schemas.ts`, `save.ts`) are edited **one change at a time by the main session**. The owner reviews after step 1.

### Foundational, slice and later
| | Foundational (needed first) | Vertical slice | Later |
|---|---|---|---|
| Engine | Removal pass, v12/v13 migrations, fixtures | Age-10 start, one exam | Remaining chapters, Seats |
| Story | `STORY.md`, guardrail tests | A first mark, one NPC thread, one problem with three approaches | Charter, Convocation, villain route |
| Education | Training-ceiling hook | One academy division, merit admission, no fee | Higher/research/professional levels, posts, owned-institution integration |
| World | Settlement budgets (guidelines) | About 10–12 maps to *measure* cost | Everything else |
| Meta | Remove clock-ascension | none | Legacy unlocks, optional difficulty |

## 12. The vertical slice (proposed; not authorized yet)

A **playable RPG**, not map movement. It uses real data: **Millbrook** (tier 1) as hometown, the road, **Aldermere** (tier 3) with the Royal Arcanum's
Examination Hall, and the **Greywood Hollow** dungeon (tier 1). About 10–12 maps, whose actual cost and quality are one of the things it measures.

It should validate, where practical, that these systems can interact coherently (not that each is final):
1. Character creation at age 10, with the generated background.
2. Player movement and mobile controls.
3. NPC interaction and dialogue.
4. Talent discovery and character progression.
5. The worldwide examination and educational recruitment (honest, no fee).
6. Exploration.
7. A representative combat encounter (a minimal interactive wrapper over the existing resolver).
8. Inventory and equipment.
9. Time progression.
10. Meaningful events and choices (reusing the existing event engine).
11. Save and load.
12. Integration between the spatial world and the existing gameplay systems.

The organisation appears only as a single, easily-missed mark. The tier-5 institutions (Concordium Arcanum, Grand Forge Collegium) come after the
slice because they need the divisions model. The world is not expanded until the slice is enjoyable and architecturally sound.

## 13. Renderer question (evaluated; implementation not authorized)

The full evaluation is in **`docs/SPATIAL_APPROACH.md`**: the state, time and save model, the renderer comparison against the owner's requirements, the map-authoring workflow and the technical-prototype scope.
**Recommendation: Canvas 2D behind a thin `WorldRenderer` interface** (a headless spatial layer owns every rule; position is the only new saved state, in `s.sys.spatial`). This **reverses the earlier lean toward Phaser**, for the
reasons set out there, and is backed by a measurement: plain Canvas 2D held 60 fps at 4x and 6x CPU throttle on a 20x15-tile scene with 30 sprites (headless, software-rendered, so real devices still need checking). PixiJS is the first fallback.

## 14. Risks and scope concerns

1. **Content volume is the real cost.** Strip and re-gate: about 167 doom effects, about 19 dead events, about 20 test files. Plus new pixel art (its
   cost is unknown until the slice measures it) and an entire authored organisation. The vertical slice exists to prove the
   approach before that commitment.
2. **Balance shifts twice.** Removing stagnation raises gains for repetitive play; the ceiling model then changes them again. Measure after each.
3. **Silent breakage.** The RNG stream (any new use of the main RNG shifts every seeded result); code that treats "no class" as "child";
   dead content gated on removed conditions; old Chronicle and End screen labels.
4. **Test debt.** About 25 tests are replaced across the work. Each must be listed in a phase report (CLAUDE.md).
5. **Feature dilution.** The organisation, education, progression, age-10 start and spatial layer are each a major system. I recommend not
   starting step 5 or 6 until step 1 is green, and not widening any system beyond the slice until the slice is judged.
6. **Schedule estimates.** The architect estimated the removal core at about a day plus tests. I would not plan on less than several days for
   steps 1–3 including test replacement and balance checks.
7. **Agent coordination.** Both architects flagged the same overlap (the stagnation test, and version numbers). Any core edit must be reconciled
   by the main session first.

## 15. Settled and open

**Settled** (see the ledger, section 1): the foundation, the fixtures, the v12/v13 split, all four legends in every life, ascension handling, no tuition,
optional calling, bounded targeted influence, background-only start at 10, selective succession, portraits for key characters, shared education
foundation with distinct roles, no map-count target, and the playable-slice definition.

**Still open**
- **Classless life design:** what class resources, kit and cross-training does a character without a calling get, so that waiting is neither punished
  nor exploited?
- **Legacy and ascension redesign:** which unlocks (backgrounds, races, origins, mentors, talents, knowledge, equipment) and what optional difficulty?
  (Deferred, by the owner's instruction.)
- **Story** (`STORY.md` §16): the Three Crowns, names, Orrin Vale and Ottilie Quill, the five resolutions, who is written first, the Lyceum link.
- **Portrait scope and art direction:** which characters, and what style, before any art work.
- **Renderer and spatial approach:** after the removal pass, the owner reviews the technical proposal.

## 16. Victory, accomplishments and legacy: what must change later (backlog for the progression redesign)

**Not started.** The owner has asked that this be identified and folded into the future progression redesign, without a rewrite now.

### What exists today (verified)
- **Nine places declare a win:** `founder_lineage` (lineage), `legendary_forging` (smithing), `primordial_bond` (beasts, and a primordial event), `sword_saint` (martial),
  `grand_champion` (arena), `throne` (nobility), `philosophers_stone` and `elixir_of_life` (alchemy), `bone_throne` (two Underworld chain events), and the villain
  bargain `dark_lord` (all four legend finales, through `darkLord()` in `src/data/legends/kit.ts`). Plus the old `stop_calamity` path (kept only for in-flight saves) and `archmage` (class path).
- **One victory per life.** `endRun(s, 'win', path)` stores a single `s.victory`, opens the end-or-continue prompt (`victoryChoice`, mode `victory`, actions
  `victory_end` / `victory_continue`), and later wins are ignored ("deeds, not new endings"). `finishRun` closes the life once.
- **Consumers of the win:** `computeLegacy` (`parts.victory` = the win path's legacy value), `recordRun` in `meta.ts` (ascension unlocks after a win; echoes: a winner returns
  as a "legend", a loss as a "ghost", a villain as a "villain"), the End and Title screens, the sim (`win` weight 100000 in `policy.ts`, win-rate metrics), and the required
  `Class.winPath` field that gives every class one signature win.

### What has to change (for the redesign)
1. **Replace "win" with accomplishments.** An accomplishment is a record `{ id, who (character), when, age, where, text, tier }` stored with the life and, for the world, in a
   history that survives succession. The existing win-path ids become accomplishment ids, so history and old saves map across.
2. **Remove mutual exclusion.** No accomplishment ends, secures or blocks another. Drop the single `s.victory`, the one-win rule and the forced end-or-continue prompt (retirement
   becomes an ordinary choice, not a gate).
3. **Reclassify the specific cases.** Legendary forging becomes an accomplishment that does not need a legend to be completed. A villain bargain becomes a consequential choice
   (abilities, relationships, reputation, corruption, standing) and is **never** a win. Defeating the Fourth Crown is an accomplishment, not a win path.
4. **Legacy, echoes and unlocks read the chronicle** instead of a single path: contributions to reputation, history and legacy progression, and unlocks such as backgrounds, races,
   origins, mentors, talents, knowledge, abilities, equipment and starting opportunities (separate from optional difficulty).
5. **Ascension** (still enemy and Legacy multipliers) is redesigned separately from legacy unlocks; successful lives must not automatically make later lives harder.
6. **Class `winPath`** stops being a required single goal. Each profession gets several independent accomplishments of its own (alchemy and blacksmithing first), so a class is
   never recognised only by finishing a legend.
7. **Historical victories are preserved** exactly: old `result.path`, `victory` and Chronicle entries keep resolving, and are read as accomplishments by the new chronicle.
8. **Simulation:** bots stop maximising `win` (the 100000 weight) and choose from personality, ambition, capability, relationships and circumstance. Win-rate metrics become
   accomplishment-coverage metrics.
9. **Succession:** the chronicle records which character did each deed. A successor sees the consequences and the records, not the credit (D21).

### Balance findings to carry into that redesign (from the removal pass)
- **Villain bargains are now frequent:** each of the four legends offers one and the bots take it (wins by `dark_lord` and corruption deaths rose). Make bargains consequences, not wins.
- **Victory frequency fell for some professions:** the alchemist (8 to 4 of 12) and blacksmith (12 to 4 of 12) relied on `stop_calamity`. They need independent accomplishments.
- **Legends take about twice as many explores** because every event pool now holds all four legends' hints. Documented, deliberately not tuned: the spatial RPG will replace abstract
  exploration frequencies with physical exploration, clues, NPCs, history and hidden locations.
- **Rounding leak:** `capped()` caps fractional XP and `gainXp` rounds afterwards, so a season cap can be exceeded by up to 2. Kept in the progression-redesign backlog.

## 17. Future architectural requirements recorded from the spatial decisions

**Not started and not part of the prototype.**
- **Calendar and time scales.** A recognisable calendar (days, hours, seasons, years, character ages), NPC schedules that follow understandable daily routines, and multiple scales of progression so nobody plays thousands of
  individual days: minutes/hours (ordinary activity), days (travel, rest, assignments), weeks (structured training), months (academic terms, long projects), longer commitments for life progression. A student can play
  individual days in detail or commit to a longer span of study, with events and decisions able to interrupt the commitment. The current 22.5-day blocks are retired when this lands.
- **Discovery-based travel.** Convenient travel only to places already discovered; consumes appropriate time; restricted where it would undermine exploration or gameplay; carriages, mounts, ships and magical transport later.
  The existing travel menu stays until then (and for the simulator).
- **Resolution-independent rendering.** Rendering resolution, camera size, input coordinates and the React layout stay decoupled; crisp pixel art on any screen size and aspect ratio; world and management screens may differ.
- **Map-authoring tools.** Evaluate visual tools (including a Tiled importer) before large-scale world production. Templates must not make interiors feel identical; important locations are distinctive.
