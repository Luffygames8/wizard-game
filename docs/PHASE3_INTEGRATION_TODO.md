# Phase 3 integration to-do (integrator notes from agent reports)

- Feats: no condition reads `s.stats`; `recipe_discovered` (alchemy should grant on discovery) and `city_saved` (events) need explicit `op: feat`. Consider core `stat: {id,min}` cond.
- Martial: `techniqueTag`/`technique` not in schema CondLeaves/Capability unions — verify events using `show: { techniqueTag }` validate. Red Ember health costs via event costs.
- Spells: no `dark` combat tag for blood/necromancy/curse/void — consider deriving `dark` from school in combat (Corruption). Only one utility tag per spell. Extra tags used: `cold`, `lockpicks`.
- Beasts: `feed_beasts` reads items tagged `beast_food`; alchemy's `beast_feed` is a potion — make it count or retag.
- Egg pools: heartlands hearth_egg, meadow_egg, alley_egg · northmarch frostshell_egg, stormcloud_egg · sylvara sylvan_egg, starlit_egg · ironpeaks cinder_egg, geode_egg (+phoenix_ember rare/event-only) · tidelands brine_egg, coral_egg · underworld grave_egg, abyssal_egg.
- Ingredient pools: from alchemy report (pending). Materials by region: from smithing report (pending).
- Re-run full boot after all agents (tidelands saltmere had `log is not defined` mid-work).
- Materials by region (smithing): heartlands iron, steel, silversteel · ironpeaks iron, steel, mithril, adamant, dragonbone · northmarch silversteel, starmetal · sylvara heartwood · tidelands brinesteel · underworld grave_iron, void_glass. Material schema has no region field; `material` cond not registered.
- Races: consider `Race.home` field read by run.ts (currently start effects travel hero; REGIONAL_BGS in races/_lib.ts synced by hand). Undead `no_mortal_healing` flag is not enforced by core regen/healing — enforce. Unread flags usable as event hooks: dragon_cult_marked, dragon_cult_hunted, clan_feud, water_breathing, construct, court_obligation, arena_veteran.
