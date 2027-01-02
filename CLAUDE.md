# Arcane Life: project guide for Claude Code

A mobile-first fantasy life RPG, text-driven today, heading for a top-down pixel-art presentation of the same deep systems. Vite +
React 18 + TypeScript, zod-validated content, seeded RNG, registry-based engine, vitest, and a balance simulator. Design docs:
`docs/GDD.md`, `docs/SPEC.md`, `docs/ACCEPTANCE.md`, per-phase reports `docs/PHASE*_REPORT.md`. **Approved direction:** `docs/STORY.md`
(the Fourth Crown and the story) and `docs/DIRECTION_PLAN.md` (architecture, sequence, decisions). Where an older doc disagrees with those
two, those two win.

## Commands (read `package.json` before assuming others)
- `npm run typecheck` · `npm test` (or `npx vitest run <path>`) · `npm run build` (typecheck + production build)
- Simulator: `npx vite-node src/sim/cli.ts -- --bot sensible_wizard --meta all --runs 12`, then delete the `sim-out/` folder it creates.
- Content validation is part of `npx vitest run src/core/__tests__/boot.test.ts`.
- **Review kit** (development only, its own lockfile): `npm ci --prefix tools/review`, `npm test --prefix tools/review` (seeded property and
  image checks) and, after `npm run build`, `CHROME_PATH=/opt/pw-browsers/chromium node tools/review/phone.mjs`. It adds to
  `node scripts/verify.mjs` and never replaces it; run both at an integration checkpoint. `.github/workflows/game-review.yml` also runs it, with
  WebKit, on pushes to `claude/spatial-prototype`; check that run after pushing. It opens the art test map only, so it says nothing about play.
  Benchmark or screenshot differences alone never justify a gameplay or balance change.
- **Sprite Forge** (development only, pinned upstream): `bash tools/sprite-forge/setup.sh --test`; see `tools/sprite-forge/README.md`.
  `review.py` checks folders of walk frames; `tools/review/forge.mjs` imports an `eight_ways.py` join export. Neither promotes art to production.

## Architecture rules
- Systems live in `src/systems/<name>/index.ts` and export `install()`; they plug in only through `src/core/registry.ts`.
  Private run state is plain JSON under `s.sys[<name>]`. Never import another system's folder.
- Content is data in `src/data/**`, validated by zod, with types registered in `SCHEMAS` in `src/data/schemas.ts`.
- All randomness uses the seeded RNG (`chance`, `pick`, `rint`, `withDerivedRng`, `fork`): a reload must never reroll an outcome.
- Any change to saved state needs a `SAVE_VERSION` bump, a migration in `src/core/save.ts`, the version type in
  `src/core/state.ts` and `src/core/run.ts`, and tests that load an older save. Meta state migrates separately (`src/core/meta.ts`).
  **Exception (owner-approved):** purely additive, lazily initialised *private system state* under `s.sys[<name>]` needs no bump, but only when ALL of
  these hold: existing saves stay valid; missing state gets deterministic, safe defaults; existing fields and their meanings are unchanged; no existing
  progress or information is lost; save validation stays reliable; and nothing existing has to be transformed. Anything that alters an existing schema,
  meaning, required field or saved gameplay information still gets a versioned migration. The new state needs tests for: loading an older save without
  it, initialising it, saving, and reloading.
