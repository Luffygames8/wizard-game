# Equipment preview: architecture and safety argument

Status: implemented in Step 5 (`src/systems/smithing/preview.ts`), reviewed by the game-architect before implementation and by the code-auditor after. Tests: `src/systems/smithing/preview.test.ts`.

## Mechanism
`previewEquip(s, change)` makes two private copies of the run (`structuredClone`): the hero as they are, and the hero after the **real authoritative action** (`doAction(copy, 'smith_equip' | 'smith_unequip', params)`) ran on the second copy. Every number shown (effective attributes, maximum resources, attack and defence, abilities, passive effects, set bonuses) is read from the two copies through the game's own calculators (`attr`, `resMax`, the mod providers). The copies are thrown away. The live state is only read.

Why the real action and not a lookalike: an earlier draft ran only the equip function. The architect's probe showed 60 of 745 cases then differed from a confirmed equip, because confirming also runs the mode and pending-event gate (a child cannot change equipment), advances 15 minutes, and runs the post-action hooks (clamped resources, and **feats and titles earned by wielding something grand**, which change attributes). Running the real action on the copy makes the copy byte-identical to the live state after confirming (tested), so projected and confirmed figures cannot differ.

## What a preview reports beyond the figures
`Preview.consequences`: minutes spent (15), whether a season turns, new log lines on the copy (the feats and titles confirming would earn), a victory or pending event. The Character screen says "Changing equipment takes 15 min. Confirming may also earn something you have not yet done." The preview itself earns and records nothing on the live hero.

## Safety, point by point (all pinned by tests)
- **No live mutation:** `JSON.stringify(live)` is identical before and after previewing every candidate in every slot, every unequip, the breakdown and the derived stats.
- **No resources, no time:** the live clock and resources are untouched; only the copy advances.
- **No random numbers:** the live `rng` field is unchanged and `Math.random` is never called; the copy has its own copy of the seeded state.
- **No achievements or log writes:** they happen on the copy only; the live `log`, `stats.feats` and meters are unchanged.
- **No save:** the serialised save is byte-identical (apart from its wall-clock stamp), and `localStorage.setItem` is never called.
- **No shared-state leaks:** content (`weapon`, `armor`, `itemSet`, `weaponAbility`, `item`, `feat`, `title`) is identical before and after. The architect traced the module-level state reachable from the equip path: registries are read-only after boot; the re-entrancy flags are set and restored synchronously; the Rewind snapshot cache is keyed by object identity, so the copy adds an entry that is garbage-collected with it and the live entry is untouched; the unique-item registry lives in the run, not in a module. Known caveat: the copy cannot show whether Rewind will be available, and **confirming an equip uses up the Rewind undo point**.
- **No state created:** previews and breakdowns on a hero without gear state create none (the live getters that lazily create state are never called on the live object where they would write; "before" is read from a copy).
- **Same refusals:** a refused preview carries exactly the engine's own reason (mode, pending event, requirement, hands, a corrupting weapon).

## Breakdown (base, gear, other, total)
Base is the hero's own attribute; Gear is effective minus effective with nothing worn (computed on a copy by setting the equipped map empty as a counterfactual, correct for multipliers and set bonuses); Other is the remainder (race, background, gifts, injuries, titles earned through gear). The three sum to the effective value (tested). Multiplier interaction terms land in Gear.

## Known limits
- Abilities, passives and set bonuses are re-derived in `derivedStats` in parallel with the smithing mod provider; a future refactor should export one `gearModSources` used by both (architect recommendation). Tests compare the derived ability and set lists against the confirmed state.
- Requirements compare against **base** attributes (engine rule); the list shows the requirement text.
- Resistances are not a concept in the engine (only modifier targets), so they appear among passive effects.
- Accessories: the engine has no slot parameter. Choosing for a second accessory slot when both are full replaces the first; the preview states where the piece would really go. Whether the action should accept a slot parameter is an owner question.
- Equipping currently grants feats, titles and prestige and can secure a legendary-forging victory (`smithing:legendary_blade`); whether it should is a design question separate from the preview.

## Audit record (Step 5)
The code-auditor found no critical or high issues. Fixed: a stale attribute table after Equip (the run changes in place, so memoising on the object never recomputed); the preview listing off-hand weapon abilities the engine never grants (it reads the main hand's only; now tested against the real state); the consequences were computed but not shown (now shown: time, a turning season, feats and titles confirming would earn, a victory, a pending event); Equip stayed enabled on rows the engine refuses (now disabled with the engine's reason, driven by the preview); two tautological test assertions replaced by real ones; the log-diff for the consequences no longer depends on matching text; the development test kit is gated to development builds, the prototype artifact or `?kit=1`.
Open, by design: choosing the second accessory slot when both are full replaces the first because the engine has no slot parameter (the preview now always says where the piece really goes); declining an event whose choices are disabled only for lack of resources skips a cost the content may intend (strictly better than the old soft-lock; a forced lowest-cost outcome would be a design decision); the simulator's `closeEvent` does not mark the event seen while the UI's decline does.
