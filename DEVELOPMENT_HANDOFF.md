# Arcane Life: development handoff to direct Claude Code

Written 2027-01-02. Development moves from a Claude "project" (a coordinator and several lane threads) to **direct Claude Code sessions**.
This is a change of infrastructure, not a redesign, restart or reduction in scope.

**A direct session replaces the project coordinator and every lane thread.** It is the sole development lead and integration authority. It may
use the specialist subagents below when useful. Run one lead session at a time.

Development is **paused** until the owner starts such a session and asks for work.

## 1. Where things are
- Repository: `Luffygames8/wizard-game` (public, by settled owner decision).
- Development branch: **`claude/spatial-prototype`**. Latest code commit: **`eff97d1`** (later commits are documentation and art sources only).
- Save format: version 13.
- Do not touch `main` (an old build; a push there deploys GitHub Pages) or stable `claude/gifted-planck-6qmw2c`, and do not merge into either
  without the owner's explicit authorisation. `codex/*` belongs to Codex. `claude/art-development`, `world-development`,
  `systems-ui-development` and `quality-assurance` are fully merged and retired. Other old branches are history; delete nothing.
- GitHub issue **#2** is the channel with ChatGPT. Issue #3 was the lane board and is retired.
- The owner's private repository `Luffygames8/ai-memory` holds a cross-session record. If it is attached, read its `AGENTS.md` and `Arcane.md`
  only, add a short note after meaningful milestones, and never copy its contents into this repository.

**Playable build.** The owner plays a private single-file build of `eff97d1`, published as a private claude.ai artifact (the link is not
recorded here; ask the owner). To rebuild: `node scripts/build-single-file.mjs <out>/index.html`, add
`<meta name="claude:search" content="...">` after the title, and publish the one file as a private artifact, updating the existing one if the
session can. Update it only at verified milestones.

## 2. Read first, in this order
1. `CLAUDE.md` (rules, owner decisions, authorisation, model routing).
2. This file.
3. `docs/DIRECTION_PLAN.md` (architecture, decisions, long-range plan; "Current state" at the top) and `docs/STORY.md` (narrative, antagonist
   guardrails G1-G13). `docs/GDD.md` and `docs/SPEC.md` are older; where they disagree, the newer documents win.
4. As needed: `docs/WORLD_ACTIVITIES_SPEC.md` (what there is to do now), `docs/ART_DIRECTION.md`, `docs/ART_STANDARDS.md`,
   `docs/UI_DIRECTION.md`, `docs/UI_FIGMA.md`, `docs/handoff/{qa,ui,art}.md`, `art/briefs/`, `docs/S19_SPEC.md` (command combat),
   `docs/TECH_BACKLOG.md`.

## 3. Vision and requirements
An original, mobile-first, top-down fantasy life RPG where the player genuinely lives in a fantasy world: the depth of a life simulation with the
spatial simplicity and exploration of older creature-collecting RPGs.

Preserve: open-ended progression; meaningful childhood and education; academies and higher education; talent and individual potential; many
professions and disciplines; martial and magical development; beast bonding; crafting and alchemy; exploration and discovery; relationships and
reputation; meaningful choices; a persistent world; long-term and post-victory life; apprentice succession and historical records. No doom
clock and no forced stagnation. Players pursue their own life, and no major content is lost because time passes. The persistent antagonist
organisation has bounded independent progression and advances its ambitions only through the player. Do not trade these for short-term
convenience.