- Replace, never silently delete, a test whose behaviour the design removed; list each replacement in the phase report.
- Binding owner decisions. Items marked *(pending)* are decided but **not yet in the code**; do not assume they hold until their pass lands.
  One continuous calendar. Lives start at age 10 with a believable generated background, never a bundle of earned achievements *(pending)*.
  There is no Calamity doom clock and no stagnation, and nothing in the world may create a game over or a countdown (done: save v12). No beast feeding.
  Legacy is accomplishment-driven. Victory is secured and the life continues *(being retired: major accomplishments are non-exclusive lifetime
  records, not single win conditions; the redesign is in `docs/DIRECTION_PLAN.md` section 16 and has not started, so the code still has win paths)*.
  Defeating the Fourth Crown is an accomplishment, never a legacy win path, and never ends a life *(pending)*. The four legendary threats are
  independent storylines available in every life (done). A successor inherits the world's consequences and records, never the predecessor's
  personal credit, memories or experience (confirmed). Unique items exist once per save/life. No tuition of any kind: education is open by talent,
  examination, qualification and recruitment (done for academies: save v13). A calling is optional and never forced by age *(pending)*. Sprites are the
  standard in the explorable world and portraits are for important recurring characters only; no art assets are produced until the owner
  authorises art work. **Long-term design direction (owner, P0B):** the game retains the possibility of family relationships, marriage, biological children, adoption, apprentices, living predecessors and voluntary succession; these systems are **not authorised for implementation now** and the engine adds none of them until the owner authorises a scope. Until then the engine has no romance, marriage or children.
  **Opening (P1, approved, implemented only behind `?opening=1` for opening-test lives):** everyone who turned ten during the calendar year awakens naturally on its final night; innate awakening results are never changed by ceremony attendance, wealth or quality; existing saves keep their gameplay and receive no retroactive awakening rewards or penalties. See `docs/P1_OPENING_SPEC.md`.
  **Succession and reputation (D21, preserved):** a successor inherits circumstances (world consequences, records, documents), never the predecessor's personal reputation or credit.

## Direction and authorisation
- **The game:** a deep fantasy life RPG with the spatial simplicity and exploration philosophy of older Pokémon games. Quality and depth over
  quantity of features and locations. Settlement and building budgets in `docs/DIRECTION_PLAN.md` are guidelines, and there is no map-count target.
- **Story guardrails (G1-G13 in `docs/STORY.md`):** the organisation never creates a game over, never forces the player into the story, never
  removes content for being late, never makes ordinary life unplayable, and its long-term ambitions advance only through the player. Legitimate
  institutions (examinations, academies, guilds) stay legitimate; influence attaches to named people, merchants or decisions, never to a region.
