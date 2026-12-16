# Sleep and recovery (calendar Phase A): initial values for review

Source of truth: `SLEEP` in `src/systems/spatial/sleep.ts`. These are **initial, unbalanced values** chosen to match the owner's direction; they are meant to be reviewed with the simulator when the daily recovery model is designed (calendar Phase D).

## Behaviour
- **Where:** only with a bed in front of the hero (a facility whose actions include `sleep`). Hidden from the action menu and from every bot, like `spatial_wait`. No saved state is added.
- **When:** from 18:00 until 06:00. Earlier in the day the bed panel says "You are not tired enough to sleep until morning. A bench is a place to wait."
- **How long:** to 06:00, never less than six hours (so 03:00 sleeps six hours, to 09:00). Walking, menus and conversation still cost no time.
- **Fee:** a facility may set `fee` (gold). Millbrook's inn charges **3 gold** for a room and always offers a **free common-room floor** at 50 percent of a proper bed's recovery (a balancing parameter, `SLEEP.floorQuality`, not a permanent rule). A paid room is refused when you cannot afford it; the floor never is. This stands in for the free alternatives (family or guardian home, owned home, academy dormitory, camping) that arrive with housing; no accommodation economy exists yet.
- **Bench:** `spatial_wait` only: an hour, until 18:00, until 06:00. It restores nothing.

## Recovery from a night in a bed (shares of the maximum)
| Resource | Recovery | Notes |
|---|---|---|
| Health | 60 percent | minus 25 points of that share per injury, never below 25 percent: rest does not cure what needs a physician or healing |
| Stamina | 100 percent | |
| Mana | 100 percent | other power-system resources get their existing `regenOnRest` amount |
| Sanity | 40 percent | moderate |
| Corruption | none | sleep never touches it |
| Toxicity | -10 if at most 30, otherwise -3 | a mild dose clears a little, a severe one barely moves; its source decides the rest (the existing seasonal -10 still applies) |

The floor scales every recovery by 0.5. Health potions, medical services, healing magic and other recovery stay relevant because a night heals only about 60 percent of health and does nothing for injuries, corruption or severe toxicity.

## Known limits (deliberate for Phase A)
- `rest` (22.5 days) still exists for menu-only play and the simulator and is unchanged; mapped places no longer offer it.
- Stamina and mana at 100 percent per night make them daily-reset resources; whether that is right for the whole game, and what fatigue or hunger should add, belongs to Phase D.
- Naps (short, partial sleeps in the daytime) are not offered; a bench passes time without recovery.

## Backlog (owner, for the calendar and recovery redesign)
- Evaluate daytime sleeping and shorter naps instead of restricting all sleep to the night.
- Do not substantially expand sleep or accommodation before that redesign.