**The problem to keep solving (from the owner's own play):** standing still and simulating time could feel more rewarding than playing, and
Millbrook lacked activities, art, discoveries and reasons to explore. The priority is an enjoyable, attractive, engaging game, delivered as
improvements a player can feel. Do not punish time simulation or remove conveniences to force exploration; avoid chores and filler.

**Controls and interface:** phone first, portrait and landscape; D-pad plus A/B with tap-to-walk; few taps; large-text option; readable at
320 px wide. **Art:** late-handheld-era pixel art, elevated three-quarter view, crisp edges, warm natural colours, 32x32 terrain, about 32x48
characters, forest-green, ivory and antique-gold interface. **Hero V8** is the approved hero and movement standard (`art/source/hero_v8/`).

**Relationships, family, succession:** the design keeps romance, marriage, children, adoption, apprentices and living predecessors possible, but
the engine has none of romance, marriage or children and none is authorised. A successor inherits world consequences, never the
predecessor's personal reputation or memories.

## 4. Authorisation and restrictions
`CLAUDE.md` is authoritative. In short: the living-Millbrook milestone (D51) and the 2027-01-02 decisions are authorised (hero V8, Brief 2
interiors, a first limited antagonist piece, Figma as a design reference). The owner approves major design decisions, new development phases,
major scope changes, final art and releases. No paid services, credits or purchases; no destructive operations; no public release. Never commit
credentials, personal information, save contents or private links. The repository stays public; do not raise that again.

**Playtesting:** do not ask for physical phone tests of small changes. The next one is warranted only when art, Millbrook content and
presentation are substantially better and the build is stable.

**ChatGPT** (design director and advisor, comprehensive QA and independent technical reviewer) reads the repository and answers on issue #2; it
does not commit and does not approve for the owner. After each meaningful checkpoint post one short comment: commit, changes, test evidence,
unresolved risks, next step, questions. Never say it reviewed something unless its reply is there. Keep working while waiting.

## 5. Architecture and working rules
Vite, React 18, TypeScript, zod-validated content in `src/data`, seeded RNG, registry-based engine (`src/core/registry.ts`), systems in
`src/systems/<name>`, Canvas 2D world renderer in `src/ui/world`. `CLAUDE.md` "Architecture rules" covers saves and migrations: any change to
saved state needs a version bump and migration, except purely additive private system state under its stated conditions.

## 6. Agents, skills, models
- Agents in `.claude/agents/`: `game-architect` and `code-auditor` (Opus, read-only), `gameplay-developer` and `world-ui-developer` (Sonnet),
  `testing-specialist` (Haiku). Routing and escalation: `CLAUDE.md` "Model routing policy". Default to Sonnet; use Opus for architecture, save
  migrations, hard investigations and high-risk review; Haiku for routine support. State the model when delegating, and never claim a model
  switch that was not verified.
- Skills: `.agents/skills/` (edit there, then `npm run skills:sync`).
- Tools: `tools/review` (review kit), `tools/sprite-forge` (development only, never promotes art), `tools/assets`, `tools/team` (old lane
  checker, no longer needed).

## 7. Quality assurance
- `npm run typecheck`, `npm test`, `npm run build`, `npm run skills:check`, `npm run assets:check`.
- `node scripts/verify.mjs`: everything, 29 steps, about 43 minutes; run it in the background and once per batch. `--only=a,b` reruns named
  steps. Stop stale `vite preview` servers first; timing checks can fail on a loaded machine, so rerun idle before treating one as a bug.
  Editing the tree while it runs makes it exit non-zero with a warning although steps pass.
- After pushing, check the GitHub "Game review" run (`.github/workflows/game-review.yml`: Chromium and WebKit).
- Review kit at integration checkpoints: `tools/review/README.md`.
- Chromium and Playwright are preinstalled in Claude Code cloud containers. Nothing there is a physical device; say so in reports.

## 8. State of the game

**Working:** a New Life from age ten through childhood, awakening, schooling, sixteen, assessment, academies (one playable), professions,
command combat, talent and mastery; a walkable Millbrook and east road; townspeople with jobs, trust, stories, customs, later-life matters and
successors; town apprenticeship to heir; saves with migration and copy/paste transfer.

**Baseline, the last 48 hours:** V8 hero and Brief 2 inn and schoolroom art; children drawn shorter; inn evenings, finds that training opens, a
child who stays behind at school, townspeople remembering choices; the first antagonist piece ("A careful hand"); yearly customs, later-life
town stories and weighty matters spread over a long life; betrayal, town-extinction, succession and blocked-storage fixes; restyled menus,
title and end screens, large text, small-phone fixes. Verified at `eff97d1`: `verify.mjs` 29 of 29; 2,092 unit tests.

**Partial or experimental:** one of several academies is playable; villagers are recoloured stand-ins (trial sprites only behind `?hd=1`);
older towns are lists, not maps; the antagonist organisation is one local piece. **Planned, not started:** accomplishment and victory redesign
(DIRECTION_PLAN section 16), the wider organisation, spellcraft and further abilities, more academies, family systems.

**Not independently reviewed:** the schoolroom child and townspeople's remarks batches (remarks also had no touch run); ChatGPT has not yet
answered the checkpoints on issue #2 for the 2027-01-02 builds.

**Known bugs and limits:**
- A town pupil's closeness drifts to zero over about six years with nothing prompting the player.
- Quiet years after about 50; late-life matters cluster between 50 and 80, and some wording about the pupil's age is wrong.
- Equipping costs 15 minutes and children cannot equip (TECH_BACKLOG 1-2).
- Command-combat balance is open (`docs/S19_REPORT.md`): short ordinary fights, magic trails martial against the boss.
- The Character screen's small hero icon is still the old one; the delve screen's new colours were not screenshotted.
- WebKit coverage is Playwright on Linux; no physical device has been used since the owner's earlier reviews.
- `README.md` describes the old text game.

**Outstanding design decisions (owner):** the names, premise and endings of "A careful hand" are unreviewed, including the `placed` ending (the
hero helps place a twelve-year-old with the stranger, 30 gold); the organisation's leader, ideology and storyline; what the awakening reveals;
accepting any further art as final.

**Art:** `art/briefs/current-briefs.md` is the only list; `art/briefs/brief2-corrections.md` lists five fixes for the interiors. Briefs 3 to 6
and villager walk art are open. Images are made in ChatGPT and brought back by the owner as original PNGs into `art/source/`, which is read-only
to every tool; `art/source/characters_review/` is unapproved.

## 9. Recommended next batches
1. Read ChatGPT's replies on issue #2 and fix what they confirm.
2. Adult play from 30 to 80: give quiet years something that matters, and keep pupils and friendships alive (the two open findings above).
3. When the art arrives: Brief 2 corrections, then villager sprites, then building replacements.
4. Put "A careful hand" in front of the owner, then plan the next antagonist step with them.
5. Combat balance, using ChatGPT's analysis.

## 10. Starting a session
Open Claude Code on this repository, on `claude/spatial-prototype`, and say what to work on. The session should read section 2, confirm the
branch and that `npm test` passes, and continue. No threads, boards or coordinator are needed.