- **Do only what the owner has authorised.** Also authorised since: UI Steps 1-3 (docs/UI_DIRECTION.md) and **calendar Phase A** (sleep action, clock `Duration` helpers, bench waiting; docs/CALENDAR_EVALUATION.md, docs/SLEEP_AND_RECOVERY.md). Also done and accepted: Bag and Character/equipment (Steps 4-5). Step 6 (Activity Log) is approved to start only after the owner's phone review of Step 5. Art direction and the asset pipeline are documented (docs/ART_DIRECTION.md) but **the representative artwork integration test is authorised and built (docs/ART_INTEGRATION_TEST.md; standalone map `millbrook_mill`, sharp is a dev dependency); full Millbrook reconstruction and large-scale artwork production are NOT authorised yet**. Calendar Phases B-D are a separate, not yet authorised project. The v12 removal pass is done and accepted. **Also authorised since:** P0A technical preparation (v12 fixtures, P1 specification, performance assessment, plaza experiment: done) and P0B (analytic plaza approach approved; measured performance experiment: done, nothing adopted; documentation reconciliation; **P1 opening foundation behind `?opening=1`: accepted by the owner's phone review**, with P1B); and **P2A-1 "The morning after"** (opening-test lives only, `docs/P2A1_SPEC.md`, approved by the owner's phone review; a dependent opening child's living costs are paid by the household). **P2A-2 "The Schoolroom"** (opening-test lives; `docs/P2A2_SPEC.md`; accepted by the owner, including the loss of the pre-awakening lesson); **P2B-1 "The Orchard Investigation"** (opening-test lives; `docs/P2B1_SPEC.md`); **P2B-2 "In front of the class"**, smallest form (`docs/P2B2_SPEC.md`: unknown open scenes dropped on load; leave to mention the finding in class). **The owner formally accepted P2B-1 and P2B-2 after a successful physical iPhone playtest**, completing the opening investigation milestone, and authorised a limited closeout (classroom timing at lesson start; leave tied to one conclusion, with withdrawal; save copy-and-paste on the hosted build), with no further phone review needed for it. The owner accepted the P2A-1 closeout and the existing model routing, aliases, delegation and audit arrangements (do not change or pin them). **First season (D38, D39; opening-test lives):** S1 "After school" (`docs/S1_SPEC.md`) **accepted by the owner at `7409a39`**; **S2 "People of Millbrook"** (`docs/S2_SPEC.md`) authorised. Routine relationship gains stop at **60** (the resulting value; authored rewards and losses unaffected); every opening child gets the same village schooling and there are no tuition or examination fees. **Extended (D40):** S3-S6 are authorised in order, then a whole-season audit (see `docs/DIRECTION_PLAN.md`); the assessment itself, academy admissions, a default New Life change, command combat, new art, Millbrook reconstruction, succession and v13 remain NOT authorised. **Phase two (D41, 2026-12-25):** coming of age and childhood boundaries, expanded childhood experiences, discipline specialisation, the World Awakening Assessment, and academy recruitment and education with the v13 migration are authorised (this supersedes the earlier exclusions of academy admissions, the assessment and v13). P2B-3 and later, command combat, the full Millbrook reconstruction, new artwork, academy expansion and dynasty simulation remain NOT authorised. **S12 (D42):** competitive academy recruitment, steps 0-5 (`docs/S12_SPEC.md`, `docs/S12_REPORT.md`): delivered; it does not extend to academy curriculum, combat, artwork, succession or world reconstruction. **S12.1 (D43):** recruitment balance, side doors, own-work rule and seat consistency (`docs/S12_1_REPORT.md`), authorised; **S12.1 was accepted at `f86f3e3`. S13 Playable Academy Life (D44): authorised, option A, the Ossuary Athenaeum only (`docs/S13_SPEC.md`)**; the other academies keep their present behaviour; no new art, combat, succession, world reconstruction, romance, marriage or children. **S13 delivered** (`docs/S13_REPORT.md`) and **accepted by the owner at `e984149`** as a functional milestone. **Authorised (D45), in order and without stopping between them: S13.1 — Academic Balance and Simulation Integrity, then S14 — Life After the Academy** (`docs/S14_SPEC.md`). **Both delivered** (`docs/S13_1_REPORT.md`, `docs/S14_REPORT.md`) and **accepted by the owner at `bf3f87a`** (D46); the current academic difficulty, graduation requirements and honours thresholds are retained. **Authorised (D46), in order and continuously: S14.1 — Adult Life Verification and Independent Paths, then S15 — Professional Identity and Advancement** (`docs/S15_SPEC.md`, reviewed by the architect before implementation). Not authorised in this batch: another complete academy, a major combat redesign, production artwork, a complete business ownership system, a broad succession reconstruction. **S14.1 and S15 delivered** (`docs/S14_1_REPORT.md`, `docs/S15_REPORT.md`) and **accepted by the owner at `30dd890`** (S14.1, and S15 as functional, with the professional balance criterion left open). **Authorised (D47), continuously: S15.1 — Professional Balance and Economic Accessibility (`docs/S15_1_SPEC.md`), then S16 — Professional Relationships, Patronage and Competition (`docs/S16_SPEC.md`), with a read-only S17 talent and mastery proposal (`docs/S17_PROPOSAL.md`). S17 is NOT authorised for implementation**, nor is a second academy, a broad combat redesign, production artwork, full business ownership or a succession reconstruction. **S15.1 and S16 delivered** (`docs/S15_1_REPORT.md`, `docs/S16_REPORT.md`, `docs/S17_PROPOSAL.md`) and **accepted by the owner at `f97c4ee`** (D48), with the independent mastery criterion left open. **Authorised (D48), continuously: S16.1 — Independent Professional Mastery, then S17 — Talent, Mastery and Exceptional Potential** (`docs/S16_1_SPEC.md`, `docs/S17_SPEC.md`), with a read-only S18 proposal (`docs/S18_PROPOSAL.md`); S18 is NOT authorised for implementation. **Binding D48 decisions:** the maximum standing threshold stays 45 provisionally (not 52) until it is known why independents cannot reach it; an independent practitioner must be able to genuinely surpass the median graduate, without diminishing graduates or forcing equal outcomes, and repetitive routine work never earns exceptional standing. Natural talent is a lasting, discipline-specific advantage (seven tiers; learning multipliers 1.00-2.40; combined advantage at comparable advanced mastery about 0/2/5/9/15/23/35%, as calibration hypotheses), never a universal damage bonus, automatic success or ceiling, never compounded unintentionally; an untrained prodigy ordinarily loses to an experienced master; all tiers may reach extraordinary mastery through legitimate achievement. Season XP gets a smooth soft cap chosen on evidence (split actions cannot bypass it); sustained meaningful practice gives a dedication benefit with no resets; failed breakthroughs teach (no failure farming); late bloomers about 8% of lives, keyed seed, one tier between ages 25 and 45, undiscovered potential never announced or leaked (it may be discovered by practising), nothing retroactive; technique variants may be shaped by aptitude but no technique is permanently birth-locked. New progression applies to opening-test lives only; earned XP, ranks, techniques, qualifications and standing are never weakened; save version 13 where safe, and no migration without presenting the requirement. **S16.1 and S17 delivered** (`docs/S16_1_REPORT.md`, `docs/S17_REPORT.md`) and **accepted by the owner at `5ef42ac`** (D49). **Authorised (D49), continuously: S17.1 — Mastery Verification and Alternative Progression (`docs/S17_1_SPEC.md`), then S18 — Standard New Life and Childhood Integration (`docs/S18_SPEC.md`), and the complete read-only design and architecture for S19 — Command Combat and the Ability Catalogue (`docs/S19_DESIGN.md`). S19 is NOT authorised for implementation** (no command combat, no replacement of the resolver, no full catalogue before creative review). **Binding D49 decisions:** the talent tiers, rates, aptitude, dedication, soft caps, trial knowledge and late bloomers are retained, with no absolute ceilings; trials are not made easier globally (alternative demonstrations of mastery instead); the current opening experience becomes the standard New Life **for newly created characters** (this supersedes earlier restrictions on the default New Life only to that extent); existing ordinary saves keep their rules, existing opening saves keep the integrated systems, nothing is generated retroactively; save version 13 if safely achievable, and a mandatory migration is explained before it is built; no forced adult profession before childhood; meaningful decisions are never answered automatically in accelerated play; no instant adult starts with invented achievements (a Quick Start is a proposal only); no production art, Millbrook reconstruction, another full academy, broad succession redesign or unrelated expansion; a physical phone review is not a delivery gate. **S17.1 and S18 delivered** (`docs/S17_1_REPORT.md`, `docs/S18_REPORT.md`; New Life is now the integrated life) and the **S19 design written** (`docs/S19_DESIGN.md`); and **accepted by the owner at `c189354`** (D50). **Authorised (D50), continuously: S19 — Command Combat and Ability Catalogue Foundation, including the first playable combat (`docs/S19_SPEC.md`)**, after an S18 closeout (held-debt notice; accelerated-childhood taps). Binding: recorded-command replay, proven deterministic before dependent work; existing lives keep the old resolver and are never converted; save version 13 if safe; enemy moves are not revealed by default; no bloodlines, birth generation, custom spell creation, another academy, production art or unrelated expansion; no routine phone review. **S19 delivered** (`docs/S19_REPORT.md`) and, with the S18 closeout, **accepted by the owner (D51, 2026-12-28)** as the functional development baseline: combat was personally tested and functions; the balance concerns stay open and acceptance does not mean combat is polished or balanced; new lives fight by command, existing lives keep the old resolver. **The current authorisation is D51, in the next section; where anything in this section or elsewhere conflicts with it, D51 wins.** *History (superseded by D51 where it conflicts):* the *spatial technical prototype* on its own
  feature branch (`docs/SPATIAL_APPROACH.md`, section 8; scope below), and nothing else. The prototype is **not merged** into the stable working branch until
  the owner authorises the merge (a major integrated milestone, so a phone review is then appropriate). **Not authorised:** a renderer library (Canvas 2D is approved, PixiJS only if a need is demonstrated),
  the full vertical slice, full-world maps, final art, a calendar redesign, the age-10 character-creation redesign, the education expansion, interactive
  combat, the Fourth Crown, the victory/accomplishment redesign, full fast-travel. The owner reviews each stage before the next begins.
