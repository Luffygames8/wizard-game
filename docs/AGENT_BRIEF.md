# Phase 2 brief — read fully before writing code

You are one of 12 parallel system agents building ARCANE LIFE v2, a mobile-first roguelite fantasy life-sim
(Vite + React + TS, zod, vitest). Repo: /home/user/wizard-game. Other agents are editing other folders AT THE SAME TIME.

## Read first
1. `docs/GDD.md` — the design (Part 1) and the technical contract (Part 2). The user's answers in Part 3 override the spec.
2. `docs/SPEC.md` — the original spec; read your own sections (§N) closely, skim the rest.
3. `src/data/schemas.ts` — all content types. Your effect ops and condition leaves are already declared in
   `EffectOps` / `CondLeaves` with your agent letter.
4. `src/core/*.ts` — the engine. Especially `registry.ts`, `progress.ts`, `capabilities.ts`, `combat.ts`,
   `actions.ts`, `events.ts`, `meters.ts`, `builtins.ts` (for examples of how ops/conds/actions are registered).
5. `src/systems/README.md` — the ownership map.
6. `src/core/__tests__/fixture.ts` — a tiny test world you can reuse.

## Hard rules
- Write ONLY inside your folder `src/systems/<folder>/` and, if your brief says so, `src/data/<folder>/`.
  Never edit `src/core/`, `src/data/schemas.ts`, another agent's folder, `package.json`, or docs other than your NOTES.md.
- Never import from another system's folder. Talk to other systems only through:
  core effects/conditions (`applyEffects`, `evalCond` — guard ops another system owns with `REG.effects.has(op)`),
  meters (`addMeter`/`getMeter` or the `meter` effect), `s.flags`, the registry hooks, `capabilities.ts`, `combat.ts`,
  and `progress.ts` tracks (track keys are documented per system below).
- `src/systems/<folder>/index.ts` must `export function install()` that registers everything. It is auto-discovered.
  Register a zod `schema` for each effect op (validate the whole effect object incl. `op`) and condition (validate the arg).
- Private run state goes in `sys(s, '<folder>', init)` (plain JSON only — saves are JSON).
- Use the seeded RNG from `core/rng.ts` with the RunState as holder (`rand(s)`, `rint(s,..)`, `chance(s,p)`); never `Math.random`.
- Respect anti-grind (§1): repeatable actions declare a `fatigueKey`; scale gains with `ctx.scale`; XP goes through
  `gainXp(s, key, amount, source, ctx.scale)` (which enforces per-season source caps); cost time (slots), and usually
  something else. No repeatable action may have positive expected value after 4 repeats in a row.
- Long lives (user decision): a careful character should reach age 50+; runs last ~120–200 seasons (4 slots each).
  Offer season-long activities (`slots: 4`) where it fits, so the middle game moves quickly. Upkeep is per season.
- Season hooks: use order 500–899 (core uses 100–400 and 900+).
- Odds shown to players are words unless an odds revealer grants exact percentages.
- No romance, marriage, or children anywhere. Heirs are students of institutions, never family. *(Current rule for content: add none. Long-term design retains these possibilities, not authorised for implementation; see CLAUDE.md.)*
- Don't name things after trademarked game content (no "Tiefling", "Warforged", etc.).

## Tests (required)
- Put vitest tests in `src/systems/<folder>/*.test.ts`. Start each test with `setup()` from
  `../../core/__tests__/fixture` (it resets the registry and installs core), then call your own `install()`, then
  `registerContent(...)` whatever test content you need. Use `run({...})` to make a RunState.
- If you depend on another system's op (e.g. `combat`), register a stub in your test with `registerEffect(op, fn, { override: true })`.
- Cover: every op/cond you own, your actions, your season hooks, failure/edge cases, determinism, and anti-grind (diminishing returns).
- Check: `npx vitest run src/systems/<folder>` passes, and `npx tsc --noEmit 2>&1 | grep "src/systems/<folder>\|src/data/<folder>"`
  prints nothing. Errors in OTHER folders are other agents' in-progress work — ignore them. Ignore `boot.test.ts` failures.
- Do NOT run git commands that change anything (no add/commit/stash/checkout). Do not run `npm install`.

## Deliverable
Your folder with `index.ts`, implementation files, tests, and `NOTES.md` containing:
1. Public API: every op, condition, action id (+ params), season hook, check provider, capability provider,
   combat provider, odds revealer, meter usage, progress track keys, and `s.sys.<folder>` shape.
2. Content you expect Phase 3 to write (types, fields, conventions like tags/flags/deck keys).
3. Schema change requests (exact zod diff + reason) — the foundation owner applies them later. Work around them meanwhile.
4. What the Phase 5 UI needs to show (screens, numbers, buttons).
5. Integration points with other systems (which flags/tags/meters you read or write).
Keep the final message you return short: a summary of what you built, test count, and any schema requests.
