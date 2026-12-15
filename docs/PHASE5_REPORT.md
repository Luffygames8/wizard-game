# Phase 5: Adventurers' Guild and organisations

What the roadmap asked for, and what is in the code.

## Any number of ranks
- The guild schema accepts 2 to 12 ranks; the guild-rank meter goes up to 12. Leadership (election or seizure) happens at each guild's own top rank.
- Promotion standing extends past six ranks. Deeds are needed in the upper ranks (from 60% of the top). Each rank can pay a reward in gold.

## The Adventurers' Guild
- **Ranks F to S** (7). Old saves map the badges: Copper F, Iron E, Silver D, Gold B, Platinum A, Guildmaster S (save version 5).
- **Registration and evaluation:** examiners can place a capable applicant at E or D (character level 8+, a discipline at rank 3+). Everyone else starts at F.
- **Contract categories:** hunting, gathering, dungeon, escort, investigation, regional. Every contract shows its category.
- **New guild board** (`adventurer_contracts.content.ts`, 9 contracts, ranks F to C, all six categories). Most can be done with an attribute, a discipline or a trade, not just a weapon.
- **All lawful board work counts** toward Adventurers' Guild rank, not only guild-posted jobs. Exploring also earns standing as survey reports.
- **Reputation with officials:** earned by contracts, assignments and promotions. From C rank it is required for promotion.
- **Special assignments:** once a year from E rank, chosen from a list (monster census, missing caravan, mapping a ruin, escort an official, cull a nest, relief effort). Four of six are non-combat. They pay, earn trust and count as deeds.
- **Rivals:** three rival adventurers appear when you register. They progress on the F-to-S scale each season, can overtake you (you're told), and can die on contracts.
- **Party:** two hall-mates you can invite (a rival won't join until relations are good). Up to 3 companions; each adds +1 to contract checks and takes 15% of the pay.

## Other organisations (spec §41)
- **Royal Mage Association** (5 ranks, Aetherfall): needs a magic school at rank 2. Exclusive mentors, grimoires and its own missions.
- **Imperial Sword Order** (8 ranks, Aetherfall): needs some honour. Arms masters and its own missions.
- Both have **obligations**: members who don't serve (a guild contract or assignment) for 8 or 6 seasons lose standing and trust.

## Also
- New capability kinds for contracts and events: a discipline at a rank (`discipline`) and a plain attribute (`attrMin`). Discipline options earn XP on that track.
- NPCs made for a faculty or a guild hall now come from a seed-derived random stream (`withDerivedRng`), so they don't shift the run's other rolls.
- The character sheet shows officials' trust, assignments, party and rivals, and the academy year, mentor and leave.

## Checks
- 468 tests pass, including 8 new ones in `adventurers.test.ts`. One of them takes a non-combat alchemist from F to C rank with no fights. Typecheck and build are clean.
- Simulator, 12 runs: 25% wins, no crashes. Results are identical to Phase 4, so the bot doesn't use the new guild work yet.

## Not done yet
- Simulator bots don't join the Adventurers' Guild, take assignments or form parties.
- The new organisations reuse existing shop items. Their exclusive equipment and recipes wait for Phase 7 (items).
- Rivals don't yet trigger their own events; the existing rival events in the social system do apply to them through the "rival" tag.