- **Prototype scope (strict):** one compact Millbrook settlement with placeholder tile art; one enterable inn; movement, collision, interior/exterior
  transitions; tap and D-pad controls; the four existing Millbrook NPCs with simple deterministic schedules; dialogue through existing events; the inn
  calling `rest`; the market calling the existing merchant actions; saving/loading spatial position; compatibility with existing saves; the menu UI and
  simulator keep working. Renderer state is presentation only: `RunState` is authoritative for position, NPC state and time.
- Foundational work comes before the vertical slice, and the slice before expansion. Distinguish them in plans and reports.

## Current authorisation: D51, the living Millbrook milestone (owner, 2026-12-28)
Four parallel threads (art, world, systems and interface, quality) and one integrator, the project coordinator. **Authorised:** creating
`claude/systems-ui-development`; updating this file, the ownership checker and coordination documents; integrating the approved artwork into the
playable Millbrook; **reconstructing Millbrook toward the approved composition reference** (`docs/ART_DIRECTION.md` section 9); new local
activities, NPC interactions, errands, discoveries, small mysteries and supporting locations; equipment, interface and usability improvements;
supporting engine changes within this scope; automated testing and QA; integrating completed, verified branches into `claude/spatial-prototype`;
updating the private playable build. **Not authorised:** any change to `main` or stable, a public release, paid services, destructive operations,
or an unrelated major phase. This lifts the earlier exclusions of Millbrook reconstruction and of art work within this scope; approved source
artwork is still never replaced or edited, and no renderer library or third-party upload is allowed.

