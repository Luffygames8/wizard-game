# Proposed amendments to the authority documents (P0A): FOR OWNER REVIEW, NOT APPLIED

**Nothing in this file is canon.** CLAUDE.md, `docs/DIRECTION_PLAN.md`, `docs/STORY.md`, `docs/GDD.md` and `docs/SPEC.md` are unchanged by this work. Each item shows the current text, the conflict with the Phase XIII design package, a proposed edit and its status:

- **RECONCILE** = the owner already approved the direction (a numbered decision in DIRECTION_PLAN); the older text simply lags. Low risk.
- **DECIDE** = the package proposes something the owner has *not* yet decided in the repository. The proposed edit is written so it can be adopted or discarded; **unresolved design questions are not stated as canon**, and each edit says what it does and does not decide.
- **CODE** = the documents are right and the code disagrees; no document edit, listed so it is not lost.

Edits that change CLAUDE.md or `.claude/**` are made only by the main session after approval, then `npm run skills:sync` regenerates `AGENTS.md` (never edited by hand).

## A. CLAUDE.md

| # | Current text (CLAUDE.md, "Binding owner decisions") | Conflict | Proposed edit | Status |
|---|---|---|---|---|
| A1 | "No romance, marriage or children." | The package's family, adoption, apprenticeship and succession design (Phase VI/VII, master design section 09, labelled *Decision*) | Replace the last sentence with: "Romance, marriage, children and adoption are proposed future design (*pending*, owner review of scope; not authorised for implementation). Until the owner states a scope, the engine adds none of them." This records that the direction is under review **without** deciding its scope (the review recommended adoption and apprentice succession first). | **DECIDE** (scope: none / adoption + apprentices / full) |
| A2 | "Lives start at age 10 with a believable generated background ... *(pending)*" | None. The new design adds the **year-end awakening** at ten | Append: "A cohort awakening at the year's end for everyone who turns ten that year *(proposed; see docs/P1_OPENING_SPEC.md)*." | **DECIDE** (adopt the awakening premise) |
| A3 | "Succession ..." (successor inherits the world's consequences and records, never personal credit) | The package adds a **living predecessor** and a planned handoff at ten; code today succeeds only after death and from apprentices aged 16+ | Add: "A living predecessor and a planned handoff are proposed future design (*pending*)." No change to the confirmed rule. | **DECIDE** |
| A4 | "Authorised now:" list | The P0A work (fixtures, specification, performance assessment, plaza experiment, proposals) is authorised as technical preparation | Append one line: "P0A technical preparation (v12 fixtures, P1 acceptance specification, performance assessment, isolated plaza experiment, proposed amendments): done, awaiting review. P1, P2, combat, new artwork, world reconstruction remain **not authorised**." | **RECONCILE** (records what the owner authorised) |
| A5 | "Not authorised: ... interactive combat ..." | The package proposes a command step | No change. Keep "not authorised". The package's own recommendation is a separate spike. | none |
| A6 | Collaboration section | Package section 16 repeats the Claude Code / Codex / ChatGPT / Images division | No change needed (already recorded). | none |

## B. docs/STORY.md

| # | Current text | Proposed edit | Status |
|---|---|---|---|
| B1 | line 49: "Binding owner decisions that remain: unique items exist once; no romance, marriage or children; no beast feeding." | Same wording as A1 ("... romance, marriage, children and adoption: proposed future design, scope under owner review; none implemented"). | **DECIDE** |
| B2 | §7 / G4 / G5: no important NPC removed by elapsed time; nothing lost for being late | The package's "Isaura can age, die or be replaced" (Phase XI v2 section 14) | Add under §7 a note: "Within a single life no important NPC is removed by the passage of time. Whether a regent can age or be replaced **between lives** is an open owner question." Do not adopt the package's wording as canon. | **DECIDE** |
| B3 | Geography / region names in §13 (legend homes) | The package's four-continent, 24-settlement atlas does not contain the four legend homes | No edit now. Record as an open item in DIRECTION_PLAN (D-ledger "open questions") rather than in STORY. | **DECIDE** |

## C. docs/DIRECTION_PLAN.md

1. **Current state** (top section): replace the "paused / awaiting review" lines with the P0A summary once the owner accepts this work: fixtures committed, specification written, plaza experiment results, performance assessment, **exact next action: owner decisions listed in the P0A report**. **RECONCILE.**
2. **Decision ledger**: add the following rows as **PROPOSED (not decided)**, each with an explicit owner-decision marker so they cannot be mistaken for canon:

| Proposed ID | Statement | Source |
|---|---|---|
| D25 | Year-end cohort awakening at ten (birth-year cohort; exactly once per person; reveals, never rerolls, birth talent). Awakening age, adult age and succession age are three separate constants. | package §05, P1 spec |
| D26 | The seven talent tiers keep their stored indices 0-6; the display names of tiers 6 and 7 are open (the package's "Legendary / Mythical" collides with existing uses of "legendary"). | package §05; design review |
| D27 | Family scope (see A1). | package §09 |
| D28 | Living predecessor and handoff (see A3). | package §09 |
| D29 | Currency: gold stays through the first milestone; copper is a design unit to be decided after item repricing is measured. | package §10; design review |
| D30 | Interactive combat is a separate `command` resolver mode for new content, developed and tested in its own phase; the existing auto-battle is not replaced. | package §06; technical review |
| D31 | First playable milestone: "The Night and the Orchard" (owner-agreed in principle; scope still to be authorised phase by phase). | owner message, P0A |

3. **§6 recommendation 2 (youth rule layer for ages 10-15):** mark as a **prerequisite** of any playable week at ten. **RECONCILE** (it is already recommended; this changes its priority).
4. **§16 and §15 open items**: add the package's open questions that this review found (geography canon, talent odds 20-100x difference between code and workbooks, protection formula missing, the two Millbrook plans, the Dov name collision with `hl_arena_master_dov`). **RECONCILE** as an "open questions" list; none decided.
5. **D9 (no tuition)** is approved but the code still charges tuition (`academy.ts`); **CODE**, tracked in TECH_BACKLOG, not edited here.

## D. docs/GDD.md and docs/SPEC.md (outdated against approved decisions)

These two predate the approved direction (CLAUDE.md already says "where an older doc disagrees with STORY and DIRECTION_PLAN, those two win"). Proposed minimal edit: **one banner at the top of each**, no rewrite:

> "Superseded where it disagrees with `docs/DIRECTION_PLAN.md` and `docs/STORY.md` (for example: lives start at age 10 (D12), no tuition (D9), lifetime accomplishments (D19), selective succession (D13), the Calamity removed (D1). 'No romance' below is under owner review; see PROPOSED_AMENDMENTS_P0A)."

Affected lines found: GDD:172, 231, 412; SPEC:248, 454, 544. **RECONCILE.**

## E. Code that contradicts approved documents (listed, NOT changed)

1. `systems/succession/index.ts:21-22,70-80`: a successor inherits 50% of the predecessor's standing/reputation meters and relationships. D21/D13 say a successor inherits the world's consequences and records, not personal standing. Either the code or D21's wording is wrong: **owner question**.
2. `systems/institutions/academy.ts`: tuition and an older-student surcharge are still live (D9).
3. `systems/childhood/index.ts:84`: a generated parent can be 18 for a ten-year-old (see P1 spec F1).
4. Victory paths (D19/D20) remain in code until the section 16 redesign.

## F. What these edits deliberately do NOT do
They do not adopt copper, the T6/T7 names, five origins, the power ladder, the atlas geography, the 100-named-peers requirement, the family design or the command combat contract. Those remain open decisions listed in the P0A report.
