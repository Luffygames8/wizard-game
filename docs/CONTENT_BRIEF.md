# Phase 3 content brief — read fully before writing

You are one of ~18 parallel CONTENT agents for ARCANE LIFE v2 (repo /home/user/wizard-game). Phase 2 built all engine
systems; you write DATA ONLY: TypeScript content files `src/data/<your folder>/*.content.ts` that
`export default content('<type>', [...])` or an array of such packs. Other agents are writing other folders right now.

## Read first
1. `docs/WORLD.md` — map, canon ids, what you OWN (must define) and conventions. MOST IMPORTANT.
2. `docs/GDD.md` Part 1 (design, user decisions in Part 3) and your sections of `docs/SPEC.md` (§21 volume targets).
3. `src/data/schemas.ts` — the exact shape of every content type. Strict objects: unknown fields are errors.
4. The `NOTES.md` of every system your content feeds (`src/systems/<name>/NOTES.md`): they define content conventions,
   tags, flags, deck keys and expected ids. Follow them exactly.
5. Existing content for style: `src/data/magic/schools.content.ts`, `src/data/creation/*.content.ts`, `src/data/standing/*.content.ts`.

## Hard rules
- Write ONLY in your assigned folder(s). Never edit engine code, schemas, other folders or docs.
- Every id you reference must be in `docs/WORLD.md` or defined by you. Don't invent cross-folder ids.
- Effects/conditions: only ops and condition keys that are registered (see schemas.ts `EffectOps`/`CondLeaves` + system NOTES).
- Quality over count, but hit the v1 targets in your brief. Writing: concise, vivid, second person for events ("You…").
  Every choice must trade something (time, gold, health, relationships, risk). No free lunches; no "always correct" option.
- Events: 2–5 choices; use checks (`check: { dc, using: [...] }` with tiered outcomes) for risky choices; use class/school/
  style/beast/item/title-gated choices (`show`) so different builds see different options (§20).
- Balance anchors: DC 8 trivial · 14 easy · 18 hard · 24 heroic · 30 legendary. Gold scale in WORLD.md.
- No romance, marriage or children. No names trademarked by other games. *(Current rule for content: add none. Long-term design retains these possibilities, not authorised for implementation; see CLAUDE.md.)*

## Validate (required before you finish)
This command boots every system plus all content and prints the issues in YOUR folder:
```
cd /home/user/wizard-game && npx vitest run src/core/__tests__/boot.test.ts 2>&1 | grep -A3 '"file": "../data/<your folder>' | head -80
```
Issues of type "unknown <type> ..." pointing at ids OWNED by another agent (per WORLD.md) are expected while they work —
ignore those. Everything else in your folder must be fixed: schema errors, unknown ops/conditions, bad args, ids
nobody owns. Also run `npx tsc --noEmit 2>&1 | grep "src/data/<your folder>"` (must be empty).
Do NOT run git commands that change anything. Do not run npm install.

## Finish
Return a SHORT summary: files, counts per content type vs targets, any ids you needed but couldn't reference, and any
schema/system gaps you hit.