**Goal:** Millbrook that players explore because they want to: personalities and relationships, activities, discoveries and secrets, local work,
environmental interaction, visual immersion, meaningful rewards and consequences, reasons to revisit. No restriction on time simulation, no
mandatory daily chores, no repetitive grinding. Work proceeds without further routine approvals; consequential design decisions and real blockers
go to the owner. Missing artwork never halts other work and visual quality is not lowered to go faster.

**Models:** Opus for coordination, architecture, complex reasoning and high-risk review; Sonnet for the four threads; Haiku for routine support.
The coordinator sets each thread's model when it starts it; the routing below governs delegation inside a thread.

## Physical phone reviews (owner, standing)
**No physical phone testing is to be requested until artwork and playable content are substantially better (owner, 2026-12-28).** Routine physical phone review is **not** required between implementation milestones, and its absence never blocks authorised work. Claude Code owns routine quality assurance: automated regression tests, browser gameplay verification, mobile viewport and orientation checks, touch verification, screenshot and visual review, save-compatibility and progression tests, and independent audits where appropriate; improve reusable regression coverage when proportionate. Record the limits of simulated testing honestly and never claim a physical device was used when it was not. Ask the owner for a phone review only for: major integrated playable milestones; substantial visual or control redesigns; major alpha, beta and release candidates; or a device-dependent defect the available tools cannot diagnose. Owner authorisation is still required for major development phases, consequential design decisions, major scope changes, final art acceptance and releases; routine implementation decisions are made within the authorised scope.

## Development workflow (owner, 2027-01-02; supersedes conflicting workflow rules)
Applies to every current and future session, including automatic continuations and restarted work. Approval restrictions, game design
requirements and quality standards are unchanged.
- **Build first.** The owner's Claude usage goes to building and integrating the game. Management conversations stay minimal (target: under 5%
  of Claude usage) and do not routinely poll, inspect or summarise work.
- **The lead development session** owns the approved queue, assignments, implementation, testing, fixes and routine decisions. Carry the next
  approved item forward without waiting for a management round trip. One owner per task. Keep specialist agents where they help.
- **Substantial batches.** Run focused checks on newly implemented work and the full verification once per integrated batch, not once per small
  slice. Do not rerun completed checks or repeat audits and simulations already covered. CI (the Game review workflow), save compatibility,
  independent review of high-risk changes and the other safeguards stay.
- **ChatGPT** handles independent technical review, comprehensive milestone testing where supported, research and benchmarking, balance analysis,
  design advice, development oversight, long-term simulation analysis and visual quality review. Send it one short update per meaningful
  checkpoint or genuine blocker on GitHub issue #2: commit, changes, test evidence (link what exists), unresolved risks, next step. Continue
  independent work while waiting; silence is not approval.
- **Report to the project chat** only for a finished milestone, a failure that cannot be cleared, or a decision only the owner can make.

## Owner decisions of 2027-01-02
- **Hero V8** is adopted as the standard hero artwork and movement template (keep its proportions, appearance and animation).
- **The repository stays public (settled, owner, 2027-01-02).** The owner accepts public access to source code, original artwork and
  development materials. Do not recommend making it private, do not ask again, and do not delay or restrict any approved work (V8 and new
  artwork included) because of visibility. This supersedes every earlier instruction to keep new artwork private or unpublished. Never change
  visibility without the owner's explicit authorisation. Keep protecting credentials, API keys, personal information and other genuinely
  sensitive data (including save contents and private build links), and keep GitHub protections in place. Raise it again only if the owner
  does, or for a new, specific security vulnerability.
- **Interior artwork (Brief 2, inn and schoolroom):** integrate, evaluate independently and report visual defects.
- **Antagonist organisation, first limited implementation authorised:** a small local operation connected to Millbrook; one identifiable agent
  with personal motivations; evidence discoverable through ordinary exploration; several ways to investigate or respond; a consequence that
  persists; a connection to a larger organisation elsewhere. No doom clock, no mandatory participation, no failure through inactivity, no story
  lost by ageing, no automatic morality; leave room for infiltration, cooperation, betrayal and opposition, and keep apprentice succession and
  indefinite play. Do **not** define the whole organisation, its leader, ideology or final storyline without further creative review.

## Figma (owner, 2027-01-02)
Figma is connected (free Starter plan, View seat) for interface design, visual references and implementation. ChatGPT remains design advisor,
art director and independent quality reviewer; Claude implements, preserving the existing architecture and functionality.
- Never start a paid subscription or purchase, and do not use Figma's AI generation tools (they draw on credits).
- Read calls are limited (Figma lists up to 20 a month, shared by every thread), so the systems and interface thread owns Figma use: read a
  design only when the owner or ChatGPT supplies a specific link, take what is needed in one pass and save it in the repository.
- Designs are references to adapt. Development never waits for them unless the owner says so.

## Parallel development (owner, 2026-12-28)

Four project threads work on their own branches: art (`claude/art-development`), world (`claude/world-development`), systems and interface
(`claude/systems-ui-development`) and quality (`claude/quality-assurance`). The project coordinator is the sole integration authority into
`claude/spatial-prototype`. **`docs/PARALLEL_DEVELOPMENT.md` is binding for ownership, synchronisation, handoff and testing**; a thread pushes
only to its own branch and edits only its own files. The model routing and delegation policy below applies inside each thread.

## Working rules (owner-approved)

Full text is the owner's message; this is the standing short version. CLAUDE.md, `docs/DIRECTION_PLAN.md` and the specs stay authoritative; the only coordination documents are those named under Parallel development.
1. **Acceptance criteria before code.** Before any task, write what "done" means in terms the owner can check: what the player sees or can do, and the edge cases that must hold (death mid-run, empty inventory, first run with no meta progress, and so on). If the spec is ambiguous, take the most likely reading and say which; ask only when the choice is consequential (D51). Never pick an interpretation silently.
2. **Reproduce before fixing.** For bugs, reproduce the failure and confirm it is the cause before changing code. Never weaken or edit a test just to make it pass; if a test looks wrong, tell the owner why.
3. **Current state.** `docs/DIRECTION_PLAN.md` opens with a short "Current state" section (phase/task, checks passed, checks remaining or unverified, decisions and whether approved, exact next action). Read it first every session and confirm the code still matches before continuing; update it before ending a session or stopping partway.
4. **Failures change the approach.** If the same error returns after two attempts, stop retrying: record what each attempt ruled out, then change approach or bring the owner a blocker (what fails, what was tried, what is needed).
5. **Honest reports.** Every report ends with: what changed, which checks were actually run and how, and what could not be verified, especially anything needing a real playthrough. Passing tests is not "the game works"; say which one is meant.
6. **Regression cases.** Keep a small core set (a normal run, death with meta-progress carryover, save/load mid-run, a fresh first run) and re-check them after any significant change. When a real bug slips through, add a scenario that would have caught it.

## Collaboration with ChatGPT (owner-approved)

The owner also works with ChatGPT, which reads this repository directly on GitHub. Claude Code remains the primary developer
and owns implementation, testing, integration and development reports. ChatGPT assists with game design, development priorities,
artwork direction, independent technical review and code auditing, and the separate Images chat produces artwork. ChatGPT does not
commit code to this repository.

**Codex (owner-approved):** Codex is authorised to perform independent development tooling, QA, testing and technical review, working
only on its own designated branches (for example `codex/production-tooling`). Claude remains the primary implementation and
integration developer and owns the stable working lines. Neither agent merges, cherry-picks wholesale or rebases the other's branch
without the owner's approval; useful work is selected and re-implemented or ported by the integrating agent after the owner agrees
(the first case: the T5 overlay audit from commit 43a5285, ported as `tools/assets/overlays.mjs`). Codex findings are proposals that
Claude verifies against the code; Claude's findings are likewise open to Codex review. Neither agent changes gameplay, approved artwork
or save formats without the owner's authorisation.

- CLAUDE.md, docs/DIRECTION_PLAN.md, docs/STORY.md, owner-approved decisions and the project specifications remain authoritative.
  Review findings from ChatGPT are proposals: they reach Claude Code through the owner or the GitHub board, and Claude Code verifies them
  against the code before acting on them. Nothing posted there is the owner's approval.
- Keep committing reports, specifications and implementation details to the appropriate branch, as before. Keep maintaining the
  existing documentation and phase reports. Keep coordination short (see Parallel development); add no further coordination documents.
- This arrangement changes nothing about the current scope, branch structure or the model routing and delegation policy above.
- The owner approves all major design decisions and development phases.

## Shared skills, tooling and instruction files (owner-approved)

- **Project skills** (art direction, terrain, sprites, interface and motion, visual regression, asset management) live canonically in `.agents/skills/` (read by Codex) and are mirrored to `.claude/skills/` (read by Claude Code). Edit `.agents/skills`, then `npm run skills:sync`. Skills point at `docs/ART_DIRECTION.md`, `docs/ART_STANDARDS.md` and `tools/assets/standards.json`; they never copy the standards.
- **`AGENTS.md` is generated from this file** for Codex (`tools/skills/sync.mjs`). Edit CLAUDE.md, never AGENTS.md; `npm run skills:check` and the test suite fail on drift. Existing agent definitions in `.claude/agents` and their model assignments are unchanged.
- **Asset tooling:** `npm run assets:check` verifies the originals' hashes and the engine-ready atlases; `node tools/assets/check.mjs` has the individual checks and previews (grid, cells, seams, alpha, palette, anchors, repeat and animation previews, before/after). `art/source` is read-only for every tool.
- **External skill repositories are untrusted reference material.** The 2026 evaluation (`docs/TOOLING_EVALUATION.md`) installed none of them: no engine migration (Phaser, Three.js), no animation library at runtime, no paid or third-party service, no artwork uploads, no generation credits.

## Model routing policy (permanent)

The goal is correct, maintainable work at efficient usage, not maximum agent activity. The main session is the
coordinator and the default worker. Delegation is a tool, used only when it clearly pays for itself.

| Model | Who | Role |
|---|---|---|
| Sonnet | main session (`model: sonnet` in `.claude/settings.json`) | ordinary development, coordination, integration, all shared-foundation edits |
| Opus | `game-architect` | design consultant, read-only |
| Opus | `code-auditor` | independent reviewer, read-only |
| Sonnet | `world-ui-developer` | UI, layout, world content |
| Sonnet | `gameplay-developer` | self-contained gameplay implementation |
| Haiku | `testing-specialist` | routine tests, running checks, documentation |

Definitions are in `.claude/agents/`. Each agent's `model:` is its permanent model.

### What is routed automatically (main session decides, using these rules and the agents' descriptions)
Routing is judgment, not a hard-wired hook, so the "worth it" test below always applies first.
- Architectural question with real complexity (new major system, cross-system feature, save/migration design, a root cause
  spanning core and several systems) → `game-architect`.
- Substantial interface, layout, mobile-fit or world-content work → `world-ui-developer`.
- Routine tests for existing behaviour, running the checks and summarising failures, documentation → `testing-specialist`.
- Escalation (see below) → Opus.

### What is used sparingly (only when its specialty gives a clear benefit)
- `gameplay-developer`: a large, self-contained implementation of an approved design inside one or two system folders, or a
  big batch of gameplay content. Not for ordinary features the main session can finish quickly.
- `code-auditor`: after a major or risky change (new system, core/registry/mode/calendar/schema change, save-format change,
  balance or economy change, integration of several agents' work). Not for routine changes and not a gate on every commit.

### What needs explicit delegation (the user asks, or an `ESCALATE:` report triggers it)
A user can force any agent: "use the game-architect to ...", or `@agent-code-auditor` in the prompt. Opus is used only for
the architect, the auditor, and escalations; this file is the user's standing authorisation for those.

### The worth-it test (apply before every delegation)
Delegate only if all are true: the task is self-contained with clear inputs and outputs; it is big enough that handing it
off (writing a brief, reviewing the result) costs less than doing it, or it needs an independent perspective, or it keeps
bulky output out of the main context; and the files it will touch can be named up front. Otherwise do it in the main
session. Never delegate a quick fix, a one- or two-file edit, a test the main session is already writing, or anything that
depends on context only the main session holds. Prefer sequential work when tasks depend on each other.
At the start of a major task, say in one or two sentences which agents (if any) will be used and why. Do not ask permission
for ordinary delegation; do ask the user for a consequential architectural decision or conflicting requirements.

### Briefing an agent
Agents start with no memory of this conversation. Every brief states: the goal and why; exact files it MAY edit; files it
must NOT edit; the existing APIs and conventions to follow (point at a neighbouring file); acceptance criteria; the
commands to run to verify; and the report format.

### Parallel work
Run agents at the same time only when the tasks are genuinely independent, their editable file sets are disjoint and are
named in the briefs, the results integrate without conflict, and parallelism saves real time. At most about three at once;
never all five because they exist. Shared foundations (`src/core/**`, `src/data/schemas.ts`, `src/core/save.ts`, `package.json`,
build config, `CLAUDE.md`, `.claude/**`, `docs/STORY.md`, `docs/DIRECTION_PLAN.md`) are edited only by the main session, one change at a time. If two tasks would touch
the same file, run them one after the other, or give one of them `isolation: "worktree"`. Read-only agents (architect,
auditor) may run alongside a writer. Path boundaries are instructions, not technical locks, so verify them in review.

### Major new systems
1. Consult `game-architect` when the complexity warrants it (not for every new feature).
2. The main session reviews the design, resolves open questions (asking the user for consequential ones), and approves it.
3. Implement it: the main session, or `gameplay-developer` / `world-ui-developer` for self-contained parts with disjoint files.
4. `testing-specialist` writes and runs the routine tests and updates the docs; the main session writes the tricky tests.
5. `code-auditor` reviews particularly significant changes only. Do not require Opus review for minor implementations.

### Review before integrating (always)
Delegated output is a proposal. The main session reads `git diff`, checks that only the permitted files changed, runs
`npm run typecheck` and the relevant tests itself, and spot-checks behaviour. An agent saying "tests pass" is not evidence.
Reject or redo work that strays outside its brief, weakens a test, or touches a shared foundation. Only the main session
commits.

### Escalation to Opus
Subagents cannot call other agents, so they end their report with an `ESCALATE:` line and the main session routes it.
Escalate instead of retrying when: a Sonnet or Haiku agent (or the main session) has failed twice at the same problem; the
root cause spans several systems or the core; the work involves save/migration design or a core contract; or a test failure
cannot be classified as a test mistake or a product bug. Route design and diagnosis to `game-architect`, review to
`code-auditor`; when Opus must itself implement a hard fix, spawn `general-purpose` with `model: "opus"`. Give it the failing
output and what was tried.

## Verifying which model an agent really used
- Configured model: `grep -H '^model:' .claude/agents/*.md`; interactively, `/agents` lists every agent with its model.
- Actual model per run: `python3 .claude/scripts/agent-models.py` (newest session) reads Claude Code's transcripts, which
  record the model on every API message. Ignore an agent's own claim about what model it is.
- Agent files are read when a Claude Code session starts: a session that was already running does not see agents added to
  disk afterwards (observed), so restart Claude Code after creating or editing them.
- `CLAUDE_CODE_SUBAGENT_MODEL`, if set in the environment, overrides every agent's `model:`; it should stay unset.
